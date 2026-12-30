import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Loader2, Mic, MicOff, Plus, Send, Square, Trash2, UserCheck, Volume2, VolumeX } from 'lucide-react';
import type {
  Conversation,
  CropRecord,
  EscalationDraft,
  FarmerProfile,
  FarmPlot,
  Language,
  Message,
} from '../types/smartKrishi';
import { getDistrictName } from '../data/nepalReference';
import { formatAreaUnit, formatCropStage, formatIrrigation, t } from '../data/translations';
import { streamAiChat } from '../services/api';
import { makeId } from '../services/storage';
import { useVoiceEngine } from '../hooks/useVoiceEngine';
import { StructuredAdviceCard } from '../components/StructuredAdviceCard';

interface AssistantProps {
  lang: Language;
  profile: FarmerProfile;
  farms: FarmPlot[];
  crops: CropRecord[];
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string | null) => void;
  onUpsertConversation: (conv: Conversation) => void;
  onDeleteConversation: (id: string) => void;
  onEscalate: (draft: EscalationDraft) => void;
}

const SUGGESTED_PROMPTS_NE = [
  'मेरो गोलभेडाको तल्ला पात पहेँलो भइरहेका छन्, के जाँच गर्नुपर्छ?',
  'धानको पातमा खैरा थोप्ला देखिएका छन्, सुरक्षित कदम के हो?',
  'मकैको गुभोमा प्वाल पार्ने कीरा रोकथाम कसरी सुरु गर्ने?',
];

const SUGGESTED_PROMPTS_EN = [
  'Lower leaves on my tomato plants are turning yellow. What should I check?',
  'I see brown spots on rice leaves. What are safe next steps?',
  'How do I inspect maize plants for fall armyworm safely?',
];

// Safe React renderer for streamed structured plain text (zero raw HTML)
function StreamedTextView({ text, streaming }: { text: string; streaming?: boolean }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-2 text-sm text-[#1f2a22] leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return null;
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-semibold text-[#145234] pt-1.5 text-sm">
              {trimmed.slice(4)}
            </h4>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="pl-4 relative text-[#2f3c33]">
              <span aria-hidden="true" className="absolute left-1 text-[#1b6b44]">
                •
              </span>
              {trimmed.slice(2)}
            </div>
          );
        }
        return (
          <p key={idx} className="text-[#2f3c33]">
            {trimmed}
          </p>
        );
      })}
      {streaming && (
        <span
          aria-label="Streaming"
          className="inline-block w-2 h-4 bg-[#1b6b44] align-middle animate-pulse ml-0.5"
        />
      )}
    </div>
  );
}

