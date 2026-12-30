import React, { useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Camera, CheckCircle2, Loader2, Upload, X } from 'lucide-react';
import type {
  CropRecord,
  EscalationDraft,
  FarmerProfile,
  FarmPlot,
  Language,
  StructuredAdvice,
} from '../types/smartKrishi';
import { COMMON_CROPS, getDistrictName } from '../data/nepalReference';
import { formatAreaUnit, formatCropStage, t } from '../data/translations';
import { requestCropHealthAnalysis } from '../services/api';
import { StructuredAdviceCard } from '../components/StructuredAdviceCard';

interface CropHealthProps {
  lang: Language;
  profile: FarmerProfile;
  farms: FarmPlot[];
  crops: CropRecord[];
  onEscalate: (draft: EscalationDraft) => void;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 4 * 1024 * 1024;

export const CropHealth: React.FC<CropHealthProps> = ({
  lang,
  profile,
  farms,
  crops,
  onEscalate,
}) => {
  const [cropName, setCropName] = useState(crops[0]?.cropName ?? COMMON_CROPS[0].ne);
  const [symptoms, setSymptoms] = useState('');
  const [onset, setOnset] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [advice, setAdvice] = useState<StructuredAdvice | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (file: File | undefined) => {
    setFileError(null);
    setApiError(null);
    setAdvice(null);
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
      setFileError(
        t(
          lang,
          'कृपया JPEG, PNG वा WebP फोटो मात्र अपलोड गर्नुहोस्।',
          'Please upload a JPEG, PNG, or WebP photograph only.'
        )
      );
      return;
    }
    if (file.size > MAX_BYTES) {
      setFileError(
        t(
          lang,
          'फोटोको साइज 4 MB वा कम हुनुपर्छ।',
          'Image size must be 4 MB or smaller.'
        )
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setMimeType(file.type.toLowerCase());
      }
    };
    reader.onerror = () => {
      setFileError(t(lang, 'फोटो पढ्न सकिएन।', 'Could not read image file.'));
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cropName.trim()) {
      setApiError(t(lang, 'कृपया बालीको नाम लेख्नुहोस् वा छान्नुहोस्।', 'Please select or enter a crop name.'));
      return;
    }
    if (!imageDataUrl || !mimeType) {
      setApiError(t(lang, 'कृपया पहिले बालीको स्पष्ट फोटो अपलोड गर्नुहोस्।', 'Please upload a clear crop photograph first.'));
      return;
    }

    setApiError(null);
    setAnalyzing(true);
    setAdvice(null);

    const matchedCrop = crops.find((c) => c.cropName === cropName);
    const farm = matchedCrop ? farms.find((f) => f.id === matchedCrop.farmId) : farms[0];

    try {
      const res = await requestCropHealthAnalysis({
        cropName: cropName.trim(),
        symptoms: symptoms.trim(),
        onset: onset.trim(),
        imageBase64: imageDataUrl,
        mimeType,
        language: lang,
        context: {
          farmerName: profile.name,
          district: getDistrictName(farm?.districtSlug ?? profile.districtSlug, 'en'),
          municipality: farm?.municipality || profile.municipality,
          areaSummary: farm ? `${farm.areaValue} ${formatAreaUnit(farm.areaUnit, 'en')}` : undefined,
          cropName: matchedCrop?.cropName ?? cropName.trim(),
          cropVariety: matchedCrop?.variety,
          cropStage: matchedCrop ? formatCropStage(matchedCrop.stage, 'en') : undefined,
        },
      });
      setAdvice(res.advice);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : t(lang, 'विश्लेषण गर्न सकिएन।', 'Analysis failed.'));
    } finally {
      setAnalyzing(false);
    }
  };

  // Compress small thumbnail for safe localStorage expert-case sharing
  const buildThumbnail = (): Promise<string | undefined> => {
    if (!imageDataUrl) return Promise.resolve(undefined);
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 320;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.onerror = () => resolve(undefined);
      img.src = imageDataUrl;
    });
  };

  const handleEscalateCase = async () => {
    const thumb = await buildThumbnail();
    onEscalate({
      cropName: cropName.trim(),
      title: `${cropName.trim()} — ${t(lang, 'बाली स्वास्थ्य समीक्षा', 'Crop Health Review')}`,
      description: symptoms.trim() || advice?.whatIUnderstood || '',
      symptoms: `${symptoms.trim()}${onset ? ` (${t(lang, 'सुरु:', 'Onset:')} ${onset})` : ''}`,
      preliminaryAiSummary: advice
        ? `${advice.possibleCauses.join('; ')} | ${advice.uncertaintyNote}`
        : undefined,
      thumbnailDataUrl: thumb,
    });
  };

  const hasCrop = cropName.trim().length > 0;
  const hasPhoto = Boolean(imageDataUrl);
  const hasAdvice = Boolean(advice);

  return (
    <div className="space-y-5">
      {/* Simple visual 1 → 2 → 3 guide for farmers */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          {
            num: 1,
            done: hasCrop,
            ne: 'बाली छान्नुहोस्',
            en: 'Pick Crop',
          },
          {
            num: 2,
            done: hasPhoto,
            ne: 'फोटो राख्नुहोस्',
            en: 'Add Photo',
          },
          {
            num: 3,
            done: hasAdvice,
            ne: 'सल्लाह हेर्नुहोस्',
            en: 'See Advice',
          },
        ].map((step, idx) => (
          <div
            key={step.num}
            className={`relative rounded-2xl border px-3 py-3 flex items-center gap-2.5 transition-colors ${
              step.done
                ? 'bg-[#edf6f0] border-[#b7dac5] text-[#145234]'
                : 'bg-white border-[#e2e5df] text-[#4f5e53]'
            }`}
          >
            <span
              className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                step.done ? 'bg-[#1b6b44] text-white' : 'bg-[#eef1ec] text-[#4f5e53]'
              }`}
            >
              {step.done ? <CheckCircle2 className="w-4 h-4" /> : step.num}
            </span>
            <span className="text-xs sm:text-sm font-semibold leading-tight">
              {t(lang, step.ne, step.en)}
            </span>
            {idx < 2 && (
              <ArrowRight
                className="hidden sm:block w-3.5 h-3.5 text-[#a1afa5] ml-auto shrink-0"
                aria-hidden="true"
              />
            )}
          </div>
        ))}
      </div>

      {/* Honest diagnostic disclaimer */}
      <div className="rounded-2xl bg-[#fef6e7] border border-[#f5dfa8] px-4 py-3 text-xs text-[#78350f] flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#b45309]" />
        <p>
          {t(
            lang,
            'फोटो मात्र हेरेर रोग वा कीराको निश्चित निदान सम्भव नहुन सक्छ। यो प्रारम्भिक जानकारी मात्र हो — गम्भीर वा फैलिने समस्यामा स्थानीय कृषि प्राविधिक (JTA) वा प्रयोगशालामा जाँच गराउनुहोस्।',
            'A photograph alone may not conclusively identify a disease, pest, or nutrient issue. This provides preliminary guidance only — consult a local agricultural technician for confirmation.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-5 bg-white border border-[#e2e5df] rounded-xl p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#1f2a22]">
            {t(lang, 'बालीको फोटो अपलोड गर्नुहोस्', 'Submit Crop Photo')}
          </h2>

          <div>
            <label className="block text-xs font-medium text-[#1f2a22] mb-1">
              {t(lang, 'बाली छान्नुहोस् वा लेख्नुहोस् *', 'Crop Name *')}
            </label>
            <input
              type="text"
              list="crop-presets"
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              maxLength={80}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6dbd2] text-sm"
            />
            <datalist id="crop-presets">
              {crops.map((c) => (
                <option key={c.id} value={c.cropName} />
              ))}
              {COMMON_CROPS.map((c) => (
                <option key={c.en} value={lang === 'ne' ? c.ne : c.en} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1f2a22] mb-1">
              {t(lang, 'स्पष्ट फोटो (JPEG/PNG/WebP, अधिकतम 4 MB) *', 'Clear Photo (JPEG/PNG/WebP, max 4 MB) *')}
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
              className="sr-only"
            />
            {!imageDataUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[190px] py-8 px-5 rounded-2xl border-2 border-dashed border-[#a6c2b1] bg-[#f5faf6] hover:bg-[#eaf4ec] active:scale-[0.99] flex flex-col items-center justify-center gap-3 text-sm text-[#4f5e53] transition-all"
              >
                <span className="w-14 h-14 rounded-2xl bg-[#1b6b44] text-white flex items-center justify-center shadow-sm">
                  <Upload className="w-7 h-7" />
                </span>
                <span className="text-base font-semibold text-[#1d2820]">
                  {t(lang, 'फोटो छान्न यहाँ थिच्नुहोस्', 'Tap here to add a photo')}
                </span>
                <span className="text-xs text-[#4f5e53]">
                  {t(lang, 'पात, डाँठ वा फलको उज्यालो फोटो राख्नुहोस्', 'Use natural daylight showing the affected area')}
                </span>
              </button>
            ) : (
              <div className="relative rounded-xl overflow-hidden border border-[#e2e5df]">
                <img
                  src={imageDataUrl}
                  alt={t(lang, 'अपलोड गरिएको बालीको फोटो', 'Uploaded crop photograph')}
                  className="w-full h-56 object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setImageDataUrl(null);
                    setMimeType('');
                    setAdvice(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  aria-label={t(lang, 'फोटो हटाउनुहोस्', 'Remove photo')}
                  className="absolute top-2 right-2 p-2 rounded-lg bg-black/65 text-white hover:bg-black/80"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            {fileError && <p className="text-xs text-[#b91c1c] mt-1.5">{fileError}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1f2a22] mb-1">
              {t(lang, 'कहिलेदेखि देखिन थाल्यो?', 'When did symptoms start?')}
            </label>
            <input
              type="text"
              value={onset}
              onChange={(e) => setOnset(e.target.value)}
              maxLength={120}
              placeholder={t(lang, 'जस्तै: ४-५ दिन पहिलेदेखि', 'e.g. About 4–5 days ago')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6dbd2] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1f2a22] mb-1">
              {t(lang, 'देखिएका लक्षणहरूको विवरण', 'Visible symptom notes')}
            </label>
            <textarea
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              rows={3}
              maxLength={1500}
              placeholder={t(
                lang,
                'जस्तै: पातमा खैरो थोप्ला, किनारा सुक्ने, कीरा देखिएको छ/छैन...',
                'e.g. Brown spots, curling edges, whether pests are visible...'
              )}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6dbd2] text-sm"
            />
          </div>

          {apiError && (
            <p className="text-xs text-[#b91c1c] bg-[#fdeeee] border border-[#f5c7c7] rounded-lg px-3 py-2">
              {apiError}
            </p>
          )}

          <button
            type="submit"
            disabled={analyzing || !imageDataUrl}
            className="w-full min-h-[54px] rounded-2xl bg-[#1b6b44] hover:bg-[#145234] active:scale-[0.99] disabled:opacity-45 text-white text-base font-semibold inline-flex items-center justify-center gap-2.5 transition-all"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{t(lang, 'विश्लेषण हुँदैछ...', 'Reviewing photograph...')}</span>
              </>
            ) : (
              <>
                <Camera className="w-5 h-5" />
                <span>{t(lang, 'प्रारम्भिक जाँच सुरु गर्नुहोस्', 'Run Preliminary Check')}</span>
              </>
            )}
          </button>
        </form>

        {/* Results Panel */}
        <section className="lg:col-span-7 bg-white border border-[#e2e5df] rounded-xl p-5 min-h-[380px]">
          <h2 className="text-base font-semibold text-[#1f2a22] pb-3 mb-4 border-b border-[#e2e5df]">
            {t(lang, 'प्रारम्भिक समीक्षा नतिजा', 'Preliminary Assessment')}
          </h2>

          {!advice && !analyzing && (
            <div className="py-12 text-center space-y-2 text-sm text-[#526055]">
              <p>
                {t(
                  lang,
                  'फोटो अपलोड गरी "प्रारम्भिक जाँच सुरु गर्नुहोस्" थिच्नुहोस्।',
                  'Upload a crop photo and run the preliminary check to review cautious possibilities.'
                )}
              </p>
            </div>
          )}

          {analyzing && (
            <div className="py-12 flex flex-col items-center gap-3 text-sm text-[#526055]">
              <Loader2 className="w-6 h-6 animate-spin text-[#1b6b44]" />
              <span>{t(lang, 'फोटो र लक्षण जाँच हुँदैछ...', 'Checking visible symptoms cautiously...')}</span>
            </div>
          )}

          {advice && (
            <StructuredAdviceCard
              advice={advice}
              lang={lang}
              onEscalate={handleEscalateCase}
            />
          )}
        </section>
      </div>
    </div>
  );
};
