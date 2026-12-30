import React, { useState } from 'react';
import { Globe, Loader2, Lock, Sprout, TrendingUp, CloudSun, Sparkles } from 'lucide-react';
import type { Language } from '../types/krishi';

interface AuthGateProps {
  lang: Language;
  onToggleLang: () => void;
  onSignIn: () => Promise<void>;
}

export const AuthGate: React.FC<AuthGateProps> = ({ lang, onToggleLang, onSignIn }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    setBusy(true);
    try {
      await onSignIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed')) {
        setError(lang === 'ne' ? 'साइन-इन विन्डो बन्द भयो। कृपया पुनः प्रयास गर्नुहोस्।' : 'Sign-in window was closed. Please try again.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f7f2] flex flex-col">
      <header className="px-6 py-4 flex items-center justify-between max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#1b6b44] text-white flex items-center justify-center">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold text-[#1d2820] leading-none">
              {lang === 'ne' ? 'कृषि (KRISHI)' : 'KRISHI (कृषि)'}
            </div>
            <div className="text-[11px] text-[#4f5e53] mt-0.5">
              {lang === 'ne' ? 'बाली प्रगति निगरानी प्रणाली' : 'Crop Progress Monitoring System'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleLang}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#dce3d8] bg-white hover:bg-[#edf2ec] text-xs font-semibold text-[#1d2820]"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{lang === 'ne' ? 'EN' : 'नेपाली'}</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1d2820] leading-tight devanagari-tight">
              {lang === 'ne'
                ? 'हरेक चरणको निगरानी। हरेक परिवर्तनको बुझाइ। अर्को सही कदम।'
                : 'Track every stage. Understand every change. Recommend the next action.'}
            </h1>
            <p className="text-base text-[#4f5e53] leading-relaxed max-w-xl">
              {lang === 'ne'
                ? 'नेपालका किसानहरूका लागि बाली दर्ता, मल तथा सिँचाइ इतिहास, प्रत्यक्ष मौसम, कालीमाटी बजार भाउ र एआई कृषि सल्लाहकार एउटै सुरक्षित प्रणालीमा।'
                : 'Private, persistent crop lifecycle monitoring for Nepal — from planting and fertilizer history to real-time weather, Kalimati market prices, harvest forecasts, and crop-aware AI guidance.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {[
                { icon: Sprout, ne: 'बाली जीवनचक्र', en: 'Lifecycle Tracking' },
                { icon: Sparkles, ne: 'सन्दर्भित एआई सल्लाह', en: 'Crop-Aware AI' },
                { icon: CloudSun, ne: 'प्रत्यक्ष मौसम र बजार', en: 'Live Weather & Market' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.en} className="bg-white border border-[#e0e5dc] rounded-2xl p-4 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#e6f3ec] text-[#1b6b44] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold text-[#1d2820]">
                      {lang === 'ne' ? item.ne : item.en}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white border border-[#dce3d8] rounded-3xl p-7 space-y-5 shadow-sm">
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-[#1d2820]">
                  {lang === 'ne' ? 'किसान खातामा प्रवेश गर्नुहोस्' : 'Sign in to Your Farm Workspace'}
                </h2>
                <p className="text-xs text-[#4f5e53] leading-relaxed">
                  {lang === 'ne'
                    ? 'तपाईंको खेत, बाली, मल इतिहास र सल्लाहहरू Google खातामार्फत निजी र सुरक्षित रूपमा क्लाउडमा सुरक्षित रहन्छन्।'
                    : 'Your fields, crops, fertilizer records, and AI consultations stay private and synced across devices via Firebase.'}
                </p>
              </div>

              {error && (
                <div className="rounded-xl bg-[#fdeeee] border border-[#f5c7c7] px-3.5 py-2.5 text-xs text-[#b91c1c]">
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={handleLogin}
                disabled={busy}
                className="w-full min-h-[52px] px-5 rounded-2xl bg-[#1b6b44] hover:bg-[#145234] active:scale-[0.99] text-white font-semibold text-sm inline-flex items-center justify-center gap-2.5 transition-all disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{lang === 'ne' ? 'जोडिँदैछ...' : 'Signing in...'}</span>
                  </>
                ) : (
                  <>
                    <TrendingUp className="w-4 h-4" />
                    <span>{lang === 'ne' ? 'Google बाट साइन इन गर्नुहोस्' : 'Continue with Google'}</span>
                  </>
                )}
              </button>

              <div className="flex items-start gap-2 text-[11px] text-[#4f5e53] pt-1">
                <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#1b6b44]" />
                <span>
                  {lang === 'ne'
                    ? 'प्रत्येक किसानको कृषि विवरण अर्को किसानले हेर्न सक्दैन।'
                    : 'Owner-level Firestore security ensures strict privacy for every farmer account.'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
