import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Send, Users } from 'lucide-react';
import type {
  CropRecordV2,
  ExpertConsultationRecord,
  Language,
  UserProfile,
} from '../types/krishi';
import { getDistrictName } from '../data/nepalReference';
import { t } from '../data/krishiTranslations';

interface KrishiExpertProps {
  lang: Language;
  profile: UserProfile;
  crops: CropRecordV2[];
  consultations: ExpertConsultationRecord[];
  draft?: {
    cropId: string;
    cropName: string;
    title: string;
    symptoms: string;
    preliminaryAiSummary?: string;
  } | null;
  onClearDraft?: () => void;
  onCreateConsultation: (
    payload: Omit<ExpertConsultationRecord, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onRespondConsultation: (
    id: string,
    response: { status: 'under_review' | 'resolved'; expertName: string; expertResponse: string; isDemoExpert: boolean }
  ) => Promise<void>;
}

export const KrishiExpert: React.FC<KrishiExpertProps> = ({
  lang,
  profile,
  crops,
  consultations,
  draft,
  onClearDraft,
  onCreateConsultation,
  onRespondConsultation,
}) => {
  const [view, setView] = useState<'farmer' | 'expert_demo'>('farmer');
  const [cropId, setCropId] = useState(draft?.cropId ?? crops[0]?.id ?? '');
  const [title, setTitle] = useState(draft?.title ?? '');
  const [symptoms, setSymptoms] = useState(draft?.symptoms ?? '');
  const [aiSummary, setAiSummary] = useState(draft?.preliminaryAiSummary ?? '');
  const [busy, setBusy] = useState(false);

  // Demo expert reply state
  const [replyTextById, setReplyTextById] = useState<Record<string, string>>({});

  useEffect(() => {
    if (draft) {
      setCropId(draft.cropId);
      setTitle(draft.title);
      setSymptoms(draft.symptoms);
      setAiSummary(draft.preliminaryAiSummary ?? '');
      setView('farmer');
      onClearDraft?.();
    }
  }, [draft, onClearDraft]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !symptoms.trim()) return;
    const crop = crops.find((c) => c.id === cropId);
    setBusy(true);
    try {
      await onCreateConsultation({
        cropId: crop?.id,
        cropName: crop?.cropName ?? draft?.cropName ?? 'General',
        farmerName: profile.name,
        districtSlug: profile.districtSlug,
        title: title.trim(),
        symptoms: symptoms.trim(),
        preliminaryAiSummary: aiSummary.trim() || undefined,
      });
      setTitle('');
      setSymptoms('');
      setAiSummary('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-[#e8ede6] p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setView('farmer')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold ${
              view === 'farmer' ? 'bg-white text-[#1d2820] shadow-sm' : 'text-[#4f5e53]'
            }`}
          >
            {t(lang, 'मेरा परामर्शहरू', 'My Consultations')}
          </button>
          <button
            type="button"
            onClick={() => setView('expert_demo')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold ${
              view === 'expert_demo' ? 'bg-white text-[#1d2820] shadow-sm' : 'text-[#4f5e53]'
            }`}
          >
            {t(lang, 'विशेषज्ञ पोर्टल (डेमो मोड)', 'Expert Portal (Demo Mode)')}
          </button>
        </div>
      </div>

      {view === 'farmer' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-[#1d2820]">
              {t(lang, 'कृषि विशेषज्ञलाई प्रश्न पठाउनुहोस्', 'Submit Consultation Question')}
            </h2>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'बाली छान्नुहोस्', 'Affected Crop')}</label>
              <select
                value={cropId}
                onChange={(e) => setCropId(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] bg-white text-sm"
              >
                <option value="">{t(lang, 'सामान्य प्रश्न', 'General farming question')}</option>
                {crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.cropName} ({c.fieldName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'विषय / शीर्षक *', 'Subject *')}</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={160}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'लक्षण र विवरण *', 'Symptoms & Details *')}</label>
              <textarea
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                required
                rows={4}
                maxLength={2000}
                className="w-full px-3 py-2.5 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[46px] rounded-2xl bg-[#1d4e6f] hover:bg-[#163c56] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>{t(lang, 'परामर्श पठाउनुहोस्', 'Submit to Expert Queue')}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h3 className="text-sm font-bold text-[#1d2820]">
              {t(lang, 'तपाईंका अघिल्ला परामर्शहरू', 'Previous Consultations')} ({consultations.length})
            </h3>
            {consultations.length === 0 ? (
              <div className="bg-white border border-[#e0e5dc] rounded-3xl p-8 text-center text-xs text-[#4f5e53]">
                {t(lang, 'अहिलेसम्म कुनै परामर्श पठाइएको छैन।', 'No expert consultations submitted yet.')}
              </div>
            ) : (
              consultations.map((c) => (
                <div key={c.id} className="bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[#1d2820]">{c.title}</div>
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        c.status === 'resolved'
                          ? 'bg-[#e6f3ec] text-[#145234]'
                          : 'bg-[#fef6e7] text-[#b45309]'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                  <div className="text-xs text-[#4f5e53]">
                    {c.cropName} · {getDistrictName(c.districtSlug, lang)}
                  </div>
                  <p className="text-xs text-[#1d2820] leading-relaxed">{c.symptoms}</p>
                  {c.expertResponse && (
                    <div className="rounded-2xl bg-[#ebf3f8] border border-[#c8dce9] p-3.5 text-xs space-y-1">
                      <div className="font-bold text-[#1d4e6f] inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {c.expertName}
                          {c.isDemoExpert ? t(lang, ' (डेमो विशेषज्ञ)', ' (Demo Expert)') : ''}
                        </span>
                      </div>
                      <p className="text-[#1d2820] leading-relaxed">{c.expertResponse}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#fef6e7] border border-[#f5dfa8] px-4 py-3 text-xs text-[#78350f] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#b45309]" />
            <span>
              {t(
                lang,
                'यो प्रदर्शन मोड (Demo Mode) हो। वास्तविक कृषि प्राविधिक (JTA) जडान नहुन्जेल यहाँ दिइने जवाफहरू डेमो विशेषज्ञको रूपमा मात्र चिनिनेछन्।',
                'Demonstration Mode: Responses posted here are explicitly marked as Demo Expert reviews — never represented as real licensed agronomists.'
              )}
            </span>
          </div>

          {consultations.length === 0 ? (
            <div className="bg-white border border-[#e0e5dc] rounded-3xl p-8 text-center text-xs text-[#4f5e53]">
              <Users className="w-8 h-8 text-[#1d4e6f] mx-auto mb-2" />
              {t(lang, 'समीक्षाको लागि कुनै प्रश्न छैन।', 'No consultation requests in queue yet.')}
            </div>
          ) : (
            consultations.map((c) => (
              <div key={c.id} className="bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#1d2820]">{c.title}</div>
                    <div className="text-xs text-[#4f5e53]">
                      {c.farmerName} · {c.cropName} · {getDistrictName(c.districtSlug, lang)}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#eef2f0]">
                    {c.status}
                  </span>
                </div>
                <p className="text-xs text-[#1d2820]">{c.symptoms}</p>
                {c.status !== 'resolved' ? (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <input
                      type="text"
                      value={replyTextById[c.id] ?? ''}
                      onChange={(e) =>
                        setReplyTextById((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      placeholder={t(lang, 'डेमो विशेषज्ञ सुझाव लेख्नुहोस्...', 'Write demo expert response...')}
                      className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#dce3d8] text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const txt = (replyTextById[c.id] ?? '').trim();
                        if (!txt) return;
                        await onRespondConsultation(c.id, {
                          status: 'resolved',
                          expertName: lang === 'ne' ? 'डेमो कृषि प्राविधिक' : 'Demo Agronomist',
                          expertResponse: txt,
                          isDemoExpert: true,
                        });
                        setReplyTextById((prev) => ({ ...prev, [c.id]: '' }));
                      }}
                      className="px-4 py-2 rounded-xl bg-[#1d4e6f] text-white text-xs font-semibold"
                    >
                      {t(lang, 'जवाफ पठाउनुहोस्', 'Post Demo Reply')}
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#ebf3f8] p-3 text-xs text-[#1d4e6f]">
                    <strong>{c.expertName} (Demo):</strong> {c.expertResponse}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
