import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  PhoneCall,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  AiRecommendationRecord,
  CropActivityRecord,
  CropObservationRecord,
  CropRecordV2,
  FertilizerRecord,
  Language,
  UserProfile,
} from '../types/krishi';
import { computeCropProgress } from '../data/cropProfiles';
import {
  formatPriority,
  formatUncertaintyLabel,
  t,
} from '../data/krishiTranslations';
import { getDistrictName } from '../data/nepalReference';
import {
  fetchLiveWeather,
  requestCropHealthAnalysis,
  requestCropRecommendation,
} from '../services/api';
import type { WeatherPayload } from '../types/smartKrishi';

interface KrishiAdvisorProps {
  lang: Language;
  profile: UserProfile;
  crops: CropRecordV2[];
  activities: CropActivityRecord[];
  fertilizers: FertilizerRecord[];
  observations: CropObservationRecord[];
  recommendations: AiRecommendationRecord[];
  initialCropId?: string | null;
  onSaveRecommendation: (
    payload: Omit<AiRecommendationRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateRecStatus: (id: string, status: AiRecommendationRecord['status']) => Promise<void>;
  onSaveObservation: (
    payload: Omit<CropObservationRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onEscalateToExpert: (draft: {
    cropId: string;
    cropName: string;
    title: string;
    symptoms: string;
    preliminaryAiSummary?: string;
  }) => void;
  onOpenVoice?: () => void;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 4 * 1024 * 1024;

export const KrishiAdvisor: React.FC<KrishiAdvisorProps> = ({
  lang,
  profile,
  crops,
  activities,
  fertilizers,
  observations,
  recommendations,
  initialCropId,
  onSaveRecommendation,
  onUpdateRecStatus,
  onSaveObservation,
  onEscalateToExpert,
  onOpenVoice,
}) => {
  const [mode, setMode] = useState<'advisor' | 'health'>('advisor');
  const [selectedCropId, setSelectedCropId] = useState<string>(
    initialCropId ?? crops[0]?.id ?? ''
  );
  const [question, setQuestion] = useState('');
  const [weather, setWeather] = useState<WeatherPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestRec, setLatestRec] = useState<{
    recommendedAction: string;
    reason: string;
    timing: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    cropStage: string;
    supportingInfo: string;
    uncertaintyLevel: 'low' | 'moderate' | 'high';
    uncertaintyNote: string;
    missingInfoQuestions: string[];
    precautions: string[];
    recommendExpert: boolean;
    category: 'general' | 'fertilizer' | 'irrigation' | 'weather' | 'health' | 'harvest';
  } | null>(null);

  // Crop health photo state
  const [symptoms, setSymptoms] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState('');
  const [obsBusy, setObsBusy] = useState(false);
  const [obsResult, setObsResult] = useState<{
    possibleIdentification: string;
    visualSymptoms: string[];
    severityEstimate: 'low' | 'moderate' | 'high' | 'unknown';
    suggestedNextSteps: string[];
    expertRecommended: boolean;
    uncertaintyNote: string;
  } | null>(null);

  const activeCrop = crops.find((c) => c.id === selectedCropId) ?? crops[0] ?? null;

  useEffect(() => {
    const slug = activeCrop?.districtSlug || profile.districtSlug;
    let mounted = true;
    fetchLiveWeather(slug)
      .then((w) => {
        if (mounted) setWeather(w);
      })
      .catch(() => {
        if (mounted) setWeather(null);
      });
    return () => {
      mounted = false;
    };
  }, [activeCrop?.districtSlug, profile.districtSlug]);

  const handleAsk = async (preset?: string) => {
    if (!activeCrop) return;
    const qText = (preset ?? question).trim();
    setError(null);
    setBusy(true);
    setLatestRec(null);

    const prog = computeCropProgress(activeCrop);
    const cropFerts = fertilizers.filter((f) => f.cropId === activeCrop.id);
    const cropActs = activities.filter((a) => a.cropId === activeCrop.id);
    const cropObs = observations.filter((o) => o.cropId === activeCrop.id);

    try {
      const res = await requestCropRecommendation({
        language: lang,
        question: qText,
        crop: {
          cropName: activeCrop.cropName,
          variety: activeCrop.variety,
          plantingDate: activeCrop.plantingDate,
          daysSincePlanting: prog.daysSincePlanting,
          stageLabel: lang === 'ne' ? prog.activeStage.nameNe : prog.activeStage.nameEn,
          stageConfirmed: activeCrop.stageConfirmed,
          estimatedHarvestDate: prog.estimatedHarvestDate,
          daysRemaining: prog.daysRemaining,
          healthStatus: activeCrop.healthStatus,
          fieldName: activeCrop.fieldName,
          areaValue: activeCrop.areaValue,
          areaUnit: activeCrop.areaUnit,
          district: getDistrictName(activeCrop.districtSlug || profile.districtSlug, 'en'),
          soilType: activeCrop.soilType,
          irrigationMethod: activeCrop.irrigationMethod,
        },
        fertilizers: cropFerts.map((f) => ({
          applicationDate: f.applicationDate,
          fertilizerName: f.fertilizerName,
          quantityValue: f.quantityValue,
          quantityUnit: f.quantityUnit,
          method: f.method,
        })),
        activities: cropActs.slice(0, 12).map((a) => ({
          activityDate: a.activityDate,
          activityType: a.activityType,
          title: a.title,
          notes: a.notes,
        })),
        observations: cropObs.slice(0, 6).map((o) => ({
          observedAt: o.observedAt,
          symptomNotes: o.symptomNotes,
          possibleIdentification: o.possibleIdentification,
          severityEstimate: o.severityEstimate,
        })),
        weather: weather?.current
          ? {
              tempC: weather.current.temperature_2m,
              humidityPct: weather.current.relative_humidity_2m,
              rainChancePct: weather.daily?.precipitation_probability_max?.[0],
              windKmh: weather.current.wind_speed_10m,
              rainMm: weather.daily?.precipitation_sum?.[0],
            }
          : null,
      });

      setLatestRec(res.recommendation);
      await onSaveRecommendation({
        cropId: activeCrop.id,
        category: res.recommendation.category,
        recommendedAction: res.recommendation.recommendedAction,
        reason: res.recommendation.reason,
        timing: res.recommendation.timing,
        priority: res.recommendation.priority,
        cropStage: res.recommendation.cropStage,
        supportingInfo: res.recommendation.supportingInfo,
        uncertaintyLevel: res.recommendation.uncertaintyLevel,
        status: 'pending',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI advisor.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = (file: File | undefined) => {
    setError(null);
    setObsResult(null);
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
      setError(t(lang, 'JPEG, PNG वा WebP फोटो मात्र छान्नुहोस्।', 'Please select a JPEG, PNG, or WebP photo.'));
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(t(lang, 'फोटोको साइज 4 MB वा कम हुनुपर्छ।', 'Image size must be 4 MB or smaller.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setMimeType(file.type.toLowerCase());
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCrop || !imageDataUrl) return;
    setObsBusy(true);
    setError(null);
    setObsResult(null);

    const prog = computeCropProgress(activeCrop);
    try {
      const res = await requestCropHealthAnalysis({
        cropName: activeCrop.cropName,
        symptoms: symptoms.trim(),
        onset: '',
        imageBase64: imageDataUrl,
        mimeType,
        language: lang,
        context: {
          district: getDistrictName(activeCrop.districtSlug || profile.districtSlug, 'en'),
          cropName: activeCrop.cropName,
          cropVariety: activeCrop.variety,
          cropStage: prog.activeStage.nameEn,
          plantingDate: activeCrop.plantingDate,
        },
      });
      const sev: 'low' | 'moderate' | 'high' | 'unknown' =
        res.advice.uncertaintyLevel === 'high'
          ? 'unknown'
          : res.advice.recommendExpert
            ? 'high'
            : 'moderate';

      const parsed = {
        possibleIdentification: res.advice.possibleCauses.join(' · ') || res.advice.whatIUnderstood,
        visualSymptoms: res.advice.whatToCheckNext,
        severityEstimate: sev,
        suggestedNextSteps: res.advice.safeNextSteps,
        expertRecommended: res.advice.recommendExpert,
        uncertaintyNote: res.advice.uncertaintyNote,
      };
      setObsResult(parsed);

      await onSaveObservation({
        cropId: activeCrop.id,
        cropName: activeCrop.cropName,
        symptomNotes: symptoms.trim() || undefined,
        possibleIdentification: parsed.possibleIdentification,
        visualSymptoms: parsed.visualSymptoms,
        severityEstimate: parsed.severityEstimate,
        suggestedNextSteps: parsed.suggestedNextSteps,
        expertRecommended: parsed.expertRecommended,
        uncertaintyNote: parsed.uncertaintyNote,
        observedAt: new Date().toISOString().slice(0, 10),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze crop photo.');
    } finally {
      setObsBusy(false);
    }
  };

  if (crops.length === 0) {
    return (
      <div className="bg-white border border-[#e0e5dc] rounded-3xl p-10 text-center space-y-2">
        <Sparkles className="w-9 h-9 text-[#1b6b44] mx-auto" />
        <h2 className="text-base font-bold text-[#1d2820]">
          {t(lang, 'पहिले बाली दर्ता गर्नुहोस्', 'Register a crop first')}
        </h2>
        <p className="text-xs text-[#4f5e53]">
          {t(
            lang,
            'एआई सल्लाहकारले तपाईंको वास्तविक बाली इतिहास, मल प्रयोग र प्रत्यक्ष मौसम हेरेर सल्लाह दिन्छ।',
            'The AI Advisor grounds every recommendation in your registered crop record, logged history, and live weather.'
          )}
        </p>
      </div>
    );
  }

  const quickPrompts =
    lang === 'ne'
      ? [
          'यो बालीका लागि आज के गर्नुपर्छ?',
          'अर्को मल कहिले प्रयोग गर्ने?',
          'सिँचाइ अहिले आवश्यक छ?',
          'आगामी मौसमले कस्तो जोखिम ल्याउँछ?',
          'भित्राउन कति दिन बाँकी छ?',
        ]
      : [
          'What should I do with this crop today?',
          'When should I apply fertilizer next?',
          'Is irrigation required right now?',
          'What risks might upcoming weather cause?',
          'How many days remain until harvest?',
        ];

  const cropRecs = activeCrop ? recommendations.filter((r) => r.cropId === activeCrop.id) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-[#e8ede6] p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setMode('advisor')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
              mode === 'advisor' ? 'bg-white text-[#1d2820] shadow-sm' : 'text-[#4f5e53]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t(lang, 'एआई सल्लाहकार', 'AI Advisor')}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('health')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
              mode === 'health' ? 'bg-white text-[#1d2820] shadow-sm' : 'text-[#4f5e53]'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{t(lang, 'फोटोबाट स्वास्थ्य जाँच', 'Crop Health Photo')}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenVoice && (
            <button
              type="button"
              onClick={onOpenVoice}
              className="min-h-[42px] px-4 rounded-xl bg-[#1b6b44] hover:bg-[#145234] text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-colors"
            >
              <PhoneCall className="w-4 h-4" />
              <span>{t(lang, 'बोलेर सोध्नुहोस्', 'Talk Live (Voice)')}</span>
            </button>
          )}
          <select
            value={activeCrop?.id ?? ''}
            onChange={(e) => setSelectedCropId(e.target.value)}
            className="min-h-[42px] px-3.5 rounded-xl border border-[#dce3d8] bg-white text-sm font-semibold"
          >
            {crops.map((c) => (
              <option key={c.id} value={c.id}>
                {c.cropName} — {c.fieldName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Live Context Pill */}
      {activeCrop && (
        <div className="rounded-2xl bg-[#f4f8f5] border border-[#dce7dd] px-4 py-3 text-xs text-[#1d2820] flex flex-wrap gap-x-4 gap-y-1">
          <span>
            <strong>{activeCrop.cropName}</strong> ({activeCrop.fieldName})
          </span>
          <span>
            {t(lang, 'मल रेकर्ड:', 'Fertilizers:')}{' '}
            <strong>{fertilizers.filter((f) => f.cropId === activeCrop.id).length}</strong>
          </span>
          <span>
            {t(lang, 'गतिविधि:', 'Activities:')}{' '}
            <strong>{activities.filter((a) => a.cropId === activeCrop.id).length}</strong>
          </span>
          <span>
            {t(lang, 'मौसम:', 'Live weather:')}{' '}
            <strong>
              {weather?.current?.temperature_2m !== undefined
                ? `${Math.round(weather.current.temperature_2m)}°C · ${weather.current.relative_humidity_2m ?? '--'}%`
                : t(lang, 'उपलब्ध छैन', 'Loading/unavailable')}
            </strong>
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-[#fdeeee] border border-[#f5c7c7] px-4 py-3 text-xs text-[#b91c1c]">
          {error}
        </div>
      )}

      {mode === 'advisor' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-bold text-[#1d2820]">
              {t(lang, 'तपाईंको बालीबारे सोध्नुहोस्', 'Ask About This Crop')}
            </h2>
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => handleAsk(qp)}
                  disabled={busy}
                  className="px-3 py-1.5 rounded-xl border border-[#dce3d8] bg-[#f7faf6] hover:bg-[#e6f3ec] text-xs font-medium text-[#1d2820] text-left transition-colors"
                >
                  {qp}
                </button>
              ))}
            </div>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={3}
              maxLength={1500}
              placeholder={t(
                lang,
                'जस्तै: मेरो पात पहेँलो हुँदैछ, अब के गर्नुपर्छ?',
                'e.g. Some lower leaves are turning yellow after rain. What should I check?'
              )}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#dce3d8] text-sm"
            />
            <button
              type="button"
              onClick={() => handleAsk()}
              disabled={busy}
              className="w-full min-h-[48px] rounded-2xl bg-[#1b6b44] hover:bg-[#145234] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t(lang, 'बाली इतिहास विश्लेषण हुँदै...', 'Analyzing crop history...')}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{t(lang, 'सन्दर्भित सिफारिस पाउनुहोस्', 'Get Recommendation')}</span>
                </>
              )}
            </button>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {latestRec && (
              <div className="bg-white border border-[#b7dac5] rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-[#1b6b44]">{latestRec.cropStage}</span>
                  <div className="flex gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#fef6e7] text-[#b45309]">
                      {t(lang, 'प्राथमिकता:', 'Priority:')} {formatPriority(latestRec.priority, lang)}
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#eef2f0] text-[#4f5e53]">
                      {formatUncertaintyLabel(latestRec.uncertaintyLevel, lang)}
                    </span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#4f5e53]">
                    {t(lang, 'सिफारिस गरिएको कदम', 'Recommended Action')}
                  </div>
                  <p className="text-base font-bold text-[#1d2820]">{latestRec.recommendedAction}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-[#f6f8f4] p-3">
                    <div className="font-bold text-[#1d2820] mb-1">{t(lang, 'कारण', 'Reason')}</div>
                    <p className="text-[#4f5e53] leading-relaxed">{latestRec.reason}</p>
                  </div>
                  <div className="rounded-xl bg-[#f6f8f4] p-3">
                    <div className="font-bold text-[#1d2820] mb-1">{t(lang, 'उचित समय', 'Timing')}</div>
                    <p className="text-[#4f5e53] leading-relaxed">{latestRec.timing}</p>
                  </div>
                </div>
                <div className="text-xs text-[#4f5e53]">
                  <strong>{t(lang, 'आधार विवरण:', 'Supporting Info:')}</strong> {latestRec.supportingInfo}
                </div>
                {latestRec.missingInfoQuestions.length > 0 && (
                  <div className="rounded-xl bg-[#fef6e7] border border-[#f5dfa8] p-3 text-xs text-[#78350f]">
                    <div className="font-bold mb-1">{t(lang, 'थप स्पष्ट जानकारी चाहिन्छ:', 'Missing info to verify:')}</div>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {latestRec.missingInfoQuestions.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {latestRec.recommendExpert && activeCrop && (
                  <button
                    type="button"
                    onClick={() =>
                      onEscalateToExpert({
                        cropId: activeCrop.id,
                        cropName: activeCrop.cropName,
                        title: `${activeCrop.cropName} — ${latestRec.category}`,
                        symptoms: latestRec.recommendedAction,
                        preliminaryAiSummary: latestRec.reason,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-[#1d4e6f] text-white text-xs font-semibold hover:bg-[#163c56]"
                  >
                    {t(lang, 'कृषि विशेषज्ञसँग परामर्श गर्नुहोस्', 'Consult an Agricultural Expert')}
                  </button>
                )}
              </div>
            )}

            {/* Saved Recommendations History */}
            <div className="bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#1d2820]">
                {t(lang, 'सुरक्षित सिफारिसहरू', 'Saved Recommendations')} ({cropRecs.length})
              </h3>
              {cropRecs.length === 0 ? (
                <p className="text-xs text-[#4f5e53]">
                  {t(lang, 'कुनै सिफारिस सुरक्षित गरिएको छैन।', 'Generate your first recommendation on the left.')}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {cropRecs.slice(0, 6).map((rec) => (
                    <div key={rec.id} className="rounded-2xl bg-[#f6f8f4] border border-[#e8ece4] p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-[#1d2820]">{rec.recommendedAction}</div>
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-white border border-[#dce3d8] shrink-0">
                          {rec.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(['accepted', 'postponed', 'dismissed'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => onUpdateRecStatus(rec.id, st)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border ${
                              rec.status === st
                                ? 'bg-[#1b6b44] text-white border-[#1b6b44]'
                                : 'bg-white border-[#dce3d8] text-[#4f5e53]'
                            }`}
                          >
                            {st === 'accepted'
                              ? t(lang, 'स्वीकार', 'Accept')
                              : st === 'postponed'
                                ? t(lang, 'सार्नुहोस्', 'Postpone')
                                : t(lang, 'हटाउनुहोस्', 'Dismiss')}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleAnalyzePhoto}
            className="lg:col-span-5 bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-4"
          >
            <div className="rounded-xl bg-[#fef6e7] border border-[#f5dfa8] px-3 py-2 text-[11px] text-[#78350f] flex gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#b45309]" />
              <span>
                {t(
                  lang,
                  'फोटोबाट निश्चित निदान सम्भव हुँदैन; यो प्रारम्भिक संकेत मात्र हो।',
                  'Images alone cannot provide a definitive diagnosis; preliminary observation only.'
                )}
              </span>
            </div>

            {!imageDataUrl ? (
              <label className="w-full min-h-[170px] rounded-2xl border-2 border-dashed border-[#a6c2b1] bg-[#f5faf6] hover:bg-[#eaf4ec] flex flex-col items-center justify-center gap-2 cursor-pointer text-sm text-[#4f5e53]">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                  className="sr-only"
                />
                <Upload className="w-7 h-7 text-[#1b6b44]" />
                <span className="font-semibold text-[#1d2820]">
                  {t(lang, 'फोटो छान्न यहाँ थिच्नुहोस्', 'Tap to upload crop photo')}
                </span>
              </label>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border border-[#e0e5dc]">
                <img src={imageDataUrl} alt="Crop" className="w-full h-52 object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    setImageDataUrl(null);
                    setMimeType('');
                    setObsResult(null);
                  }}
                  className="absolute top-2 right-2 p-2 rounded-lg bg-black/60 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <textarea
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              rows={3}
              maxLength={1200}
              placeholder={t(lang, 'देखिएका लक्षणहरू लेख्नुहोस्...', 'Describe visible spots, wilting, or pests...')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#dce3d8] text-sm"
            />

            <button
              type="submit"
              disabled={obsBusy || !imageDataUrl}
              className="w-full min-h-[48px] rounded-2xl bg-[#1b6b44] text-white text-sm font-semibold hover:bg-[#145234] disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              {obsBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t(lang, 'जाँच हुँदैछ...', 'Inspecting photo...')}</span>
                </>
              ) : (
                <>
                  <Camera className="w-4 h-4" />
                  <span>{t(lang, 'स्वास्थ्य अवलोकन सुरक्षित गर्नुहोस्', 'Analyze & Save Observation')}</span>
                </>
              )}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {obsResult && (
              <div className="bg-white border border-[#b7dac5] rounded-3xl p-6 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#145234]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t(lang, 'अवलोकन सुरक्षित भयो', 'Observation saved to crop history')}</span>
                </div>
                <div className="text-sm font-bold text-[#1d2820]">{obsResult.possibleIdentification}</div>
                <p className="text-xs text-[#4f5e53]">{obsResult.uncertaintyNote}</p>
                <div className="space-y-1 text-xs">
                  <strong>{t(lang, 'सुझाइएका कदमहरू:', 'Suggested next steps:')}</strong>
                  <ul className="list-disc pl-4 space-y-0.5 text-[#4f5e53]">
                    {obsResult.suggestedNextSteps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                {obsResult.expertRecommended && activeCrop && (
                  <button
                    type="button"
                    onClick={() =>
                      onEscalateToExpert({
                        cropId: activeCrop.id,
                        cropName: activeCrop.cropName,
                        title: `${activeCrop.cropName} — Crop Health Check`,
                        symptoms: symptoms || obsResult.possibleIdentification,
                        preliminaryAiSummary: obsResult.uncertaintyNote,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-[#1d4e6f] text-white text-xs font-semibold"
                  >
                    {t(lang, 'विशेषज्ञमा पठाउनुहोस्', 'Escalate to Expert')}
                  </button>
                )}
              </div>
            )}

            <div className="bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#1d2820]">
                {t(lang, 'बाली स्वास्थ्य अवलोकन इतिहास', 'Saved Observations')} ({observations.length})
              </h3>
              {observations.length === 0 ? (
                <p className="text-xs text-[#4f5e53]">
                  {t(lang, 'अहिलेसम्म फोटो अवलोकन दर्ता भएको छैन।', 'No crop health observations saved yet.')}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {observations.slice(0, 8).map((o) => (
                    <div key={o.id} className="rounded-2xl bg-[#f6f8f4] border border-[#e8ece4] p-3.5 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#1d2820]">{o.cropName}</span>
                        <span className="font-mono text-[10px] text-[#4f5e53]">{o.observedAt}</span>
                      </div>
                      <p className="text-[#4f5e53]">{o.possibleIdentification || o.symptomNotes}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
