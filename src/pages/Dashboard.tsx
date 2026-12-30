import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CloudRain,
  Droplets,
  MessageSquareText,
  PhoneCall,
  Sprout,
  Store,
  UserCheck,
} from 'lucide-react';
import type {
  Conversation,
  CropRecord,
  ExpertCase,
  FarmerProfile,
  FarmPlot,
  Language,
  LiveMarketPayload,
  PageRoute,
  WeatherPayload,
} from '../types/smartKrishi';
import { describeWmoWeatherCode, getDistrictName } from '../data/nepalReference';
import { fetchLiveMarketPrices, fetchLiveWeather } from '../services/api';
import { formatCaseStatus, t } from '../data/translations';
import { WeatherIllustration } from '../components/FarmVisuals';

interface DashboardProps {
  lang: Language;
  profile: FarmerProfile;
  farms: FarmPlot[];
  crops: CropRecord[];
  conversations: Conversation[];
  cases: ExpertCase[];
  onNavigate: (route: PageRoute) => void;
  onOpenConversation: (conversationId: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  lang,
  profile,
  farms,
  crops,
  conversations,
  cases,
  onNavigate,
  onOpenConversation,
}) => {
  const [weather, setWeather] = useState<WeatherPayload | null>(null);
  const [market, setMarket] = useState<LiveMarketPayload | null>(null);

  useEffect(() => {
    let active = true;
    fetchLiveWeather(profile.districtSlug)
      .then((data) => {
        if (active) setWeather(data);
      })
      .catch(() => {});

    fetchLiveMarketPrices(lang)
      .then((data) => {
        if (active) setMarket(data);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [profile.districtSlug, lang]);

  const districtLabel = getDistrictName(profile.districtSlug, lang);
  const humidity = weather?.current?.relative_humidity_2m;
  const temp = weather?.current?.temperature_2m;
  const rainProb = weather?.daily?.precipitation_probability_max?.[0];
  const openCases = cases.filter((c) => c.status !== 'resolved');

  const quickFarmTip = (() => {
    if (!weather?.current) {
      return t(
        lang,
        'आजको मौसम र बजार भाउ हेर्न तलको ठूलो कार्ड थिच्नुहोस्।',
        'Tap any large card below for live weather, crop prices, or help.'
      );
    }
    if ((rainProb ?? 0) >= 60) {
      return t(
        lang,
        'आज पानी पर्ने सम्भावना धेरै छ — औषधि छर्ने र अतिरिक्त सिँचाइ रोक्नुहोस्।',
        'High chance of rain today — pause spraying and extra watering.'
      );
    }
    if ((humidity ?? 0) >= 80) {
      return t(
        lang,
        `आर्द्रता उच्च (${Math.round(humidity ?? 0)}%) छ — टनेल र बालीमा हावा खेल्न दिनुहोस्।`,
        `Humidity is high (${Math.round(humidity ?? 0)}%) — ventilate tunnels to reduce fungal risk.`
      );
    }
    if ((temp ?? 0) >= 32) {
      return t(
        lang,
        'आज गर्मी धेरै छ — बिहान वा साँझपख मात्र बालीमा सिँचाइ गर्नुहोस्।',
        'Hot day ahead — water crops early morning or late evening.'
      );
    }
    return t(
      lang,
      'आज खेतको नियमित अनुगमन र गोडमेलका लागि अनुकूल मौसम छ।',
      'Favorable conditions today for field inspection and light farm work.'
    );
  })();

  const highlightedPrice = market?.items.find((i) =>
    /(गोलभेडा|टमाटर|tomato)/i.test(i.commodity)
  ) ?? market?.items[0];

  return (
    <div className="space-y-6">
      {/* Warm, Visual Greeting + Live Weather & Humidity Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-[#1b6b44] text-white p-6 lg:p-7">
        <svg
          aria-hidden="true"
          viewBox="0 0 600 220"
          preserveAspectRatio="none"
          className="absolute right-0 bottom-0 h-full w-2/3 opacity-15 pointer-events-none"
        >
          <path d="M120 220 C220 150, 340 165, 600 95 L600 220 Z" fill="#ffffff" />
          <path d="M210 220 C310 175, 430 185, 600 135 L600 220 Z" fill="#d9efe3" />
        </svg>

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-xl">
            <div className="text-xs text-[#d6ede0] font-medium">
              {districtLabel}
              {profile.municipality ? ` · ${profile.municipality}` : ''}
            </div>
            <h2 className="text-2xl lg:text-3xl font-bold devanagari-tight">
              {t(lang, `नमस्ते ${profile.name}!`, `Namaste, ${profile.name}!`)}
            </h2>
            <p className="text-sm lg:text-base text-[#e8f5ee] leading-relaxed">
              {quickFarmTip}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('weather')}
            className="sk-tile shrink-0 bg-white/15 hover:bg-white/22 backdrop-blur-xs border border-white/25 rounded-2xl p-4 flex items-center gap-4 text-left"
          >
            <div className="animate-sk-float shrink-0">
              <WeatherIllustration code={weather?.current?.weather_code} size={62} />
            </div>
            <div>
              <div className="text-3xl font-bold font-mono tabular-nums leading-none">
                {temp !== undefined ? `${Math.round(temp)}°C` : '—'}
              </div>
              <div className="text-xs text-[#e8f5ee] mt-1 flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5" />
                <span className="tabular-nums">
                  {t(lang, 'आर्द्रता:', 'Humidity:')} {humidity !== undefined ? `${Math.round(humidity)}%` : '—'}
                </span>
              </div>
              <div className="text-[11px] text-[#d6ede0] mt-0.5">
                {weather?.current
                  ? describeWmoWeatherCode(weather.current.weather_code, lang)
                  : t(lang, 'मौसम लोड हुँदै...', 'Loading live weather...')}
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Big Friendly Visual Action Tiles (Easy for low digital literacy) */}
      <section className="space-y-3">
        <h3 className="text-base font-bold text-[#1d2820]">
          {t(lang, 'के गर्न चाहनुहुन्छ? थिच्नुहोस्', 'What would you like to do? Tap a card')}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* 1. Talk Live Voice */}
          <button
            type="button"
            onClick={() => onNavigate('voice')}
            className="sk-tile text-left bg-[#e6f3ec] border-2 border-[#b6dbc7] hover:border-[#1b6b44] rounded-2xl p-5 flex items-start gap-4 min-h-[112px]"
          >
            <div className="w-13 h-13 rounded-2xl bg-[#1b6b44] text-white flex items-center justify-center shrink-0">
              <PhoneCall className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <div className="text-lg font-bold text-[#145234]">
                {t(lang, 'बोलेर सोध्नुहोस्', 'Speak to Live AI')}
              </div>
              <p className="text-xs text-[#2b4c39] leading-snug">
                {t(lang, 'टाइप नगरी नेपालीमै कुरा गर्नुहोस् (कृत्रिम कल)', 'No typing — talk directly in Nepali (simulated call)')}
              </p>
            </div>
          </button>

          {/* 2. Check Crop Photo */}
          <button
            type="button"
            onClick={() => onNavigate('crop-health')}
            className="sk-tile text-left bg-[#fef4e2] border-2 border-[#f2d59c] hover:border-[#b45309] rounded-2xl p-5 flex items-start gap-4 min-h-[112px]"
          >
            <div className="w-13 h-13 rounded-2xl bg-[#b45309] text-white flex items-center justify-center shrink-0">
              <Camera className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <div className="text-lg font-bold text-[#7c3b07]">
                {t(lang, 'फोटोबाट रोग जाँच', 'Check Crop Photo')}
              </div>
              <p className="text-xs text-[#6e451d] leading-snug">
                {t(lang, 'पात वा बालीको फोटो राखी प्रारम्भिक सल्लाह लिनुहोस्', 'Snap a leaf photo for cautious preliminary advice')}
              </p>
            </div>
          </button>

          {/* 3. Live Market Prices */}
          <button
            type="button"
            onClick={() => onNavigate('market')}
            className="sk-tile text-left bg-white border-2 border-[#dce3d8] hover:border-[#1b6b44] rounded-2xl p-5 flex items-start gap-4 min-h-[112px]"
          >
            <div className="w-13 h-13 rounded-2xl bg-[#1d4e6f] text-white flex items-center justify-center shrink-0">
              <Store className="w-7 h-7" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-lg font-bold text-[#1d2820]">
                {t(lang, 'आजको बजार भाउ', 'Today’s Market Prices')}
              </div>
              <p className="text-xs text-[#4f5e53] leading-snug">
                {highlightedPrice
                  ? `${highlightedPrice.commodity}: रू ${highlightedPrice.avgPrice}/${highlightedPrice.unit}`
                  : t(lang, 'कालीमाटीको प्रत्यक्ष थोक मूल्य हेर्नुहोस्', 'Live Kalimati wholesale prices')}
              </p>
            </div>
          </button>

          {/* 4. Live Weather & Humidity */}
          <button
            type="button"
            onClick={() => onNavigate('weather')}
            className="sk-tile text-left bg-[#e9f3fa] border-2 border-[#bedaf0] hover:border-[#1e6091] rounded-2xl p-5 flex items-start gap-4 min-h-[112px]"
          >
            <div className="w-13 h-13 rounded-2xl bg-[#1e6091] text-white flex items-center justify-center shrink-0">
              <CloudRain className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <div className="text-lg font-bold text-[#164568]">
                {t(lang, 'मौसम र आर्द्रता', 'Weather & Humidity')}
              </div>
              <p className="text-xs text-[#2b5270] leading-snug tabular-nums">
                {weather?.current
                  ? `${Math.round(temp ?? 0)}°C · ${t(lang, 'आर्द्रता', 'Humidity')} ${Math.round(humidity ?? 0)}% · ${t(lang, 'वर्षा', 'Rain')} ${rainProb ?? 0}%`
                  : t(lang, 'आफ्नो जिल्लाको प्रत्यक्ष मौसम र सल्लाह', 'Live temperature, humidity & rain forecast')}
              </p>
            </div>
          </button>

          {/* 5. Ask AI Chat */}
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="sk-tile text-left bg-white border-2 border-[#dce3d8] hover:border-[#1b6b44] rounded-2xl p-5 flex items-start gap-4 min-h-[112px]"
          >
            <div className="w-13 h-13 rounded-2xl bg-[#276c4a] text-white flex items-center justify-center shrink-0">
              <MessageSquareText className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <div className="text-lg font-bold text-[#1d2820]">
                {t(lang, 'लेखेर सोध्नुहोस्', 'Ask AI in Text')}
              </div>
              <p className="text-xs text-[#4f5e53] leading-snug">
                {t(lang, 'नेपालीमा प्रश्न लेख्नुहोस्, तुरुन्त प्रत्यक्ष जवाफ आउँछ', 'Get streaming step-by-step crop guidance')}
              </p>
            </div>
          </button>

          {/* 6. My Farm & Crops */}
          <button
            type="button"
            onClick={() => onNavigate('farm')}
            className="sk-tile text-left bg-white border-2 border-[#dce3d8] hover:border-[#1b6b44] rounded-2xl p-5 flex items-start gap-4 min-h-[112px]"
          >
            <div className="w-13 h-13 rounded-2xl bg-[#5b6f38] text-white flex items-center justify-center shrink-0">
              <Sprout className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <div className="text-lg font-bold text-[#1d2820]">
                {t(lang, 'मेरो खेत र बाली', 'My Farm & Crops')}
              </div>
              <p className="text-xs text-[#4f5e53] leading-snug tabular-nums">
                {farms.length} {t(lang, 'खेत', 'plots')} · {crops.length} {t(lang, 'बाली दर्ता', 'crops saved')}
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Quiet Bottom Activity Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 bg-white border border-[#e0e5dc] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#e8ece5]">
            <h3 className="text-sm font-bold text-[#1d2820]">
              {t(lang, 'हालैका कुराकानीहरू', 'Recent Conversations')}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="text-xs font-semibold text-[#1b6b44] hover:underline inline-flex items-center gap-1"
            >
              <span>{t(lang, 'सबै', 'See all')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {conversations.length === 0 ? (
            <p className="text-sm text-[#4f5e53] py-4">
              {t(lang, 'अहिलेसम्म कुनै प्रश्न सोधिएको छैन। माथिको "बोलेर सोध्नुहोस्" वा "लेखेर सोध्नुहोस्" थिच्नुहोस्।', 'No conversations yet. Tap Speak or Ask AI above to start.')}
            </p>
          ) : (
            <div className="divide-y divide-[#eef1eb]">
              {conversations.slice(0, 3).map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onOpenConversation(conv.id)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#f6f8f4] -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#1d2820] truncate">{conv.title}</div>
                    <div className="text-xs text-[#4f5e53]">
                      {conv.channel === 'voice_helpline'
                        ? t(lang, 'भ्वाइस कल', 'Voice call')
                        : t(lang, 'पाठ च्याट', 'Chat')}
                      {conv.cropLabel ? ` · ${conv.cropLabel}` : ''}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#4f5e53] shrink-0" />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-[#e0e5dc] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#e8ece5]">
            <h3 className="text-sm font-bold text-[#1d2820] flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-[#1d4e6f]" />
              <span>{t(lang, 'विशेषज्ञ सल्लाह', 'Expert Mentorship')}</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('mentorship')}
              className="text-xs font-semibold text-[#1d4e6f] hover:underline"
            >
              {t(lang, 'खोल्नुहोस्', 'Open')}
            </button>
          </div>
          {cases.length === 0 ? (
            <p className="text-sm text-[#4f5e53] py-4">
              {t(lang, 'कुनै केस पठाइएको छैन।', 'No cases submitted yet.')}
            </p>
          ) : (
            <div className="space-y-2.5">
              <div className="text-xs text-[#4f5e53]">
                {openCases.length} {t(lang, 'सक्रिय केस समीक्षामा', 'active case(s)')}
              </div>
              {cases.slice(0, 2).map((item) => (
                <div key={item.id} className="text-sm bg-[#f7f9f5] rounded-xl p-3">
                  <div className="font-semibold text-[#1d2820] truncate">{item.title}</div>
                  <div className="text-xs text-[#1d4e6f] mt-0.5">
                    {item.cropName} · {formatCaseStatus(item.status, lang)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
