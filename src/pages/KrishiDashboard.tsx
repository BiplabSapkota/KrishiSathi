import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Camera,
  CheckCircle2,
  ClipboardList,
  Droplets,
  FlaskConical,
  PhoneCall,
  Plus,
  Sparkles,
  Sprout,
  Store,
  TrendingUp,
} from 'lucide-react';
import type {
  AiRecommendationRecord,
  CropActivityRecord,
  CropRecordV2,
  FarmRecord,
  FertilizerRecord,
  FieldRecord,
  KrishiRoute,
  Language,
  UserProfile,
} from '../types/krishi';
import type { LiveMarketPayload, WeatherPayload } from '../types/smartKrishi';
import { computeCropProgress } from '../data/cropProfiles';
import { formatHealthStatus, formatPriority, t } from '../data/krishiTranslations';
import { describeWmoWeatherCode, getDistrictName } from '../data/nepalReference';
import { fetchLiveMarketPrices, fetchLiveWeather } from '../services/api';
import { CropIllustration } from '../components/CropIllustration';
import { HumidityRing, WeatherIllustration } from '../components/FarmVisuals';

interface KrishiDashboardProps {
  lang: Language;
  profile: UserProfile;
  farms: FarmRecord[];
  fields: FieldRecord[];
  crops: CropRecordV2[];
  activities: CropActivityRecord[];
  fertilizers: FertilizerRecord[];
  recommendations: AiRecommendationRecord[];
  onNavigate: (route: KrishiRoute) => void;
  onSelectCrop: (cropId: string) => void;
  onQuickAddCrop: () => void;
}

