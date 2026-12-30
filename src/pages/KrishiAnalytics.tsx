import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import type {
  CropActivityRecord,
  CropObservationRecord,
  CropRecordV2,
  FertilizerRecord,
  Language,
} from '../types/krishi';
import { computeCropProgress } from '../data/cropProfiles';
import { formatActivityType, formatHealthStatus, t } from '../data/krishiTranslations';

interface KrishiAnalyticsProps {
  lang: Language;
  crops: CropRecordV2[];
  activities: CropActivityRecord[];
  fertilizers: FertilizerRecord[];
  observations: CropObservationRecord[];
}

const PIE_COLORS = ['#1b6b44', '#b45309', '#b91c1c', '#6b7c72'];

export const KrishiAnalytics: React.FC<KrishiAnalyticsProps> = ({
  lang,
  crops,
  activities,
  fertilizers,
  observations,
}) => {
  const activityByType = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of activities) {
      map.set(a.activityType, (map.get(a.activityType) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([type, count]) => ({
      name: formatActivityType(type as CropActivityRecord['activityType'], lang),
      count,
    }));
  }, [activities, lang]);

  const fertByCrop = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of fertilizers) {
      const name = crops.find((c) => c.id === f.cropId)?.cropName ?? 'Other';
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([name, applications]) => ({ name, applications }));
  }, [fertilizers, crops]);

  const healthCounts = useMemo(() => {
    const statuses: CropRecordV2['healthStatus'][] = ['healthy', 'watch', 'at_risk', 'unknown'];
    return statuses
      .map((s) => ({
        name: formatHealthStatus(s, lang),
        value: crops.filter((c) => c.healthStatus === s).length,
      }))
      .filter((x) => x.value > 0);
  }, [crops, lang]);

  const handleDownloadCsv = () => {
    const rows = [
      ['Crop', 'Variety', 'Field', 'Planting Date', 'Stage', 'Days Since Planting', 'Est. Harvest', 'Health', 'Est. Yield (kg)', 'Fertilizer Logs', 'Activities', 'Observations'],
      ...crops.map((c) => {
        const p = computeCropProgress(c);
        return [
          c.cropName,
          c.variety ?? '',
          c.fieldName,
          c.plantingDate,
          p.activeStage.nameEn,
          String(p.daysSincePlanting),
          p.estimatedHarvestDate,
          c.healthStatus,
          String(p.estimatedYieldKg),
          String(fertilizers.filter((f) => f.cropId === c.id).length),
          String(activities.filter((a) => a.cropId === c.id).length),
          String(observations.filter((o) => o.cropId === c.id).length),
        ];
      }),
    ];
    const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `krishi-crop-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1d2820]">
            {t(lang, 'बाली विश्लेषण र व्यवस्थापन रिपोर्ट', 'Crop Analytics & Reports')}
          </h2>
          <p className="text-xs text-[#4f5e53]">
            {t(
              lang,
              'तपाईंका वास्तविक दर्ता बाली, मल प्रयोग र गतिविधिमा आधारित सारांश।',
              'Live summaries computed strictly from your logged Firestore crop records.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadCsv}
          disabled={crops.length === 0}
          className="min-h-[42px] px-4 rounded-xl bg-[#1b6b44] text-white text-xs font-semibold hover:bg-[#145234] inline-flex items-center gap-2 disabled:opacity-45"
        >
          <Download className="w-4 h-4" />
          <span>{t(lang, 'रिपोर्ट डाउनलोड (CSV)', 'Download CSV Report')}</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t(lang, 'कुल बाली', 'Total Crops'), value: crops.length },
          { label: t(lang, 'कुल गतिविधि', 'Activities Logged'), value: activities.length },
          { label: t(lang, 'मल प्रयोग रेकर्ड', 'Fertilizer Records'), value: fertilizers.length },
          { label: t(lang, 'स्वास्थ्य अवलोकन', 'Health Observations'), value: observations.length },
        ].map((item) => (
          <div key={item.label} className="bg-white border border-[#e0e5dc] rounded-2xl p-5">
            <div className="text-xs text-[#4f5e53]">{item.label}</div>
            <div className="text-3xl font-bold font-mono tabular-nums text-[#1d2820] mt-1">{item.value}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white border border-[#e0e5dc] rounded-3xl p-5">
          <h3 className="text-sm font-bold text-[#1d2820] mb-4">
            {t(lang, 'प्रकार अनुसार कृषि गतिविधि', 'Activities by Type')}
          </h3>
          {activityByType.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[#4f5e53]">
              {t(lang, 'डेटा उपलब्ध छैन।', 'No activity logs yet.')}
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityByType}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8ece4" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1b6b44" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-[#e0e5dc] rounded-3xl p-5">
          <h3 className="text-sm font-bold text-[#1d2820] mb-4">
            {t(lang, 'बाली स्वास्थ्य स्थिति वितरण', 'Crop Health Distribution')}
          </h3>
          {healthCounts.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[#4f5e53]">
              {t(lang, 'डेटा उपलब्ध छैन।', 'Register crops to see health overview.')}
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={healthCounts} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} label>
                    {healthCounts.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Fertilizer by Crop */}
      <div className="bg-white border border-[#e0e5dc] rounded-3xl p-5">
        <h3 className="text-sm font-bold text-[#1d2820] mb-4">
          {t(lang, 'बाली अनुसार मल प्रयोग संख्या', 'Fertilizer Applications per Crop')}
        </h3>
        {fertByCrop.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-xs text-[#4f5e53]">
            {t(lang, 'अहिलेसम्म मल प्रयोग दर्ता गरिएको छैन।', 'No fertilizer records yet.')}
          </div>
        ) : (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fertByCrop}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8ece4" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="applications" fill="#1e6091" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};
