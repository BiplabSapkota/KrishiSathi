export type MarketCategory = 'vegetable' | 'greens' | 'fruit' | 'spice' | 'mushroom' | 'fish' | 'other';

export interface LiveMarketItem {
  id: string;
  commodity: string;
  unit: string;
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  category: MarketCategory;
}

export interface LiveMarketResponse {
  source: string;
  sourceUrl: string;
  marketNameNe: string;
  marketNameEn: string;
  priceDate: string;
  updatedAt: string;
  language: 'ne' | 'en';
  items: LiveMarketItem[];
}

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

function parseNepaliOrEnglishNumber(raw: string): number {
  const normalized = raw
    .replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch)
    .replace(/,/g, '')
    .replace(/[^\d.]/g, '');
  const val = Number.parseFloat(normalized);
  return Number.isFinite(val) ? val : 0;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\u200d/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function classifyCommodity(name: string): MarketCategory {
  const n = name.toLowerCase();
  if (/(माछा|fish)/.test(n)) return 'fish';
  if (/(च्याउ|mushroom)/.test(n)) return 'mushroom';
  if (/(साग|पालुङो|मेथी|तोरीको साग|धनिया|coriander|spinach|cress|mustard leaf|greens|lettuce)/.test(n)) {
    return 'greens';
  }
  if (/(खुर्सानी|अदुवा|लसुन|छ्यापी|धनिया|chilli|chili|ginger|garlic|coriander|shallot|pepper|mint|spice)/.test(n)) {
    return 'spice';
  }
  if (
    /(स्याउ|केरा|अनार|अंगुर|सुन्तला|तरबुजा|मौसम|जुनार|भुई कटहर|निबुवा|नासपाती|मेवा|अम्बा|लप्सी|स्ट्रबेरी|किवि|शरीफा|आभोकाडो|अमला|नरिवल|ड्रागन|आँप|लिची|apple|banana|pomegranate|grape|orange|mandarin|watermelon|sweet orange|pineapple|pear|papaya|guava|strawberry|kiwi|avocado|amla|coconut|dragon|mango|litchi|lime|lemon)/.test(
      n
    )
  ) {
    return 'fruit';
  }
  return 'vegetable';
}

function parseTableRows(html: string): LiveMarketItem[] {
  const items: LiveMarketItem[] = [];
  const rowRegex = /<tr>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = rowRegex.exec(html)) !== null) {
    const stripTags = (s: string) => decodeHtmlEntities(s.replace(/<[^>]*>/g, ''));
    const commodity = stripTags(match[1]);
    const unit = stripTags(match[2]);
    const minPrice = parseNepaliOrEnglishNumber(stripTags(match[3]));
    const maxPrice = parseNepaliOrEnglishNumber(stripTags(match[4]));
    const avgPrice = parseNepaliOrEnglishNumber(stripTags(match[5]));

    if (!commodity || !unit || (minPrice === 0 && maxPrice === 0 && avgPrice === 0)) continue;
    idx += 1;
    items.push({
      id: `km_${idx}`,
      commodity,
      unit,
      minPrice,
      maxPrice,
      avgPrice,
      category: classifyCommodity(commodity),
    });
  }

  return items;
}

function extractPriceDate(html: string, lang: 'ne' | 'en'): string {
  const nepaliDate = html.match(/२०[७८९][०-९][\s\S]{0,30}(?:बैशाख|जेठ|असार|साउन|भदौ|असोज|कार्तिक|मंसिर|पुस|माघ|फागुन|चैत)[\s\S]{0,15}[०-९]+/);
  if (lang === 'ne' && nepaliDate) {
    return decodeHtmlEntities(nepaliDate[0].replace(/<[^>]*>/g, ''));
  }
  const engDate = html.match(/(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+20\d{2}/i);
  if (engDate) return engDate[0];
  return new Date().toLocaleDateString(lang === 'ne' ? 'ne-NP' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'Asia/Kathmandu',
  });
}

const marketCache = new Map<string, { timestamp: number; data: LiveMarketResponse }>();
const MARKET_TTL_MS = 20 * 60 * 1000;

export async function fetchKalimatiLivePrices(lang: 'ne' | 'en'): Promise<LiveMarketResponse> {
  const cached = marketCache.get(lang);
  if (cached && Date.now() - cached.timestamp < MARKET_TTL_MS) {
    return cached.data;
  }

  let html = '';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 11000);

  try {
    if (lang === 'en') {
      // Request English session cookie from official Kalimati site
      const langRes = await fetch('https://kalimatimarket.gov.np/lang/en', {
        redirect: 'manual',
        signal: controller.signal,
        headers: { 'User-Agent': 'SmartKrishi-Nepal/1.0' },
      });
      const setCookies = typeof langRes.headers.getSetCookie === 'function'
        ? langRes.headers.getSetCookie()
        : (langRes.headers.get('set-cookie') ? [langRes.headers.get('set-cookie') as string] : []);
      const cookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');

      const priceRes = await fetch('https://kalimatimarket.gov.np/price', {
        signal: controller.signal,
        headers: {
          'User-Agent': 'SmartKrishi-Nepal/1.0',
          ...(cookieHeader ? { Cookie: cookieHeader } : {}),
        },
      });
      if (!priceRes.ok) {
        throw new Error(`Kalimati upstream responded ${priceRes.status}`);
      }
      html = await priceRes.text();
    } else {
      const priceRes = await fetch('https://kalimatimarket.gov.np/price', {
        signal: controller.signal,
        headers: { 'User-Agent': 'SmartKrishi-Nepal/1.0' },
      });
      if (!priceRes.ok) {
        throw new Error(`Kalimati upstream responded ${priceRes.status}`);
      }
      html = await priceRes.text();
    }
  } finally {
    clearTimeout(timeout);
  }

  const items = parseTableRows(html);
  if (items.length === 0) {
    throw new Error('Could not parse live price table from Kalimati Market Board.');
  }

  const data: LiveMarketResponse = {
    source: 'Kalimati Fruits & Vegetable Market Development Board',
    sourceUrl: 'https://kalimatimarket.gov.np/price',
    marketNameNe: 'कालीमाटी फलफूल तथा तरकारी बजार (थोक मूल्य)',
    marketNameEn: 'Kalimati Wholesale Market (Kathmandu)',
    priceDate: extractPriceDate(html, lang),
    updatedAt: new Date().toISOString(),
    language: lang,
    items,
  };

  marketCache.set(lang, { timestamp: Date.now(), data });
  return data;
}
