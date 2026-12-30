import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AreaUnit,
  CropActivityRecord,
  CropHealthStatus,
  CropRecordV2,
  FertilizerRecord,
  FieldRecord,
  IrrigationMethod,
  Language,
  UserProfile,
} from '../types/krishi';
import {
  addDaysIso,
  computeCropProgress,
  CROP_PROFILES,
  estimateStageForDays,
  getCropProfile,
} from '../data/cropProfiles';
import {
  formatAreaUnit,
  formatHealthStatus,
  formatIrrigation,
  t,
} from '../data/krishiTranslations';
import { NEPAL_DISTRICTS, getDistrictName } from '../data/nepalReference';
import { CropIllustration } from '../components/CropIllustration';

interface KrishiCropsProps {
  lang: Language;
  profile: UserProfile;
  fields: FieldRecord[];
  crops: CropRecordV2[];
  activities: CropActivityRecord[];
  fertilizers: FertilizerRecord[];
  selectedCropId: string | null;
  openAddInitially?: boolean;
  onClearOpenAdd?: () => void;
  onSelectCrop: (id: string | null) => void;
  onCreateCrop: (payload: Omit<CropRecordV2, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateCrop: (
    id: string,
    patch: Partial<
      Pick<
        CropRecordV2,
        | 'stageId'
        | 'stageConfirmed'
        | 'healthStatus'
        | 'harvestChecklist'
        | 'harvestConfirmed'
        | 'estimatedHarvestDate'
        | 'estimatedHarvestRangeEnd'
        | 'estimatedYieldKg'
        | 'status'
        | 'notes'
      >
    >
  ) => Promise<void>;
  onDeleteCrop: (id: string) => Promise<void>;
  onAskAiForCrop: (cropId: string) => void;
  onLogActivityForCrop: (cropId: string) => void;
}

export const KrishiCrops: React.FC<KrishiCropsProps> = ({
  lang,
  profile,
  fields,
  crops,
  activities,
  fertilizers,
  selectedCropId,
  openAddInitially,
  onClearOpenAdd,
  onSelectCrop,
  onCreateCrop,
  onUpdateCrop,
  onDeleteCrop,
  onAskAiForCrop,
  onLogActivityForCrop,
}) => {
  const [showAdd, setShowAdd] = useState(Boolean(openAddInitially));
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'harvested'>('all');
  const [busy, setBusy] = useState(false);

  // Registration Form State
  const [cropType, setCropType] = useState('tomato');
  const [cropName, setCropName] = useState(lang === 'ne' ? 'गोलभेडा' : 'Tomato');
  const [variety, setVariety] = useState('');
  const [fieldName, setFieldName] = useState(fields[0]?.name ?? '');
  const [plantingDate, setPlantingDate] = useState(new Date().toISOString().slice(0, 10));
  const [areaValue, setAreaValue] = useState('2');
  const [areaUnit, setAreaUnit] = useState<AreaUnit>(profile.defaultUnit);
  const [districtSlug, setDistrictSlug] = useState(profile.districtSlug);
  const [soilType, setSoilType] = useState('');
  const [irrigationMethod, setIrrigationMethod] = useState<IrrigationMethod>('drip');
  const [seedQuantity, setSeedQuantity] = useState('');
  const [initialFertilizer, setInitialFertilizer] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  React.useEffect(() => {
    if (openAddInitially) {
      setShowAdd(true);
      onClearOpenAdd?.();
    }
  }, [openAddInitially, onClearOpenAdd]);

  const handleCropTypeChange = (type: string) => {
    setCropType(type);
    const prof = getCropProfile(type);
    setCropName(lang === 'ne' ? prof.nameNe : prof.nameEn);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!cropName.trim() || !fieldName.trim() || !plantingDate) {
      setFormError(t(lang, 'बालीको नाम, खेतको नाम र रोपाइँ मिति अनिवार्य छ।', 'Crop name, field name, and planting date are required.'));
      return;
    }
    const prof = getCropProfile(cropType);
    const planted = new Date(`${plantingDate}T00:00:00`);
    const daysElapsed = Math.max(0, Math.round((Date.now() - planted.getTime()) / 86400000));
    const estStage = estimateStageForDays(cropType, daysElapsed, prof.defaultDays);
    const estHarvest = addDaysIso(plantingDate, prof.defaultDays);
    const estRangeEnd = addDaysIso(plantingDate, prof.maxDays);

    setBusy(true);
    try {
      await onCreateCrop({
        cropType,
        cropName: cropName.trim(),
        variety: variety.trim() || undefined,
        fieldName: fieldName.trim(),
        plantingDate,
        expectedDurationDays: prof.defaultDays,
        estimatedHarvestDate: estHarvest,
        estimatedHarvestRangeEnd: estRangeEnd,
        stageId: estStage.id,
        stageConfirmed: false,
        healthStatus: 'healthy',
        seedQuantity: seedQuantity.trim() || undefined,
        initialFertilizer: initialFertilizer.trim() || undefined,
        soilType: soilType.trim() || undefined,
        irrigationMethod,
        areaValue: Math.max(0.1, Number(areaValue) || 1),
        areaUnit,
        districtSlug,
        locationLabel: getDistrictName(districtSlug, lang),
        notes: notes.trim() || undefined,
        harvestConfirmed: false,
        harvestChecklist: [],
        status: 'active',
      });
      setShowAdd(false);
      setVariety('');
      setSeedQuantity('');
      setInitialFertilizer('');
      setNotes('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to register crop.');
    } finally {
      setBusy(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return crops.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.cropName.toLowerCase().includes(q) ||
        c.fieldName.toLowerCase().includes(q) ||
        (c.variety ?? '').toLowerCase().includes(q)
      );
    });
  }, [crops, search, statusFilter]);

  const selectedCrop = crops.find((c) => c.id === selectedCropId) ?? null;

  if (selectedCrop) {
    const prog = computeCropProgress(selectedCrop);
    const cropActs = activities.filter((a) => a.cropId === selectedCrop.id);
    const cropFerts = fertilizers.filter((f) => f.cropId === selectedCrop.id);
    const checkedIds = new Set(selectedCrop.harvestChecklist ?? []);

    const toggleChecklistItem = (itemId: string) => {
      const next = new Set(checkedIds);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      onUpdateCrop(selectedCrop.id, { harvestChecklist: Array.from(next) });
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectCrop(null)}
            className="text-sm font-semibold text-[#1b6b44] hover:underline"
          >
            ← {t(lang, 'सबै बालीमा फर्कनुहोस्', 'Back to My Crops')}
          </button>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onLogActivityForCrop(selectedCrop.id)}
              className="px-4 py-2 rounded-xl border border-[#dce3d8] bg-white hover:bg-[#f2f5f0] text-xs font-semibold"
            >
              + {t(lang, 'गतिविधि / मल थप्नुहोस्', 'Log Activity / Fertilizer')}
            </button>
            <button
              type="button"
              onClick={() => onAskAiForCrop(selectedCrop.id)}
              className="px-4 py-2 rounded-xl bg-[#1b6b44] text-white hover:bg-[#145234] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t(lang, 'एआई सल्लाह लिनुहोस्', 'Ask AI Advisor')}</span>
            </button>
          </div>
        </div>

        {/* Crop Hero */}
        <section className="bg-white border border-[#e0e5dc] rounded-3xl p-6 flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <CropIllustration cropType={selectedCrop.cropType} size={72} />
            <div className="space-y-1">
              <h2 className="text-2xl font-bold text-[#1d2820]">{selectedCrop.cropName}</h2>
              <div className="text-sm text-[#4f5e53]">
                {selectedCrop.fieldName}
                {selectedCrop.variety ? ` · ${selectedCrop.variety}` : ''} · {selectedCrop.areaValue}{' '}
                {formatAreaUnit(selectedCrop.areaUnit, lang)}
              </div>
              <div className="text-xs text-[#4f5e53] flex flex-wrap gap-x-3 gap-y-1 pt-1">
                <span>{t(lang, 'रोपाइँ:', 'Planted:')} {selectedCrop.plantingDate}</span>
                <span>{t(lang, 'सिँचाइ:', 'Irrigation:')} {formatIrrigation(selectedCrop.irrigationMethod, lang)}</span>
                {selectedCrop.soilType && <span>{t(lang, 'माटो:', 'Soil:')} {selectedCrop.soilType}</span>}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[10px] font-semibold text-[#4f5e53] mb-1">
                {t(lang, 'स्वास्थ्य अवस्था', 'Health Status')}
              </label>
              <select
                value={selectedCrop.healthStatus}
                onChange={(e) =>
                  onUpdateCrop(selectedCrop.id, { healthStatus: e.target.value as CropHealthStatus })
                }
                className="px-3 py-2 rounded-xl border border-[#dce3d8] bg-white text-xs font-semibold"
              >
                {(['healthy', 'watch', 'at_risk', 'unknown'] as CropHealthStatus[]).map((hs) => (
                  <option key={hs} value={hs}>
                    {formatHealthStatus(hs, lang)}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                onDeleteCrop(selectedCrop.id);
                onSelectCrop(null);
              }}
              className="mt-4 p-2 rounded-xl border border-[#f5c7c7] text-[#b91c1c] hover:bg-[#fdeeee]"
              title={t(lang, 'बाली हटाउनुहोस्', 'Delete crop')}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Interactive Crop-Specific Lifecycle Timeline */}
        <section className="bg-white border border-[#e0e5dc] rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#1d2820]">
                {t(lang, 'बाली जीवनचक्र टाइमलाइन (चरण पुष्टि वा सच्याउनुहोस्)', 'Interactive Crop Lifecycle Timeline')}
              </h3>
              <p className="text-xs text-[#4f5e53]">
                {t(
                  lang,
                  `रोपेको ${prog.daysSincePlanting} दिन · अनुमानित चरण: ${prog.estimatedStage.nameNe}`,
                  `Day ${prog.daysSincePlanting} since planting · Auto-estimated stage: ${prog.estimatedStage.nameEn}`
                )}
                {selectedCrop.stageConfirmed
                  ? t(lang, ' (किसानद्वारा पुष्टि)', ' (confirmed)')
                  : t(lang, ' (अनुमानित — ट्याप गरी पुष्टि गर्नुहोस्)', ' (tap a stage to confirm)')}
              </p>
            </div>
            <span className="font-mono text-sm font-bold text-[#1b6b44] tabular-nums">{prog.progressPct}%</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {prog.profile.stages.map((st, idx) => {
              const isActive = st.id === prog.activeStage.id;
              const isPast = idx < prog.activeStageIndex;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onUpdateCrop(selectedCrop.id, { stageId: st.id, stageConfirmed: true })}
                  className={`rounded-2xl border p-3.5 text-left transition-all ${
                    isActive
                      ? 'bg-[#e6f3ec] border-[#1b6b44] ring-1 ring-[#1b6b44]'
                      : isPast
                        ? 'bg-[#f6f8f4] border-[#dce3d8] opacity-80'
                        : 'bg-white border-[#e0e5dc] hover:bg-[#f6f8f4]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold font-mono text-[#1b6b44]">
                      {idx + 1}. {st.startPct}–{st.endPct}%
                    </span>
                    {isActive && <CheckCircle2 className="w-4 h-4 text-[#1b6b44]" />}
                  </div>
                  <div className="text-sm font-bold text-[#1d2820] mt-1">
                    {lang === 'ne' ? st.nameNe : st.nameEn}
                  </div>
                  <p className="text-[11px] text-[#4f5e53] mt-1 leading-relaxed">
                    {lang === 'ne' ? st.guidanceNe : st.guidanceEn}
                  </p>
                  {st.fertilizerWindow && (
                    <div className="text-[10px] font-semibold text-[#9a5808] mt-1.5">
                      {t(lang, 'पोषण / मल जाँच्ने समय', 'Nutrition review window')}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Harvest Prediction & Readiness Checklist */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white border border-[#e0e5dc] rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#1d2820] inline-flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#9a5808]" />
              <span>{t(lang, 'भित्राउने पूर्वानुमान (Harvest Prediction)', 'Harvest Forecast')}</span>
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#fef4e2] p-4">
                <div className="text-[11px] text-[#8a5718]">
                  {t(lang, 'अनुमानित मिति दायरा', 'Estimated Window')}
                </div>
                <div className="text-sm font-bold font-mono text-[#1d2820] mt-1">
                  {prog.harvestRangeStart} → {prog.harvestRangeEnd}
                </div>
              </div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4">
                <div className="text-[11px] text-[#4f5e53]">
                  {t(lang, 'बाँकी दिन / अनुमानित तौल', 'Remaining / Est. Yield')}
                </div>
                <div className="text-sm font-bold font-mono text-[#1b6b44] mt-1">
                  {prog.daysRemaining >= 0 ? `${prog.daysRemaining}d` : 'Ready'} · ~{prog.estimatedYieldKg} kg
                </div>
              </div>
            </div>
            <p className="text-xs text-[#4f5e53] leading-relaxed">
              {t(
                lang,
                'यो मिति बालीको जात, रोपाइँ मिति र सामान्य परिपक्व अवधिमा आधारित अनुमान मात्र हो — वास्तविक भित्राउने निर्णय तलको तयारी जाँच र मौसम हेरेर गर्नुहोस्।',
                'This date range is an estimate based on crop type, planting date, and typical Nepal maturity duration — confirm actual readiness using the checklist below.'
              )}
            </p>
            <div className="pt-2 border-t border-[#eef1eb] flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#1d2820]">
                {selectedCrop.harvestConfirmed
                  ? t(lang, 'भित्राउन तयार (किसानद्वारा पुष्टि)', 'Harvest readiness confirmed')
                  : t(lang, 'अनुमानित मात्र (पुष्टि बाँकी)', 'Estimated only (not yet confirmed)')}
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateCrop(selectedCrop.id, {
                    harvestConfirmed: !selectedCrop.harvestConfirmed,
                    status: !selectedCrop.harvestConfirmed ? 'harvested' : 'active',
                  })
                }
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                  selectedCrop.harvestConfirmed
                    ? 'bg-[#eef1eb] text-[#1d2820]'
                    : 'bg-[#1b6b44] text-white hover:bg-[#145234]'
                }`}
              >
                {selectedCrop.harvestConfirmed
                  ? t(lang, 'फेरि सक्रिय बनाउनुहोस्', 'Re-open as Active')
                  : t(lang, 'भित्राउने पुष्टि गर्नुहोस्', 'Confirm Harvested')}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-[#e0e5dc] rounded-3xl p-6 space-y-3">
            <h3 className="text-base font-bold text-[#1d2820] inline-flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#1b6b44]" />
              <span>{t(lang, 'भित्राउने तयारी जाँचसूची', 'Harvest Readiness Checklist')}</span>
            </h3>
            <div className="space-y-2.5">
              {prog.profile.harvestChecklist.map((item) => {
                const checked = checkedIds.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleChecklistItem(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border text-left text-sm transition-colors ${
                      checked
                        ? 'bg-[#e6f3ec] border-[#b7dac5] text-[#145234]'
                        : 'bg-white border-[#e0e5dc] text-[#1d2820] hover:bg-[#f6f8f4]'
                    }`}
                  >
                    <CheckCircle2 className={`w-5 h-5 shrink-0 ${checked ? 'text-[#1b6b44]' : 'text-[#c0ccc4]'}`} />
                    <span className="font-medium">{lang === 'ne' ? item.ne : item.en}</span>
                  </button>
                );
              })}
            </div>
            <div className="text-xs text-[#4f5e53] pt-2">
              {t(
                lang,
                `दर्ता मल प्रयोग: ${cropFerts.length} पटक · गतिविधि: ${cropActs.length} वटा`,
                `Logged fertilizers: ${cropFerts.length} · Activities: ${cropActs.length}`
              )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-[#6d7c71] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'बाली, जात वा खेत खोज्नुहोस्...', 'Search crop, variety, or field...')}
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#dce3d8] bg-white text-sm"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'harvested')}
            className="min-h-[44px] px-3 rounded-xl border border-[#dce3d8] bg-white text-xs font-semibold"
          >
            <option value="all">{t(lang, 'सबै', 'All')}</option>
            <option value="active">{t(lang, 'सक्रिय', 'Active')}</option>
            <option value="harvested">{t(lang, 'भित्राइएको', 'Harvested')}</option>
          </select>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="min-h-[44px] px-4 rounded-xl bg-[#1b6b44] hover:bg-[#145234] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{t(lang, 'नयाँ बाली दर्ता', 'Register Crop')}</span>
          </button>
        </div>
      </div>

      {/* Registration Modal / Form */}
      {showAdd && (
        <div className="bg-white border border-[#b7dac5] rounded-3xl p-6 space-y-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-[#e8ece4] pb-3">
            <h2 className="text-lg font-bold text-[#1d2820]">
              {t(lang, 'नयाँ बाली दर्ता गर्नुहोस्', 'Register New Crop Lifecycle')}
            </h2>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="p-2 rounded-lg hover:bg-[#f2f5f0]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleRegister} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'बालीको प्रकार *', 'Crop Type *')}</label>
              <select
                value={cropType}
                onChange={(e) => handleCropTypeChange(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] bg-white text-sm"
              >
                {CROP_PROFILES.map((cp) => (
                  <option key={cp.type} value={cp.type}>
                    {lang === 'ne' ? cp.nameNe : cp.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'बालीको नाम *', 'Crop Name *')}</label>
              <input
                type="text"
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                maxLength={100}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'जात (Variety)', 'Variety')}</label>
              <input
                type="text"
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                placeholder={t(lang, 'जस्तै: सृजना, सोना मन्सुली', 'e.g. Srijana, Sona Mansuli')}
                maxLength={100}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'खेत / प्लटको नाम *', 'Field Name *')}</label>
              <input
                type="text"
                value={fieldName}
                onChange={(e) => setFieldName(e.target.value)}
                placeholder={t(lang, 'जस्तै: टनेल १, तल्लो खेत', 'e.g. Tunnel 1, Lower Terrace')}
                maxLength={100}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'रोपाइँ मिति *', 'Planting Date *')}</label>
              <input
                type="date"
                value={plantingDate}
                onChange={(e) => setPlantingDate(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold mb-1">{t(lang, 'क्षेत्रफल', 'Area')}</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={areaValue}
                  onChange={(e) => setAreaValue(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t(lang, 'एकाइ', 'Unit')}</label>
                <select
                  value={areaUnit}
                  onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
                  className="w-full min-h-[42px] px-2 rounded-xl border border-[#dce3d8] bg-white text-sm"
                >
                  <option value="ropani">{formatAreaUnit('ropani', lang)}</option>
                  <option value="bigha">{formatAreaUnit('bigha', lang)}</option>
                  <option value="hectare">{formatAreaUnit('hectare', lang)}</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'जिल्ला', 'District')}</label>
              <select
                value={districtSlug}
                onChange={(e) => setDistrictSlug(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] bg-white text-sm"
              >
                {NEPAL_DISTRICTS.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {lang === 'ne' ? d.nameNe : d.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'सिँचाइ विधि', 'Irrigation Method')}</label>
              <select
                value={irrigationMethod}
                onChange={(e) => setIrrigationMethod(e.target.value as IrrigationMethod)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] bg-white text-sm"
              >
                {(['drip', 'canal', 'rainfed', 'borewell', 'river', 'none'] as IrrigationMethod[]).map((m) => (
                  <option key={m} value={m}>
                    {formatIrrigation(m, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'माटोको प्रकार (थाहा भए)', 'Soil Type (optional)')}</label>
              <input
                type="text"
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                placeholder={t(lang, 'जस्तै: दोमट, बलौटे', 'e.g. Loamy, Clay loam')}
                maxLength={80}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'बीउ मात्रा', 'Seed Quantity')}</label>
              <input
                type="text"
                value={seedQuantity}
                onChange={(e) => setSeedQuantity(e.target.value)}
                placeholder={t(lang, 'जस्तै: २ पाकेट / २०० बेर्ना', 'e.g. 200 seedlings / 10 kg')}
                maxLength={80}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">{t(lang, 'सुरुवाती मल विवरण (छ भने)', 'Initial Basal Fertilizer (if applied)')}</label>
              <input
                type="text"
                value={initialFertilizer}
                onChange={(e) => setInitialFertilizer(e.target.value)}
                placeholder={t(lang, 'जस्तै: १० डोको गोबरमल (कुनै नभए खाली राख्नुहोस्)', 'e.g. Farmyard manure only (leave blank if none)')}
                maxLength={200}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold mb-1">{t(lang, 'टिप्पणी', 'Notes')}</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={600}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>

            {formError && (
              <div className="sm:col-span-2 lg:col-span-3 text-xs text-[#b91c1c] bg-[#fdeeee] rounded-xl px-3 py-2">
                {formError}
              </div>
            )}

            <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2.5 rounded-xl border border-[#dce3d8] text-sm font-semibold"
              >
                {t(lang, 'रद्द गर्नुहोस्', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-6 py-2.5 rounded-xl bg-[#1b6b44] hover:bg-[#145234] text-white text-sm font-semibold disabled:opacity-50"
              >
                {busy ? t(lang, 'सुरक्षित हुँदै...', 'Saving...') : t(lang, 'बाली दर्ता गर्नुहोस्', 'Save Crop Record')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Crop Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#e0e5dc] rounded-3xl p-10 text-center text-sm text-[#4f5e53]">
          {t(lang, 'कुनै बाली भेटिएन। "नयाँ बाली दर्ता" बाट सुरु गर्नुहोस्।', 'No crops found. Tap Register Crop to start tracking.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((crop) => {
            const p = computeCropProgress(crop);
            return (
              <button
                key={crop.id}
                type="button"
                onClick={() => onSelectCrop(crop.id)}
                className="sk-tile bg-white border border-[#e0e5dc] rounded-3xl p-5 text-left space-y-3"
              >
                <div className="flex items-start gap-3.5">
                  <CropIllustration cropType={crop.cropType} size={56} className="shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-[#1d2820] truncate">{crop.cropName}</h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e6f3ec] text-[#145234] shrink-0">
                        {formatHealthStatus(crop.healthStatus, lang)}
                      </span>
                    </div>
                    <div className="text-xs text-[#4f5e53] truncate">
                      {crop.fieldName} · {crop.areaValue} {formatAreaUnit(crop.areaUnit, lang)}
                    </div>
                    <div className="text-xs font-semibold text-[#1b6b44] mt-1">
                      {lang === 'ne' ? p.activeStage.nameNe : p.activeStage.nameEn}
                    </div>
                  </div>
                </div>
                <div className="h-2 bg-[#ecf1ea] rounded-full overflow-hidden">
                  <div className="h-full bg-[#1b6b44] rounded-full" style={{ width: `${p.progressPct}%` }} />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#4f5e53]">
                  <span>{t(lang, `दिन ${p.daysSincePlanting}`, `Day ${p.daysSincePlanting}`)}</span>
                  <span>{t(lang, 'भित्राउने:', 'Harvest:')} {p.estimatedHarvestDate}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
