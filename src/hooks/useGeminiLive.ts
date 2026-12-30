import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../types/smartKrishi';
import type { FarmAiContext } from '../services/api';

function floatTo16BitPcmBase64(input: Float32Array): string {
  const pcm = new Int16Array(input.length);
  for (let i = 0; i < input.length; i += 1) {
    const s = Math.max(-1, Math.min(1, input[i]));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(pcm.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return window.btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const buffer = new ArrayBuffer(Math.floor(bytes.byteLength / 2) * 4);
  const samples = new Float32Array(buffer);
  for (let i = 0; i < samples.length; i += 1) {
    samples[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return samples;
}

export interface LiveSessionCallbacks {
  onReady?: () => void;
  onInputTranscript?: (text: string) => void;
  onOutputTranscript?: (text: string) => void;
  onTurnComplete?: () => void;
  onSpeakingChange?: (speaking: boolean) => void;
  onError?: (message: string) => void;
  onClosed?: () => void;
}

export function useGeminiLive() {
  const [connected, setConnected] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const mutedRef = useRef(false);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const callbacksRef = useRef<LiveSessionCallbacks>({});

  const stopPlayback = useCallback(() => {
    activeSourcesRef.current.forEach((node) => {
      try {
        node.stop();
      } catch {
        // ignore already stopped
      }
    });
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    setAiSpeaking(false);
    callbacksRef.current.onSpeakingChange?.(false);
  }, []);

  const disconnect = useCallback(() => {
    stopPlayback();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
        processorRef.current.onaudioprocess = null;
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceNodeRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'end' }));
        }
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    setConnected(false);
    setMicActive(false);
    setMutedState(false);
    mutedRef.current = false;
  }, [stopPlayback]);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  const scheduleAudioChunk = useCallback((base64Data: string) => {
    const outCtx = outputCtxRef.current;
    if (!outCtx) return;

    if (outCtx.state === 'suspended') {
      outCtx.resume().catch(() => {});
    }

    const floatSamples = base64Pcm16ToFloat32(base64Data);
    if (floatSamples.length === 0) return;

    const buffer = outCtx.createBuffer(1, floatSamples.length, 24000);
    buffer.copyToChannel(floatSamples, 0);

    const source = outCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(outCtx.destination);

    const now = outCtx.currentTime;
    const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    setAiSpeaking(true);
    callbacksRef.current.onSpeakingChange?.(true);

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setAiSpeaking(false);
        callbacksRef.current.onSpeakingChange?.(false);
      }
    };
    source.start(startAt);
  }, []);

  const connect = useCallback(
    async (
      params: { language: Language; context?: FarmAiContext },
      callbacks: LiveSessionCallbacks
    ): Promise<{ ok: boolean; micGranted: boolean }> => {
      disconnect();
      callbacksRef.current = callbacks;

      // Create dedicated 24kHz playback context inside user gesture
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        outputCtxRef.current = new AudioCtx({ sampleRate: 24000 });
        nextStartTimeRef.current = outputCtxRef.current.currentTime;
      } catch {
        callbacks.onError?.('Web Audio API is unavailable in this browser.');
        return { ok: false, micGranted: false };
      }

      // Request microphone access (graceful text-only fallback if denied)
      let micGranted = false;
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
          streamRef.current = stream;
          micGranted = true;
        } catch {
          micGranted = false;
        }
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live`);
      wsRef.current = ws;

      return new Promise((resolve) => {
        let settled = false;

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: 'start',
              language: params.language,
              context: params.context,
            })
          );
        };

        ws.onmessage = (event) => {
          let msg: Record<string, unknown>;
          try {
            msg = JSON.parse(String(event.data)) as Record<string, unknown>;
          } catch {
            return;
          }

          if (msg.type === 'ready') {
            setConnected(true);
            callbacksRef.current.onReady?.();

            if (micGranted && streamRef.current) {
              try {
                const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
                const inCtx = new AudioCtx({ sampleRate: 16000 });
                inputCtxRef.current = inCtx;
                const src = inCtx.createMediaStreamSource(streamRef.current);
                sourceNodeRef.current = src;
                const processor = inCtx.createScriptProcessor(4096, 1, 1);
                processorRef.current = processor;

                processor.onaudioprocess = (e) => {
                  if (mutedRef.current) return;
                  if (wsRef.current?.readyState !== WebSocket.OPEN) return;
                  const chunk = e.inputBuffer.getChannelData(0);
                  const base64 = floatTo16BitPcmBase64(chunk);
                  wsRef.current.send(JSON.stringify({ type: 'audio', data: base64 }));
                };

                src.connect(processor);
                processor.connect(inCtx.destination);
                setMicActive(true);
              } catch {
                setMicActive(false);
              }
            }

            if (!settled) {
              settled = true;
              resolve({ ok: true, micGranted });
            }
            return;
          }

          if (msg.type === 'audio' && typeof msg.data === 'string') {
            scheduleAudioChunk(msg.data);
            return;
          }

          if (msg.type === 'interrupted') {
            stopPlayback();
            return;
          }

          if (msg.type === 'inputTranscript' && typeof msg.text === 'string') {
            callbacksRef.current.onInputTranscript?.(msg.text);
            return;
          }

          if (msg.type === 'outputTranscript' && typeof msg.text === 'string') {
            callbacksRef.current.onOutputTranscript?.(msg.text);
            return;
          }

          if (msg.type === 'turnComplete') {
            callbacksRef.current.onTurnComplete?.();
            return;
          }

          if (msg.type === 'error' && typeof msg.error === 'string') {
            callbacksRef.current.onError?.(msg.error);
            if (!settled) {
              settled = true;
              resolve({ ok: false, micGranted });
            }
            return;
          }

          if (msg.type === 'closed') {
            setConnected(false);
            setMicActive(false);
            callbacksRef.current.onClosed?.();
          }
        };

        ws.onerror = () => {
          callbacksRef.current.onError?.('Live WebSocket connection error. Please try again.');
          if (!settled) {
            settled = true;
            resolve({ ok: false, micGranted });
          }
        };

        ws.onclose = () => {
          setConnected(false);
          setMicActive(false);
          if (!settled) {
            settled = true;
            resolve({ ok: false, micGranted });
          }
        };
      });
    },
    [disconnect, scheduleAudioChunk, stopPlayback]
  );

  const setMuted = useCallback((nextMuted: boolean) => {
    mutedRef.current = nextMuted;
    setMutedState(nextMuted);
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !nextMuted;
      });
    }
  }, []);

  const sendText = useCallback((text: string): boolean => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return false;
    wsRef.current.send(JSON.stringify({ type: 'text', text }));
    return true;
  }, []);

  return {
    connected,
    micActive,
    muted,
    aiSpeaking,
    connect,
    disconnect,
    setMuted,
    sendText,
    stopPlayback,
  };
}