export const KrishiDashboard: React.FC<KrishiDashboardProps> = ({
  lang,
  profile,
  fields,
  crops,
  activities,
  fertilizers,
  recommendations,
  onNavigate,
  onSelectCrop,
  onQuickAddCrop,
}) => {
  const [weather, setWeather] = useState<WeatherPayload | null>(null);
  const [market, setMarket] = useState<LiveMarketPayload | null>(null);

  useEffect(() => {
    let active = true;
    fetchLiveWeather(profile.districtSlug)
      .then((w) => {
        if (active) setWeather(w);
      })
      .catch(() => {
        if (active) setWeather(null);
      });
    fetchLiveMarketPrices(lang)
      .then((m) => {
        if (active) setMarket(m);
      })
      .catch(() => {
        if (active) setMarket(null);
      });
    return () => {
      active = false;
    };
  }, [profile.districtSlug, lang]);

  const activeCrops = crops.filter((c) => c.status === 'active');
  const cropWithProgress = activeCrops.map((crop) => ({
    crop,
    progress: computeCropProgress(crop),
  }));

  const approachingHarvest = cropWithProgress.filter((c) => c.progress.approachingHarvest || c.progress.overdueHarvest);
  const totalEstProductionKg = cropWithProgress.reduce((sum, c) => sum + c.progress.estimatedYieldKg, 0);
  const pendingRecs = recommendations.filter((r) => r.status === 'pending');
  const recentFertilizers = [...fertilizers]
    .sort((a, b) => b.applicationDate.localeCompare(a.applicationDate))
    .slice(0, 4);
  const recentActivities = [...activities]
    .sort((a, b) => b.activityDate.localeCompare(a.activityDate))
    .slice(0, 4);

  const uniqueFieldNames = new Set([
    ...fields.map((f) => f.id),
    ...crops.map((c) => c.fieldName.toLowerCase()),
  ]).size;

  const humidity = weather?.current?.relative_humidity_2m;
  const temp = weather?.current?.temperature_2m;
  const rainToday = weather?.daily?.precipitation_probability_max?.[0] ?? 0;

  return (
    <div className="space-y-6">
      {/* Greeting + Live Weather & Quick Add */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#193d2b] text-white rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#b5dec4]">
                {getDistrictName(profile.districtSlug, lang)}
                {profile.municipality ? ` · ${profile.municipality}` : ''}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold leading-tight devanagari-tight">
                {t(lang, `नमस्ते, ${profile.name}`, `Namaste, ${profile.name}`)}
              </h2>
              <p className="text-sm text-[#d4ecdc] max-w-md">
                {activeCrops.length > 0
                  ? t(
                      lang,
                      `तपाईंका ${activeCrops.length} वटा सक्रिय बालीहरू निगरानीमा छन्।`,
                      `Monitoring ${activeCrops.length} active crop${activeCrops.length === 1 ? '' : 's'} from planting to harvest.`
                    )
                  : t(
                      lang,
                      'सुरु गर्न आफ्नो पहिलो बाली दर्ता गर्नुहोस्।',
                      'Register your first crop to unlock lifecycle tracking and AI recommendations.'
                    )}
              </p>
            </div>
            <button
              type="button"
              onClick={onQuickAddCrop}
              className="min-h-[44px] px-4 rounded-2xl bg-[#2ca165] hover:bg-[#238754] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t(lang, 'बाली थप्नुहोस्', 'Register Crop')}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {[
              { label: t(lang, 'दर्ता खेत', 'Fields'), value: uniqueFieldNames },
              { label: t(lang, 'सक्रिय बाली', 'Active Crops'), value: activeCrops.length },
              { label: t(lang, 'भित्राउने नजिक', 'Near Harvest'), value: approachingHarvest.length },
              {
                label: t(lang, 'अनुमानित उत्पादन', 'Est. Yield'),
                value: totalEstProductionKg >= 1000 ? `${(totalEstProductionKg / 1000).toFixed(1)}t` : `${totalEstProductionKg}kg`,
              },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-2xl bg-white/10 px-3.5 py-3">
                <div className="text-[11px] text-[#c2e4ce]">{kpi.label}</div>
                <div className="text-xl font-bold font-mono tabular-nums mt-0.5">{kpi.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Weather Snapshot */}
        <button
          type="button"
          onClick={() => onNavigate('weather')}
          className="sk-tile lg:col-span-5 bg-white border border-[#e0e5dc] rounded-3xl p-6 text-left flex flex-col justify-between gap-4"
        >
          <div className="flex items-start justify-between gap-3 w-full">
            <div>
              <div className="text-xs font-semibold text-[#1e6091]">
                {t(lang, 'प्रत्यक्ष मौसम (Open-Meteo)', 'Live Weather (Open-Meteo)')}
              </div>
              {weather ? (
                <>
                  <div className="text-3xl font-bold font-mono tabular-nums text-[#1d2820] mt-1">
                    {temp !== undefined ? `${Math.round(temp)}°C` : '--'}
                  </div>
                  <div className="text-xs text-[#4f5e53] mt-0.5">
                    {describeWmoWeatherCode(weather.current?.weather_code, lang)}
                  </div>
                </>
              ) : (
                <div className="text-sm text-[#4f5e53] mt-2">
                  {t(lang, 'मौसम डेटा उपलब्ध भइरहेको...', 'Loading live district weather...')}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {weather && <WeatherIllustration code={weather.current?.weather_code} size={60} />}
              {humidity !== undefined && (
                <HumidityRing value={humidity} label={t(lang, 'आर्द्रता', 'Humidity')} size={68} />
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#4f5e53] pt-3 border-t border-[#eef1eb] w-full">
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-[#1e6091]" />
              {t(lang, `आज वर्षा सम्भावना: ${rainToday}%`, `Rain chance today: ${rainToday}%`)}
            </span>
            <span className="font-semibold text-[#1b6b44] inline-flex items-center gap-1">
              {t(lang, 'हेर्नुहोस्', 'Forecast')}
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>
      </section>

      {/* Farmer-Friendly 1-Tap Visual Action Tiles */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigate('voice')}
          className="sk-tile col-span-2 sm:col-span-1 rounded-3xl bg-[#1b6b44] hover:bg-[#145234] text-white p-5 text-left flex flex-col justify-between gap-3 min-h-[126px] shadow-sm"
        >
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
            <PhoneCall className="w-6 h-6" />
          </div>
          <div>
            <div className="text-base font-bold leading-tight">
              {t(lang, 'बोलेर सोध्नुहोस्', 'Call AI Helper')}
            </div>
            <div className="text-xs text-[#d4ecdc] mt-0.5">
              {t(lang, 'आवाजमै सल्लाह + विशेषज्ञ', 'Live voice + expert forward')}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('advisor')}
          className="sk-tile rounded-3xl bg-[#eef6f1] border-2 border-[#cde3d5] hover:border-[#1b6b44] text-[#145234] p-5 text-left flex flex-col justify-between gap-3 min-h-[126px]"
        >
          <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center">
            <Camera className="w-6 h-6 text-[#1b6b44]" />
          </div>
          <div>
            <div className="text-base font-bold leading-tight">
              {t(lang, 'फोटोबाट जाँच', 'Photo Check')}
            </div>
            <div className="text-xs text-[#3b5c47] mt-0.5">
              {t(lang, 'पात र रोगको संकेत', 'Spots & health advice')}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('crops')}
          className="sk-tile rounded-3xl bg-[#fff7e6] border-2 border-[#f2dca8] hover:border-[#b45309] text-[#78350f] p-5 text-left flex flex-col justify-between gap-3 min-h-[126px]"
        >
          <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center">
            <Sprout className="w-6 h-6 text-[#b45309]" />
          </div>
          <div>
            <div className="text-base font-bold leading-tight">
              {t(lang, 'मेरा बालीहरू', 'My Crops')}
            </div>
            <div className="text-xs text-[#7c531b] mt-0.5">
              {t(lang, `${activeCrops.length} सक्रिय बाली`, `${activeCrops.length} active tracked`)}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('market')}
          className="sk-tile rounded-3xl bg-[#ebf3f8] border-2 border-[#c8dce9] hover:border-[#1d4e6f] text-[#163c56] p-5 text-left flex flex-col justify-between gap-3 min-h-[126px]"
        >
          <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center">
            <Store className="w-6 h-6 text-[#1d4e6f]" />
          </div>
          <div>
            <div className="text-base font-bold leading-tight">
              {t(lang, 'बजार भाउ', 'Market Prices')}
            </div>
            <div className="text-xs text-[#375c75] mt-0.5">
              {t(lang, 'आजको कालीमाटी दर', 'Today’s live Kalimati rates')}
            </div>
          </div>
        </button>
      </section>

      {/* Active Crops Visual Overview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-[#1d2820]">
            {t(lang, 'सक्रिय बालीहरूको अवस्था', 'Active Crops Overview')}
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('crops')}
            className="text-xs font-semibold text-[#1b6b44] hover:underline inline-flex items-center gap-1"
          >
            <span>{t(lang, 'सबै बाली हेर्नुहोस्', 'Manage all crops')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {cropWithProgress.length === 0 ? (
          <div className="bg-white border border-dashed border-[#c7d3c6] rounded-3xl p-10 text-center space-y-3">
            <Sprout className="w-10 h-10 text-[#1b6b44] mx-auto" />
            <h4 className="text-base font-bold text-[#1d2820]">
              {t(lang, 'अहिलेसम्म कुनै बाली दर्ता गरिएको छैन', 'No active crops registered yet')}
            </h4>
            <p className="text-xs text-[#4f5e53] max-w-md mx-auto">
              {t(
                lang,
                'गोलभेडा, धान, आलु वा अन्य बाली दर्ता गर्नुहोस्। प्रणालीले चरण अनुमान, भित्राउने मिति र एआई सल्लाह तुरुन्तै देखाउनेछ।',
                'Register your tomato, rice, potato, or other crops to track growth stages, log fertilizers, predict harvest, and get tailored AI advice.'
              )}
            </p>
            <button
              type="button"
              onClick={onQuickAddCrop}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1b6b44] text-white text-sm font-semibold hover:bg-[#145234]"
            >
              <Plus className="w-4 h-4" />
              <span>{t(lang, 'पहिलो बाली दर्ता गर्नुहोस्', 'Register First Crop')}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {cropWithProgress.map(({ crop, progress }) => {
              const cropRec = pendingRecs.find((r) => r.cropId === crop.id);
              const nextActionText = cropRec
                ? cropRec.recommendedAction
                : lang === 'ne'
                  ? progress.activeStage.guidanceNe
                  : progress.activeStage.guidanceEn;
              return (
                <button
                  key={crop.id}
                  type="button"
                  onClick={() => onSelectCrop(crop.id)}
                  className="sk-tile bg-white border border-[#e0e5dc] rounded-3xl p-5 text-left space-y-4 flex flex-col justify-between"
                >
                  <div className="flex items-start gap-3.5 w-full">
                    <CropIllustration cropType={crop.cropType} size={56} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-base font-bold text-[#1d2820] truncate">{crop.cropName}</h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            crop.healthStatus === 'healthy'
                              ? 'bg-[#e6f3ec] text-[#145234]'
                              : crop.healthStatus === 'at_risk'
                                ? 'bg-[#fdeeee] text-[#b91c1c]'
                                : 'bg-[#fef6e7] text-[#b45309]'
                          }`}
                        >
                          {formatHealthStatus(crop.healthStatus, lang)}
                        </span>
                      </div>
                      <div className="text-xs text-[#4f5e53] truncate mt-0.5">
                        {crop.fieldName}
                        {crop.variety ? ` · ${crop.variety}` : ''}
                      </div>
                      <div className="text-[11px] font-semibold text-[#1b6b44] mt-1">
                        {lang === 'ne' ? progress.activeStage.nameNe : progress.activeStage.nameEn}
                        {crop.stageConfirmed && (
                          <CheckCircle2 className="w-3 h-3 inline ml-1 -mt-0.5" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Lifecycle Progress Bar */}
                  <div className="space-y-1.5 w-full">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#4f5e53]">
                      <span>
                        {t(lang, `रोपेको ${progress.daysSincePlanting} दिन`, `Day ${progress.daysSincePlanting}`)}
                      </span>
                      <span>
                        {progress.daysRemaining >= 0
                          ? t(lang, `भित्राउन ~${progress.daysRemaining} दिन`, `~${progress.daysRemaining}d to harvest`)
                          : t(lang, 'भित्राउने समय भयो', 'Harvest window')}
                      </span>
                    </div>
                    <div className="h-2 bg-[#ecf1ea] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1b6b44] rounded-full transition-all"
                        style={{ width: `${progress.progressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#4f5e53]">
                      <span>{t(lang, 'रोपाइँ:', 'Planted:')} {crop.plantingDate}</span>
                      <span>{t(lang, 'अनुमान:', 'Est:')} {progress.estimatedHarvestDate}</span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#f6f8f4] border border-[#e8ece4] px-3 py-2 text-xs text-[#1d2820] w-full">
                    <span className="font-semibold text-[#1b6b44]">
                      {t(lang, 'अर्को कदम:', 'Next:')}
                    </span>{' '}
                    <span className="line-clamp-2">{nextActionText}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Alerts, Fertilizers, Activities, Live Market */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Important AI Alerts */}
        <div className="lg:col-span-4 bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1d2820] inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#1b6b44]" />
              <span>{t(lang, 'एआई सिफारिस र चेतावनी', 'AI Alerts & Next Steps')}</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="text-[11px] font-semibold text-[#1b6b44] hover:underline"
            >
              {t(lang, 'सोध्नुहोस्', 'Ask AI')}
            </button>
          </div>
          {pendingRecs.length === 0 ? (
            <p className="text-xs text-[#4f5e53] py-4 leading-relaxed">
              {t(
                lang,
                'एआई सल्लाहकारमा गई आफ्नो बालीका लागि सिफारिस तयार गर्नुहोस्।',
                'Open AI Advisor to generate crop-specific recommendations using your real logs and weather.'
              )}
            </p>
          ) : (
            <div className="space-y-2.5">
              {pendingRecs.slice(0, 3).map((rec) => (
                <div key={rec.id} className="rounded-xl bg-[#f7faf6] border border-[#dce7dd] p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase text-[#1b6b44]">{rec.category}</span>
                    <span className="text-[10px] font-semibold text-[#b45309]">
                      {formatPriority(rec.priority, lang)}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-[#1d2820] line-clamp-2">{rec.recommendedAction}</div>
                </div>
              ))}
            </div>
          )}
          {weather && rainToday >= 60 && (
            <div className="rounded-xl bg-[#fef6e7] border border-[#f5dfa8] p-3 flex items-start gap-2 text-xs text-[#78350f]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#b45309]" />
              <span>
                {t(
                  lang,
                  `आज वर्षा सम्भावना ${rainToday}% छ — छर्ने काम सार्न र निकास जाँच्न विचार गर्नुहोस्।`,
                  `Rain chance today is ${rainToday}% — consider postponing spraying and checking field drainage.`
                )}
              </span>
            </div>
          )}
        </div>

        {/* Recent Fertilizer & Activity */}
        <div className="lg:col-span-4 bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1d2820] inline-flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-[#1b6b44]" />
              <span>{t(lang, 'हालैका मल र गतिविधि', 'Recent Fertilizers & Logs')}</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('activities')}
              className="text-[11px] font-semibold text-[#1b6b44] hover:underline"
            >
              {t(lang, 'सबै', 'View all')}
            </button>
          </div>
          {recentFertilizers.length === 0 && recentActivities.length === 0 ? (
            <div className="text-xs text-[#4f5e53] py-4 space-y-2">
              <p>
                {t(
                  lang,
                  'अहिलेसम्म कुनै मल प्रयोग वा गतिविधि दर्ता गरिएको छैन।',
                  'No fertilizer applications or farm activities logged yet.'
                )}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('activities')}
                className="inline-flex items-center gap-1.5 text-[#1b6b44] font-semibold hover:underline"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>{t(lang, 'गतिविधि दर्ता गर्नुहोस्', 'Log first activity')}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {recentFertilizers.slice(0, 2).map((f) => {
                const crop = crops.find((c) => c.id === f.cropId);
                return (
                  <div key={f.id} className="rounded-xl bg-[#f6f8f4] px-3 py-2 flex items-center justify-between text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1d2820] truncate">
                        {f.fertilizerName} ({f.quantityValue} {f.quantityUnit})
                      </div>
                      <div className="text-[10px] text-[#4f5e53]">{crop?.cropName ?? 'Crop'}</div>
                    </div>
                    <span className="font-mono text-[10px] text-[#4f5e53] shrink-0">{f.applicationDate}</span>
                  </div>
                );
              })}
              {recentActivities.slice(0, 2).map((a) => {
                const crop = crops.find((c) => c.id === a.cropId);
                return (
                  <div key={a.id} className="rounded-xl bg-[#f6f8f4] px-3 py-2 flex items-center justify-between text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1d2820] truncate">{a.title}</div>
                      <div className="text-[10px] text-[#4f5e53]">{crop?.cropName ?? 'Crop'}</div>
                    </div>
                    <span className="font-mono text-[10px] text-[#4f5e53] shrink-0">{a.activityDate}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Live Market Snapshot */}
        <div className="lg:col-span-4 bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1d2820] inline-flex items-center gap-2">
              <Store className="w-4 h-4 text-[#1d4e6f]" />
              <span>{t(lang, 'कालीमाटी प्रत्यक्ष भाउ', 'Live Market Snapshot')}</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('market')}
              className="text-[11px] font-semibold text-[#1b6b44] hover:underline"
            >
              {t(lang, 'बजार हेर्नुहोस्', 'All prices')}
            </button>
          </div>
          {!market ? (
            <div className="text-xs text-[#4f5e53] py-4 flex items-center gap-2">
              <CalendarClock className="w-4 h-4" />
              <span>{t(lang, 'प्रत्यक्ष भाउ उपलब्ध भइरहेको...', 'Loading official Kalimati prices...')}</span>
            </div>
          ) : (
            <div className="space-y-2">
              {market.items.slice(0, 4).map((item) => (
                <div key={item.id} className="rounded-xl bg-[#f6f8f4] px-3 py-2 flex items-center justify-between text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#1d2820] truncate">{item.commodity}</div>
                    <div className="text-[10px] text-[#4f5e53]">{item.unit}</div>
                  </div>
                  <div className="font-mono font-bold text-[#1b6b44] shrink-0 inline-flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    {t(lang, 'रू', 'Rs')} {item.avgPrice}
                  </div>
                </div>
              ))}
              <div className="text-[10px] text-[#4f5e53] text-right">
                {market.priceDate} · kalimatimarket.gov.np
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
