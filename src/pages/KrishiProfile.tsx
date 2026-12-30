import React, { useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import type {
  AreaUnit,
  FarmRecord,
  FarmingType,
  FieldRecord,
  IrrigationMethod,
  Language,
  UserProfile,
} from '../types/krishi';
import { NEPAL_DISTRICTS, getDistrictName } from '../data/nepalReference';
import { formatAreaUnit, formatIrrigation, t } from '../data/krishiTranslations';

interface KrishiProfileProps {
  lang: Language;
  profile: UserProfile;
  farms: FarmRecord[];
  fields: FieldRecord[];
  onSaveProfile: (
    next: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onCreateFarm: (
    payload: Omit<FarmRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeleteFarm: (id: string) => Promise<void>;
  onCreateField: (
    payload: Omit<FieldRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeleteField: (id: string) => Promise<void>;
}

export const KrishiProfile: React.FC<KrishiProfileProps> = ({
  lang,
  profile,
  farms,
  fields,
  onSaveProfile,
  onCreateFarm,
  onDeleteFarm,
  onCreateField,
  onDeleteField,
}) => {
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [districtSlug, setDistrictSlug] = useState(profile.districtSlug);
  const [municipality, setMunicipality] = useState(profile.municipality ?? '');
  const [ward, setWard] = useState(profile.ward ?? '');
  const [farmSizeValue, setFarmSizeValue] = useState(String(profile.farmSizeValue ?? ''));
  const [defaultUnit, setDefaultUnit] = useState<AreaUnit>(profile.defaultUnit);
  const [experienceYears, setExperienceYears] = useState(String(profile.experienceYears ?? ''));
  const [farmingType, setFarmingType] = useState<FarmingType>(profile.farmingType ?? 'mixed');
  const [savedMsg, setSavedMsg] = useState(false);

  // Farm form
  const [farmName, setFarmName] = useState('');
  const [farmArea, setFarmArea] = useState('2');

  // Field form
  const [fieldFarmId, setFieldFarmId] = useState(farms[0]?.id ?? '');
  const [fieldName, setFieldName] = useState('');
  const [fieldArea, setFieldArea] = useState('1');
  const [fieldIrrigation, setFieldIrrigation] = useState<IrrigationMethod>('drip');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveProfile({
      name: name.trim() || profile.name,
      email: profile.email,
      phone: phone.trim() || undefined,
      districtSlug,
      municipality: municipality.trim() || undefined,
      ward: ward.trim() || undefined,
      preferredLanguage: lang,
      farmSizeValue: farmSizeValue ? Number(farmSizeValue) : undefined,
      defaultUnit,
      experienceYears: experienceYears ? Number(experienceYears) : undefined,
      farmingType,
      mainInterests: profile.mainInterests,
    });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="bg-white border border-[#e0e5dc] rounded-3xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8ece4] pb-3">
          <h2 className="text-lg font-bold text-[#1d2820]">
            {t(lang, 'किसान प्रोफाइल र स्थान', 'Farmer Profile & Settings')}
          </h2>
          {savedMsg && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1b6b44]">
              <CheckCircle2 className="w-4 h-4" />
              {t(lang, 'सुरक्षित भयो', 'Saved')}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{t(lang, 'नाम', 'Full Name')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t(lang, 'फोन / सम्पर्क', 'Phone / Contact')}</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
            />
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
            <label className="block text-xs font-semibold mb-1">{t(lang, 'नगरपालिका / गाउँपालिका', 'Municipality')}</label>
            <input
              type="text"
              value={municipality}
              onChange={(e) => setMunicipality(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t(lang, 'वडा नं.', 'Ward No.')}</label>
            <input
              type="text"
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'जमिन क्षेत्रफल', 'Farm Size')}</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={farmSizeValue}
                onChange={(e) => setFarmSizeValue(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'एकाइ', 'Unit')}</label>
              <select
                value={defaultUnit}
                onChange={(e) => setDefaultUnit(e.target.value as AreaUnit)}
                className="w-full min-h-[42px] px-2 rounded-xl border border-[#dce3d8] bg-white text-sm"
              >
                <option value="ropani">{formatAreaUnit('ropani', lang)}</option>
                <option value="bigha">{formatAreaUnit('bigha', lang)}</option>
                <option value="hectare">{formatAreaUnit('hectare', lang)}</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t(lang, 'खेती अनुभव (वर्ष)', 'Experience (Years)')}</label>
            <input
              type="number"
              min="0"
              max="80"
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t(lang, 'खेती प्रकार', 'Farming Type')}</label>
            <select
              value={farmingType}
              onChange={(e) => setFarmingType(e.target.value as FarmingType)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] bg-white text-sm"
            >
              <option value="subsistence">{t(lang, 'निर्वाहमुखी', 'Subsistence')}</option>
              <option value="commercial">{t(lang, 'व्यावसायिक', 'Commercial')}</option>
              <option value="mixed">{t(lang, 'मिश्रित', 'Mixed')}</option>
              <option value="organic">{t(lang, 'प्राङ्गारिक', 'Organic')}</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-xl bg-[#1b6b44] text-white text-sm font-semibold hover:bg-[#145234]"
          >
            {t(lang, 'प्रोफाइल सुरक्षित गर्नुहोस्', 'Save Profile')}
          </button>
        </div>
      </form>

      {/* Farms & Fields Registry */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-4">
          <h3 className="text-base font-bold text-[#1d2820]">{t(lang, 'मेरा फार्महरू', 'My Farms')} ({farms.length})</h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!farmName.trim()) return;
              await onCreateFarm({
                name: farmName.trim(),
                districtSlug,
                municipality: municipality || undefined,
                ward: ward || undefined,
                totalArea: Number(farmArea) || 1,
                areaUnit: defaultUnit,
              });
              setFarmName('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              placeholder={t(lang, 'फार्मको नाम', 'Farm name')}
              className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#dce3d8] text-sm"
            />
            <input
              type="number"
              step="0.1"
              min="0.1"
              value={farmArea}
              onChange={(e) => setFarmArea(e.target.value)}
              className="w-20 min-h-[40px] px-2 rounded-xl border border-[#dce3d8] text-sm"
            />
            <button
              type="submit"
              className="min-h-[40px] px-3.5 rounded-xl bg-[#1b6b44] text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              <span>{t(lang, 'थप्नुहोस्', 'Add')}</span>
            </button>
          </form>
          <div className="space-y-2">
            {farms.map((f) => (
              <div key={f.id} className="rounded-xl bg-[#f6f8f4] px-3.5 py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-[#1d2820]">{f.name}</div>
                  <div className="text-[#4f5e53]">
                    {getDistrictName(f.districtSlug, lang)} · {f.totalArea} {formatAreaUnit(f.areaUnit, lang)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteFarm(f.id)}
                  className="p-1.5 rounded-lg text-[#b91c1c] hover:bg-[#fdeeee]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#e0e5dc] rounded-3xl p-5 space-y-4">
          <h3 className="text-base font-bold text-[#1d2820]">{t(lang, 'मेरा खेत / प्लटहरू', 'Registered Fields')} ({fields.length})</h3>
          {farms.length === 0 ? (
            <p className="text-xs text-[#4f5e53]">
              {t(lang, 'प्लट थप्न पहिले बायाँतर्फ एउटा फार्म बनाउनुहोस्।', 'Create a farm on the left first to add fields.')}
            </p>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!fieldName.trim()) return;
                await onCreateField({
                  farmId: fieldFarmId || farms[0].id,
                  name: fieldName.trim(),
                  areaValue: Number(fieldArea) || 1,
                  areaUnit: defaultUnit,
                  irrigationType: fieldIrrigation,
                });
                setFieldName('');
              }}
              className="grid grid-cols-2 gap-2"
            >
              <select
                value={fieldFarmId || farms[0].id}
                onChange={(e) => setFieldFarmId(e.target.value)}
                className="min-h-[40px] px-2.5 rounded-xl border border-[#dce3d8] bg-white text-xs"
              >
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={fieldName}
                onChange={(e) => setFieldName(e.target.value)}
                placeholder={t(lang, 'प्लटको नाम', 'Field name')}
                className="min-h-[40px] px-3 rounded-xl border border-[#dce3d8] text-xs"
              />
              <select
                value={fieldIrrigation}
                onChange={(e) => setFieldIrrigation(e.target.value as IrrigationMethod)}
                className="min-h-[40px] px-2.5 rounded-xl border border-[#dce3d8] bg-white text-xs"
              >
                {(['drip', 'canal', 'rainfed', 'borewell', 'river', 'none'] as IrrigationMethod[]).map((m) => (
                  <option key={m} value={m}>
                    {formatIrrigation(m, lang)}
                  </option>
                ))}
              </select>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={fieldArea}
                  onChange={(e) => setFieldArea(e.target.value)}
                  className="w-16 min-h-[40px] px-2 rounded-xl border border-[#dce3d8] text-xs"
                />
                <button
                  type="submit"
                  className="flex-1 min-h-[40px] rounded-xl bg-[#1b6b44] text-white text-xs font-semibold"
                >
                  {t(lang, 'थप्नुहोस्', 'Add')}
                </button>
              </div>
            </form>
          )}
          <div className="space-y-2">
            {fields.map((fld) => (
              <div key={fld.id} className="rounded-xl bg-[#f6f8f4] px-3.5 py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-[#1d2820]">{fld.name}</div>
                  <div className="text-[#4f5e53]">
                    {fld.areaValue} {formatAreaUnit(fld.areaUnit, lang)} · {formatIrrigation(fld.irrigationType, lang)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteField(fld.id)}
                  className="p-1.5 rounded-lg text-[#b91c1c] hover:bg-[#fdeeee]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
