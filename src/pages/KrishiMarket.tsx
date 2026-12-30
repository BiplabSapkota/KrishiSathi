import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Store,
  Trash2,
} from 'lucide-react';
import type { Language, MarketPriceRecord } from '../types/krishi';
import type { LiveMarketPayload } from '../types/smartKrishi';
import { fetchLiveMarketPrices } from '../services/api';
import { t } from '../data/krishiTranslations';

interface KrishiMarketProps {
  lang: Language;
  savedPrices: MarketPriceRecord[];
  onSavePrice: (
    payload: Omit<MarketPriceRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeletePrice: (id: string) => Promise<void>;
}

export const KrishiMarket: React.FC<KrishiMarketProps> = ({
  lang,
  savedPrices,
  onSavePrice,
  onDeletePrice,
}) => {
  const [tab, setTab] = useState<'live' | 'compare'>('live');
  const [live, setLive] = useState<LiveMarketPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Manual regional market entry
  const [commodity, setCommodity] = useState('');
  const [marketName, setMarketName] = useState('');
  const [unit, setUnit] = useState('KG');
  const [avgPrice, setAvgPrice] = useState('');
  const [priceDate, setPriceDate] = useState(new Date().toISOString().slice(0, 10));

  const loadLive = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLiveMarketPrices(lang);
      setLive(data);
    } catch (err) {
      setLive(null);
      setError(err instanceof Error ? err.message : 'Unable to load live prices.');
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    loadLive();
  }, [loadLive]);

  const filteredLive = useMemo(() => {
    if (!live) return [];
    const q = query.trim().toLowerCase();
    return live.items.filter((i) => !q || i.commodity.toLowerCase().includes(q));
  }, [live, query]);

  const handleTrackLive = async (item: {
    commodity: string;
    unit: string;
    minPrice: number;
    maxPrice: number;
    avgPrice: number;
  }) => {
    await onSavePrice({
      commodity: item.commodity,
      marketName: lang === 'ne' ? 'कालीमाटी थोक बजार' : 'Kalimati Wholesale Market',
      unit: item.unit,
      minPrice: item.minPrice,
      maxPrice: item.maxPrice,
      avgPrice: item.avgPrice,
      priceDate: new Date().toISOString().slice(0, 10),
      sourceType: 'live',
    });
    setSavedNotice(`${item.commodity} saved for trend tracking.`);
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commodity.trim() || !marketName.trim() || !avgPrice) return;
    await onSavePrice({
      commodity: commodity.trim(),
      marketName: marketName.trim(),
      unit: unit.trim() || 'KG',
      avgPrice: Math.max(0, Number(avgPrice) || 0),
      priceDate,
      sourceType: 'manual',
    });
    setCommodity('');
    setMarketName('');
    setAvgPrice('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-[#e8ede6] p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setTab('live')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold ${
              tab === 'live' ? 'bg-white text-[#1d2820] shadow-sm' : 'text-[#4f5e53]'
            }`}
          >
            {t(lang, 'कालीमाटी प्रत्यक्ष भाउ', 'Live Kalimati Prices')}
          </button>
          <button
            type="button"
            onClick={() => setTab('compare')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold ${
              tab === 'compare' ? 'bg-white text-[#1d2820] shadow-sm' : 'text-[#4f5e53]'
            }`}
          >
            {t(lang, 'बजार तुलना र इतिहास', 'Compare & History')} ({savedPrices.length})
          </button>
        </div>

        {tab === 'live' && (
          <button
            type="button"
            onClick={loadLive}
            disabled={loading}
            className="min-h-[40px] px-4 rounded-xl border border-[#dce3d8] bg-white hover:bg-[#f2f5f0] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{t(lang, 'ताजा भाउ', 'Refresh')}</span>
          </button>
        )}
      </div>

      {savedNotice && (
        <div className="rounded-xl bg-[#e6f3ec] border border-[#b7dac5] px-4 py-2 text-xs font-semibold text-[#145234]">
          {savedNotice}
        </div>
      )}

      {tab === 'live' ? (
        <div className="space-y-4">
          <div className="bg-white border border-[#e0e5dc] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="inline-flex items-center gap-2 text-[#1d2820] font-semibold">
              <Store className="w-4 h-4 text-[#1b6b44]" />
              <span>
                {lang === 'ne'
                  ? 'आधिकारिक प्रत्यक्ष स्रोत: कालीमाटी फलफूल तथा तरकारी बजार विकास समिति'
                  : 'Official Live Source: Kalimati Fruits & Vegetable Market Development Board'}
              </span>
            </div>
            {live && (
              <span className="font-mono text-[#4f5e53]">
                {live.priceDate} · {live.items.length} items · live
              </span>
            )}
          </div>

          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#6d7c71] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(lang, 'तरकारी वा फलफूल खोज्नुहोस्...', 'Search commodity...')}
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#dce3d8] bg-white text-sm"
            />
          </div>

          {loading ? (
            <div className="bg-white border border-[#e0e5dc] rounded-3xl p-12 flex flex-col items-center gap-2 text-sm text-[#4f5e53]">
              <Loader2 className="w-6 h-6 animate-spin text-[#1b6b44]" />
              <span>{t(lang, 'प्रत्यक्ष भाउ लोड हुँदै...', 'Fetching live wholesale prices...')}</span>
            </div>
          ) : error ? (
            <div className="bg-white border border-[#f5c7c7] rounded-3xl p-8 text-center space-y-2">
              <div className="text-sm font-bold text-[#b91c1c]">{error}</div>
              <button
                type="button"
                onClick={loadLive}
                className="px-4 py-2 rounded-xl bg-[#1b6b44] text-white text-xs font-semibold"
              >
                {t(lang, 'फेरि प्रयास गर्नुहोस्', 'Retry')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLive.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-[#e0e5dc] rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#1d2820]">{item.commodity}</h3>
                      <div className="text-[11px] text-[#4f5e53]">{item.unit}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-[#4f5e53]">{t(lang, 'औसत', 'Avg')}</div>
                      <div className="text-lg font-bold font-mono text-[#1b6b44]">
                        {t(lang, 'रू', 'Rs')} {item.avgPrice}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#4f5e53] pt-2 border-t border-[#eef1eb]">
                    <span>
                      {t(lang, 'न्यून', 'Min')} {item.minPrice} · {t(lang, 'अधिक', 'Max')} {item.maxPrice}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleTrackLive(item)}
                      className="inline-flex items-center gap-1 text-[#1b6b44] font-semibold hover:underline"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>{t(lang, 'सुरक्षित', 'Track')}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <form
            onSubmit={handleAddManual}
            className="bg-white border border-[#e0e5dc] rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'बाली *', 'Crop *')}</label>
              <input
                type="text"
                value={commodity}
                onChange={(e) => setCommodity(e.target.value)}
                placeholder="Tomato"
                required
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'बजार *', 'Market *')}</label>
              <input
                type="text"
                value={marketName}
                onChange={(e) => setMarketName(e.target.value)}
                placeholder="Pokhara / Butwal / Chitwan"
                required
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'औसत मूल्य (रू) *', 'Avg Price (Rs) *')}</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={avgPrice}
                onChange={(e) => setAvgPrice(e.target.value)}
                required
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t(lang, 'मिति', 'Date')}</label>
              <input
                type="date"
                value={priceDate}
                onChange={(e) => setPriceDate(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#dce3d8] text-sm"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-[#1b6b44] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{t(lang, 'म्यानुअल थप्नुहोस्', 'Add Manual')}</span>
            </button>
          </form>

          <div className="bg-white border border-[#e0e5dc] rounded-3xl overflow-hidden">
            {savedPrices.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#4f5e53]">
                {t(
                  lang,
                  'बजार तुलनाका लागि प्रत्यक्ष भाउबाट "सुरक्षित" थिच्नुहोस् वा माथि क्षेत्रीय बजार मूल्य थप्नुहोस्।',
                  'Track prices from the Live tab or manually enter local market quotes above to compare markets.'
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#f6f8f4] text-xs text-[#4f5e53] border-b border-[#e0e5dc]">
                    <tr>
                      <th className="text-left px-5 py-3">{t(lang, 'बाली', 'Commodity')}</th>
                      <th className="text-left px-4 py-3">{t(lang, 'बजार', 'Market')}</th>
                      <th className="text-left px-4 py-3">{t(lang, 'स्रोत', 'Source')}</th>
                      <th className="text-left px-4 py-3">{t(lang, 'मिति', 'Date')}</th>
                      <th className="text-right px-4 py-3">{t(lang, 'औसत (रू)', 'Avg (Rs)')}</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef1eb]">
                    {savedPrices.map((p) => (
                      <tr key={p.id}>
                        <td className="px-5 py-3 font-semibold">{p.commodity}</td>
                        <td className="px-4 py-3 text-xs">{p.marketName}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              p.sourceType === 'live'
                                ? 'bg-[#e6f3ec] text-[#145234]'
                                : 'bg-[#fef6e7] text-[#b45309]'
                            }`}
                          >
                            {p.sourceType}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">{p.priceDate}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-[#1b6b44]">
                          {p.avgPrice} / {p.unit}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onDeletePrice(p.id)}
                            className="p-1.5 rounded-lg text-[#b91c1c] hover:bg-[#fdeeee]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
