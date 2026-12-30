import type { MarketItem, WeatherDistrict } from '../types/smartKrishi';

export const NEPAL_DISTRICTS: WeatherDistrict[] = [
  { slug: 'kathmandu', nameNe: 'काठमाडौँ', nameEn: 'Kathmandu', provinceNe: 'बागमती', provinceEn: 'Bagmati', lat: 27.7172, lon: 85.324, elevationM: 1400 },
  { slug: 'lalitpur', nameNe: 'ललितपुर', nameEn: 'Lalitpur', provinceNe: 'बागमती', provinceEn: 'Bagmati', lat: 27.6644, lon: 85.3188, elevationM: 1350 },
  { slug: 'kavrepalanchok', nameNe: 'काभ्रेपलाञ्चोक', nameEn: 'Kavrepalanchok', provinceNe: 'बागमती', provinceEn: 'Bagmati', lat: 27.6244, lon: 85.565, elevationM: 1550 },
  { slug: 'chitwan', nameNe: 'चितवन', nameEn: 'Chitwan', provinceNe: 'बागमती', provinceEn: 'Bagmati', lat: 27.5291, lon: 84.3542, elevationM: 210 },
  { slug: 'kaski', nameNe: 'कास्की (पोखरा)', nameEn: 'Kaski (Pokhara)', provinceNe: 'गण्डकी', provinceEn: 'Gandaki', lat: 28.2096, lon: 83.9856, elevationM: 827 },
  { slug: 'jhapa', nameNe: 'झापा', nameEn: 'Jhapa', provinceNe: 'कोशी', provinceEn: 'Koshi', lat: 26.6435, lon: 87.9896, elevationM: 110 },
  { slug: 'morang', nameNe: 'मोरङ (विराटनगर)', nameEn: 'Morang (Biratnagar)', provinceNe: 'कोशी', provinceEn: 'Koshi', lat: 26.4525, lon: 87.2718, elevationM: 80 },
  { slug: 'ilam', nameNe: 'इलाम', nameEn: 'Ilam', provinceNe: 'कोशी', provinceEn: 'Koshi', lat: 26.9094, lon: 87.9282, elevationM: 1210 },
  { slug: 'dhanusha', nameNe: 'धनुषा (जनकपुर)', nameEn: 'Dhanusha (Janakpur)', provinceNe: 'मधेश', provinceEn: 'Madhesh', lat: 26.7271, lon: 85.9407, elevationM: 74 },
  { slug: 'rupandehi', nameNe: 'रुपन्देही (बुटवल)', nameEn: 'Rupandehi (Butwal)', provinceNe: 'लुम्बिनी', provinceEn: 'Lumbini', lat: 27.7006, lon: 83.4483, elevationM: 150 },
  { slug: 'dang', nameNe: 'दाङ', nameEn: 'Dang', provinceNe: 'लुम्बिनी', provinceEn: 'Lumbini', lat: 28.0539, lon: 82.486, elevationM: 700 },
  { slug: 'palpa', nameNe: 'पाल्पा', nameEn: 'Palpa', provinceNe: 'लुम्बिनी', provinceEn: 'Lumbini', lat: 27.8669, lon: 83.5503, elevationM: 1350 },
  { slug: 'banke', nameNe: 'बाँके (नेपालगञ्ज)', nameEn: 'Banke (Nepalgunj)', provinceNe: 'लुम्बिनी', provinceEn: 'Lumbini', lat: 28.05, lon: 81.6167, elevationM: 150 },
  { slug: 'jumla', nameNe: 'जुम्ला', nameEn: 'Jumla', provinceNe: 'कर्णाली', provinceEn: 'Karnali', lat: 29.2747, lon: 82.1838, elevationM: 2514 },
  { slug: 'surkhet', nameNe: 'सुर्खेत', nameEn: 'Surkhet', provinceNe: 'कर्णाली', provinceEn: 'Karnali', lat: 28.5979, lon: 81.6331, elevationM: 720 },
  { slug: 'kailali', nameNe: 'कैलाली (धनगढी)', nameEn: 'Kailali (Dhangadhi)', provinceNe: 'सुदूरपश्चिम', provinceEn: 'Sudurpashchim', lat: 28.6852, lon: 80.583, elevationM: 185 },
];

export const COMMON_CROPS = [
  { ne: 'धान', en: 'Rice (Paddy)' },
  { ne: 'मकै', en: 'Maize' },
  { ne: 'गहुँ', en: 'Wheat' },
  { ne: 'गोलभेडा', en: 'Tomato' },
  { ne: 'आलु', en: 'Potato' },
  { ne: 'बन्दाकोभी', en: 'Cabbage' },
  { ne: 'काउली', en: 'Cauliflower' },
  { ne: 'तोरी', en: 'Mustard' },
  { ne: 'सुन्तला', en: 'Mandarin / Citrus' },
  { ne: 'अदुवा', en: 'Ginger' },
  { ne: 'अकबरे खुर्सानी', en: 'Akabare Chili' },
  { ne: 'प्याज', en: 'Onion' },
];

