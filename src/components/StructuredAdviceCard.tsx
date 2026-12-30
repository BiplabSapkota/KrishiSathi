import React from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, HelpCircle, UserCheck, Volume2, VolumeX } from 'lucide-react';
import type { Language, StructuredAdvice } from '../types/smartKrishi';
import { formatUncertainty, t } from '../data/translations';

interface StructuredAdviceCardProps {
  advice: StructuredAdvice;
  lang: Language;
  onSpeak?: () => void;
  isSpeaking?: boolean;
  onEscalate?: () => void;
  speakNotice?: string | null;
}

export const StructuredAdviceCard: React.FC<StructuredAdviceCardProps> = ({
  advice,
  lang,
  onSpeak,
  isSpeaking,
  onEscalate,
  speakNotice,
}) => {
  const uncertaintyColor =
    advice.uncertaintyLevel === 'high'
      ? 'text-[#b91c1c]'
      : advice.uncertaintyLevel === 'moderate'
        ? 'text-[#b45309]'
        : 'text-[#1b6b44]';

  return (
    <div className="space-y-4 text-sm text-[#1f2a22]">
      {/* Header metadata row - clean unboxed text */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#e2e5df]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span className="font-semibold text-[#1b6b44]">
            {t(lang, 'एआई प्रारम्भिक मार्गदर्शन', 'AI Preliminary Guidance')}
          </span>
          <span aria-hidden="true" className="text-[#a3aea5]">·</span>
          <span className={`font-medium ${uncertaintyColor}`}>
            {formatUncertainty(advice.uncertaintyLevel, lang)}
          </span>
        </div>

        {onSpeak && (
          <button
            type="button"
            onClick={onSpeak}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1b6b44] hover:text-[#145234] px-2.5 py-1 rounded-md hover:bg-[#e6f2ec] transition-colors whitespace-nowrap"
          >
            {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{isSpeaking ? t(lang, 'आवाज रोक्नुहोस्', 'Stop audio') : t(lang, 'सुन्नुहोस्', 'Listen')}</span>
          </button>
        )}
      </div>

      {speakNotice && (
        <p className="text-xs text-[#b45309] bg-[#fef6e7] rounded-lg px-3 py-2 border border-[#f5dfa8]">
          {speakNotice}
        </p>
      )}

      {/* 1. What I understood */}
      <div>
        <h4 className="font-semibold text-[#1f2a22] mb-1">
          {t(lang, 'मैले बुझेको कुरा', 'What I understand')}
        </h4>
        <p className="text-[#2f3c33] leading-relaxed">{advice.whatIUnderstood}</p>
      </div>

      {/* 2. Possible causes */}
      {advice.possibleCauses.length > 0 && (
        <div>
          <h4 className="font-semibold text-[#1f2a22] mb-1 flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-[#b45309] shrink-0" />
            <span>{t(lang, 'सम्भावित कारणहरू (निश्चित निदान होइन)', 'Possible causes (not a confirmed diagnosis)')}</span>
          </h4>
          <ul className="list-disc pl-5 space-y-1 text-[#2f3c33]">
            {advice.possibleCauses.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <p className="text-xs text-[#526055] mt-1.5">{advice.uncertaintyNote}</p>
        </div>
      )}

      {/* 3. What to check next */}
      {advice.whatToCheckNext.length > 0 && (
        <div>
          <h4 className="font-semibold text-[#1f2a22] mb-1">
            {t(lang, 'अर्को के जाँच गर्ने', 'What to check next')}
          </h4>
          <ul className="list-disc pl-5 space-y-1 text-[#2f3c33]">
            {advice.whatToCheckNext.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 4. Safe next steps */}
      {advice.safeNextSteps.length > 0 && (
        <div>
          <h4 className="font-semibold text-[#1b6b44] mb-1 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t(lang, 'सुरक्षित प्रारम्भिक कदमहरू', 'Safe next steps')}</span>
          </h4>
          <ul className="list-disc pl-5 space-y-1 text-[#2f3c33]">
            {advice.safeNextSteps.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 5. Precautions */}
      {advice.precautions.length > 0 && (
        <div className="rounded-lg bg-[#fef6e7] border border-[#f5dfa8] p-3">
          <h4 className="font-semibold text-[#92400e] mb-1 flex items-center gap-1.5 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{t(lang, 'सावधानी र विशेषज्ञ सल्लाह', 'Precautions & when to seek help')}</span>
          </h4>
          <ul className="list-disc pl-5 space-y-1 text-[#78350f] text-xs leading-relaxed">
            {advice.precautions.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 6. Grounded sources */}
      {advice.sourcesUsed.length > 0 && (
        <div className="pt-2 border-t border-[#e2e5df] flex items-start gap-2 text-xs text-[#526055]">
          <BookOpen className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#1b6b44]" />
          <div>
            <span className="font-medium text-[#1f2a22]">{t(lang, 'स्रोत:', 'Source:')} </span>
            {advice.sourcesUsed.join(' · ')}
          </div>
        </div>
      )}

      {/* Expert escalation affordance */}
      {onEscalate && (
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
          {advice.recommendExpert && advice.expertReason && (
            <p className="text-xs text-[#1d4e6f] max-w-md">{advice.expertReason}</p>
          )}
          <button
            type="button"
            onClick={onEscalate}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#ebf3f8] text-[#1d4e6f] hover:bg-[#dae9f2] transition-colors whitespace-nowrap"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{t(lang, 'विशेषज्ञ समीक्षा अनुरोध गर्नुहोस्', 'Request Expert Review')}</span>
          </button>
        </div>
      )}
    </div>
  );
};
