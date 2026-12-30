import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { LayoutGrid, List, Loader2, RefreshCw, Search, Store } from 'lucide-react';
import type { Language, LiveMarketCategory, LiveMarketPayload } from '../types/smartKrishi';
import { fetchLiveMarketPrices } from '../services/api';
import { t } from '../data/translations';

interface MarketProps {
  lang: Language;
}

const CATEGORIES: Array<{ id: 'all' | LiveMarketCategory; ne: string; en: string }> = [
  { id: 'all', ne: 'सबै', en: 'All' },
  { id: 'vegetable', ne: 'तरकारी', en: 'Vegetables' },
  { id: 'greens', ne: 'सागसब्जी', en: 'Greens' },
  { id: 'fruit', ne: 'फलफूल', en: 'Fruits' },
  { id: 'spice', ne: 'मसला / खुर्सानी', en: 'Spices' },
  { id: 'mushroom', ne: 'च्याउ', en: 'Mushroom' },
  { id: 'fish', ne: 'माछा', en: 'Fish' },
];

export const Market: React.FC<MarketProps> = ({ lang }) => {
  const [data, setData] = useState<LiveMarketPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | LiveMarketCategory>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const loadPrices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const live = await fetchLiveMarketPrices(lang);
      setData(live);
    } catch (err) {
      setData(null);
      setError(
        err instanceof Error
          ? err.message
          : t(
              lang,
              'कालीमाटी बजारको प्रत्यक्ष मूल्य अहिले उपलब्ध छैन।',
              'Live Kalimati market prices are temporarily unavailable.'
            )
      );
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    loadPrices();
  }, [loadPrices]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.items.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return item.commodity.toLowerCase().includes(q) || item.unit.toLowerCase().includes(q);
    });
  }, [data, query, category]);

  return (
    <div className="space-y-6">
      {/* Live Source Header */}
      <section className="bg-white border border-[#e0e5dc] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#1d4e6f] text-white flex items-center justify-center shrink-0">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#1d2820]">
              {lang === 'ne'
                ? 'कालीमाटी फलफूल तथा तरकारी बजार (प्रत्यक्ष थोक मूल्य)'
                : 'Kalimati Wholesale Market (Live Daily Prices)'}
            </h2>
            <div className="text-xs text-[#4f5e53] mt-0.5 flex flex-wrap gap-x-2">
              {data ? (
                <>
                  <span>{data.priceDate}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {data.items.length} {t(lang, 'कृषि उपज', 'commodities')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={data.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[#1b6b44] hover:underline"
                  >
                    kalimatimarket.gov.np
                  </a>
                </>
              ) : (
                <span>{t(lang, 'आधिकारिक सरकारी स्रोतबाट तानिँदै...', 'Official Government of Nepal source')}</span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={loadPrices}
          disabled={loading}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl border border-[#cfd7cc] bg-white hover:bg-[#f2f5f0] text-sm font-semibold disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>{t(lang, 'ताजा भाउ हेर्नुहोस्', 'Refresh')}</span>
        </button>
      </section>

      {loading && (
        <div className="bg-white border border-[#e0e5dc] rounded-2xl p-14 flex flex-col items-center justify-center gap-3 text-sm text-[#4f5e53]">
          <Loader2 className="w-7 h-7 animate-spin text-[#1b6b44]" />
          <span>{t(lang, 'कालीमाटी बजारको आजको प्रत्यक्ष मूल्य लोड हुँदै...', 'Fetching today’s live wholesale prices...')}</span>
        </div>
      )}

      {!loading && error && (
        <div className="bg-white border border-[#f5c7c7] rounded-2xl p-8 text-center space-y-3">
          <Store className="w-9 h-9 text-[#b91c1c] mx-auto" />
          <h3 className="text-lg font-bold text-[#1d2820]">
            {t(lang, 'प्रत्यक्ष बजार मूल्य अहिले प्राप्त भएन', 'Live prices unavailable')}
          </h3>
          <p className="text-sm text-[#4f5e53] max-w-md mx-auto">{error}</p>
          <button
            type="button"
            onClick={loadPrices}
            className="px-5 py-2.5 rounded-xl bg-[#1b6b44] text-white text-sm font-semibold hover:bg-[#145234]"
          >
            {t(lang, 'फेरि प्रयास गर्नुहोस्', 'Try Again')}
          </button>
        </div>
      )}

      {!loading && data && (
        <>
          {/* Large Search + Category Tap Pills + View Toggle */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[240px] max-w-md">
                <Search className="w-5 h-5 text-[#6d7c71] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t(
                    lang,
                    'गोलभेडा, आलु, प्याज खोज्नुहोस्...',
                    'Search tomato, potato, onion...'
                  )}
                  className="w-full min-h-[48px] pl-11 pr-4 rounded-xl border border-[#cfd7cc] bg-white text-base"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#e8ede6] rounded-xl">
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                    viewMode === 'cards' ? 'bg-white text-[#1d2820] shadow-sm' : 'text-[#4f5e53]'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                  <span>{t(lang, 'कार्ड', 'Cards')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                    viewMode === 'table' ? 'bg-white text-[#1d2820] shadow-sm' : 'text-[#4f5e53]'
                  }`}
                >
                  <List className="w-4 h-4" />
                  <span>{t(lang, 'तालिका', 'Table')}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[40px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#1b6b44] text-white'
                        : 'bg-white border border-[#dce3d8] text-[#4f5e53] hover:bg-[#edf2ec]'
                    }`}
                  >
                    {t(lang, cat.ne, cat.en)}
                  </button>
                );
              })}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white border border-[#e0e5dc] rounded-2xl p-10 text-center text-sm text-[#4f5e53]">
              {t(lang, 'खोजिएको कृषि उपज भेटिएन।', 'No matching crops found.')}
            </div>
          ) : viewMode === 'cards' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((item) => {
                const span = Math.max(1, item.maxPrice - item.minPrice);
                const avgPct = Math.max(
                  0,
                  Math.min(100, ((item.avgPrice - item.minPrice) / span) * 100)
                );
                return (
                  <article
                    key={item.id}
                    className="sk-tile bg-white border border-[#e0e5dc] rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-[#1d2820] leading-snug">
                          {item.commodity}
                        </h3>
                        <div className="text-xs text-[#4f5e53] mt-0.5">
                          {t(lang, 'एकाइ:', 'Unit:')} {item.unit}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[11px] text-[#4f5e53]">
                          {t(lang, 'औसत मूल्य', 'Average')}
                        </div>
                        <div className="text-2xl font-bold font-mono tabular-nums text-[#1b6b44]">
                          {t(lang, 'रू', 'Rs')} {item.avgPrice}
                        </div>
                      </div>
                    </div>

                    {/* Visual Min–Avg–Max Price Bar */}
                    <div className="space-y-1.5">
                      <div className="relative h-2.5 bg-[#e6ece4] rounded-full">
                        <div
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-[#1b6b44] border-2 border-white shadow-sm"
                          style={{ left: `${avgPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#4f5e53]">
                        <span>
                          {t(lang, 'न्यूनतम', 'Min')} {item.minPrice}
                        </span>
                        <span>
                          {t(lang, 'अधिकतम', 'Max')} {item.maxPrice}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-[#e0e5dc] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#f6f8f4] text-xs text-[#4f5e53] border-b border-[#e0e5dc]">
                    <tr>
                      <th className="text-left px-5 py-3 font-semibold">{t(lang, 'कृषि उपज', 'Commodity')}</th>
                      <th className="text-left px-4 py-3 font-semibold">{t(lang, 'एकाइ', 'Unit')}</th>
                      <th className="text-right px-4 py-3 font-semibold">{t(lang, 'न्यूनतम', 'Min')}</th>
                      <th className="text-right px-4 py-3 font-semibold">{t(lang, 'अधिकतम', 'Max')}</th>
                      <th className="text-right px-5 py-3 font-semibold">{t(lang, 'औसत (रू)', 'Average (Rs)')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef1eb] tabular-nums">
                    {filtered.map((item) => (
                      <tr key={item.id} className="hover:bg-[#fafbf9]">
                        <td className="px-5 py-3 font-semibold text-[#1d2820]">{item.commodity}</td>
                        <td className="px-4 py-3 text-xs text-[#4f5e53]">{item.unit}</td>
                        <td className="px-4 py-3 text-right font-mono text-xs">{item.minPrice}</td>
                        <td className="px-4 py-3 text-right font-mono text-xs">{item.maxPrice}</td>
                        <td className="px-5 py-3 text-right font-mono text-sm font-bold text-[#1b6b44]">
                          {item.avgPrice}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="text-xs text-[#4f5e53] text-right tabular-nums">
            {t(lang, 'स्रोत: कालीमाटी फलफूल तथा तरकारी बजार विकास समिति · अद्यावधिक:', 'Source: Kalimati Market Board · Updated:')}{' '}
            {new Date(data.updatedAt).toLocaleTimeString(lang === 'ne' ? 'ne-NP' : 'en-US', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>
        </>
      )}
    </div>
  );
};
