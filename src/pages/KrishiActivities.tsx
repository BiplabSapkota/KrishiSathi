import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  ActivityType,
  AiRecommendationRecord,
  CropActivityRecord,
  CropRecordV2,
  FertilizerMethod,
  FertilizerRecord,
  FertilizerUnit,
  Language,
} from '../types/krishi';
import { computeCropProgress } from '../data/cropProfiles';
import {
  formatActivityType,
  formatFertilizerMethod,
  formatFertilizerUnit,
  t,
} from '../data/krishiTranslations';

interface KrishiActivitiesProps {
  lang: Language;
  crops: CropRecordV2[];
  activities: CropActivityRecord[];
  fertilizers: FertilizerRecord[];
  recommendations: AiRecommendationRecord[];
  initialCropId?: string | null;
  onCreateActivity: (
    payload: Omit<CropActivityRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeleteActivity: (id: string) => Promise<void>;
  onCreateFertilizer: (
    payload: Omit<FertilizerRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeleteFertilizer: (id: string) => Promise<void>;
  onUpdateRecStatus: (id: string, status: AiRecommendationRecord['status']) => Promise<void>;
}

export const KrishiActivities: React.FC<KrishiActivitiesProps> = ({
  lang,
  crops,
  activities,
  fertilizers,
  recommendations,
  initialCropId,
  onCreateActivity,
  onDeleteActivity,
  onCreateFertilizer,
  onDeleteFertilizer,
  onUpdateRecStatus,
}) => {
  const [tab, setTab] = useState<'activity' | 'fertilizer'>('fertilizer');
  const [filterCropId, setFilterCropId] = useState<string>(initialCropId ?? 'all');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // Activity form
  const [actCropId, setActCropId] = useState<string>(initialCropId ?? crops[0]?.id ?? '');
  const [activityType, setActivityType] = useState<ActivityType>('irrigation');
  const [actTitle, setActTitle] = useState('');
  const [actDate, setActDate] = useState(new Date().toISOString().slice(0, 10));
  const [actSeverity, setActSeverity] = useState<'none' | 'low' | 'moderate' | 'high'>('none');
  const [actNotes, setActNotes] = useState('');

  // Fertilizer form
  const [fertCropId, setFertCropId] = useState<string>(initialCropId ?? crops[0]?.id ?? '');
  const [fertName, setFertName] = useState('');
  const [fertQty, setFertQty] = useState('');
  const [fertUnit, setFertUnit] = useState<FertilizerUnit>('kg');
  const [fertDate, setFertDate] = useState(new Date().toISOString().slice(0, 10));
  const [fertMethod, setFertMethod] = useState<FertilizerMethod>('top_dressing');
  const [fertNotes, setFertNotes] = useState('');

  const effectiveActCrop = actCropId || crops[0]?.id || '';
  const effectiveFertCrop = fertCropId || crops[0]?.id || '';

  const filteredActivities = useMemo(
    () =>
      activities
        .filter((a) => filterCropId === 'all' || a.cropId === filterCropId)
        .sort((a, b) => b.activityDate.localeCompare(a.activityDate)),
    [activities, filterCropId]
  );

  const filteredFertilizers = useMemo(
    () =>
      fertilizers
        .filter((f) => filterCropId === 'all' || f.cropId === filterCropId)
        .sort((a, b) => b.applicationDate.localeCompare(a.applicationDate)),
    [fertilizers, filterCropId]
  );

  // Smart repeated-application warning check (within 14 days on same crop)
  const repeatWarnings = useMemo(() => {
    const warnings: Array<{ key: string; text: string }> = [];
    const byCrop = new Map<string, FertilizerRecord[]>();
    for (const f of fertilizers) {
      const list = byCrop.get(f.cropId) ?? [];
      list.push(f);
      byCrop.set(f.cropId, list);
    }
    byCrop.forEach((list, cropId) => {
      const sorted = [...list].sort((a, b) => b.applicationDate.localeCompare(a.applicationDate));
      const cropName = crops.find((c) => c.id === cropId)?.cropName ?? 'Crop';
      for (let i = 0; i < sorted.length - 1; i++) {
        const cur = sorted[i];
        const prev = sorted[i + 1];
        if (cur.fertilizerName.trim().toLowerCase() === prev.fertilizerName.trim().toLowerCase()) {
          const diffDays = Math.round(
            (new Date(`${cur.applicationDate}T00:00:00`).getTime() -
              new Date(`${prev.applicationDate}T00:00:00`).getTime()) /
              86400000
          );
          if (diffDays >= 0 && diffDays <= 14) {
            warnings.push({
              key: `${cur.id}_${prev.id}`,
              text: t(
                lang,
                `${cropName}: "${cur.fertilizerName}" ${diffDays} दिनको अन्तरमै दोहोरिएर प्रयोग भएको छ (${prev.applicationDate} र ${cur.applicationDate})। अत्यधिक मल नहोस् भनी अर्को प्रयोगअघि विचार गर्नुहोस्।`,
                `${cropName}: "${cur.fertilizerName}" was applied twice within ${diffDays} days (${prev.applicationDate} & ${cur.applicationDate}). Review before applying again to avoid over-fertilization.`
              ),
            });
          }
        }
      }
    });
    return warnings;
  }, [fertilizers, crops, lang]);

  // Crops currently in a fertilizer review stage
  const fertWindowCrops = useMemo(
    () =>
      crops
        .filter((c) => c.status === 'active')
        .map((c) => ({ crop: c, prog: computeCropProgress(c) }))
        .filter(({ prog }) => prog.activeStage.fertilizerWindow),
    [crops]
  );

  const fertRecs = recommendations.filter((r) => r.category === 'fertilizer');

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveActCrop || !actTitle.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      await onCreateActivity({
        cropId: effectiveActCrop,
        activityType,
        title: actTitle.trim(),
        activityDate: actDate,
        severity: actSeverity,
        notes: actNotes.trim() || undefined,
      });
      setActTitle('');
      setActNotes('');
      setMsg(t(lang, 'गतिविधि सुरक्षित भयो।', 'Activity recorded.'));
    } finally {
      setBusy(false);
    }
  };

