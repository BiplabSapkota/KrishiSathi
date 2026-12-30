import type { AreaUnit, CaseStatus, Language } from '../types/smartKrishi';

export function t(lang: Language, ne: string, en: string): string {
  return lang === 'ne' ? ne : en;
}

export function formatAreaUnit(unit: AreaUnit, lang: Language): string {
  const map: Record<AreaUnit, { ne: string; en: string }> = {
    ropani: { ne: 'रोपनी', en: 'Ropani' },
    bigha: { ne: 'बिघा', en: 'Bigha' },
    hectare: { ne: 'हेक्टर', en: 'Hectare' },
  };
  return map[unit][lang];
}

export function formatIrrigation(val: string, lang: Language): string {
  const map: Record<string, { ne: string; en: string }> = {
    canal: { ne: 'कुलो / नहर', en: 'Canal' },
    rainfed: { ne: 'आकाशे पानी (वर्षामा आधारित)', en: 'Rainfed' },
    drip: { ne: 'थोपा सिँचाइ', en: 'Drip irrigation' },
    borewell: { ne: 'बोरिङ / ट्युबवेल', en: 'Borewell' },
    river: { ne: 'खोला / पम्प', en: 'River / Pump' },
    none: { ne: 'सिँचाइ सुविधा छैन', en: 'None' },
  };
  return map[val]?.[lang] ?? val;
}

export function formatFarmingMethod(val: string, lang: Language): string {
  const map: Record<string, { ne: string; en: string }> = {
    conventional: { ne: 'परम्परागत', en: 'Conventional' },
    organic: { ne: 'प्राङ्गारिक (अर्ग्यानिक)', en: 'Organic' },
    mixed: { ne: 'मिश्रित', en: 'Mixed' },
    tunnel: { ne: 'टनेल / प्लास्टिक घर', en: 'Tunnel / Greenhouse' },
    subsistence: { ne: 'निर्वाहमुखी', en: 'Subsistence' },
    commercial: { ne: 'व्यावसायिक', en: 'Commercial' },
  };
  return map[val]?.[lang] ?? val;
}

export function formatCropStage(val: string, lang: Language): string {
  const map: Record<string, { ne: string; en: string }> = {
    seedling: { ne: 'बेर्ना अवस्था', en: 'Seedling' },
    vegetative: { ne: 'बढ्ने अवस्था', en: 'Vegetative' },
    flowering: { ne: 'फूल फुल्ने अवस्था', en: 'Flowering' },
    fruiting: { ne: 'फल / दाना लाग्ने', en: 'Fruiting / Grain fill' },
    harvest: { ne: 'भित्राउने समय', en: 'Harvest ready' },
    post_harvest: { ne: 'भन्डारण / पछिल्लो चरण', en: 'Post-harvest' },
  };
  return map[val]?.[lang] ?? val;
}

export function formatCaseStatus(status: CaseStatus, lang: Language): string {
  const map: Record<CaseStatus, { ne: string; en: string }> = {
    pending: { ne: 'प्रतीक्षामा', en: 'Pending' },
    assigned: { ne: 'तोकिएको', en: 'Assigned' },
    under_review: { ne: 'समीक्षामा', en: 'Under Review' },
    escalated: { ne: 'थप विशेषज्ञमा पठाइएको', en: 'Escalated' },
    resolved: { ne: 'समाधान भएको', en: 'Resolved' },
  };
  return map[status][lang];
}

export function formatUncertainty(level: 'low' | 'moderate' | 'high', lang: Language): string {
  const map = {
    low: { ne: 'प्रारम्भिक संकेत स्पष्ट (अझै जाँच आवश्यक)', en: 'Relatively clear preliminary clue (verify in field)' },
    moderate: { ne: 'मध्यम अनिश्चितता', en: 'Moderate uncertainty' },
    high: { ne: 'उच्च अनिश्चितता — प्रत्यक्ष जाँच जरूरी', en: 'High uncertainty — field check recommended' },
  };
  return map[level][lang];
}
