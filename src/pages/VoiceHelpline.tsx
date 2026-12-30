import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Forward,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  Send,
  Sprout,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  CropActivityRecord,
  CropRecordV2,
  FertilizerRecord,
  Language,
  UserProfile,
} from '../types/krishi';
import type { VoiceCallState } from '../types/smartKrishi';
import { computeCropProgress } from '../data/cropProfiles';
import { getDistrictName } from '../data/nepalReference';
import { formatAreaUnit, formatIrrigation, t } from '../data/krishiTranslations';
import { useGeminiLive } from '../hooks/useGeminiLive';
import { VoiceWaveBars } from '../components/FarmVisuals';
import { CropIllustration } from '../components/CropIllustration';

interface VoiceMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

interface ForwardPayload {
  cropId?: string;
  cropName: string;
  title: string;
  symptoms: string;
  preliminaryAiSummary?: string;
}

interface VoiceHelplineProps {
  lang: Language;
  profile: UserProfile;
  crops: CropRecordV2[];
  activities: CropActivityRecord[];
  fertilizers: FertilizerRecord[];
  onForwardToExpert: (payload: ForwardPayload) => Promise<void>;
  onNavigateExpert: () => void;
}

const CALL_STATE_LABELS: Record<VoiceCallState, { ne: string; en: string }> = {
  idle: { ne: 'कुरा गर्न तयार छ', en: 'Ready to talk' },
  incoming: { ne: 'कल आउँदैछ (डेमो)', en: 'Incoming call (demo)' },
  connecting: { ne: 'एआईसँग जोडिँदैछ...', en: 'Connecting to AI...' },
  active: { ne: 'कल चालु छ — बोल्नुहोस्', en: 'Call live — go ahead' },
  listening: { ne: 'तपाईंको आवाज सुन्दैछ...', en: 'Listening to you...' },
  processing: { ne: 'सोच्दैछ...', en: 'Thinking...' },
  speaking: { ne: 'एआई बोल्दैछ...', en: 'AI is speaking...' },
  ended: { ne: 'कल समाप्त भयो', en: 'Call ended' },
  error: { ne: 'जडान भएन, फेरि थिच्नुहोस्', en: 'Could not connect — try again' },
};

