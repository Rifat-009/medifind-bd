import { useEffect, useMemo, useRef } from 'react';
import * as echarts from 'echarts';
import { useApp } from '@/context/AppContext';
import { FACILITY_TYPE_LABELS, VERIFICATION_LABELS } from '@/i18n/translations';
import { formatDateBD } from '@/lib/utils';

interface EChartBoxProps {
  title: string;
  subtitle: string;
  option: echarts.EChartsOption;
}

function EChartBox({ title, subtitle, option }: EChartBoxProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const chart = echarts.init(ref.current);
    chart.setOption(option);

    const onResize = () => chart.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.dispose();
    };
  }, [option]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      <p className="text-xs text-slate-500 mt-0.5 mb-4">{subtitle}</p>
      <div ref={ref} className="w-full h-[290px]" />
    </div>
  );
}

export default function AnalyticsPage() {
  const { language, facilities, isLiveSupabase } = useApp();

  const active = useMemo(() => facilities.filter((f) => f.is_active), [facilities]);

  const latestUpdate = useMemo(() => {
    const times = active.map((f) => new Date(f.updated_at).getTime()).filter(Number.isFinite);
    return times.length ? new Date(Math.max(...times)).toISOString() : new Date().toISOString();
  }, [active]);

  const sourceLine = isLiveSupabase
    ? `Source: Live Supabase Database · Updated ${formatDateBD(latestUpdate, language)}`
    : `Source: Official Hospital Portals, DGHS & Live OpenStreetMap API · Updated ${formatDateBD(latestUpdate, language)}`;

  const divisionOption = useMemo<echarts.EChartsOption>(() => {
    const counts = new Map<string, number>();
    active.forEach((f) => counts.set(f.division, (counts.get(f.division) ?? 0) + 1));
    const entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    return {
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 16, top: 18, bottom: 48 },
      xAxis: {
        type: 'category',
        data: entries.map(([k]) => k),
        axisLabel: { rotate: 22, fontSize: 11, color: '#475569' },
      },
      yAxis: { type: 'value', minInterval: 1, axisLabel: { color: '#475569' } },
      series: [
        {
          type: 'bar',
          data: entries.map(([, v]) => v),
          itemStyle: { color: '#0B63CE', borderRadius: [4, 4, 0, 0] },
          barMaxWidth: 38,
        },
      ],
    };
  }, [active]);

  const ownershipOption = useMemo<echarts.EChartsOption>(() => {
    const counts = new Map<string, number>();
    active.forEach((f) => counts.set(f.ownership, (counts.get(f.ownership) ?? 0) + 1));
    return {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0, textStyle: { fontSize: 12, color: '#334155' } },
      color: ['#0B63CE', '#0F9D75', '#64748B', '#1E3A8A'],
      series: [
        {
          type: 'pie',
          radius: ['46%', '72%'],
          center: ['50%', '44%'],
          label: { show: false },
          data: Array.from(counts.entries()).map(([name, value]) => ({ name, value })),
        },
      ],
    };
  }, [active]);

  const typeOption = useMemo<echarts.EChartsOption>(() => {
    const counts = new Map<string, number>();
    active.forEach((f) => {
      const label = FACILITY_TYPE_LABELS[f.facility_type][language];
      counts.set(label, (counts.get(label) ?? 0) + 1);
    });
    const entries = Array.from(counts.entries()).sort((a, b) => a[1] - b[1]);
    return {
      tooltip: { trigger: 'axis' },
      grid: { left: 150, right: 20, top: 12, bottom: 26 },
      xAxis: { type: 'value', minInterval: 1, axisLabel: { color: '#475569' } },
      yAxis: {
        type: 'category',
        data: entries.map(([k]) => k),
        axisLabel: { fontSize: 11, color: '#334155' },
      },
      series: [
        {
          type: 'bar',
          data: entries.map(([, v]) => v),
          itemStyle: { color: '#0F9D75', borderRadius: [0, 4, 4, 0] },
          barMaxWidth: 20,
        },
      ],
    };
  }, [active, language]);

  const districtOption = useMemo<echarts.EChartsOption>(() => {
    const counts = new Map<string, number>();
    active.forEach((f) => counts.set(f.district, (counts.get(f.district) ?? 0) + 1));
    const entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 10);
    return {
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 16, top: 18, bottom: 48 },
      xAxis: {
        type: 'category',
        data: entries.map(([k]) => k),
        axisLabel: { rotate: 24, fontSize: 11, color: '#475569' },
      },
      yAxis: { type: 'value', minInterval: 1, axisLabel: { color: '#475569' } },
      series: [
        {
          type: 'bar',
          data: entries.map(([, v]) => v),
          itemStyle: { color: '#334155', borderRadius: [4, 4, 0, 0] },
          barMaxWidth: 32,
        },
      ],
    };
  }, [active]);

  const verificationOption = useMemo<echarts.EChartsOption>(() => {
    const counts = new Map<string, number>();
    active.forEach((f) => {
      const label = VERIFICATION_LABELS[f.verification_status][language];
      counts.set(label, (counts.get(label) ?? 0) + 1);
    });
    return {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0, textStyle: { fontSize: 12, color: '#334155' } },
      color: ['#0F9D75', '#B45309', '#64748B', '#0B63CE'],
      series: [
        {
          type: 'pie',
          radius: '68%',
          center: ['50%', '43%'],
          data: Array.from(counts.entries()).map(([name, value]) => ({ name, value })),
          label: { formatter: '{c}' },
        },
      ],
    };
  }, [active, language]);

  const freshnessOption = useMemo<echarts.EChartsOption>(() => {
    const buckets = {
      'Verified (last 90 days)': 0,
      'Verified (older)': 0,
      'Not yet verified': 0,
    };
    const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
    active.forEach((f) => {
      if (!f.last_verified_at) {
        buckets['Not yet verified'] += 1;
      } else if (new Date(f.last_verified_at).getTime() >= cutoff) {
        buckets['Verified (last 90 days)'] += 1;
      } else {
        buckets['Verified (older)'] += 1;
      }
    });
    return {
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 16, top: 18, bottom: 32 },
      xAxis: { type: 'category', data: Object.keys(buckets), axisLabel: { fontSize: 11, color: '#475569' } },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          type: 'bar',
          data: Object.values(buckets),
          itemStyle: { color: '#0284C7', borderRadius: [4, 4, 0, 0] },
          barMaxWidth: 46,
        },
      ],
    };
  }, [active]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-3xl font-bold text-slate-900">
          {language === 'bn' ? 'জনস্বাস্থ্য তথ্য পরিসংখ্যান' : 'Public Facility Analytics'}
        </h1>
        <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">
          {language === 'bn'
            ? 'Apache ECharts দিয়ে তৈরি বর্তমান ডিরেক্টরির পরিসংখ্যান। গুরুত্বপূর্ণ: কেন্দ্রের সংখ্যা কোনোভাবেই চিকিৎসার মান, ডাক্তারের উপস্থিতি বা চিকিৎসা সক্ষমতা নির্দেশ করে না।'
            : 'Dataset summary rendered with Apache ECharts. Important: facility counts describe records in this directory only and do NOT indicate healthcare quality, doctor availability, or treatment capacity.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <EChartBox
          title={language === 'bn' ? 'বিভাগ অনুযায়ী কেন্দ্র' : 'Facilities by Division'}
          subtitle={sourceLine}
          option={divisionOption}
        />
        <EChartBox
          title={language === 'bn' ? 'সরকারি বনাম বেসরকারি মালিকানা' : 'Ownership Distribution'}
          subtitle={sourceLine}
          option={ownershipOption}
        />
        <EChartBox
          title={language === 'bn' ? 'প্রতিষ্ঠানের ধরন অনুযায়ী সংখ্যা' : 'Records by Facility Type'}
          subtitle={sourceLine}
          option={typeOption}
        />
        <EChartBox
          title={language === 'bn' ? 'জেলা অনুযায়ী শীর্ষ বণ্টন' : 'District Distribution (Top 10)'}
          subtitle={sourceLine}
          option={districtOption}
        />
        <EChartBox
          title={language === 'bn' ? 'যাচাইয়ের অবস্থা' : 'Verification Status'}
          subtitle={sourceLine}
          option={verificationOption}
        />
        <EChartBox
          title={language === 'bn' ? 'তথ্যের হালনাগাদ সময়সীমা' : 'Data Freshness'}
          subtitle={sourceLine}
          option={freshnessOption}
        />
      </div>
    </div>
  );
}
