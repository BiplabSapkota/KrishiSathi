import React, { useCallback, useEffect, useState } from 'react';
import { CloudRain, Droplets, Loader2, RefreshCw, ShieldAlert, Sprout, Volume2, VolumeX, Wind } from 'lucide-react';
import type { Language, WeatherPayload } from '../types/smartKrishi';
import { describeWmoWeatherCode, NEPAL_DISTRICTS } from '../data/nepalReference';
import { fetchLiveWeather } from '../services/api';
import { t } from '../data/translations';
import { HumidityRing, WeatherIllustration } from '../components/FarmVisuals';
import { useVoiceEngine } from '../hooks/useVoiceEngine';

interface WeatherProps {
  lang: Language;
  defaultDistrictSlug: string;
}

export const Weather: React.FC<WeatherProps> = ({ lang, defaultDistrictSlug }) => {
  const [districtSlug, setDistrictSlug] = useState(defaultDistrictSlug || 'kathmandu');
  const [data, setData] = useState<WeatherPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [speakNotice, setSpeakNotice] = useState<string | null>(null);

  const voice = useVoiceEngine(lang);

  const loadWeather = useCallback(
    async (slug: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchLiveWeather(slug);
        setData(res);
      } catch (err) {
        setData(null);
        setError(
          err instanceof Error
            ? err.message
            : t(lang, 'प्रत्यक्ष मौसम जानकारी उपलब्ध छैन।', 'Live weather data is currently unavailable.')
        );
      } finally {
        setLoading(false);
      }
    },
    [lang]
  );

  useEffect(() => {
    loadWeather(districtSlug);
  }, [districtSlug, loadWeather]);

  const currentTemp = data?.current?.temperature_2m ?? 0;
  const currentHumidity = data?.current?.relative_humidity_2m ?? 0;
  const currentWind = data?.current?.wind_speed_10m ?? 0;
  const currentRain = data?.current?.precipitation ?? 0;
  const todayRainProb = data?.daily?.precipitation_probability_max?.[0] ?? 0;

  const farmerTips = [
    {
      title: t(lang, 'सिँचाइ सल्लाह', 'Watering Advice'),
      icon: Droplets,
      color: todayRainProb >= 60 ? 'bg-[#e9f3fa] text-[#164568]' : 'bg-[#e6f3ec] text-[#145234]',
      body:
        todayRainProb >= 60
          ? t(lang, `आज पानी पर्ने सम्भावना ${todayRainProb}% छ। अतिरिक्त पानी नलगाउनुहोस्।`, `Rain chance is ${todayRainProb}% today. Hold off on extra watering.`)
          : currentTemp >= 30
            ? t(lang, 'गर्मी बढी छ — बिहान सबेरै वा साँझपख मात्र सिँचाइ गर्नुहोस्।', 'Warm day — irrigate early morning or late evening.')
            : t(lang, 'माटोको चिस्यान हेरी आवश्यकतानुसार मात्र पानी दिनुहोस्।', 'Check soil moisture and water only as needed.'),
    },
    {
      title: t(lang, 'हावामा चिस्यान (ढुसी जोखिम)', 'Humidity & Fungal Risk'),
      icon: ShieldAlert,
      color: currentHumidity >= 80 ? 'bg-[#fef4e2] text-[#7c3b07]' : 'bg-[#f3f6f1] text-[#1d2820]',
      body:
        currentHumidity >= 80
          ? t(
              lang,
              `आर्द्रता उच्च (${Math.round(currentHumidity)}%) छ। पातमा ढुसी/डढुवाको सम्भावना बढ्न सक्छ — हावा खेल्न दिनुहोस्।`,
              `High humidity (${Math.round(currentHumidity)}%) increases fungal blight risk — ensure good airflow.`
            )
          : currentHumidity < 40
            ? t(
                lang,
                `हावा सुक्खा (${Math.round(currentHumidity)}%) छ। मल्चिङ र चिस्यान जोगाउने काम उपयोगी हुन्छ।`,
                `Dry air (${Math.round(currentHumidity)}%) — mulching helps conserve moisture.`
              )
            : t(
                lang,
                `आर्द्रता सन्तुलित (${Math.round(currentHumidity)}%) छ। बालीको वृद्धि अनुकूल रहन्छ।`,
                `Balanced humidity (${Math.round(currentHumidity)}%) for crop growth.`
              ),
    },
    {
      title: t(lang, 'काम र स्प्रे समय', 'Field Work & Spraying'),
      icon: Sprout,
      color: currentWind >= 18 || todayRainProb >= 60 ? 'bg-[#fef4e2] text-[#7c3b07]' : 'bg-[#e6f3ec] text-[#145234]',
      body:
        currentWind >= 18
          ? t(lang, `हावा तेज (${currentWind} km/h) छ। कुनै पनि झोल छर्किने काम स्थगित गर्नुहोस्।`, `Windy (${currentWind} km/h). Avoid spraying liquids today.`)
          : todayRainProb >= 60
            ? t(lang, 'वर्षाको सम्भावना हुँदा बालीमा औषधि/मल छर्न उपयुक्त हुँदैन।', 'Avoid foliar sprays before expected rain.')
            : t(lang, 'हावा शान्त र वर्षा कम भएकोले खेत गोडमेल गर्न अनुकूल समय छ।', 'Calm conditions suitable for weeding and scouting.'),
    },
  ];

  const handleListenSummary = () => {
    if (!data?.current) return;
    if (voice.isSpeaking) {
      voice.stopSpeaking();
      return;
    }
    setSpeakNotice(null);
    const place = lang === 'ne' ? data.district.nameNe : data.district.nameEn;
    const summary =
      lang === 'ne'
        ? `${place} मा अहिले तापक्रम ${Math.round(currentTemp)} डिग्री सेल्सियस छ। हावामा आर्द्रता ${Math.round(currentHumidity)} प्रतिशत छ। आज वर्षाको सम्भावना ${todayRainProb} प्रतिशत छ।`
        : `In ${place}, current temperature is ${Math.round(currentTemp)} degrees Celsius, humidity is ${Math.round(currentHumidity)} percent, and today's rain chance is ${todayRainProb} percent.`;
    const res = voice.speakText(summary, lang);
    if (!res.spoke && res.reason) {
      setSpeakNotice(res.reason);
    }
  };

  return (
    <div className="space-y-6">
      {/* Friendly District Selector Bar */}
      <div className="bg-white border border-[#e0e5dc] rounded-2xl p-4 sm:p-5 flex flex-wrap items-end justify-between gap-4">
        <div className="w-full sm:w-80">
          <label className="block text-sm font-semibold text-[#1d2820] mb-1.5">
            {t(lang, 'आफ्नो जिल्ला छान्नुहोस्', 'Choose Your District')}
          </label>
          <select
            value={districtSlug}
            onChange={(e) => setDistrictSlug(e.target.value)}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[#cfd7cc] bg-white text-base font-medium"
          >
            {NEPAL_DISTRICTS.map((d) => (
              <option key={d.slug} value={d.slug}>
                {lang === 'ne' ? `${d.nameNe} (${d.provinceNe})` : `${d.nameEn} (${d.provinceEn})`}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {data?.current && (
            <button
              type="button"
              onClick={handleListenSummary}
              className="min-h-[46px] inline-flex items-center gap-2 px-4 rounded-xl bg-[#e6f3ec] text-[#145234] hover:bg-[#d4eadf] text-sm font-semibold transition-colors"
            >
              {voice.isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{voice.isSpeaking ? t(lang, 'रोक्नुहोस्', 'Stop') : t(lang, 'मौसम सुन्नुहोस्', 'Read Aloud')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => loadWeather(districtSlug)}
            disabled={loading}
            className="min-h-[46px] inline-flex items-center gap-2 px-4 rounded-xl border border-[#cfd7cc] bg-white hover:bg-[#f2f5f0] text-sm font-semibold disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{t(lang, 'ताजा गर्नुहोस्', 'Refresh')}</span>
          </button>
        </div>
      </div>

      {speakNotice && (
        <p className="text-xs text-[#b45309] bg-[#fef6e7] border border-[#f5dfa8] rounded-xl px-4 py-2.5">
          {speakNotice}
        </p>
      )}

      {loading && (
        <div className="bg-white border border-[#e0e5dc] rounded-2xl p-14 flex flex-col items-center justify-center gap-3 text-sm text-[#4f5e53]">
          <Loader2 className="w-7 h-7 animate-spin text-[#1b6b44]" />
          <span>{t(lang, 'प्रत्यक्ष मौसम र आर्द्रता ल्याइँदैछ...', 'Loading live weather and humidity...')}</span>
        </div>
      )}

      {!loading && error && (
        <div className="bg-white border border-[#f5c7c7] rounded-2xl p-8 text-center space-y-3">
          <CloudRain className="w-9 h-9 text-[#b91c1c] mx-auto" />
          <h2 className="text-lg font-bold text-[#1d2820]">
            {t(lang, 'मौसम जानकारी अहिले उपलब्ध छैन', 'Live weather unavailable')}
          </h2>
          <p className="text-sm text-[#4f5e53] max-w-md mx-auto">{error}</p>
        </div>
      )}

      {!loading && data && data.current && (
        <>
          {/* Hero Live Weather + Animated Humidity Ring */}
          <section className="bg-white border border-[#e0e5dc] rounded-2xl p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className="animate-sk-float shrink-0">
                  <WeatherIllustration code={data.current.weather_code} size={92} />
                </div>
                <div>
                  <div className="text-sm font-medium text-[#4f5e53]">
                    {lang === 'ne' ? data.district.nameNe : data.district.nameEn}
                  </div>
                  <div className="text-5xl font-bold font-mono tabular-nums text-[#1d2820] leading-tight">
                    {Math.round(currentTemp)}°C
                  </div>
                  <div className="text-base font-semibold text-[#1b6b44] mt-0.5">
                    {describeWmoWeatherCode(data.current.weather_code, lang)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 justify-around sm:justify-end">
                <HumidityRing value={currentHumidity} label={t(lang, 'हावामा आर्द्रता', 'Humidity')} />
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2.5">
                    <CloudRain className="w-5 h-5 text-[#1e6091]" />
                    <div>
                      <div className="text-xs text-[#4f5e53]">{t(lang, 'वर्षा सम्भावना (आज)', 'Rain Chance')}</div>
                      <div className="font-bold font-mono tabular-nums text-[#1d2820]">{todayRainProb}% ({currentRain} mm)</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Wind className="w-5 h-5 text-[#4f5e53]" />
                    <div>
                      <div className="text-xs text-[#4f5e53]">{t(lang, 'हावाको गति', 'Wind Speed')}</div>
                      <div className="font-bold font-mono tabular-nums text-[#1d2820]">{currentWind} km/h</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#e8ece5] text-xs text-[#4f5e53] flex flex-wrap items-center justify-between gap-2">
              <span>
                {t(lang, 'प्रत्यक्ष स्रोत:', 'Live Source:')}{' '}
                <a href={data.sourceUrl} target="_blank" rel="noreferrer" className="font-semibold text-[#1b6b44] hover:underline">
                  {data.source}
                </a>
              </span>
              <span className="tabular-nums">
                {t(lang, 'अद्यावधिक:', 'Updated:')}{' '}
                {new Date(data.updatedAt).toLocaleTimeString(lang === 'ne' ? 'ne-NP' : 'en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </section>

          {/* Plain-Language Farmer Action Cards */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {farmerTips.map((tip) => {
              const Icon = tip.icon;
              return (
                <div key={tip.title} className={`rounded-2xl p-5 space-y-2 ${tip.color}`}>
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{tip.title}</span>
                  </div>
                  <p className="text-sm leading-relaxed opacity-95">{tip.body}</p>
                </div>
              );
            })}
          </section>

          {/* Visual Next 12 Hours Humidity & Rain Bar Strip */}
          {data.next12Hours.length > 0 && (
            <section className="bg-white border border-[#e0e5dc] rounded-2xl p-5 space-y-4">
              <h3 className="text-base font-bold text-[#1d2820]">
                {t(lang, 'आगामी घण्टाको तापक्रम, आर्द्रता र वर्षा सम्भावना', 'Hourly Temperature, Humidity & Rain')}
              </h3>
              <div className="overflow-x-auto pb-2">
                <div className="flex gap-3 min-w-max">
                  {data.next12Hours.map((slot) => {
                    const hrLabel = slot.time.split('T')[1]?.slice(0, 5) ?? '';
                    const hum = Math.max(0, Math.min(100, slot.humidity ?? 0));
                    const rain = Math.max(0, Math.min(100, slot.rainChance ?? 0));
                    return (
                      <div
                        key={slot.time}
                        className="w-20 rounded-xl bg-[#f7f9f5] border border-[#e4e9e1] p-2.5 flex flex-col items-center gap-2 text-center"
                      >
                        <div className="text-[11px] font-mono text-[#4f5e53] tabular-nums">{hrLabel}</div>
                        <div className="text-sm font-bold font-mono tabular-nums text-[#1d2820]">
                          {slot.temperature !== null ? `${Math.round(slot.temperature)}°` : '—'}
                        </div>
                        <div className="flex items-end gap-1.5 h-16 w-full justify-center">
                          <div
                            title={`${t(lang, 'आर्द्रता', 'Humidity')}: ${hum}%`}
                            className="w-3 bg-[#1e6091] rounded-t-sm transition-all duration-500"
                            style={{ height: `${Math.max(10, hum)}%` }}
                          />
                          <div
                            title={`${t(lang, 'वर्षा', 'Rain')}: ${rain}%`}
                            className="w-3 bg-[#60a5fa] rounded-t-sm transition-all duration-500"
                            style={{ height: `${Math.max(8, rain)}%` }}
                          />
                        </div>
                        <div className="text-[10px] font-mono text-[#1e6091] tabular-nums">
                          {hum}% / {rain}%
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-[#4f5e53]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#1e6091] inline-block" />
                  {t(lang, 'आर्द्रता (%)', 'Humidity (%)')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#60a5fa] inline-block" />
                  {t(lang, 'वर्षा सम्भावना (%)', 'Rain Chance (%)')}
                </span>
              </div>
            </section>
          )}

          {/* 5-Day Visual Forecast Cards */}
          {data.daily?.time && (
            <section className="space-y-3">
              <h3 className="text-base font-bold text-[#1d2820]">
                {t(lang, 'आगामी ५ दिनको मौसम', '5-Day Forecast')}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {data.daily.time.map((dateStr, idx) => (
                  <div
                    key={dateStr}
                    className="bg-white border border-[#e0e5dc] rounded-2xl p-4 flex flex-col items-center text-center gap-2"
                  >
                    <div className="text-xs font-mono font-semibold text-[#4f5e53] tabular-nums">
                      {dateStr.slice(5)}
                    </div>
                    <WeatherIllustration code={data.daily?.weather_code?.[idx]} size={52} />
                    <div className="text-xs font-medium text-[#1d2820]">
                      {describeWmoWeatherCode(data.daily?.weather_code?.[idx], lang)}
                    </div>
                    <div className="font-mono text-sm font-bold tabular-nums text-[#1d2820]">
                      {Math.round(data.daily?.temperature_2m_min?.[idx] ?? 0)}° /{' '}
                      <span className="text-[#1b6b44]">
                        {Math.round(data.daily?.temperature_2m_max?.[idx] ?? 0)}°C
                      </span>
                    </div>
                    <div className="text-[11px] text-[#1e6091] font-mono tabular-nums">
                      {t(lang, 'वर्षा:', 'Rain:')} {data.daily?.precipitation_probability_max?.[idx] ?? 0}%
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