  const handleAddFertilizer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveFertCrop || !fertName.trim() || !fertQty) return;
    setBusy(true);
    setMsg(null);
    try {
      await onCreateFertilizer({
        cropId: effectiveFertCrop,
        fertilizerName: fertName.trim(),
        quantityValue: Math.max(0, Number(fertQty) || 0),
        quantityUnit: fertUnit,
        applicationDate: fertDate,
        method: fertMethod,
        notes: fertNotes.trim() || undefined,
      });
      // Mirror concise entry into chronological cropActivities
      await onCreateActivity({
        cropId: effectiveFertCrop,
        activityType: 'fertilizer',
        title: `${fertName.trim()} (${fertQty} ${fertUnit})`,
        activityDate: fertDate,
        summary: formatFertilizerMethod(fertMethod, lang),
        notes: fertNotes.trim() || undefined,
      });
      setFertName('');
      setFertQty('');
      setFertNotes('');
      setMsg(t(lang, 'मल प्रयोग इतिहासमा सुरक्षित भयो।', 'Fertilizer application saved to history.'));
    } finally {
      setBusy(false);
    }
  };

  if (crops.length === 0) {
    return (
      <div className="bg-white border border-[#e0e5dc] rounded-3xl p-10 text-center space-y-2">
        <ClipboardList className="w-9 h-9 text-[#1b6b44] mx-auto" />
        <h2 className="text-base font-bold text-[#1d2820]">
          {t(lang, 'पहिले कम्तिमा एक बाली दर्ता गर्नुहोस्', 'Register a crop first')}
        </h2>
        <p className="text-xs text-[#4f5e53]">
          {t(
            lang,
            'मल प्रयोग र कृषि गतिविधि प्रत्येक बालीको जीवनचक्रसँग जोडिएर सुरक्षित हुन्छन्।',
            'Activities and fertilizer applications are tracked per registered crop lifecycle.'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tabs + Crop Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-[#e8ede6] p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setTab('fertilizer')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
              tab === 'fertilizer' ? 'bg-white text-[#1d2820] shadow-sm' : 'text-[#4f5e53]'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>{t(lang, 'स्मार्ट मल व्यवस्थापन', 'Smart Fertilizer')}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('activity')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
              tab === 'activity' ? 'bg-white text-[#1d2820] shadow-sm' : 'text-[#4f5e53]'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>{t(lang, 'सबै गतिविधि', 'All Activities')}</span>
          </button>
        </div>

        <select
          value={filterCropId}
          onChange={(e) => setFilterCropId(e.target.value)}
          className="min-h-[40px] px-3 rounded-xl border border-[#dce3d8] bg-white text-xs font-semibold"
        >
          <option value="all">{t(lang, 'सबै बालीहरू', 'All crops')}</option>
          {crops.map((c) => (
            <option key={c.id} value={c.id}>
              {c.cropName} ({c.fieldName})
            </option>
          ))}
        </select>
      </div>

      {msg && (
        <div className="rounded-xl bg-[#e6f3ec] border border-[#b7dac5] px-4 py-2.5 text-xs font-semibold text-[#145234] inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{msg}</span>
        </div>
      )}

      {tab === 'fertilizer' ? (
        <div className="space-y-5">
          {/* Repeated Fertilizer Caution Warnings */}
          {repeatWarnings.length > 0 && (
            <div className="space-y-2">
              {repeatWarnings.map((w) => (
                <div
                  key={w.key}
                  className="rounded-2xl bg-[#fef6e7] border border-[#f5dfa8] px-4 py-3 text-xs text-[#78350f] flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#b45309]" />
                  <span>{w.text}</span>
                </div>
              ))}
            </div>
          )}

          {/* Crops in Fertilizer Review Window */}
          {fertWindowCrops.length > 0 && (
            <div className="bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#1d2820]">
                {t(lang, 'पोषण / मल समीक्षा चरणमा रहेका बालीहरू', 'Active Crops in Nutrition Review Window')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {fertWindowCrops.map(({ crop, prog }) => {
                  const lastFert = fertilizers
                    .filter((f) => f.cropId === crop.id)
                    .sort((a, b) => b.applicationDate.localeCompare(a.applicationDate))[0];
                  return (
                    <div key={crop.id} className="rounded-2xl bg-[#f7faf6] border border-[#dce7dd] p-3.5 text-xs space-y-1">
                      <div className="font-bold text-[#1d2820]">{crop.cropName} · {crop.fieldName}</div>
                      <div className="text-[#1b6b44] font-semibold">
                        {lang === 'ne' ? prog.activeStage.nameNe : prog.activeStage.nameEn}
                      </div>
                      <div className="text-[#4f5e53]">
                        {lastFert
                          ? t(lang, `अन्तिम मल: ${lastFert.fertilizerName} (${lastFert.applicationDate})`, `Last logged: ${lastFert.fertilizerName} (${lastFert.applicationDate})`)
                          : t(lang, 'अहिलेसम्म मल प्रयोग दर्ता छैन', 'No fertilizer logged yet')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Fertilizer AI Recommendations */}
          {fertRecs.length > 0 && (
            <div className="bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#1d2820]">
                {t(lang, 'एआई मल सिफारिसहरू', 'AI Fertilizer Recommendations')}
              </h3>
              <div className="space-y-2.5">
                {fertRecs.map((rec) => (
                  <div key={rec.id} className="rounded-2xl bg-[#f6f8f4] border border-[#e0e5dc] p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#1d2820]">{rec.recommendedAction}</span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-[#dce3d8]">
                        {rec.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#4f5e53]">{rec.reason}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {(['accepted', 'postponed', 'dismissed'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onUpdateRecStatus(rec.id, st)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-semibold border ${
                            rec.status === st
                              ? 'bg-[#1b6b44] text-white border-[#1b6b44]'
                              : 'bg-white border-[#dce3d8] text-[#1d2820] hover:bg-[#edf2ec]'
                          }`}
                        >
                          {st === 'accepted'
                            ? t(lang, 'स्वीकार', 'Accept')
                            : st === 'postponed'
                              ? t(lang, 'पछि सार्ने', 'Postpone')
                              : t(lang, 'खारेज', 'Dismiss')}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Add Fertilizer Record Form */}
          <form
            onSubmit={handleAddFertilizer}
            className="bg-white border border-[#e0e5dc] rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            <h3 className="sm:col-span-2 lg:col-span-3 text-base font-bold text-[#1d2820]">
              {t(lang, 'मल प्रयोग दर्ता गर्नुहोस्', 'Log Fertilizer Application')}
            </h3>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'बाली *', 'Crop *')}</label>
              <select
                value={effectiveFertCrop}
                onChange={(e) => setFertCropId(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] bg-white text-sm"
              >
                {crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.cropName} ({c.fieldName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'मलको नाम *', 'Fertilizer Name *')}</label>
              <input
                type="text"
                value={fertName}
                onChange={(e) => setFertName(e.target.value)}
                placeholder={t(lang, 'जस्तै: गोबरमल, कम्पोस्ट, युरिया, डीएपी', 'e.g. Compost, Urea, DAP, Vermicompost')}
                maxLength={120}
                required
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold mb-1">{t(lang, 'परिमाण *', 'Quantity *')}</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={fertQty}
                  onChange={(e) => setFertQty(e.target.value)}
                  required
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t(lang, 'एकाइ', 'Unit')}</label>
                <select
                  value={fertUnit}
                  onChange={(e) => setFertUnit(e.target.value as FertilizerUnit)}
                  className="w-full min-h-[42px] px-2 rounded-xl border border-[#dce3d8] bg-white text-sm"
                >
                  {(['kg', 'g', 'liter', 'ml', 'bag', 'doko'] as FertilizerUnit[]).map((u) => (
                    <option key={u} value={u}>
                      {formatFertilizerUnit(u, lang)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'प्रयोग मिति *', 'Application Date *')}</label>
              <input
                type="date"
                value={fertDate}
                onChange={(e) => setFertDate(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'प्रयोग विधि', 'Method')}</label>
              <select
                value={fertMethod}
                onChange={(e) => setFertMethod(e.target.value as FertilizerMethod)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] bg-white text-sm"
              >
                {(['basal', 'top_dressing', 'foliar', 'fertigation', 'compost_mix', 'other'] as FertilizerMethod[]).map((m) => (
                  <option key={m} value={m}>
                    {formatFertilizerMethod(m, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'टिप्पणी', 'Notes')}</label>
              <input
                type="text"
                value={fertNotes}
                onChange={(e) => setFertNotes(e.target.value)}
                maxLength={500}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] px-5 rounded-xl bg-[#1b6b44] text-white text-sm font-semibold hover:bg-[#145234] inline-flex items-center gap-2 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{t(lang, 'मल रेकर्ड सुरक्षित गर्नुहोस्', 'Save Fertilizer Record')}</span>
              </button>
            </div>
          </form>

          {/* Fertilizer History Table */}
          <div className="bg-white border border-[#e0e5dc] rounded-3xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e8ece4] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1d2820]">
                {t(lang, 'मल प्रयोग इतिहास', 'Verified Fertilizer History')} ({filteredFertilizers.length})
              </h3>
            </div>
            {filteredFertilizers.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#4f5e53]">
                {t(lang, 'कुनै मल प्रयोग दर्ता गरिएको छैन।', 'No fertilizer records logged yet.')}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#f6f8f4] text-xs text-[#4f5e53] border-b border-[#e0e5dc]">
                    <tr>
                      <th className="text-left px-5 py-3">{t(lang, 'मिति', 'Date')}</th>
                      <th className="text-left px-4 py-3">{t(lang, 'बाली', 'Crop')}</th>
                      <th className="text-left px-4 py-3">{t(lang, 'मल', 'Fertilizer')}</th>
                      <th className="text-left px-4 py-3">{t(lang, 'परिमाण', 'Quantity')}</th>
                      <th className="text-left px-4 py-3">{t(lang, 'विधि', 'Method')}</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef1eb]">
                    {filteredFertilizers.map((f) => {
                      const crop = crops.find((c) => c.id === f.cropId);
                      return (
                        <tr key={f.id}>
                          <td className="px-5 py-3 font-mono text-xs">{f.applicationDate}</td>
                          <td className="px-4 py-3 font-medium">{crop?.cropName ?? '—'}</td>
                          <td className="px-4 py-3 font-semibold">{f.fertilizerName}</td>
                          <td className="px-4 py-3 font-mono text-xs">
                            {f.quantityValue} {formatFertilizerUnit(f.quantityUnit, lang)}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#4f5e53]">
                            {formatFertilizerMethod(f.method, lang)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteFertilizer(f.id)}
                              className="p-1.5 rounded-lg text-[#b91c1c] hover:bg-[#fdeeee]"
                              aria-label="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Add Activity Form */}
          <form
            onSubmit={handleAddActivity}
            className="bg-white border border-[#e0e5dc] rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            <h3 className="sm:col-span-2 lg:col-span-3 text-base font-bold text-[#1d2820]">
              {t(lang, 'नयाँ कृषि गतिविधि दर्ता गर्नुहोस्', 'Log Farming Activity')}
            </h3>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'बाली *', 'Crop *')}</label>
              <select
                value={effectiveActCrop}
                onChange={(e) => setActCropId(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] bg-white text-sm"
              >
                {crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.cropName} ({c.fieldName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'प्रकार', 'Activity Type')}</label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value as ActivityType)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] bg-white text-sm"
              >
                {(
                  [
                    'irrigation',
                    'fertilizer',
                    'pesticide',
                    'weeding',
                    'pruning',
                    'disease_obs',
                    'pest_obs',
                    'soil_test',
                    'other',
                  ] as ActivityType[]
                ).map((at) => (
                  <option key={at} value={at}>
                    {formatActivityType(at, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'मिति *', 'Date *')}</label>
              <input
                type="date"
                value={actDate}
                onChange={(e) => setActDate(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">{t(lang, 'शीर्षक / विवरण *', 'Activity Title *')}</label>
              <input
                type="text"
                value={actTitle}
                onChange={(e) => setActTitle(e.target.value)}
                placeholder={t(lang, 'जस्तै: बिहान थोपा सिँचाइ ३० मिनेट, पातमा दाग देखियो', 'e.g. Drip irrigation 30 min, noticed minor leaf spot')}
                maxLength={140}
                required
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'गम्भीरता (समस्या भए)', 'Severity (if issue)')}</label>
              <select
                value={actSeverity}
                onChange={(e) => setActSeverity(e.target.value as 'none' | 'low' | 'moderate' | 'high')}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] bg-white text-sm"
              >
                <option value="none">{t(lang, 'लागु हुँदैन', 'None')}</option>
                <option value="low">{t(lang, 'कम', 'Low')}</option>
                <option value="moderate">{t(lang, 'मध्यम', 'Moderate')}</option>
                <option value="high">{t(lang, 'उच्च', 'High')}</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold mb-1">{t(lang, 'थप टिपोट', 'Notes')}</label>
              <input
                type="text"
                value={actNotes}
                onChange={(e) => setActNotes(e.target.value)}
                maxLength={800}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] px-5 rounded-xl bg-[#1b6b44] text-white text-sm font-semibold hover:bg-[#145234] inline-flex items-center gap-2 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{t(lang, 'गतिविधि सुरक्षित गर्नुहोस्', 'Save Activity')}</span>
              </button>
            </div>
          </form>

          {/* Activity Timeline */}
          <div className="bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#1d2820]">
              {t(lang, 'क्रमिक कृषि गतिविधि इतिहास', 'Chronological Activity History')} ({filteredActivities.length})
            </h3>
            {filteredActivities.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#4f5e53]">
                {t(lang, 'अहिलेसम्म गतिविधि दर्ता गरिएको छैन।', 'No activities logged yet.')}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredActivities.map((a) => {
                  const crop = crops.find((c) => c.id === a.cropId);
                  return (
                    <div
                      key={a.id}
                      className="rounded-2xl bg-[#f6f8f4] border border-[#e8ece4] px-4 py-3 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#dce3d8] text-[#1b6b44]">
                            {formatActivityType(a.activityType, lang)}
                          </span>
                          <span className="text-xs font-mono text-[#4f5e53]">{a.activityDate}</span>
                          <span className="text-xs text-[#4f5e53]">· {crop?.cropName ?? 'Crop'}</span>
                        </div>
                        <div className="text-sm font-semibold text-[#1d2820]">{a.title}</div>
                        {a.notes && <p className="text-xs text-[#4f5e53]">{a.notes}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteActivity(a.id)}
                        className="p-1.5 rounded-lg text-[#b91c1c] hover:bg-[#fdeeee] shrink-0"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
