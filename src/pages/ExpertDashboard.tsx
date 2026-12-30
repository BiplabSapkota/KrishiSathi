import React, { useMemo, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { CaseStatus, ExpertCase, Language } from '../types/smartKrishi';
import { getDistrictName } from '../data/nepalReference';
import { formatCaseStatus, t } from '../data/translations';

interface ExpertDashboardProps {
  lang: Language;
  cases: ExpertCase[];
  onUpdateCase: (updated: ExpertCase) => void;
}

const STATUS_OPTIONS: CaseStatus[] = ['pending', 'assigned', 'under_review', 'escalated', 'resolved'];

export const ExpertDashboard: React.FC<ExpertDashboardProps> = ({
  lang,
  cases,
  onUpdateCase,
}) => {
  const [filter, setFilter] = useState<'all' | CaseStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(cases[0]?.id ?? null);
  const [expertName, setExpertName] = useState(
    lang === 'ne' ? 'डा. सुनिता अधिकारी (डेमो विशेषज्ञ)' : 'Dr. Sunita Adhikari (Demo Expert)'
  );
  const [replyDraft, setReplyDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<CaseStatus>('under_review');
  const [savedFlag, setSavedFlag] = useState(false);

  const filteredCases = useMemo(
    () => (filter === 'all' ? cases : cases.filter((c) => c.status === filter)),
    [cases, filter]
  );

  const selectedCase = useMemo(
    () => cases.find((c) => c.id === selectedId) ?? filteredCases[0] ?? null,
    [cases, selectedId, filteredCases]
  );

  const handleSelectCase = (item: ExpertCase) => {
    setSelectedId(item.id);
    setReplyDraft(item.expertResponse ?? '');
    setStatusDraft(item.status);
    setSavedFlag(false);
  };

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;
    const now = new Date().toISOString();
    onUpdateCase({
      ...selectedCase,
      status: statusDraft,
      expertName: expertName.trim().slice(0, 80) || 'Agricultural Expert',
      expertResponse: replyDraft.trim().slice(0, 2000),
      expertRespondedAt: replyDraft.trim() ? now : selectedCase.expertRespondedAt,
      updatedAt: now,
    });
    setSavedFlag(true);
  };

  return (
    <div className="space-y-5">
      {/* Honest Demo Role Notice */}
      <div className="rounded-xl bg-[#ebf3f8] border border-[#c3dceb] px-4 py-3 text-xs text-[#153449] flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#1d4e6f]" />
        <div>
          <span className="font-semibold">
            {t(lang, 'कृषि विशेषज्ञ समीक्षा ड्यासबोर्ड (स्थानीय डेमो मोड)', 'Agricultural Expert Review Portal (Local Demo Mode)')}
          </span>{' '}
          {t(
            lang,
            'उत्पादन प्रणालीमा यो पृष्ठ सर्भर-प्रमाणित विशेषज्ञ भूमिकाबाट मात्र खुल्छ। यहाँ तपाईंले किसानले पठाएका केसहरूको समीक्षा र जवाफ परीक्षण गर्न सक्नुहुन्छ।',
            'In production with Firebase enabled, this portal is restricted to verified expert roles. Here you can review and respond to locally stored farmer cases.'
          )}
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#e9ede7] rounded-lg overflow-x-auto w-fit max-w-full">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
            filter === 'all' ? 'bg-white text-[#1f2a22] shadow-sm' : 'text-[#526055]'
          }`}
        >
          {t(lang, 'सबै', 'All')} ({cases.length})
        </button>
        {STATUS_OPTIONS.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
              filter === st ? 'bg-white text-[#1d4e6f] shadow-sm' : 'text-[#526055]'
            }`}
          >
            {formatCaseStatus(st, lang)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Case Queue */}
        <aside className="lg:col-span-4 bg-white border border-[#e2e5df] rounded-xl divide-y divide-[#eef0eb] overflow-hidden">
          {filteredCases.length === 0 ? (
            <p className="p-6 text-xs text-[#526055] text-center">
              {t(lang, 'यस अवस्थामा कुनै केस छैन।', 'No cases in this status.')}
            </p>
          ) : (
            filteredCases.map((item) => {
              const active = selectedCase?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectCase(item)}
                  className={`w-full text-left p-4 space-y-1 transition-colors ${
                    active ? 'bg-[#ebf3f8]' : 'hover:bg-[#f8faf7]'
                  }`}
                >
                  <div className="text-sm font-semibold text-[#1f2a22] truncate">{item.title}</div>
                  <div className="text-xs text-[#526055]">
                    {item.farmerName} · {item.cropName}
                  </div>
                  <div className="text-[11px] font-medium text-[#1d4e6f]">
                    {formatCaseStatus(item.status, lang)}
                    {item.callbackRequested ? ` · ${t(lang, 'कलब्याक अनुरोध', 'Callback noted')}` : ''}
                  </div>
                </button>
              );
            })
          )}
        </aside>

        {/* Case Detail & Response Editor */}
        <section className="lg:col-span-8 bg-white border border-[#e2e5df] rounded-xl p-5 lg:p-6">
          {!selectedCase ? (
            <p className="py-12 text-center text-sm text-[#526055]">
              {t(lang, 'समीक्षा गर्न केस छान्नुहोस्।', 'Select a case to review.')}
            </p>
          ) : (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#e2e5df] space-y-1">
                <h2 className="text-lg font-semibold text-[#1f2a22]">{selectedCase.title}</h2>
                <div className="text-xs text-[#526055] flex flex-wrap gap-x-2 gap-y-1">
                  <span>{selectedCase.farmerName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{getDistrictName(selectedCase.districtSlug, lang)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedCase.cropName}</span>
                </div>
                <div className="text-xs text-[#526055]">{selectedCase.farmSummary}</div>
              </div>

              <div className="space-y-3 text-sm text-[#2f3c33]">
                <div>
                  <h3 className="text-xs font-semibold text-[#1f2a22] mb-1">
                    {t(lang, 'किसानको विवरण', 'Farmer Description')}
                  </h3>
                  <p className="leading-relaxed">{selectedCase.description}</p>
                </div>

                {selectedCase.symptoms && (
                  <div>
                    <h3 className="text-xs font-semibold text-[#1f2a22] mb-1">
                      {t(lang, 'लक्षणहरू', 'Reported Symptoms')}
                    </h3>
                    <p className="text-xs text-[#526055]">{selectedCase.symptoms}</p>
                  </div>
                )}

                {selectedCase.preliminaryAiSummary && (
                  <div className="rounded-lg bg-[#f7f9f6] border border-[#e2e5df] p-3 text-xs">
                    <div className="font-semibold text-[#1b6b44] mb-1">
                      {t(lang, 'एआईको प्रारम्भिक सारांश (सन्दर्भ मात्र)', 'Preliminary AI Summary (reference only)')}
                    </div>
                    <p>{selectedCase.preliminaryAiSummary}</p>
                  </div>
                )}

                {selectedCase.shareConversationConsent && selectedCase.sharedTranscript && (
                  <div className="rounded-lg bg-[#f7f9f6] border border-[#e2e5df] p-3 text-xs">
                    <div className="font-semibold text-[#1f2a22] mb-1">
                      {t(lang, 'साझा गरिएको संवाद ट्रान्सक्रिप्ट', 'Shared Conversation Excerpt')}
                    </div>
                    <p className="whitespace-pre-wrap text-[#526055]">{selectedCase.sharedTranscript}</p>
                  </div>
                )}

                {selectedCase.thumbnailDataUrl && (
                  <img
                    src={selectedCase.thumbnailDataUrl}
                    alt={selectedCase.title}
                    className="w-48 h-36 object-cover rounded-lg border border-[#e2e5df]"
                  />
                )}

                {selectedCase.callbackRequested && (
                  <div className="text-xs text-[#b45309] bg-[#fef6e7] border border-[#f5dfa8] rounded-lg px-3 py-2">
                    {t(lang, 'किसानले कलब्याक अनुरोध टिप्नुभएको छ:', 'Callback preference noted:')}{' '}
                    {selectedCase.callbackNote || t(lang, 'समय उल्लेख छैन', 'No time specified')}{' '}
                    ({t(lang, 'डेमो मात्र — वास्तविक कल जाँदैन', 'demo only — no real PSTN call placed')})
                  </div>
                )}
              </div>

              <form onSubmit={handleSaveReview} className="pt-4 border-t border-[#e2e5df] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#1f2a22] mb-1">
                      {t(lang, 'विशेषज्ञको नाम', 'Reviewer Name')}
                    </label>
                    <input
                      type="text"
                      value={expertName}
                      onChange={(e) => setExpertName(e.target.value)}
                      maxLength={80}
                      className="w-full px-3 py-2 rounded-lg border border-[#d6dbd2] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1f2a22] mb-1">
                      {t(lang, 'केसको अवस्था', 'Case Status')}
                    </label>
                    <select
                      value={statusDraft}
                      onChange={(e) => setStatusDraft(e.target.value as CaseStatus)}
                      className="w-full px-3 py-2 rounded-lg border border-[#d6dbd2] text-sm bg-white"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {formatCaseStatus(st, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1f2a22] mb-1">
                    {t(lang, 'मानव विशेषज्ञको मार्गदर्शन / जवाफ', 'Human Expert Guidance')}
                  </label>
                  <textarea
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    rows={4}
                    maxLength={2000}
                    placeholder={t(
                      lang,
                      'किसानका लागि स्पष्ट, व्यावहारिक र सुरक्षित सुझाव लेख्नुहोस्...',
                      'Write clear, practical, safe guidance for the farmer...'
                    )}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6dbd2] text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {savedFlag ? (
                    <span className="text-xs font-medium text-[#1b6b44]">
                      {t(lang, 'समीक्षा सुरक्षित भयो — किसान दृश्यमा तुरुन्त देखिनेछ।', 'Review saved — now visible in the Farmer Mentorship view.')}
                    </span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#1d4e6f] hover:bg-[#163d58] text-white text-sm font-semibold"
                  >
                    {t(lang, 'समीक्षा सुरक्षित गर्नुहोस्', 'Save Expert Review')}
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
