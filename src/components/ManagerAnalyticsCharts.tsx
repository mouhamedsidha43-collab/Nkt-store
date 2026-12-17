import {useMemo, useState} from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {BarChart3, TrendingUp} from 'lucide-react';
import type {DailyStatPoint} from '../data/storeData';

interface ManagerAnalyticsChartsProps {
  dailyStats?: DailyStatPoint[];
  loading: boolean;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
  payload?: DailyStatPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
}

function ChartTooltip({active, payload}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div
      dir="rtl"
      className="min-w-[180px] rounded-xl border border-slate-700 bg-slate-950/95 px-3.5 py-2.5 text-xs text-white shadow-xl"
    >
      <p className="border-b border-slate-800 pb-1.5 font-display text-sm font-bold text-slate-100">
        {point.label}
      </p>
      <div className="mt-2 space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-blue-300">عدد الزوار</span>
          <span className="font-bold text-white">{point.visits}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-emerald-300">الطلبات اليومية</span>
          <span className="font-bold text-white">{point.orders}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-amber-300">حسابات الأفكار</span>
          <span className="font-bold text-white">{point.ideas}</span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-slate-800 pt-1.5">
          <span className="text-slate-300">المبيعات</span>
          <span className="font-bold text-emerald-400">
            {point.revenue.toLocaleString('en-US')} أوقية
          </span>
        </div>
      </div>
    </div>
  );
}

export function ManagerAnalyticsCharts({
  dailyStats,
  loading,
}: ManagerAnalyticsChartsProps) {
  const [rangeDays, setRangeDays] = useState<7 | 14>(7);

  const visibleData = useMemo(() => {
    const all = dailyStats ?? [];
    if (all.length === 0) return [];
    return all.slice(-rangeDays);
  }, [dailyStats, rangeDays]);

  const totals = useMemo(() => {
    return visibleData.reduce(
      (acc, pt) => {
        acc.visits += pt.visits;
        acc.orders += pt.orders;
        acc.ideas += pt.ideas;
        acc.revenue += pt.revenue;
        return acc;
      },
      {visits: 0, orders: 0, ideas: 0, revenue: 0}
    );
  }, [visibleData]);

  const conversionRate =
    totals.visits > 0
      ? ((totals.orders / totals.visits) * 100).toFixed(1)
      : '0.0';

  if (loading && (!dailyStats || dailyStats.length === 0)) {
    return (
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="h-[340px] animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
        <div className="h-[340px] animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
      </div>
    );
  }

  return (
    <section aria-labelledby="manager-charts-heading" className="mt-6 space-y-4">
      {/* Header + Segmented Time Range Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="manager-charts-heading"
            className="font-display text-lg font-extrabold text-[#09152B] sm:text-xl"
          >
            التحليل البياني للزوار والطلبات اليومية
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
            إجمالي الفترة: {totals.visits} زيارة · {totals.orders} طلب · نسبة التحويل{' '}
            {conversionRate}% · {totals.revenue.toLocaleString('en-US')} أوقية
          </p>
        </div>

        <div
          role="group"
          aria-label="فترة الرسم البياني"
          className="inline-flex self-start rounded-xl border border-[#DCE4F0] bg-[#E8EEF7] p-1 sm:self-auto"
        >
          <button
            type="button"
            onClick={() => setRangeDays(7)}
            className={`min-h-[36px] cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              rangeDays === 7
                ? 'bg-white text-[#09152B] shadow-xs'
                : 'text-slate-600 hover:text-[#09152B]'
            }`}
          >
            آخر 7 أيام
          </button>
          <button
            type="button"
            onClick={() => setRangeDays(14)}
            className={`min-h-[36px] cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              rangeDays === 14
                ? 'bg-white text-[#09152B] shadow-xs'
                : 'text-slate-600 hover:text-[#09152B]'
            }`}
          >
            آخر 14 يوم
          </button>
        </div>
      </div>

      {visibleData.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE4F0] bg-white px-6 py-12 text-center text-sm text-slate-600">
          لا توجد بيانات زيارات أو طلبات لعرض الرسم البياني بعد.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Chart 1: AreaChart — Visitors & Orders Daily Progression */}
          <article className="rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-2xs">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-[#09152B]">
                  <TrendingUp className="h-4 w-4 text-[#1644C4]" aria-hidden="true" />
                  <span>تطور عدد الزوار والطلبات اليومية</span>
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  الخط الأزرق للزوار والخط الأخضر للطلبات المؤكدة
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                <span className="text-[#1644C4]">الزوار ({totals.visits})</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-[#047857]">الطلبات ({totals.orders})</span>
              </div>
            </div>

            <div className="h-64 w-full sm:h-72" dir="ltr">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart
                  data={visibleData}
                  margin={{top: 10, right: 12, left: -16, bottom: 0}}
                >
                  <defs>
                    <linearGradient id="visitsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1644C4" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#1644C4" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="ordersGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#047857" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#047857" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#DCE4F0"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{fill: '#475569', fontSize: 11}}
                    axisLine={{stroke: '#CBD5E1'}}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{fill: '#475569', fontSize: 11}}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="visits"
                    name="عدد الزوار"
                    stroke="#1644C4"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#visitsGradient)"
                    activeDot={{r: 5, fill: '#1644C4', stroke: '#FFFFFF', strokeWidth: 2}}
                  />
                  <Area
                    type="monotone"
                    dataKey="orders"
                    name="الطلبات اليومية"
                    stroke="#047857"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#ordersGradient)"
                    activeDot={{r: 5, fill: '#047857', stroke: '#FFFFFF', strokeWidth: 2}}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>

          {/* Chart 2: BarChart — Daily Orders & Custom Ideas Volume */}
          <article className="rounded-2xl border border-[#DCE4F0] bg-white p-5 shadow-2xs">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-[#09152B]">
                  <BarChart3 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                  <span>مقارنة الطلبات وحسابات الأفكار يومياً</span>
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  الأعمدة الخضراء للطلبات والذهبية لاستفسارات الأسعار
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                <span className="text-[#047857]">طلبات ({totals.orders})</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-[#D97706]">أفكار ({totals.ideas})</span>
              </div>
            </div>

            <div className="h-64 w-full sm:h-72" dir="ltr">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={visibleData}
                  margin={{top: 10, right: 12, left: -16, bottom: 0}}
                  barGap={4}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{fill: '#475569', fontSize: 11}}
                    axisLine={{stroke: '#CBD5E1'}}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{fill: '#475569', fontSize: 11}}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<ChartTooltip />}
                    cursor={{fill: 'rgba(15, 23, 42, 0.04)'}}
                  />
                  <Bar
                    dataKey="orders"
                    name="الطلبات اليومية"
                    fill="#059669"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                  />
                  <Bar
                    dataKey="ideas"
                    name="أفكار الزبائن"
                    fill="#D97706"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