export const Assistant: React.FC<AssistantProps> = ({
  lang,
  profile,
  farms,
  crops,
  conversations,
  activeConversationId,
  onSelectConversation,
  onUpsertConversation,
  onDeleteConversation,
  onEscalate,
}) => {
  const [selectedFarmId, setSelectedFarmId] = useState<string>(farms[0]?.id ?? '');
  const [selectedCropId, setSelectedCropId] = useState<string>('');
  const [draftInput, setDraftInput] = useState('');
  const [pendingTranscript, setPendingTranscript] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [speakNotice, setSpeakNotice] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const voice = useVoiceEngine(lang);
  const endOfListRef = useRef<HTMLDivElement | null>(null);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const availableCrops = useMemo(
    () => (selectedFarmId ? crops.filter((c) => c.farmId === selectedFarmId) : crops),
    [crops, selectedFarmId]
  );

  useEffect(() => {
    if (activeConv?.farmId) setSelectedFarmId(activeConv.farmId);
    if (activeConv?.cropId) setSelectedCropId(activeConv.cropId);
  }, [activeConv?.id, activeConv?.farmId, activeConv?.cropId]);

  useEffect(() => {
    endOfListRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, activeConv?.messages[activeConv.messages.length - 1]?.text.length, sending]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const buildAiContext = () => {
    const farm = farms.find((f) => f.id === selectedFarmId);
    const crop = crops.find((c) => c.id === selectedCropId);
    return {
      farmerName: profile.name,
      district: getDistrictName(farm?.districtSlug ?? profile.districtSlug, 'en'),
      municipality: farm?.municipality || profile.municipality,
      farmName: farm?.name,
      areaSummary: farm ? `${farm.areaValue} ${formatAreaUnit(farm.areaUnit, 'en')}` : undefined,
      irrigation: farm ? formatIrrigation(farm.irrigationType, 'en') : profile.irrigationSummary || undefined,
      farmingType: farm?.farmingMethod || profile.farmingType,
      cropName: crop?.cropName,
      cropVariety: crop?.variety,
      cropStage: crop ? formatCropStage(crop.stage, 'en') : undefined,
      plantingDate: crop?.plantingDate,
    };
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setSending(false);
  };

  const handleSend = async (rawText: string, fromVoice = false) => {
    const text = rawText.trim();
    if (!text || sending) return;

    setErrorMsg(null);
    setPendingTranscript(null);
    setDraftInput('');
    setSending(true);

    const now = new Date().toISOString();
    const crop = crops.find((c) => c.id === selectedCropId);
    const farm = farms.find((f) => f.id === selectedFarmId);

    const userMsg: Message = {
      id: makeId('msg'),
      role: 'user',
      channel: 'web_chat',
      text,
      isTranscript: fromVoice,
      createdAt: now,
    };

    const assistantMsgId = makeId('msg');
    const streamingAssistantMsg: Message = {
      id: assistantMsgId,
      role: 'assistant',
      channel: 'web_chat',
      text: '',
      sources: [],
      streaming: true,
      createdAt: now,
    };

    const existingConv = activeConv;
    const convId = existingConv?.id ?? makeId('conv');
    const priorMessages = existingConv?.messages ?? [];

    let streamedText = '';
    let matchedSources: string[] = [];

    const baseConv: Conversation = existingConv
      ? {
          ...existingConv,
          farmId: farm?.id ?? existingConv.farmId,
          cropId: crop?.id ?? existingConv.cropId,
          cropLabel: crop?.cropName ?? existingConv.cropLabel,
          messages: [...priorMessages, userMsg, streamingAssistantMsg],
          updatedAt: now,
        }
      : {
          id: convId,
          title: text.slice(0, 48) + (text.length > 48 ? '…' : ''),
          channel: 'web_chat',
          farmId: farm?.id,
          cropId: crop?.id,
          cropLabel: crop?.cropName,
          messages: [...priorMessages, userMsg, streamingAssistantMsg],
          createdAt: now,
          updatedAt: now,
        };

    onUpsertConversation(baseConv);
    onSelectConversation(convId);

    const historyForApi = priorMessages.slice(-6).map((m) => ({
      role: m.role,
      text: m.advice ? `${m.advice.whatIUnderstood} ${m.advice.safeNextSteps.join(' ')}` : m.text,
    }));

    const controller = new AbortController();
    abortRef.current = controller;

    const pushUpdate = (isStreaming: boolean) => {
      const updatedMsg: Message = {
        ...streamingAssistantMsg,
        text: streamedText,
        sources: matchedSources,
        streaming: isStreaming,
      };
      onUpsertConversation({
        ...baseConv,
        messages: [...priorMessages, userMsg, updatedMsg],
        updatedAt: new Date().toISOString(),
      });
    };

    await streamAiChat(
      {
        message: text,
        language: lang,
        context: buildAiContext(),
        history: historyForApi,
      },
      {
        onMeta: (sources) => {
          matchedSources = sources.map((s) => s.sourceName);
          pushUpdate(true);
        },
        onDelta: (chunk) => {
          streamedText += chunk;
          pushUpdate(true);
        },
        onDone: () => {
          pushUpdate(false);
          setSending(false);
          abortRef.current = null;
        },
        onError: (err) => {
          setErrorMsg(err);
          if (!streamedText) {
            onUpsertConversation({
              ...baseConv,
              messages: [...priorMessages, userMsg],
              updatedAt: new Date().toISOString(),
            });
          } else {
            pushUpdate(false);
          }
          setSending(false);
          abortRef.current = null;
        },
      },
      controller.signal
    );
  };

  const handleMicClick = async () => {
    setSpeakNotice(null);
    if (voice.isListening) {
      voice.stopListening();
      return;
    }
    await voice.startListening((transcript) => {
      setPendingTranscript(transcript);
    });
  };

  const handleSpeakMessage = (msg: Message) => {
    if (speakingMsgId === msg.id && voice.isSpeaking) {
      voice.stopSpeaking();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakNotice(null);
    const textToSpeak = msg.advice?.spokenSummary || msg.text.replace(/###\s*/g, '');
    const result = voice.speakText(textToSpeak, lang, () => setSpeakingMsgId(null));
    if (!result.spoke && result.reason) {
      setSpeakNotice(result.reason);
      setSpeakingMsgId(null);
    } else {
      setSpeakingMsgId(msg.id);
    }
  };

  const handleEscalateFromMessage = (msg: Message) => {
    const cropName =
      activeConv?.cropLabel ||
      crops.find((c) => c.id === selectedCropId)?.cropName ||
      t(lang, 'अन्य बाली', 'General crop');
    const transcriptExcerpt = (activeConv?.messages ?? [])
      .slice(-4)
      .map((m) => `${m.role === 'user' ? 'Farmer' : 'AI'}: ${m.text}`)
      .join('\n');

    onEscalate({
      cropName,
      title: activeConv?.title || msg.advice?.whatIUnderstood.slice(0, 60) || '',
      description: msg.advice?.whatIUnderstood || msg.text.slice(0, 400),
      symptoms: activeConv?.messages.filter((m) => m.role === 'user').slice(-1)[0]?.text || '',
      preliminaryAiSummary: msg.advice
        ? `${msg.advice.possibleCauses.join('; ')} (${msg.advice.uncertaintyNote})`
        : msg.text.slice(0, 350),
      sharedTranscript: transcriptExcerpt,
    });
  };

  const suggested = lang === 'ne' ? SUGGESTED_PROMPTS_NE : SUGGESTED_PROMPTS_EN;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Shared Conversation History Sidebar */}
      <aside className="lg:col-span-4 bg-white border border-[#e2e5df] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#e2e5df] flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#1f2a22]">
            {t(lang, 'संवाद इतिहास (पाठ + भ्वाइस)', 'History (Chat + Voice)')}
          </h2>
          <button
            type="button"
            onClick={() => {
              handleStopStream();
              onSelectConversation(null);
              setErrorMsg(null);
              setPendingTranscript(null);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#e6f2ec] text-[#145234] text-xs font-semibold hover:bg-[#d5eadf] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t(lang, 'नयाँ', 'New')}</span>
          </button>
        </div>

        <div className="max-h-[300px] lg:max-h-[560px] overflow-y-auto divide-y divide-[#eef0eb]">
          {conversations.length === 0 ? (
            <p className="p-4 text-xs text-[#526055]">
              {t(lang, 'कुनै पुरानो संवाद छैन।', 'No saved conversations yet.')}
            </p>
          ) : (
            conversations.map((conv) => {
              const active = conv.id === activeConversationId;
              return (
                <div
                  key={conv.id}
                  className={`flex items-start justify-between gap-2 p-3.5 transition-colors ${
                    active ? 'bg-[#edf2ec]' : 'hover:bg-[#f8faf7]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectConversation(conv.id)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="text-sm font-medium text-[#1f2a22] truncate">{conv.title}</div>
                    <div className="text-[11px] text-[#526055] mt-0.5">
                      {conv.channel === 'voice_helpline'
                        ? t(lang, 'लाइभ भ्वाइस ट्रान्सक्रिप्ट', 'Live Voice Transcript')
                        : t(lang, 'वेब च्याट', 'Web Chat')}
                      {conv.cropLabel ? ` · ${conv.cropLabel}` : ''} ·{' '}
                      <span className="tabular-nums">{conv.messages.length}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteConversation(conv.id)}
                    aria-label={t(lang, 'संवाद हटाउनुहोस्', 'Delete conversation')}
                    className="p-1.5 text-[#758278] hover:text-[#b91c1c] rounded-md shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Active Real-Time Streaming Chat Panel */}
      <section className="lg:col-span-8 bg-white border border-[#e2e5df] rounded-xl flex flex-col min-h-[540px] max-h-[calc(100vh-140px)]">
        {/* Context Selectors */}
        <div className="p-4 border-b border-[#e2e5df] bg-[#fafbf9] rounded-t-xl grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[#526055] mb-1">
              {t(lang, 'सम्बन्धित खेत / बारी', 'Farm Plot Context')}
            </label>
            <select
              value={selectedFarmId}
              onChange={(e) => {
                setSelectedFarmId(e.target.value);
                setSelectedCropId('');
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#d6dbd2] bg-white text-xs"
            >
              <option value="">{t(lang, 'सामान्य प्रश्न (खेत छानिएको छैन)', 'General (no plot selected)')}</option>
              {farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.areaValue} {formatAreaUnit(f.areaUnit, lang)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#526055] mb-1">
              {t(lang, 'सम्बन्धित बाली', 'Crop Context')}
            </label>
            <select
              value={selectedCropId}
              onChange={(e) => setSelectedCropId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#d6dbd2] bg-white text-xs"
            >
              <option value="">{t(lang, 'कुनै खास बाली छानिएको छैन', 'No specific crop selected')}</option>
              {availableCrops.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.cropName} {c.variety ? `(${c.variety})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-5 space-y-4">
          {!activeConv || activeConv.messages.length === 0 ? (
            <div className="py-8 space-y-5">
              <div className="max-w-lg space-y-1.5">
                <h3 className="text-base font-semibold text-[#1f2a22]">
                  {t(lang, 'प्रत्यक्ष एआई कृषि सहायकसँग सोध्नुहोस्', 'Ask the real-time AI assistant')}
                </h3>
                <p className="text-xs text-[#526055] leading-relaxed">
                  {t(
                    lang,
                    'जवाफ सिधै शब्द-शब्द गर्दै प्रत्यक्ष (streaming) आउँछ। यसले सम्भावित कारण, अर्को जाँच र सुरक्षित कदमहरू बताउँछ — कडा विषादीको मात्रा सिफारिस गर्दैन।',
                    'Responses stream live word-by-word from Gemini with cautious agronomic guidance and curated Nepal reference sources.'
                  )}
                </p>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#526055]">
                  {t(lang, 'उदाहरण प्रश्नहरू:', 'Try asking:')}
                </div>
                <div className="flex flex-col gap-2">
                  {suggested.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="text-left px-3.5 py-2.5 rounded-lg border border-[#e2e5df] hover:border-[#1b6b44] hover:bg-[#f4f8f5] text-sm text-[#1f2a22] transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            activeConv.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'user' ? (
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#1b6b44] text-white px-4 py-3 text-sm space-y-1">
                    <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    <div className="text-[10px] text-[#d6ede0]">
                      {msg.channel === 'voice_helpline' || msg.isTranscript
                        ? t(lang, 'आवाज ट्रान्सक्रिप्ट', 'Voice transcript')
                        : t(lang, 'तपाईं', 'You')}
                    </div>
                  </div>
                ) : (
                  <div className="max-w-[95%] w-full rounded-2xl rounded-tl-sm bg-[#f7f8f5] border border-[#e2e5df] p-4 space-y-3">
                    {msg.advice ? (
                      <StructuredAdviceCard
                        advice={msg.advice}
                        lang={lang}
                        onSpeak={() => handleSpeakMessage(msg)}
                        isSpeaking={speakingMsgId === msg.id && voice.isSpeaking}
                        speakNotice={speakingMsgId === msg.id ? speakNotice : null}
                        onEscalate={() => handleEscalateFromMessage(msg)}
                      />
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#e2e5df]">
                          <div className="text-xs font-semibold text-[#1b6b44]">
                            {t(lang, 'एआई प्रत्यक्ष मार्गदर्शन', 'Live AI Guidance')}
                          </div>
                          {!msg.streaming && msg.text && (
                            <button
                              type="button"
                              onClick={() => handleSpeakMessage(msg)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1b6b44] hover:text-[#145234] px-2.5 py-1 rounded-md hover:bg-[#e6f2ec]"
                            >
                              {speakingMsgId === msg.id && voice.isSpeaking ? (
                                <VolumeX className="w-3.5 h-3.5" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {speakingMsgId === msg.id && voice.isSpeaking
                                  ? t(lang, 'रोक्नुहोस्', 'Stop')
                                  : t(lang, 'सुन्नुहोस्', 'Listen')}
                              </span>
                            </button>
                          )}
                        </div>

                        {speakingMsgId === msg.id && speakNotice && (
                          <p className="text-xs text-[#b45309] bg-[#fef6e7] rounded-lg px-3 py-2 border border-[#f5dfa8]">
                            {speakNotice}
                          </p>
                        )}

                        {msg.text ? (
                          <StreamedTextView text={msg.text} streaming={msg.streaming} />
                        ) : (
                          <div className="flex items-center gap-2 text-xs text-[#526055]">
                            <Loader2 className="w-4 h-4 animate-spin text-[#1b6b44]" />
                            <span>{t(lang, 'एआई जवाफ लेख्दैछ...', 'Streaming response...')}</span>
                          </div>
                        )}

                        {msg.sources && msg.sources.length > 0 && (
                          <div className="pt-2 border-t border-[#e2e5df] flex items-start gap-2 text-xs text-[#526055]">
                            <BookOpen className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#1b6b44]" />
                            <div>
                              <span className="font-medium text-[#1f2a22]">
                                {t(lang, 'स्रोत:', 'Source:')}{' '}
                              </span>
                              {msg.sources.join(' · ')}
                            </div>
                          </div>
                        )}

                        {!msg.streaming && msg.text && (
                          <div className="pt-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleEscalateFromMessage(msg)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#ebf3f8] text-[#1d4e6f] hover:bg-[#dae9f2] transition-colors"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>{t(lang, 'विशेषज्ञ समीक्षा अनुरोध गर्नुहोस्', 'Request Expert Review')}</span>
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            ))
          )}

          {errorMsg && (
            <div className="rounded-lg bg-[#fdeeee] border border-[#f5c7c7] px-3.5 py-2.5 text-xs text-[#b91c1c]">
              {errorMsg}
            </div>
          )}

          <div ref={endOfListRef} />
        </div>

        {/* Editable Transcript Confirmation Box */}
        {pendingTranscript !== null && (
          <div className="mx-4 mb-2 rounded-lg border border-[#1b6b44] bg-[#e6f2ec]/60 p-3 space-y-2">
            <div className="text-xs font-medium text-[#145234]">
              {t(lang, 'पहिचान गरिएको आवाज (पठाउनुअघि सच्याउन सकिन्छ):', 'Captured transcript (edit before sending):')}
            </div>
            <textarea
              value={pendingTranscript}
              onChange={(e) => setPendingTranscript(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-md border border-[#b7d4c4] bg-white text-sm"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingTranscript(null)}
                className="px-3 py-1.5 rounded-md text-xs font-medium text-[#526055] hover:bg-white"
              >
                {t(lang, 'रद्द', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={() => handleSend(pendingTranscript, true)}
                className="px-3 py-1.5 rounded-md text-xs font-semibold bg-[#1b6b44] text-white hover:bg-[#145234]"
              >
                {t(lang, 'पुष्टि गरी पठाउनुहोस्', 'Confirm & Send')}
              </button>
            </div>
          </div>
        )}

        {/* Voice Feedback Notices */}
        {(voice.voiceError || voice.interimTranscript) && (
          <div className="mx-4 mb-2 text-xs text-[#526055]">
            {voice.interimTranscript && (
              <p className="text-[#1b6b44]">
                {t(lang, 'सुन्दै:', 'Listening:')} “{voice.interimTranscript}”
              </p>
            )}
            {voice.voiceError && <p className="text-[#b45309]">{voice.voiceError}</p>}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(draftInput, false);
          }}
          className="p-3.5 border-t border-[#e2e5df] flex items-end gap-2"
        >
          <button
            type="button"
            onClick={handleMicClick}
            title={t(lang, 'आवाजमा सोध्नुहोस्', 'Speak question')}
            aria-label={voice.isListening ? t(lang, 'सुन्न रोक्नुहोस्', 'Stop listening') : t(lang, 'बोलेर सोध्नुहोस्', 'Speak question')}
            className={`min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center transition-colors shrink-0 ${
              voice.isListening
                ? 'bg-[#b91c1c] text-white'
                : 'bg-[#edf2ec] text-[#1f2a22] hover:bg-[#dde6db]'
            }`}
          >
            {voice.isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <textarea
            value={draftInput}
            onChange={(e) => setDraftInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend(draftInput, false);
              }
            }}
            rows={1}
            maxLength={2000}
            placeholder={t(
              lang,
              'नेपाली वा अंग्रेजीमा प्रश्न लेख्नुहोस्...',
              'Ask a crop or farming question...'
            )}
            className="flex-1 min-h-[44px] max-h-32 px-3.5 py-2.5 rounded-lg border border-[#d6dbd2] bg-white text-sm resize-none"
          />

          {sending ? (
            <button
              type="button"
              onClick={handleStopStream}
              className="min-w-[44px] min-h-[44px] px-4 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white inline-flex items-center justify-center gap-1.5 text-sm font-semibold shrink-0"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span className="hidden sm:inline">{t(lang, 'रोक्नुहोस्', 'Stop')}</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draftInput.trim()}
              className="min-w-[44px] min-h-[44px] px-4 rounded-lg bg-[#1b6b44] hover:bg-[#145234] disabled:opacity-45 text-white inline-flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{t(lang, 'पठाउनुहोस्', 'Send')}</span>
            </button>
          )}
        </form>
      </section>
    </div>
  );
};
