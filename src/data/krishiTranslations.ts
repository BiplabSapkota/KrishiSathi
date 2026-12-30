import type {
  ActivityType,
  AreaUnit,
  CropHealthStatus,
  FertilizerMethod,
  FertilizerUnit,
  Language,
  RecommendationPriority,
  UncertaintyLevel,
} from '../types/krishi';

export function t(lang: Language, ne: string, en: string): string {
  return lang === 'ne' ? ne : en;
}

export function formatAreaUnit(unit: AreaUnit, lang: Language): string {
  const m: Record<AreaUnit, { ne: string; en: string }> = {
    ropani: { ne: 'रोपनी', en: 'Ropani' },
    bigha: { ne: 'बिघा', en: 'Bigha' },
    hectare: { ne: 'हेक्टर', en: 'Hectare' },
  };
  return m[unit][lang];
}

export function formatIrrigation(val: string, lang: Language): string {
  const m: Record<string, { ne: string; en: string }> = {
    canal: { ne: 'कुलो / नहर', en: 'Canal' },
    rainfed: { ne: 'आकाशे पानी', en: 'Rainfed' },
    drip: { ne: 'थोपा सिँचाइ', en: 'Drip' },
    borewell: { ne: 'बोरिङ / ट्युबवेल', en: 'Borewell' },
    river: { ne: 'खोला / पम्प', en: 'River / Pump' },
    none: { ne: 'सुविधा छैन', en: 'None' },
  };
  return m[val]?.[lang] ?? val;
}

export function formatActivityType(type: ActivityType, lang: Language): string {
  const m: Record<ActivityType, { ne: string; en: string }> = {
    fertilizer: { ne: 'मल प्रयोग', en: 'Fertilizer' },
    irrigation: { ne: 'सिँचाइ', en: 'Irrigation' },
    pesticide: { ne: 'विषादी छर्ने', en: 'Pesticide' },
    weeding: { ne: 'गोडमेल', en: 'Weeding' },
    pruning: { ne: 'काँटछाँट', en: 'Pruning' },
    disease_obs: { ne: 'रोग अवलोकन', en: 'Disease obs.' },
    pest_obs: { ne: 'कीरा अवलोकन', en: 'Pest obs.' },
    soil_test: { ne: 'माटो परीक्षण', en: 'Soil test' },
    other: { ne: 'अन्य गतिविधि', en: 'Other' },
  };
  return m[type][lang];
}

export function formatFertilizerMethod(method: FertilizerMethod, lang: Language): string {
  const m: Record<FertilizerMethod, { ne: string; en: string }> = {
    basal: { ne: 'आधार मल (रोप्नुअघि)', en: 'Basal' },
    top_dressing: { ne: 'टप ड्रेसिङ', en: 'Top dressing' },
    foliar: { ne: 'पातमा छर्कने', en: 'Foliar spray' },
    fertigation: { ne: 'सिँचाइसँगै (फर्टिगेसन)', en: 'Fertigation' },
    compost_mix: { ne: 'गोबरमल/कम्पोस्ट मिश्रण', en: 'Compost mix' },
    other: { ne: 'अन्य विधि', en: 'Other' },
  };
  return m[method][lang];
}

export function formatFertilizerUnit(unit: FertilizerUnit, lang: Language): string {
  const m: Record<FertilizerUnit, { ne: string; en: string }> = {
    kg: { ne: 'केजी', en: 'kg' },
    g: { ne: 'ग्राम', en: 'g' },
    liter: { ne: 'लिटर', en: 'L' },
    ml: { ne: 'मिली', en: 'ml' },
    bag: { ne: 'बोरा', en: 'bag' },
    doko: { ne: 'डोको', en: 'doko' },
  };
  return m[unit][lang];
}

export function formatHealthStatus(status: CropHealthStatus, lang: Language): string {
  const m: Record<CropHealthStatus, { ne: string; en: string }> = {
    healthy: { ne: 'स्वस्थ', en: 'Healthy' },
    watch: { ne: 'निगरानी आवश्यक', en: 'Watch' },
    at_risk: { ne: 'जोखिममा', en: 'At risk' },
    unknown: { ne: 'जाँच बाँकी', en: 'Needs check' },
  };
  return m[status][lang];
}

export function formatPriority(priority: RecommendationPriority, lang: Language): string {
  const m: Record<RecommendationPriority, { ne: string; en: string }> = {
    low: { ne: 'सामान्य', en: 'Low' },
    medium: { ne: 'मध्यम', en: 'Medium' },
    high: { ne: 'उच्च', en: 'High' },
    urgent: { ne: 'तुरुन्त', en: 'Urgent' },
  };
  return m[priority][lang];
}

export function formatUncertaintyLabel(u: UncertaintyLevel, lang: Language): string {
  const m: Record<UncertaintyLevel, { ne: string; en: string }> = {
    low: { ne: 'उच्च विश्वसनीयता (प्रारम्भिक)', en: 'Higher confidence (preliminary)' },
    moderate: { ne: 'मध्यम अनिश्चितता', en: 'Moderate uncertainty' },
    high: { ne: 'उच्च अनिश्चितता — जाँच जरूरी', en: 'High uncertainty — verify in field' },
  };
  return m[u][lang];
}
