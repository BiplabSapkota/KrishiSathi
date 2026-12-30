import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageSquare, UserCheck } from 'lucide-react';
import type {
  CropRecord,
  EscalationDraft,
  ExpertCase,
  FarmerProfile,
  FarmPlot,
  Language,
} from '../types/smartKrishi';
import { getDistrictName } from '../data/nepalReference';
import { formatAreaUnit, formatCaseStatus, formatIrrigation, t } from '../data/translations';
import { makeId } from '../services/storage';

interface MentorshipProps {
  lang: Language;
  profile: FarmerProfile;
  farms: FarmPlot[];
  crops: CropRecord[];
  cases: ExpertCase[];
  initialDraft: EscalationDraft | null;
  onClearDraft: () => void;
  onSubmitCase: (nextCase: ExpertCase) => void;
}

const FLOW_STEPS: Array<ExpertCase['status']> = ['pending', 'assigned', 'under_review', 'resolved'];

export const Mentorship: React.FC<MentorshipProps> = ({
  lang,
  profile,
  farms,
  crops,
  cases,
  initialDraft,
  onClearDraft,
  onSubmitCase,
}) => {
  const [cropName, setCropName] = useState(crops[0]?.cropName ?? '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [preliminaryAiSummary, setPreliminaryAiSummary] = useState('');
  const [sharedTranscript, setSharedTranscript] = useState('');
  const [shareConsent, setShareConsent] = useState(false);
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState<string | undefined>(undefined);
  const [callbackRequested, setCallbackRequested] = useState(false);
  const [callbackNote, setCallbackNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    if (!initialDraft) return;
    setCropName(initialDraft.cropName);
    setTitle(initialDraft.title);
    setDescription(initialDraft.description);
    setSymptoms(initialDraft.symptoms);
    setPreliminaryAiSummary(initialDraft.preliminaryAiSummary ?? '');
    setSharedTranscript(initialDraft.sharedTranscript ?? '');
    setShareConsent(Boolean(initialDraft.sharedTranscript));
    setThumbnailDataUrl(initialDraft.thumbnailDataUrl);
    onClearDraft();
  }, [initialDraft, onClearDraft]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cropName.trim() || !title.trim() || !description.trim()) {
      setErrorMsg(
        t(
          lang,
          'कृपया बालीको नाम, विषय र समस्याको विवरण भर्नुहोस्।',
          'Please fill in the crop name, title, and problem description.'
        )
      );
      return;
    }

    setErrorMsg(null);
    const primaryFarm = farms[0];
    const farmSummary = primaryFarm
      ? `${primaryFarm.name} · ${primaryFarm.areaValue} ${formatAreaUnit(primaryFarm.areaUnit, lang)} · ${formatIrrigation(primaryFarm.irrigationType, lang)}`
      : t(lang, 'खेत विवरण थपिएको छैन', 'No plot details');

    const now = new Date().toISOString();
    onSubmitCase({
      id: makeId('case'),
      farmerName: profile.name,
      districtSlug: profile.districtSlug,
      municipality: profile.municipality,
      farmSummary,
      cropName: cropName.trim().slice(0, 80),
      title: title.trim().slice(0, 120),
      description: description.trim().slice(0, 1500),
      symptoms: symptoms.trim().slice(0, 1000),
      preliminaryAiSummary: preliminaryAiSummary || undefined,
      sharedTranscript: shareConsent ? sharedTranscript : undefined,
      shareConversationConsent: shareConsent,
      thumbnailDataUrl,
      callbackRequested,
      callbackNote: callbackRequested ? callbackNote.trim().slice(0, 200) : undefined,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    });

    setTitle('');
    setDescription('');
    setSymptoms('');
    setPreliminaryAiSummary('');
    setSharedTranscript('');
    setShareConsent(false);
    setThumbnailDataUrl(undefined);
    setCallbackRequested(false);
    setCallbackNote('');
    setSubmittedNotice(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Create Case Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white border border-[#e2e5df] rounded-xl p-5 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-[#1f2a22]">
            {t(lang, 'कृषि विशेषज्ञ समीक्षा अनुरोध', 'Request Human Expert Review')}
          </h2>
          <p className="text-xs text-[#526055] mt-0.5">
            {t(
              lang,
              'अनिश्चित वा गम्भीर बाली समस्याका लागि मानव विशेषज्ञलाई केस पठाउनुहोस्।',
              'Submit an uncertain or serious issue for review in the Expert Portal.'
            )}
          </p>
        </div>

        {submittedNotice && (
          <div className="rounded-lg bg-[#e6f2ec] border border-[#b7d4c4] px-3 py-2 text-xs text-[#145234] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {t(
                lang,
                'केस सुरक्षित भयो! साइडबारबाट "विशेषज्ञ" भूमिकामा गई समीक्षा परीक्षण गर्न सक्नुहुन्छ।',
                'Case submitted! Switch to Expert role in the sidebar to review and respond.'
              )}
            </span>
          </div>
        )}

        {errorMsg && (
          <p className="text-xs text-[#b91c1c] bg-[#fdeeee] border border-[#f5c7c7] rounded-lg px-3 py-2">
            {errorMsg}
          </p>
        )}

        <div>
          <label className="block text-xs font-medium text-[#1f2a22] mb-1">
            {t(lang, 'बालीको नाम *', 'Crop Name *')}
          </label>
          <input
            type="text"
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            maxLength={80}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6dbd2] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#1f2a22] mb-1">
            {t(lang, 'समस्याको शीर्षक *', 'Case Title *')}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder={t(lang, 'जस्तै: आलुको पातमा कालो दाग', 'e.g. Dark spots spreading on potato leaves')}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6dbd2] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#1f2a22] mb-1">
            {t(lang, 'विस्तृत विवरण *', 'Problem Description *')}
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            maxLength={1500}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6dbd2] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#1f2a22] mb-1">
            {t(lang, 'मुख्य लक्षणहरू', 'Observed Symptoms')}
          </label>
          <textarea
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            rows={2}
            maxLength={1000}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6dbd2] text-sm"
          />
        </div>

        {thumbnailDataUrl && (
          <div className="space-y-1">
            <div className="text-xs text-[#526055]">{t(lang, 'संलग्न फोटो (संकुचित):', 'Attached preview photo:')}</div>
            <img
              src={thumbnailDataUrl}
              alt={t(lang, 'संलग्न बाली फोटो', 'Attached crop preview')}
              className="w-32 h-24 object-cover rounded-lg border border-[#e2e5df]"
            />
          </div>
        )}

        {sharedTranscript && (
          <label className="flex items-start gap-2 text-xs text-[#2f3c33]">
            <input
              type="checkbox"
              checked={shareConsent}
              onChange={(e) => setShareConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              {t(
                lang,
                'सम्बन्धित एआई संवादको सारांश विशेषज्ञसँग साझा गर्ने अनुमति दिन्छु।',
                'I consent to share the related AI conversation excerpt with the expert.'
              )}
            </span>
          </label>
        )}

        <div className="space-y-2 pt-2 border-t border-[#eef0eb]">
          <label className="flex items-start gap-2 text-xs text-[#2f3c33]">
            <input
              type="checkbox"
              checked={callbackRequested}
              onChange={(e) => setCallbackRequested(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              {t(
                lang,
                'कलब्याक अनुरोध टिप्नुहोस् (डेमो मात्र — वास्तविक फोन कल गरिँदैन)',
                'Note a callback preference (demo request only — no real phone call placed)'
              )}
            </span>
          </label>
          {callbackRequested && (
            <input
              type="text"
              value={callbackNote}
              onChange={(e) => setCallbackNote(e.target.value)}
              placeholder={t(lang, 'उपलब्ध समय (जस्तै: बिहान ९-११ बजे)', 'Preferred time (e.g. 9–11 AM)')}
              className="w-full px-3 py-2 rounded-lg border border-[#d6dbd2] text-xs"
              maxLength={200}
            />
          )}
        </div>

        <button
          type="submit"
          className="w-full min-h-[44px] rounded-lg bg-[#1d4e6f] hover:bg-[#163d58] text-white text-sm font-semibold transition-colors"
        >
          {t(lang, 'विशेषज्ञलाई केस पठाउनुहोस्', 'Submit Mentorship Case')}
        </button>
      </form>

      {/* Farmer Case Tracker */}
      <section className="lg:col-span-7 space-y-4">
        <h2 className="text-base font-semibold text-[#1f2a22]">
          {t(lang, 'मेरा विशेषज्ञ केसहरू', 'My Mentorship Cases')} ({cases.length})
        </h2>

        {cases.length === 0 ? (
          <div className="bg-white border border-[#e2e5df] rounded-xl p-10 text-center space-y-2">
            <UserCheck className="w-7 h-7 text-[#1d4e6f] mx-auto" />
            <p className="text-sm text-[#526055]">
              {t(lang, 'अहिलेसम्म कुनै केस पठाइएको छैन।', 'No mentorship cases submitted yet.')}
            </p>
          </div>
        ) : (
          cases.map((item) => {
            const activeStepIndex = item.status === 'escalated' ? 2 : FLOW_STEPS.indexOf(item.status);
            return (
              <article
                key={item.id}
                className="bg-white border border-[#e2e5df] rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#e2e5df]">
                  <div>
                    <h3 className="text-base font-semibold text-[#1f2a22]">{item.title}</h3>
                    <div className="text-xs text-[#526055] mt-0.5">
                      {item.cropName} · {getDistrictName(item.districtSlug, lang)} ·{' '}
                      <span className="font-semibold text-[#1d4e6f]">
                        {formatCaseStatus(item.status, lang)}
                      </span>
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-[#526055] tabular-nums">
                    {new Date(item.createdAt).toLocaleDateString(lang === 'ne' ? 'ne-NP' : 'en-US')}
                  </div>
                </div>

                {/* Case State Progression */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                  {FLOW_STEPS.map((st, idx) => (
                    <React.Fragment key={st}>
                      <span
                        className={
                          idx <= activeStepIndex
                            ? 'font-semibold text-[#1b6b44]'
                            : 'text-[#8c978e]'
                        }
                      >
                        {formatCaseStatus(st, lang)}
                      </span>
                      {idx < FLOW_STEPS.length - 1 && <span aria-hidden="true" className="text-[#c1c9c2]">→</span>}
                    </React.Fragment>
                  ))}
                  {item.status === 'escalated' && (
                    <span className="font-semibold text-[#b45309]">
                      · {formatCaseStatus('escalated', lang)}
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#2f3c33] leading-relaxed">{item.description}</p>
                {item.symptoms && (
                  <p className="text-xs text-[#526055]">
                    <span className="font-medium text-[#1f2a22]">{t(lang, 'लक्षण:', 'Symptoms:')}</span>{' '}
                    {item.symptoms}
                  </p>
                )}

                {item.thumbnailDataUrl && (
                  <img
                    src={item.thumbnailDataUrl}
                    alt={item.title}
                    className="w-36 h-28 object-cover rounded-lg border border-[#e2e5df]"
                  />
                )}

                {/* Clearly Distinct Human Expert Response */}
                {item.expertResponse ? (
                  <div className="rounded-xl bg-[#ebf3f8] border border-[#c3dceb] p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1d4e6f]">
                      <MessageSquare className="w-4 h-4" />
                      <span>
                        {t(lang, 'मानव कृषि विशेषज्ञको सल्लाह', 'Human Expert Response')}
                        {item.expertName ? ` · ${item.expertName}` : ''}
                      </span>
                    </div>
                    <p className="text-sm text-[#153449] leading-relaxed whitespace-pre-wrap">
                      {item.expertResponse}
                    </p>
                  </div>
                ) : (
                  <div className="text-xs text-[#526055] italic">
                    {t(
                      lang,
                      'विशेषज्ञको जवाफ प्रतीक्षामा छ।',
                      'Awaiting human expert response.'
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
};
