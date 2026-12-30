import React, { useState } from 'react';
import { Pencil, Plus, RotateCcw, Sprout, Trash2 } from 'lucide-react';
import type {
  AreaUnit,
  CropRecord,
  FarmerProfile,
  FarmPlot,
  Language,
} from '../types/smartKrishi';
import { COMMON_CROPS, getDistrictName, NEPAL_DISTRICTS } from '../data/nepalReference';
import {
  formatAreaUnit,
  formatCropStage,
  formatFarmingMethod,
  formatIrrigation,
  t,
} from '../data/translations';
import { makeId } from '../services/storage';

interface MyFarmProps {
  lang: Language;
  profile: FarmerProfile;
  farms: FarmPlot[];
  crops: CropRecord[];
  onSaveProfile: (profile: FarmerProfile) => void;
  onSaveFarms: (farms: FarmPlot[]) => void;
  onSaveCrops: (crops: CropRecord[]) => void;
  onResetWorkspace: () => void;
}

export const MyFarm: React.FC<MyFarmProps> = ({
  lang,
  profile,
  farms,
  crops,
  onSaveProfile,
  onSaveFarms,
  onSaveCrops,
  onResetWorkspace,
}) => {
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState<FarmerProfile>(profile);

  const [showFarmForm, setShowFarmForm] = useState(false);
  const [farmName, setFarmName] = useState('');
  const [farmDistrict, setFarmDistrict] = useState(profile.districtSlug);
  const [farmMuni, setFarmMuni] = useState(profile.municipality);
  const [farmArea, setFarmArea] = useState('2');
  const [farmUnit, setFarmUnit] = useState<AreaUnit>(profile.defaultUnit);
  const [farmIrrigation, setFarmIrrigation] = useState<FarmPlot['irrigationType']>('rainfed');
  const [farmMethod, setFarmMethod] = useState<FarmPlot['farmingMethod']>('mixed');
  const [farmNotes, setFarmNotes] = useState('');
  const [farmError, setFarmError] = useState<string | null>(null);

  const [cropFarmId, setCropFarmId] = useState<string | null>(null);
  const [cropName, setCropName] = useState(COMMON_CROPS[0].ne);
  const [cropVariety, setCropVariety] = useState('');
  const [cropDate, setCropDate] = useState('');
  const [cropStage, setCropStage] = useState<CropRecord['stage']>('vegetative');
  const [cropNotes, setCropNotes] = useState('');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileDraft.name.trim()) return;
    onSaveProfile({ ...profileDraft, name: profileDraft.name.trim(), updatedAt: new Date().toISOString() });
    setEditingProfile(false);
  };

  const handleAddFarm = (e: React.FormEvent) => {
    e.preventDefault();
    const numericArea = Number(farmArea);
    if (!farmName.trim()) {
      setFarmError(t(lang, 'खेत / बारीको नाम लेख्नुहोस्।', 'Please enter a plot name.'));
      return;
    }
    if (!Number.isFinite(numericArea) || numericArea <= 0 || numericArea > 5000) {
      setFarmError(t(lang, 'मान्य क्षेत्रफल राख्नुहोस्।', 'Please enter a valid positive area.'));
      return;
    }

    const nextFarm: FarmPlot = {
      id: makeId('farm'),
      name: farmName.trim().slice(0, 100),
      districtSlug: farmDistrict,
      municipality: farmMuni.trim().slice(0, 100),
      areaValue: numericArea,
      areaUnit: farmUnit,
      irrigationType: farmIrrigation,
      farmingMethod: farmMethod,
      notes: farmNotes.trim().slice(0, 300),
      createdAt: new Date().toISOString(),
    };
    onSaveFarms([nextFarm, ...farms]);
    setFarmName('');
    setFarmNotes('');
    setFarmError(null);
    setShowFarmForm(false);
  };

  const handleDeleteFarm = (id: string) => {
    onSaveFarms(farms.filter((f) => f.id !== id));
    onSaveCrops(crops.filter((c) => c.farmId !== id));
  };

  const handleAddCrop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cropFarmId || !cropName.trim()) return;
    const nextCrop: CropRecord = {
      id: makeId('crop'),
      farmId: cropFarmId,
      cropName: cropName.trim().slice(0, 80),
      variety: cropVariety.trim().slice(0, 80),
      plantingDate: cropDate,
      stage: cropStage,
      notes: cropNotes.trim().slice(0, 300),
      createdAt: new Date().toISOString(),
    };
    onSaveCrops([nextCrop, ...crops]);
    setCropVariety('');
    setCropNotes('');
    setCropFarmId(null);
  };

  const handleDeleteCrop = (id: string) => {
    onSaveCrops(crops.filter((c) => c.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Editable Farmer Profile Summary */}
      <section className="bg-white border border-[#e2e5df] rounded-xl p-5">
        {!editingProfile ? (
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-medium text-[#1b6b44]">
                {t(lang, 'किसान प्रोफाइल', 'Farmer Profile')}
              </div>
              <h2 className="text-lg font-semibold text-[#1f2a22]">{profile.name}</h2>
              <div className="text-xs text-[#526055] flex flex-wrap gap-x-2 gap-y-1">
                <span>{getDistrictName(profile.districtSlug, lang)}</span>
                {profile.municipality && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{profile.municipality}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{formatFarmingMethod(profile.farmingType, lang)}</span>
                <span aria-hidden="true">·</span>
                <span>{formatAreaUnit(profile.defaultUnit, lang)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setProfileDraft(profile);
                  setEditingProfile(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#e2e5df] hover:bg-[#edf2ec] text-xs font-medium"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{t(lang, 'सच्याउनुहोस्', 'Edit Profile')}</span>
              </button>
              <button
                type="button"
                onClick={onResetWorkspace}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#f5c7c7] text-[#b91c1c] hover:bg-[#fdeeee] text-xs font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t(lang, 'रिसेट', 'Reset')}</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <h2 className="text-base font-semibold">{t(lang, 'प्रोफाइल सम्पादन गर्नुहोस्', 'Edit Farmer Profile')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                type="text"
                value={profileDraft.name}
                onChange={(e) => setProfileDraft({ ...profileDraft, name: e.target.value })}
                placeholder={t(lang, 'नाम', 'Name')}
                className="px-3 py-2 rounded-lg border border-[#d6dbd2] text-sm"
                maxLength={80}
              />
              <select
                value={profileDraft.districtSlug}
                onChange={(e) => setProfileDraft({ ...profileDraft, districtSlug: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#d6dbd2] text-sm bg-white"
              >
                {NEPAL_DISTRICTS.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {lang === 'ne' ? d.nameNe : d.nameEn}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={profileDraft.municipality}
                onChange={(e) => setProfileDraft({ ...profileDraft, municipality: e.target.value })}
                placeholder={t(lang, 'पालिका', 'Municipality')}
                className="px-3 py-2 rounded-lg border border-[#d6dbd2] text-sm"
                maxLength={100}
              />
              <select
                value={profileDraft.defaultUnit}
                onChange={(e) => setProfileDraft({ ...profileDraft, defaultUnit: e.target.value as AreaUnit })}
                className="px-3 py-2 rounded-lg border border-[#d6dbd2] text-sm bg-white"
              >
                <option value="ropani">{t(lang, 'रोपनी', 'Ropani')}</option>
                <option value="bigha">{t(lang, 'बिघा', 'Bigha')}</option>
                <option value="hectare">{t(lang, 'हेक्टर', 'Hectare')}</option>
              </select>
              <select
                value={profileDraft.farmingType}
                onChange={(e) => setProfileDraft({ ...profileDraft, farmingType: e.target.value as FarmerProfile['farmingType'] })}
                className="px-3 py-2 rounded-lg border border-[#d6dbd2] text-sm bg-white"
              >
                <option value="mixed">{t(lang, 'मिश्रित', 'Mixed')}</option>
                <option value="subsistence">{t(lang, 'निर्वाहमुखी', 'Subsistence')}</option>
                <option value="commercial">{t(lang, 'व्यावसायिक', 'Commercial')}</option>
                <option value="organic">{t(lang, 'प्राङ्गारिक', 'Organic')}</option>
              </select>
              <input
                type="text"
                value={profileDraft.irrigationSummary}
                onChange={(e) => setProfileDraft({ ...profileDraft, irrigationSummary: e.target.value })}
                placeholder={t(lang, 'सिँचाइ विवरण', 'Irrigation summary')}
                className="px-3 py-2 rounded-lg border border-[#d6dbd2] text-sm"
                maxLength={120}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="px-3 py-2 rounded-lg text-xs text-[#526055] hover:bg-[#edf2ec]"
              >
                {t(lang, 'रद्द', 'Cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1b6b44] text-white text-xs font-semibold hover:bg-[#145234]"
              >
                {t(lang, 'सुरक्षित गर्नुहोस्', 'Save Changes')}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Plots & Crops Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#1f2a22]">
            {t(lang, 'मेरा खेत / बारी र बालीहरू', 'Farm Plots & Crops')}
          </h2>
          <p className="text-xs text-[#526055]">
            {t(
              lang,
              'एउटै किसानले धेरै खेत र फरक-फरक बाली दर्ता गर्न सक्नुहुन्छ।',
              'Manage multiple plots and crops so AI guidance reflects your exact conditions.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowFarmForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1b6b44] hover:bg-[#145234] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>{t(lang, 'नयाँ खेत थप्नुहोस्', 'Add Farm Plot')}</span>
        </button>
      </div>

      {/* Add Farm Form */}
      {showFarmForm && (
        <form onSubmit={handleAddFarm} className="bg-white border border-[#1b6b44] rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#1f2a22]">
            {t(lang, 'नयाँ खेत / बारीको विवरण', 'New Farm Plot Details')}
          </h3>
          {farmError && <p className="text-xs text-[#b91c1c]">{farmError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              placeholder={t(lang, 'खेतको नाम (जस्तै: तलको खेत) *', 'Plot name *')}
              className="px-3 py-2.5 rounded-lg border border-[#d6dbd2] text-sm"
              maxLength={100}
            />
            <select
              value={farmDistrict}
              onChange={(e) => setFarmDistrict(e.target.value)}
              className="px-3 py-2.5 rounded-lg border border-[#d6dbd2] text-sm bg-white"
            >
              {NEPAL_DISTRICTS.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {lang === 'ne' ? d.nameNe : d.nameEn}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={farmMuni}
              onChange={(e) => setFarmMuni(e.target.value)}
              placeholder={t(lang, 'पालिका / वडा', 'Municipality / Ward')}
              className="px-3 py-2.5 rounded-lg border border-[#d6dbd2] text-sm"
              maxLength={100}
            />
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={farmArea}
                onChange={(e) => setFarmArea(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2.5 rounded-lg border border-[#d6dbd2] text-sm tabular-nums"
              />
              <select
                value={farmUnit}
                onChange={(e) => setFarmUnit(e.target.value as AreaUnit)}
                className="px-2.5 py-2.5 rounded-lg border border-[#d6dbd2] text-sm bg-white"
              >
                <option value="ropani">{t(lang, 'रोपनी', 'Ropani')}</option>
                <option value="bigha">{t(lang, 'बिघा', 'Bigha')}</option>
                <option value="hectare">{t(lang, 'हेक्टर', 'Hectare')}</option>
              </select>
            </div>
            <select
              value={farmIrrigation}
              onChange={(e) => setFarmIrrigation(e.target.value as FarmPlot['irrigationType'])}
              className="px-3 py-2.5 rounded-lg border border-[#d6dbd2] text-sm bg-white"
            >
              <option value="rainfed">{formatIrrigation('rainfed', lang)}</option>
              <option value="canal">{formatIrrigation('canal', lang)}</option>
              <option value="drip">{formatIrrigation('drip', lang)}</option>
              <option value="borewell">{formatIrrigation('borewell', lang)}</option>
              <option value="river">{formatIrrigation('river', lang)}</option>
              <option value="none">{formatIrrigation('none', lang)}</option>
            </select>
            <select
              value={farmMethod}
              onChange={(e) => setFarmMethod(e.target.value as FarmPlot['farmingMethod'])}
              className="px-3 py-2.5 rounded-lg border border-[#d6dbd2] text-sm bg-white"
            >
              <option value="mixed">{formatFarmingMethod('mixed', lang)}</option>
              <option value="conventional">{formatFarmingMethod('conventional', lang)}</option>
              <option value="organic">{formatFarmingMethod('organic', lang)}</option>
              <option value="tunnel">{formatFarmingMethod('tunnel', lang)}</option>
            </select>
          </div>
          <input
            type="text"
            value={farmNotes}
            onChange={(e) => setFarmNotes(e.target.value)}
            placeholder={t(lang, 'थप टिपोट (ऐच्छिक)', 'Notes (optional)')}
            className="w-full px-3 py-2.5 rounded-lg border border-[#d6dbd2] text-sm"
            maxLength={300}
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowFarmForm(false)}
              className="px-3 py-2 rounded-lg text-xs text-[#526055] hover:bg-[#edf2ec]"
            >
              {t(lang, 'रद्द', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#1b6b44] text-white text-xs font-semibold hover:bg-[#145234]"
            >
              {t(lang, 'खेत सुरक्षित गर्नुहोस्', 'Save Plot')}
            </button>
          </div>
        </form>
      )}

      {/* Plot List */}
      {farms.length === 0 ? (
        <div className="bg-white border border-[#e2e5df] rounded-xl p-10 text-center space-y-2">
          <Sprout className="w-7 h-7 text-[#1b6b44] mx-auto" />
          <p className="text-sm text-[#526055]">
            {t(lang, 'अहिलेसम्म कुनै खेत थपिएको छैन।', 'No farm plots added yet.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {farms.map((farm) => {
            const plotCrops = crops.filter((c) => c.farmId === farm.id);
            const addingCropHere = cropFarmId === farm.id;

            return (
              <div key={farm.id} className="bg-white border border-[#e2e5df] rounded-xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#e2e5df]">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-[#1f2a22]">{farm.name}</h3>
                    <div className="text-xs text-[#526055] mt-0.5 tabular-nums">
                      {getDistrictName(farm.districtSlug, lang)}
                      {farm.municipality ? ` · ${farm.municipality}` : ''} · {farm.areaValue}{' '}
                      {formatAreaUnit(farm.areaUnit, lang)}
                    </div>
                    <div className="text-xs text-[#526055] mt-0.5">
                      {formatIrrigation(farm.irrigationType, lang)} · {formatFarmingMethod(farm.farmingMethod, lang)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteFarm(farm.id)}
                    aria-label={t(lang, 'खेत हटाउनुहोस्', 'Delete plot')}
                    className="p-2 text-[#758278] hover:text-[#b91c1c] rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {farm.notes && <p className="text-xs text-[#526055]">{farm.notes}</p>}

                {/* Crops inside this plot */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#1f2a22]">
                      {t(lang, 'यस खेतका बालीहरू', 'Crops in this plot')} ({plotCrops.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setCropFarmId(addingCropHere ? null : farm.id)}
                      className="text-xs font-medium text-[#1b6b44] hover:underline inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t(lang, 'बाली थप्नुहोस्', 'Add Crop')}</span>
                    </button>
                  </div>

                  {addingCropHere && (
                    <form onSubmit={handleAddCrop} className="bg-[#f7f9f6] rounded-lg p-3 space-y-2.5 border border-[#dce4dc]">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          list="myfarm-crop-presets"
                          value={cropName}
                          onChange={(e) => setCropName(e.target.value)}
                          placeholder={t(lang, 'बालीको नाम *', 'Crop name *')}
                          className="px-2.5 py-2 rounded-md border border-[#d6dbd2] bg-white text-xs"
                          maxLength={80}
                        />
                        <datalist id="myfarm-crop-presets">
                          {COMMON_CROPS.map((c) => (
                            <option key={c.en} value={lang === 'ne' ? c.ne : c.en} />
                          ))}
                        </datalist>
                        <input
                          type="text"
                          value={cropVariety}
                          onChange={(e) => setCropVariety(e.target.value)}
                          placeholder={t(lang, 'जात (ऐच्छिक)', 'Variety (optional)')}
                          className="px-2.5 py-2 rounded-md border border-[#d6dbd2] bg-white text-xs"
                          maxLength={80}
                        />
                        <select
                          value={cropStage}
                          onChange={(e) => setCropStage(e.target.value as CropRecord['stage'])}
                          className="px-2.5 py-2 rounded-md border border-[#d6dbd2] bg-white text-xs"
                        >
                          <option value="seedling">{formatCropStage('seedling', lang)}</option>
                          <option value="vegetative">{formatCropStage('vegetative', lang)}</option>
                          <option value="flowering">{formatCropStage('flowering', lang)}</option>
                          <option value="fruiting">{formatCropStage('fruiting', lang)}</option>
                          <option value="harvest">{formatCropStage('harvest', lang)}</option>
                          <option value="post_harvest">{formatCropStage('post_harvest', lang)}</option>
                        </select>
                        <input
                          type="date"
                          value={cropDate}
                          onChange={(e) => setCropDate(e.target.value)}
                          className="px-2.5 py-2 rounded-md border border-[#d6dbd2] bg-white text-xs"
                        />
                      </div>
                      <input
                        type="text"
                        value={cropNotes}
                        onChange={(e) => setCropNotes(e.target.value)}
                        placeholder={t(lang, 'बाली सम्बन्धी नोट', 'Notes')}
                        className="w-full px-2.5 py-2 rounded-md border border-[#d6dbd2] bg-white text-xs"
                        maxLength={300}
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setCropFarmId(null)}
                          className="px-2.5 py-1 text-xs text-[#526055]"
                        >
                          {t(lang, 'रद्द', 'Cancel')}
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1 rounded-md bg-[#1b6b44] text-white text-xs font-semibold"
                        >
                          {t(lang, 'थप्नुहोस्', 'Save Crop')}
                        </button>
                      </div>
                    </form>
                  )}

                  {plotCrops.length === 0 ? (
                    <p className="text-xs text-[#526055] py-1">
                      {t(lang, 'कुनै बाली दर्ता भएको छैन।', 'No crops recorded on this plot.')}
                    </p>
                  ) : (
                    <div className="divide-y divide-[#eef0eb]">
                      {plotCrops.map((crop) => (
                        <div key={crop.id} className="py-2 flex items-start justify-between gap-2 text-xs">
                          <div>
                            <div className="font-semibold text-[#1f2a22]">
                              {crop.cropName}
                              {crop.variety ? ` (${crop.variety})` : ''}
                            </div>
                            <div className="text-[#526055]">
                              {formatCropStage(crop.stage, lang)}
                              {crop.plantingDate ? ` · ${crop.plantingDate}` : ''}
                            </div>
                            {crop.notes && <div className="text-[#526055] mt-0.5">{crop.notes}</div>}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteCrop(crop.id)}
                            aria-label={t(lang, 'बाली हटाउनुहोस्', 'Remove crop')}
                            className="p-1 text-[#758278] hover:text-[#b91c1c]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