// Clearly marked demonstration dataset ONLY — never presented as live prices.
export const DEMO_MARKET_ITEMS: MarketItem[] = [
  { id: 'dm-1', commodityNe: 'गोलभेडा (ठूलो नेपाली)', commodityEn: 'Tomato (Large Nepali)', category: 'vegetable', marketNe: 'कालिमाटी (नमूना)', marketEn: 'Kalimati (Demo)', unitNe: 'केजी', unitEn: 'kg', minPrice: 45, maxPrice: 60, avgPrice: 52 },
  { id: 'dm-2', commodityNe: 'आलु (रातो)', commodityEn: 'Potato (Red)', category: 'vegetable', marketNe: 'कालिमाटी (नमूना)', marketEn: 'Kalimati (Demo)', unitNe: 'केजी', unitEn: 'kg', minPrice: 38, maxPrice: 46, avgPrice: 42 },
  { id: 'dm-3', commodityNe: 'काउली (स्थानीय)', commodityEn: 'Cauliflower (Local)', category: 'vegetable', marketNe: 'कालिमाटी (नमूना)', marketEn: 'Kalimati (Demo)', unitNe: 'केजी', unitEn: 'kg', minPrice: 35, maxPrice: 50, avgPrice: 43 },
  { id: 'dm-4', commodityNe: 'बन्दाकोभी', commodityEn: 'Cabbage', category: 'vegetable', marketNe: 'कालिमाटी (नमूना)', marketEn: 'Kalimati (Demo)', unitNe: 'केजी', unitEn: 'kg', minPrice: 20, maxPrice: 30, avgPrice: 25 },
  { id: 'dm-5', commodityNe: 'प्याज (सुकेको)', commodityEn: 'Onion (Dry)', category: 'vegetable', marketNe: 'पोखरा (नमूना)', marketEn: 'Pokhara (Demo)', unitNe: 'केजी', unitEn: 'kg', minPrice: 62, maxPrice: 74, avgPrice: 68 },
  { id: 'dm-6', commodityNe: 'मकै (सुकेको दाना)', commodityEn: 'Maize (Dry Grain)', category: 'grain', marketNe: 'चितवन (नमूना)', marketEn: 'Chitwan (Demo)', unitNe: 'केजी', unitEn: 'kg', minPrice: 42, maxPrice: 48, avgPrice: 45 },
  { id: 'dm-7', commodityNe: 'चामल (सोना मन्सुली)', commodityEn: 'Rice (Sona Mansuli)', category: 'grain', marketNe: 'विराटनगर (नमूना)', marketEn: 'Biratnagar (Demo)', unitNe: 'केजी', unitEn: 'kg', minPrice: 64, maxPrice: 72, avgPrice: 68 },
  { id: 'dm-8', commodityNe: 'अदुवा (ताजा)', commodityEn: 'Ginger (Fresh)', category: 'spice', marketNe: 'इलाम (नमूना)', marketEn: 'Ilam (Demo)', unitNe: 'केजी', unitEn: 'kg', minPrice: 110, maxPrice: 140, avgPrice: 125 },
  { id: 'dm-9', commodityNe: 'सुन्तला (पहाडी)', commodityEn: 'Mandarin Orange (Hill)', category: 'fruit', marketNe: 'पोखरा (नमूना)', marketEn: 'Pokhara (Demo)', unitNe: 'केजी', unitEn: 'kg', minPrice: 85, maxPrice: 110, avgPrice: 98 },
  { id: 'dm-10', commodityNe: 'अकबरे खुर्सानी', commodityEn: 'Akabare Chili', category: 'spice', marketNe: 'इलाम (नमूना)', marketEn: 'Ilam (Demo)', unitNe: 'केजी', unitEn: 'kg', minPrice: 220, maxPrice: 280, avgPrice: 250 },
];

export function describeWmoWeatherCode(code: number | undefined, lang: 'ne' | 'en'): string {
  if (code === undefined) return lang === 'ne' ? 'उपलब्ध छैन' : 'Unavailable';
  const map: Record<number, { ne: string; en: string }> = {
    0: { ne: 'सफा आकाश', en: 'Clear sky' },
    1: { ne: 'मुख्यतया सफा', en: 'Mainly clear' },
    2: { ne: 'आंशिक बदली', en: 'Partly cloudy' },
    3: { ne: 'बदली', en: 'Overcast' },
    45: { ne: 'हुस्सु', en: 'Fog' },
    48: { ne: 'तुवाँलो / हुस्सु', en: 'Rime fog' },
    51: { ne: 'हल्का सिमसिमे वर्षा', en: 'Light drizzle' },
    53: { ne: 'मध्यम सिमसिमे वर्षा', en: 'Moderate drizzle' },
    55: { ne: 'बाक्लो सिमसिमे वर्षा', en: 'Dense drizzle' },
    61: { ne: 'हल्का वर्षा', en: 'Slight rain' },
    63: { ne: 'मध्यम वर्षा', en: 'Moderate rain' },
    65: { ne: 'भारी वर्षा', en: 'Heavy rain' },
    71: { ne: 'हल्का हिमपात', en: 'Slight snowfall' },
    73: { ne: 'मध्यम हिमपात', en: 'Moderate snowfall' },
    80: { ne: 'हल्का झरी', en: 'Light rain showers' },
    81: { ne: 'मध्यम झरी', en: 'Moderate rain showers' },
    82: { ne: 'भारी झरी', en: 'Heavy rain showers' },
    95: { ne: 'मेघगर्जन सहित वर्षा', en: 'Thunderstorm' },
  };
  return map[code]?.[lang] ?? (lang === 'ne' ? 'मिश्रित मौसम' : 'Mixed conditions');
}

export function getDistrictName(slug: string, lang: 'ne' | 'en'): string {
  const found = NEPAL_DISTRICTS.find((d) => d.slug === slug);
  if (!found) return slug;
  return lang === 'ne' ? found.nameNe : found.nameEn;
}
