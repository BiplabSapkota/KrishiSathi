import React, { useState } from 'react';
import { Sprout } from 'lucide-react';
import type { AreaUnit, FarmerProfile, Language } from '../types/smartKrishi';
import { NEPAL_DISTRICTS } from '../data/nepalReference';
import { t } from '../data/translations';

interface OnboardingGateProps {
  lang: Language;
  onToggleLang: () => void;
  onSaveProfile: (profile: FarmerProfile) => void;
  onLoadDemo: () => void;
}

export const OnboardingGate: React.FC<OnboardingGateProps> = ({
  lang,
  onToggleLang,
  onSaveProfile,
  onLoadDemo,
}) => {
  const [name, setName] = useState('');
  const [districtSlug, setDistrictSlug] = useState('kathmandu');
  const [municipality, setMunicipality] = useState('');
  const [defaultUnit, setDefaultUnit] = useState<AreaUnit>('ropani');
  const [farmingType, setFarmingType] = useState<FarmerProfile['farmingType']>('mixed');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(t(lang, 'कृपया आफ्नो नाम लेख्नुहोस्।', 'Please enter your name.'));
      return;
    }
    setError(null);
    onSaveProfile({
      id: `farmer_${Date.now().toString(36)}`,
      name: name.trim().slice(0, 80),
      phoneNote: '',
      districtSlug,
      municipality: municipality.trim().slice(0, 100),
      locality: '',
      preferredLanguage: lang,
      defaultUnit,
      farmingType,
      irrigationSummary: '',
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="min-h-screen bg-[#f7f7f4] text-[#1f2a22] flex flex-col">
      <header className="px-6 py-4 flex items-center justify-between max-w-5xl w-full mx-auto">
        <div className="flex items-center gap-2.5">
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
            <rect width="28" height="28" rx="8" fill="#1b6b44" />
            <path
              d="M14 21V11M14 13C14 9.5 17 7 20.5 7C20.5 10.5 18 13 14 13ZM14 15.5C14 12.5 11.2 10 7.5 10C7.5 13.5 10.2 15.5 14 15.5Z"
              stroke="#ffffff"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
          <span className="font-bold text-lg tracking-tight">
            {t(lang, 'स्मार्ट कृषि', 'Smart Krishi')}
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleLang}
          className="px-3 py-1.5 rounded-lg border border-[#e2e5df] bg-white text-xs font-semibold hover:bg-[#edf2ec]"
        >
          {lang === 'ne' ? 'ने / EN' : 'EN / ने'}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Calm Editorial Intro */}
          <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
            <h1 className="text-3xl lg:text-4xl font-bold text-[#1f2a22] devanagari-tight">
              {t(
                lang,
                'नेपालका किसानका लागि भरपर्दो कृषि सहायक',
                'A dependable agricultural helper for Nepal'
              )}
            </h1>
            <p className="text-sm lg:text-base text-[#526055] leading-relaxed">
              {t(
                lang,
                'नेपाली भाषामा एआई कृषि परामर्श, कृत्रिम भ्वाइस हेल्पलाइन, बालीको फोटो जाँच, प्रत्यक्ष मौसम र विशेषज्ञ सल्लाह एउटै ठाउँमा।',
                'Get cautious Nepali-first AI guidance, try the simulated in-app voice helpline, inspect crop photos, check live district weather, and request human expert review.'
              )}
            </p>
            <div className="text-xs text-[#526055] space-y-1.5 pt-2 border-t border-[#e2e5df]">
              <p>
                {t(
                  lang,
                  'स्थानीय मोड: तपाईंको खेत र संवाद यही ब्राउजरमा सुरक्षित हुन्छ।',
                  'Local prototype mode: Your farm records and conversations are stored locally in this browser.'
                )}
              </p>
              <p>
                {t(
                  lang,
                  'सूचना: भ्वाइस हेल्पलाइन कृत्रिम इन-एप कल हो (वास्तविक टेलिफोन सेवा होइन)।',
                  'Note: The voice helpline is a simulated in-app call (not a real telephone network).'
                )}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#e6f2ec] text-[#145234] hover:bg-[#d5eadf] text-sm font-semibold transition-colors"
              >
                <Sprout className="w-4 h-4" />
                <span>{t(lang, 'डेमो किसान प्रोफाइलबाट सुरु गर्नुहोस्', 'Start with Sample Farmer Profile')}</span>
              </button>
            </div>
          </div>

          {/* Profile Setup Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white border border-[#e2e5df] rounded-xl p-6 lg:p-8 space-y-5"
          >
            <div>
              <h2 className="text-lg font-semibold text-[#1f2a22]">
                {t(lang, 'किसान प्रोफाइल बनाउनुहोस्', 'Create Farmer Profile')}
              </h2>
              <p className="text-xs text-[#526055] mt-0.5">
                {t(
                  lang,
                  'स्थानीय र बाली सुहाउँदो सल्लाहका लागि आवश्यक जानकारी मात्र राख्नुहोस्।',
                  'Add only the context needed for relevant local guidance.'
                )}
              </p>
            </div>

            {error && (
              <p className="text-xs text-[#b91c1c] bg-[#fdeeee] border border-[#f5c7c7] rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#1f2a22] mb-1">
                  {t(lang, 'पूरा नाम *', 'Full Name *')}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t(lang, 'जस्तै: सीता गुरुङ', 'e.g. Sita Gurung')}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6dbd2] bg-white text-sm"
                  maxLength={80}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1f2a22] mb-1">
                    {t(lang, 'जिल्ला', 'District')}
                  </label>
                  <select
                    value={districtSlug}
                    onChange={(e) => setDistrictSlug(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#d6dbd2] bg-white text-sm"
                  >
                    {NEPAL_DISTRICTS.map((d) => (
                      <option key={d.slug} value={d.slug}>
                        {lang === 'ne' ? `${d.nameNe} (${d.provinceNe})` : `${d.nameEn} (${d.provinceEn})`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1f2a22] mb-1">
                    {t(lang, 'पालिका / स्थान', 'Municipality / Locality')}
                  </label>
                  <input
                    type="text"
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    placeholder={t(lang, 'जस्तै: भरतपुर महानगरपालिका', 'e.g. Bharatpur Metropolitan')}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6dbd2] bg-white text-sm"
                    maxLength={100}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1f2a22] mb-1">
                    {t(lang, 'जग्गा नाप्ने एकाइ', 'Preferred Farm Unit')}
                  </label>
                  <select
                    value={defaultUnit}
                    onChange={(e) => setDefaultUnit(e.target.value as AreaUnit)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#d6dbd2] bg-white text-sm"
                  >
                    <option value="ropani">{t(lang, 'रोपनी (Ropani)', 'Ropani')}</option>
                    <option value="bigha">{t(lang, 'बिघा (Bigha)', 'Bigha')}</option>
                    <option value="hectare">{t(lang, 'हेक्टर (Hectare)', 'Hectare')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1f2a22] mb-1">
                    {t(lang, 'खेतीको प्रकार', 'Farming Type')}
                  </label>
                  <select
                    value={farmingType}
                    onChange={(e) => setFarmingType(e.target.value as FarmerProfile['farmingType'])}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#d6dbd2] bg-white text-sm"
                  >
                    <option value="mixed">{t(lang, 'मिश्रित खेती', 'Mixed')}</option>
                    <option value="subsistence">{t(lang, 'निर्वाहमुखी', 'Subsistence')}</option>
                    <option value="commercial">{t(lang, 'व्यावसायिक', 'Commercial')}</option>
                    <option value="organic">{t(lang, 'प्राङ्गारिक (अर्ग्यानिक)', 'Organic')}</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-5 rounded-lg bg-[#1b6b44] hover:bg-[#145234] text-white text-sm font-semibold transition-colors"
            >
              {t(lang, 'प्रोफाइल सुरक्षित गरी सुरु गर्नुहोस्', 'Save Profile & Continue')}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
