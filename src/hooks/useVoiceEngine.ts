import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../types/smartKrishi';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export interface VoiceCapabilities {
  recognitionSupported: boolean;
  synthesisSupported: boolean;
  nepaliVoiceAvailable: boolean;
  englishVoiceAvailable: boolean;
  nepaliVoiceName?: string;
}

export function useVoiceEngine(language: Language) {
  const [capabilities, setCapabilities] = useState<VoiceCapabilities>({
    recognitionSupported: false,
    synthesisSupported: false,
    nepaliVoiceAvailable: false,
    englishVoiceAvailable: false,
  });
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const refreshVoices = useCallback(() => {
    const synthesisSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    let nepaliVoice: SpeechSynthesisVoice | undefined;
    let englishVoice: SpeechSynthesisVoice | undefined;

    if (synthesisSupported) {
      const voices = window.speechSynthesis.getVoices();
      nepaliVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ne'));
      englishVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    }

    setCapabilities({
      recognitionSupported: Boolean(getSpeechRecognitionCtor()),
      synthesisSupported,
      nepaliVoiceAvailable: Boolean(nepaliVoice),
      englishVoiceAvailable: Boolean(englishVoice),
      nepaliVoiceName: nepaliVoice?.name,
    });
  }, []);

  useEffect(() => {
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
      };
    }
    return undefined;
  }, [refreshVoices]);

  const releaseMicTracks = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
    releaseMicTracks();
    setIsListening(false);
  }, [releaseMicTracks]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const cleanupAll = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore abort errors
      }
      recognitionRef.current = null;
    }
    releaseMicTracks();
    stopSpeaking();
    setIsListening(false);
    setInterimTranscript('');
  }, [releaseMicTracks, stopSpeaking]);

  useEffect(() => {
    return () => {
      cleanupAll();
    };
  }, [cleanupAll]);

  const acquireMicrophone = useCallback(async (): Promise<boolean> => {
    setVoiceError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setVoiceError(
        language === 'ne'
          ? 'यो ब्राउजरमा माइक्रोफोन पहुँच उपलब्ध छैन। कृपया पाठ इनपुट प्रयोग गर्नुहोस्।'
          : 'Microphone access is unavailable in this browser. Please use text input.'
      );
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      releaseMicTracks();
      mediaStreamRef.current = stream;
      return true;
    } catch {
      setVoiceError(
        language === 'ne'
          ? 'माइक्रोफोन अनुमति प्राप्त भएन। कृपया ब्राउजर अनुमति जाँच गर्नुहोस् वा टाइप गरेर सोध्नुहोस्।'
          : 'Microphone permission was denied. Please check browser permissions or type your question.'
      );
      return false;
    }
  }, [language, releaseMicTracks]);

  const setMicMuted = useCallback((muted: boolean) => {
    if (!mediaStreamRef.current) return;
    mediaStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !muted;
    });
  }, []);

  const startListening = useCallback(
    async (onFinalTranscript: (text: string) => void): Promise<boolean> => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setVoiceError(
          language === 'ne'
            ? 'तपाईंको ब्राउजरमा आवाज पहिचान (Speech Recognition) समर्थित छैन। कृपया टाइप गरेर प्रश्न पठाउनुहोस्।'
            : 'Speech recognition is not supported in this browser. Please type your question.'
        );
        return false;
      }

      stopSpeaking();
      setVoiceError(null);
      setInterimTranscript('');

      if (!mediaStreamRef.current) {
        const ok = await acquireMicrophone();
        if (!ok) return false;
      }

      try {
        const recognition = new Ctor();
        recognition.lang = language === 'ne' ? 'ne-NP' : 'en-US';
        recognition.continuous = false;
        recognition.interimResults = true;

        let finalCollected = '';

        recognition.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const res = event.results[i];
            const text = res[0]?.transcript ?? '';
            if (res.isFinal) {
              finalCollected += `${text} `;
            } else {
              interim += text;
            }
          }
          setInterimTranscript(interim || finalCollected.trim());
        };

        recognition.onerror = (ev) => {
          if (ev.error === 'not-allowed') {
            setVoiceError(
              language === 'ne'
                ? 'माइक्रोफोन अनुमति अस्वीकृत भयो।'
                : 'Microphone permission was denied.'
            );
          } else if (ev.error !== 'aborted' && ev.error !== 'no-speech') {
            setVoiceError(
              language === 'ne'
                ? `आवाज पहिचानमा समस्या आयो (${ev.error})। कृपया पुनः प्रयास गर्नुहोस् वा टाइप गर्नुहोस्।`
                : `Speech recognition error (${ev.error}). Please retry or use text input.`
            );
          }
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
          recognitionRef.current = null;
          const trimmed = finalCollected.trim();
          if (trimmed) {
            setInterimTranscript('');
            onFinalTranscript(trimmed);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
        setIsListening(true);
        return true;
      } catch {
        setVoiceError(
          language === 'ne'
            ? 'आवाज पहिचान सुरु गर्न सकिएन।'
            : 'Unable to start speech recognition.'
        );
        setIsListening(false);
        return false;
      }
    },
    [acquireMicrophone, language, stopSpeaking]
  );

  // Strict honesty: never silently substitute an unrelated language voice for Nepali.
  const speakText = useCallback(
    (text: string, targetLang: Language, onEnd?: () => void): { spoke: boolean; reason?: string } => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return {
          spoke: false,
          reason:
            targetLang === 'ne'
              ? 'यो ब्राउजरमा अडियो उच्चारण (Speech Synthesis) उपलब्ध छैन।'
              : 'Audio playback is unavailable in this browser.',
        };
      }

      const voices = window.speechSynthesis.getVoices();
      const matchedVoice =
        targetLang === 'ne'
          ? voices.find((v) => v.lang.toLowerCase().startsWith('ne'))
          : voices.find((v) => v.lang.toLowerCase().startsWith('en'));

      if (targetLang === 'ne' && !matchedVoice) {
        return {
          spoke: false,
          reason:
            'यो यन्त्र/ब्राउजरमा उपयुक्त नेपाली आवाज (ne-NP) उपलब्ध छैन। उत्तर स्क्रिनमा पढ्न सकिन्छ — अन्य भाषाको आवाज प्रयोग गरिएको छैन।',
        };
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = targetLang === 'ne' ? 'ne-NP' : 'en-US';
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
      utterance.rate = 0.95;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        onEnd?.();
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        onEnd?.();
      };

      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
      return { spoke: true };
    },
    []
  );

  return {
    capabilities,
    isListening,
    isSpeaking,
    interimTranscript,
    voiceError,
    setVoiceError,
    acquireMicrophone,
    setMicMuted,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
    cleanupAll,
  };
}