const ESCALATION_KEYWORDS = [
  'expert',
  'professional',
  'doctor',
  'jta',
  'technician',
  'forward',
  'transfer',
  'pesticide',
  'chemical',
  'spray',
  'dose',
  'dosage',
  'severe',
  'spreading',
  'dying',
  'rot',
  'blight',
  'विशेषज्ञ',
  'डाक्टर',
  'प्राविधिक',
  'विषादी',
  'विष',
  'औषधि',
  'डोज',
  'गम्भीर',
  'सर्ने',
  'कुहिने',
  'मर्ने',
  'पठाउ',
  'फर्वार्ड',
  'परामर्श',
];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function makeVoiceMsgId(): string {
  return `vmsg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function speakFallbackText(text: string, lang: Language) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'ne' ? 'ne-NP' : 'en-US';
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech synthesis errors on unsupported devices
  }
}

export const VoiceHelpline: React.FC<VoiceHelplineProps> = ({
  lang,
  profile,
  crops,
  activities,
  fertilizers,
  onForwardToExpert,
  onNavigateExpert,
}) => {
  const activeCrops = useMemo(() => crops.filter((c) => c.status === 'active'), [crops]);
  const [callState, setCallState] = useState<VoiceCallState>('idle');
  const [durationSec, setDurationSec] = useState(0);
  const [selectedCropId, setSelectedCropId] = useState<string>(activeCrops[0]?.id ?? '');
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [textInput, setTextInput] = useState('');
  const [micGranted, setMicGranted] = useState<boolean | null>(null);
  const [callError, setCallError] = useState<string | null>(null);
  const [forwarding, setForwarding] = useState(false);
  const [forwardedOk, setForwardedOk] = useState(false);
  const [forwardError, setForwardError] = useState<string | null>(null);
  const [customNote, setCustomNote] = useState('');
  const [showForwardBox, setShowForwardBox] = useState(false);

  const messagesRef = useRef<VoiceMessage[]>([]);
  const activeUserTurnIdRef = useRef<string | null>(null);
  const activeAiTurnIdRef = useRef<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const live = useGeminiLive();

  useEffect(() => {
    messagesRef.current = messages;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const active = ['active', 'listening', 'processing', 'speaking'].includes(callState);
    if (!active) return undefined;
    const id = window.setInterval(() => {
      setDurationSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [callState]);

  useEffect(() => {
    return () => {
      live.disconnect();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [live.disconnect]);

  const selectedCrop = useMemo(
    () => crops.find((c) => c.id === selectedCropId) ?? null,
    [crops, selectedCropId]
  );

  // Detect whether transcript signals expert escalation is wise
  const escalationSuggested = useMemo(() => {
    if (messages.length === 0) return false;
    const combined = messages.map((m) => m.text).join(' ').toLowerCase();
    return ESCALATION_KEYWORDS.some((kw) => combined.includes(kw.toLowerCase()));
  }, [messages]);

  const appendOrUpdateTurn = (role: 'user' | 'assistant', chunk: string) => {
    if (!chunk) return;
    setMessages((prev) => {
      const refId = role === 'user' ? activeUserTurnIdRef.current : activeAiTurnIdRef.current;
      if (refId) {
        return prev.map((m) => (m.id === refId ? { ...m, text: m.text + chunk } : m));
      }
      const nextId = makeVoiceMsgId();
      if (role === 'user') {
        activeUserTurnIdRef.current = nextId;
        activeAiTurnIdRef.current = null;
      } else {
        activeAiTurnIdRef.current = nextId;
        activeUserTurnIdRef.current = null;
      }
      return [
        ...prev,
        {
          id: nextId,
          role,
          text: chunk,
          createdAt: new Date().toISOString(),
        },
      ];
    });
  };

  const buildAiContext = () => {
    if (!selectedCrop) {
      return {
        farmerName: profile.name,
        district: getDistrictName(profile.districtSlug, 'en'),
        municipality: profile.municipality,
        farmingType: profile.farmingType,
      };
    }

    const prog = computeCropProgress(selectedCrop);
    const cropFerts = fertilizers
      .filter((f) => f.cropId === selectedCrop.id)
      .sort((a, b) => b.applicationDate.localeCompare(a.applicationDate))
      .slice(0, 5)
      .map((f) => `${f.applicationDate}: ${f.fertilizerName} (${f.quantityValue} ${f.quantityUnit}, ${f.method})`)
      .join('; ');

    const cropActs = activities
      .filter((a) => a.cropId === selectedCrop.id)
      .sort((a, b) => b.activityDate.localeCompare(a.activityDate))
      .slice(0, 5)
      .map((a) => `${a.activityDate}: ${a.title} (${a.activityType})`)
      .join('; ');

    return {
      farmerName: profile.name,
      district: getDistrictName(selectedCrop.districtSlug || profile.districtSlug, 'en'),
      municipality: profile.municipality,
      farmName: selectedCrop.fieldName,
      areaSummary: `${selectedCrop.areaValue} ${formatAreaUnit(selectedCrop.areaUnit, 'en')}`,
      irrigation: formatIrrigation(selectedCrop.irrigationMethod, 'en'),
      farmingType: profile.farmingType,
      cropName: selectedCrop.cropName,
      cropVariety: selectedCrop.variety,
      cropStage: prog.activeStage.nameEn,
      plantingDate: selectedCrop.plantingDate,
      daysSincePlanting: prog.daysSincePlanting,
      recentFertilizers: cropFerts || 'None recorded by farmer yet.',
      recentActivities: cropActs || 'None recorded yet.',
    };
  };

  const startLiveCall = async () => {
    setCallError(null);
    setForwardedOk(false);
    setForwardError(null);
    setShowForwardBox(false);
    setDurationSec(0);
    setMessages([]);
    setTextInput('');
    activeUserTurnIdRef.current = null;
    activeAiTurnIdRef.current = null;
    setCallState('connecting');

    const result = await live.connect(
      { language: lang, context: buildAiContext() },
      {
        onReady: () => {
          setCallState('active');
        },
        onInputTranscript: (text) => {
          appendOrUpdateTurn('user', text);
        },
        onOutputTranscript: (text) => {
          appendOrUpdateTurn('assistant', text);
        },
        onSpeakingChange: (speaking) => {
          setCallState((cur) => {
            if (cur === 'ended' || cur === 'error' || cur === 'idle') return cur;
            return speaking ? 'speaking' : 'listening';
          });
        },
        onTurnComplete: () => {
          activeUserTurnIdRef.current = null;
          activeAiTurnIdRef.current = null;
        },
        onError: (errMsg) => {
          setCallError(errMsg);
          setCallState('error');
        },
        onClosed: () => {
          setCallState((cur) => (cur === 'idle' || cur === 'error' ? cur : 'ended'));
        },
      }
    );

    setMicGranted(result.micGranted);
    if (result.ok) {
      setCallState(result.micGranted ? 'listening' : 'active');
    }
  };

  const simulateIncoming = () => {
    setCallError(null);
    setForwardedOk(false);
    setCallState('incoming');
  };

  const declineCall = () => {
    live.disconnect();
    setCallState('idle');
  };

  const endCall = () => {
    live.disconnect();
    setCallState('ended');
    activeUserTurnIdRef.current = null;
    activeAiTurnIdRef.current = null;
  };

  const handleSendTextTurn = (e: React.FormEvent) => {
    e.preventDefault();
    const text = textInput.trim();
    if (!text || !live.connected) return;
    setTextInput('');
    activeUserTurnIdRef.current = null;
    activeAiTurnIdRef.current = null;
    setMessages((prev) => [
      ...prev,
      {
        id: makeVoiceMsgId(),
        role: 'user',
        text,
        createdAt: new Date().toISOString(),
      },
    ]);
    live.sendText(text);
    setCallState('processing');
  };

  const handleForwardCall = async () => {
    setForwardError(null);
    setForwarding(true);
    try {
      const currentMsgs = messagesRef.current.filter((m) => m.text.trim().length > 0);
      const transcriptText = currentMsgs
        .map((m) => `${m.role === 'user' ? 'Farmer' : 'AI'}: ${m.text.trim()}`)
        .join('\n');

      const aiReplies = currentMsgs
        .filter((m) => m.role === 'assistant')
        .map((m) => m.text.trim())
        .join(' ');

      const notePart = customNote.trim() ? `Farmer note: ${customNote.trim()}\n\n` : '';
      const header = `[Forwarded from Live AI Voice Call · Duration ${formatTimer(durationSec)}]\n`;
      const combinedSymptoms = `${header}${notePart}${
        transcriptText ||
        (lang === 'ne'
          ? 'किसानले कृषि विशेषज्ञसँग प्रत्यक्ष कुराकानी/सल्लाहको लागि कल फर्वार्ड गर्नुभएको छ।'
          : 'Farmer requested direct follow-up from an agricultural professional via Live AI Voice Call.')
      }`.slice(0, 1950);

      const cropLabel = selectedCrop ? selectedCrop.cropName : lang === 'ne' ? 'सामान्य कृषि' : 'General Farming';
      const title =
        lang === 'ne'
          ? `भ्वाइस कल फर्वार्ड: ${cropLabel}`
          : `Forwarded Voice Call: ${cropLabel}`;

      await onForwardToExpert({
        cropId: selectedCrop?.id,
        cropName: cropLabel,
        title,
        symptoms: combinedSymptoms,
        preliminaryAiSummary: aiReplies ? aiReplies.slice(0, 1100) : undefined,
      });

      setForwardedOk(true);
      setShowForwardBox(false);
      setCustomNote('');
    } catch (err) {
      setForwardError(
        err instanceof Error
          ? err.message
          : t(lang, 'विशेषज्ञमा पठाउन सकिएन, फेरि प्रयास गर्नुहोस्।', 'Could not forward right now. Please try again.')
      );
    } finally {
      setForwarding(false);
    }
  };

  const inCall = ['connecting', 'active', 'listening', 'processing', 'speaking', 'error'].includes(callState);

  return (
    <div className="space-y-5">
      {/* Honest Disclaimer Banner (Plain Language) */}
      <div className="rounded-2xl bg-[#fef6e7] border border-[#f5dfa8] px-4 py-3 text-xs text-[#78350f] flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#b45309]" />
        <div className="leading-relaxed">
          <strong className="font-bold">
            {t(
              lang,
              'यो एपभित्रको प्रत्यक्ष एआई आवाज कल हो (सामान्य फोन कल होइन)।',
              'In-app live AI voice call — not a real telephone call.'
            )}
          </strong>{' '}
          {t(
            lang,
            'आवाज सिधै एआईसँग जोडिन्छ। आवश्यक परे "विशेषज्ञमा पठाउनुहोस्" थिचेर यो कुराकानी कृषि प्राविधिक (परामर्श क्यु) मा पठाउन सकिन्छ।',
            'Your voice connects live to AI. When needed, tap Forward to Expert to send this call transcript directly to the in-app agricultural professional queue.'
          )}
        </div>
      </div>

      {/* Simple 1-2-3 Visual Steps for Farmers */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            step: '१',
            stepEn: '1',
            icon: Sprout,
            title: t(lang, 'बाली छान्नुहोस्', 'Pick your crop'),
            sub: t(lang, 'तलको चित्रमा थिच्नुहोस्', 'Tap a crop picture below'),
            bg: 'bg-[#eef6f1] border-[#cde3d5] text-[#145234]',
          },
          {
            step: '२',
            stepEn: '2',
            icon: PhoneCall,
            title: t(lang, 'हरियो बटन थिची बोल्नुहोस्', 'Tap green & speak'),
            sub: t(lang, 'नेपाली वा अंग्रेजीमा सोध्नुहोस्', 'Speak naturally in Nepali or English'),
            bg: 'bg-[#e6f3ec] border-[#b7dac5] text-[#145234]',
          },
          {
            step: '३',
            stepEn: '3',
            icon: Forward,
            title: t(lang, 'चाहिए विशेषज्ञमा पठाउनुहोस्', 'Forward if needed'),
            sub: t(lang, 'एकै ट्यापमा डाक्टर/प्राविधिकलाई', 'One tap sends call to an expert'),
            bg: 'bg-[#ebf3f8] border-[#c8dce9] text-[#1d4e6f]',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.stepEn}
              className={`rounded-2xl border px-4 py-3 flex items-center gap-3 ${item.bg}`}
            >
              <div className="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center shrink-0 font-bold text-lg">
                {lang === 'ne' ? item.step : item.stepEn}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold flex items-center gap-1.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.title}</span>
                </div>
                <div className="text-xs opacity-85 truncate">{item.sub}</div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Big Visual 1-Tap Crop Picker */}
      <section className="space-y-2.5">
        <div className="text-xs font-bold text-[#4f5e53]">
          {t(lang, 'कुन बालीको बारेमा कुरा गर्ने?', 'Which crop are you calling about?')}
        </div>
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          <button
            type="button"
            disabled={inCall}
            onClick={() => setSelectedCropId('')}
            className={`shrink-0 min-h-[68px] px-4 py-2 rounded-2xl border-2 flex items-center gap-2.5 text-left transition-all disabled:opacity-60 ${
              selectedCropId === ''
                ? 'border-[#1b6b44] bg-[#e6f3ec] text-[#145234]'
                : 'border-[#e0e5dc] bg-white text-[#1d2820] hover:border-[#b7dac5]'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-[#f1f6f2] flex items-center justify-center">
              <Sprout className="w-5 h-5 text-[#1b6b44]" />
            </div>
            <div>
              <div className="text-sm font-bold leading-tight">{t(lang, 'सामान्य खेती', 'General')}</div>
              <div className="text-[11px] opacity-75">{t(lang, 'कुनै पनि प्रश्न', 'Any question')}</div>
            </div>
          </button>

          {activeCrops.map((crop) => {
            const active = selectedCropId === crop.id;
            const prog = computeCropProgress(crop);
            return (
              <button
                key={crop.id}
                type="button"
                disabled={inCall}
                onClick={() => setSelectedCropId(crop.id)}
                className={`shrink-0 min-h-[68px] px-3.5 py-2 rounded-2xl border-2 flex items-center gap-2.5 text-left transition-all disabled:opacity-60 ${
                  active
                    ? 'border-[#1b6b44] bg-[#e6f3ec] text-[#145234]'
                    : 'border-[#e0e5dc] bg-white text-[#1d2820] hover:border-[#b7dac5]'
                }`}
              >
                <CropIllustration cropType={crop.cropType} size={42} className="shrink-0" />
                <div className="pr-1">
                  <div className="text-sm font-bold leading-tight whitespace-nowrap">{crop.cropName}</div>
                  <div className="text-[11px] opacity-75 whitespace-nowrap">
                    {t(lang, `दिन ${prog.daysSincePlanting}`, `Day ${prog.daysSincePlanting}`)} · {crop.fieldName}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Call & Transcript Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Giant Farmer-Friendly Phone Call Panel */}
        <section className="lg:col-span-5 bg-[#163425] text-white rounded-3xl p-6 space-y-6 shadow-sm">
          <div className="text-center space-y-3 pt-1">
            <div className="text-xs font-medium text-[#b8d8c4]">
              {selectedCrop
                ? t(lang, `बाली: ${selectedCrop.cropName}`, `Crop: ${selectedCrop.cropName}`)
                : t(lang, 'कृषि प्रत्यक्ष आवाज सहायक', 'KRISHI Live Voice Helper')}
            </div>

            <div className="py-2">
              <VoiceWaveBars
                active={
                  callState === 'speaking' ||
                  callState === 'listening' ||
                  callState === 'processing' ||
                  live.aiSpeaking
                }
                color={live.aiSpeaking ? '#6ee7b7' : callState === 'listening' ? '#93c5fd' : '#b8d8c4'}
              />
            </div>

            <div className="text-xl font-bold flex items-center justify-center gap-2 leading-tight">
              {callState === 'connecting' && <Loader2 className="w-5 h-5 animate-spin" />}
              <span>{CALL_STATE_LABELS[callState][lang]}</span>
            </div>

            <div className="font-mono text-4xl font-bold tabular-nums tracking-wider text-[#e6f5ec]">
              {formatTimer(durationSec)}
            </div>
          </div>

          {/* Primary Call Controls */}
          <div className="space-y-3">
            {callState === 'idle' || callState === 'ended' || callState === 'error' ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={startLiveCall}
                  className="w-full min-h-[72px] px-5 rounded-3xl bg-[#27a363] hover:bg-[#208a53] active:scale-[0.98] text-white font-bold text-lg inline-flex items-center justify-center gap-3 transition-all shadow-md"
                >
                  <PhoneCall className="w-6 h-6" />
                  <span>{t(lang, 'बोलेर कुरा गर्नुहोस्', 'Call AI Helper')}</span>
                </button>
                <button
                  type="button"
                  onClick={simulateIncoming}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-[#224734] hover:bg-[#2b5841] text-[#d5ebdd] font-medium text-xs inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <PhoneIncoming className="w-4 h-4" />
                  <span>{t(lang, 'आगमन कल डेमो जाँच्नुहोस्', 'Test Incoming Call Demo')}</span>
                </button>
              </div>
            ) : callState === 'incoming' ? (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={startLiveCall}
                  className="min-h-[72px] rounded-3xl bg-[#27a363] hover:bg-[#208a53] text-white font-bold text-base inline-flex flex-col items-center justify-center gap-1"
                >
                  <PhoneCall className="w-6 h-6" />
                  <span>{t(lang, 'उठाउनुहोस्', 'Answer')}</span>
                </button>
                <button
                  type="button"
                  onClick={declineCall}
                  className="min-h-[72px] rounded-3xl bg-[#c81e1e] hover:bg-[#a81818] text-white font-bold text-base inline-flex flex-col items-center justify-center gap-1"
                >
                  <PhoneOff className="w-6 h-6" />
                  <span>{t(lang, 'काट्नुहोस्', 'Decline')}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => live.setMuted(!live.muted)}
                  disabled={!live.micActive}
                  className={`min-h-[76px] rounded-2xl text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-colors disabled:opacity-40 ${
                    live.muted ? 'bg-[#b45309] text-white' : 'bg-[#234a36] hover:bg-[#2c5c43] text-[#e6f5ec]'
                  }`}
                >
                  {live.muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                  <span>{live.muted ? t(lang, 'बन्द छ', 'Muted') : t(lang, 'माइक खुला', 'Mic On')}</span>
                </button>

                <button
                  type="button"
                  onClick={live.stopPlayback}
                  disabled={!live.aiSpeaking}
                  className="min-h-[76px] rounded-2xl bg-[#234a36] hover:bg-[#2c5c43] disabled:opacity-40 text-[#e6f5ec] text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-colors"
                >
                  {live.aiSpeaking ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
                  <span>{t(lang, 'रोक्नुहोस्', 'Stop AI')}</span>
                </button>

                <button
                  type="button"
                  onClick={endCall}
                  className="min-h-[76px] rounded-2xl bg-[#c81e1e] hover:bg-[#a81818] text-white text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-colors"
                >
                  <PhoneOff className="w-6 h-6" />
                  <span>{t(lang, 'कल काट्नुहोस्', 'End Call')}</span>
                </button>
              </div>
            )}

            {/* Dedicated Mandatory Forward to Professional Button */}
            <button
              type="button"
              onClick={() => {
                setForwardedOk(false);
                setShowForwardBox((prev) => !prev);
              }}
              className="w-full min-h-[58px] px-4 rounded-2xl bg-[#1d5a82] hover:bg-[#174868] active:scale-[0.99] text-white font-bold text-sm inline-flex items-center justify-center gap-2.5 transition-all"
            >
              <Forward className="w-5 h-5 shrink-0" />
              <span>{t(lang, 'कृषि विशेषज्ञमा कल पठाउनुहोस्', 'Forward Call to Professional')}</span>
            </button>
          </div>

          {/* Simple Mic Status Line */}
          <div className="pt-3 border-t border-[#27513c] text-xs text-[#b8d8c4] text-center">
            {micGranted === false
              ? t(lang, 'माइक अनुमति छैन — तल लेखेर सोध्न सक्नुहुन्छ।', 'Mic unavailable — type your question on the right.')
              : live.micActive
                ? live.muted
                  ? t(lang, 'तपाईंको माइक अहिले बन्द (Mute) छ।', 'Your microphone is muted.')
                  : t(lang, 'तपाईंको आवाज सुन्दैछ — ढुक्क भएर बोल्नुहोस्।', 'Microphone live — speak naturally.')
                : t(lang, 'बोल्नको लागि हरियो बटन थिच्नुहोस्।', 'Tap the green button to start talking.')}
          </div>
        </section>

        {/* Transcript, Escalation Box & Typed Fallback */}
        <section className="lg:col-span-7 bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-4 min-h-[450px] flex flex-col">
          {/* Confirmation after forwarding */}
          {forwardedOk && (
            <div className="rounded-2xl bg-[#e6f3ec] border border-[#b7dac5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#1b6b44] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-[#145234]">
                    {t(lang, 'कल विशेषज्ञको क्युमा पठाइयो!', 'Call forwarded to professionals!')}
                  </div>
                  <p className="text-xs text-[#1d2820] mt-0.5">
                    {t(
                      lang,
                      'तपाईंको कुराकानी र बाली विवरण विशेषज्ञ परामर्श पृष्ठमा सुरक्षित भयो।',
                      'Your full transcript and crop details are now in the Expert Consultation queue.'
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onNavigateExpert}
                className="shrink-0 min-h-[42px] px-4 rounded-xl bg-[#1b6b44] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <span>{t(lang, 'विशेषज्ञ पृष्ठ हेर्नुहोस्', 'View Queue')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Auto-detected Escalation Prompt */}
          {escalationSuggested && !forwardedOk && !showForwardBox && (
            <div className="rounded-2xl bg-[#fff7e6] border-2 border-[#f2c97d] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#78350f] leading-relaxed">
                <strong className="text-sm block mb-0.5">
                  {t(lang, 'यो विषयमा कृषि विशेषज्ञको सल्लाह राम्रो हुन्छ', 'Recommended: Forward to an expert')}
                </strong>
                {t(
                  lang,
                  'गम्भीर रोग, विषादी वा विशेषज्ञको आवश्यकता देखियो। एकै ट्यापमा यो कुराकानी पठाउनुहोस्।',
                  'This call mentions a topic where a qualified agricultural professional can help best.'
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowForwardBox(true)}
                className="shrink-0 min-h-[44px] px-4 rounded-xl bg-[#b45309] hover:bg-[#92400e] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Forward className="w-4 h-4" />
                <span>{t(lang, 'अहिले पठाउनुहोस्', 'Forward Now')}</span>
              </button>
            </div>
          )}

          {/* Expandable Forward Confirmation Drawer */}
          {showForwardBox && (
            <div className="rounded-2xl bg-[#ebf3f8] border-2 border-[#9ec2da] p-4 space-y-3">
              <div className="text-sm font-bold text-[#163c56]">
                {t(
                  lang,
                  'कृषि विशेषज्ञमा कुराकानी पठाउनुहोस् (इन-एप परामर्श क्यु)',
                  'Forward This Call to Agricultural Professionals'
                )}
              </div>
              <p className="text-xs text-[#1d2820] leading-relaxed">
                {t(
                  lang,
                  'यो कलको लिखित विवरण, समय र छानिएको बाली जानकारी विशेषज्ञ पोर्टलमा पठाइनेछ (वास्तविक टेलिफोन ट्रान्सफर होइन; डेमो विशेषज्ञ पोर्टलमा समीक्षा र जवाफ हेर्न सकिन्छ)।',
                  'This sends the call transcript, duration, and crop details to the in-app expert consultation queue (not a live carrier phone transfer; demo expert mode is labeled clearly inside the Expert Portal).'
                )}
              </p>
              <textarea
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder={t(
                  lang,
                  'थप केही भन्नु छ भने लेख्नुहोस् (वैकल्पिक)...',
                  'Add an optional short note for the expert...'
                )}
                className="w-full px-3 py-2 rounded-xl border border-[#b8d0df] bg-white text-sm"
              />
              {forwardError && <p className="text-xs text-[#b91c1c] font-medium">{forwardError}</p>}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleForwardCall}
                  disabled={forwarding}
                  className="min-h-[46px] px-5 rounded-xl bg-[#1d5a82] hover:bg-[#163c56] text-white text-sm font-bold inline-flex items-center gap-2 disabled:opacity-50"
                >
                  {forwarding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Forward className="w-4 h-4" />}
                  <span>{t(lang, 'पठाउनुहोस्', 'Send to Expert')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowForwardBox(false)}
                  className="min-h-[46px] px-4 rounded-xl bg-white border border-[#c8dce9] text-[#4f5e53] text-sm font-semibold"
                >
                  {t(lang, 'रद्द', 'Cancel')}
                </button>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="flex items-center justify-between pb-2.5 border-b border-[#eef1eb]">
            <h2 className="text-base font-bold text-[#1d2820]">
              {t(lang, 'कुराकानीको लिखित रूप', 'Live Conversation')}
            </h2>
            <span className="text-xs text-[#4f5e53]">
              {messages.length > 0
                ? t(lang, `${messages.length} सन्देश`, `${messages.length} turns`)
                : ''}
            </span>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto space-y-3 max-h-[340px] pr-1">
            {messages.length === 0 ? (
              <div className="py-8 text-center space-y-3 px-4">
                <div className="w-14 h-14 rounded-2xl bg-[#e6f3ec] text-[#1b6b44] flex items-center justify-center mx-auto">
                  <PhoneCall className="w-7 h-7" />
                </div>
                <p className="text-sm font-semibold text-[#1d2820]">
                  {t(
                    lang,
                    'देब्रेको हरियो बटन थिचेर सीधै नेपालीमा बोल्नुहोस्',
                    'Tap the green button to start talking'
                  )}
                </p>
                <p className="text-xs text-[#4f5e53] max-w-md mx-auto leading-relaxed">
                  {t(
                    lang,
                    'उदाहरण: "मेरो गोलभेडाको पात पहेँलो भयो, के गरौं?" वा "अर्को मल कहिले हाल्ने?" एआईले तुरुन्तै आवाजमै जवाफ दिन्छ।',
                    'Try asking: "My tomato leaves are turning yellow, what should I check?" or "When should I irrigate next?"'
                  )}
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-2xl px-4 py-3 text-sm ${
                    m.role === 'user'
                      ? 'bg-[#e6f3ec] text-[#145234] ml-6'
                      : 'bg-[#f6f8f4] border border-[#e0e5dc] text-[#1d2820] mr-6'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-bold">
                      {m.role === 'user' ? t(lang, 'तपाईं', 'You') : t(lang, 'कृषि एआई', 'KRISHI AI')}
                    </span>
                    {m.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => speakFallbackText(m.text, lang)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1b6b44] hover:underline"
                        aria-label={t(lang, 'सुन्नुहोस्', 'Read aloud')}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{t(lang, 'फेरि सुन्नुहोस्', 'Listen')}</span>
                      </button>
                    )}
                  </div>
                  <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
                </div>
              ))
            )}
            <div ref={scrollEndRef} />
          </div>

          {callError && (
            <p className="text-xs text-[#b91c1c] bg-[#fdeeee] border border-[#f5c7c7] rounded-xl px-3.5 py-2.5">
              {callError}
            </p>
          )}

          {/* Direct Text Message inside Live Call (Fallback) */}
          <form onSubmit={handleSendTextTurn} className="pt-3 border-t border-[#eef1eb] flex gap-2">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={
                live.connected
                  ? t(lang, 'बोल्न नसके यहाँ लेखेर पठाउनुहोस्...', 'Or type a message during the call...')
                  : t(lang, 'पहिले हरियो कल बटन थिच्नुहोस्', 'Start the call first')
              }
              disabled={!live.connected}
              maxLength={1000}
              className="flex-1 min-h-[48px] px-4 rounded-2xl border border-[#d6dbd2] text-sm disabled:bg-[#f2f4f0]"
            />
            <button
              type="submit"
              disabled={!live.connected || !textInput.trim()}
              className="min-w-[56px] min-h-[48px] px-4 rounded-2xl bg-[#1b6b44] hover:bg-[#145234] disabled:opacity-40 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{t(lang, 'पठाउनुहोस्', 'Send')}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
