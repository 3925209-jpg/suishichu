import React, { useState } from 'react';
import { POLLUTANTS, PollutantId } from '../data/pollutants';
import { formatConc } from '../utils/simulation';

interface CompareViewProps {
  activePollutantId: PollutantId;
  onSimulate: (id: PollutantId) => void;
  compact?: boolean;
  onSwitchToDetailed?: () => void;
}

type MetricKey =
  | 'solubility'
  | 'sedimentAffinity'
  | 'groundwaterMobility'
  | 'cropUptake'
  | 'bioaccumulationScore'
  | 'standardRemoval'
  | 'advancedRemoval';

const METRIC_OPTIONS: {
  key: MetricKey;
  label: string;
  simpleLabel?: string;
  note: string;
  simple?: boolean;
}[] = [
  { key: 'bioaccumulationScore', label: '生物濃縮性', simpleLabel: '魚にたまりやすい', note: '食物連鎖で魚介類に濃くなりやすさ', simple: true },
  { key: 'groundwaterMobility', label: '地下水浸透性', simpleLabel: '地下水に入りやすい', note: '土を通って井戸水へ届きやすさ', simple: true },
  { key: 'cropUptake', label: '農作物移行性', simpleLabel: '米・野菜に入りやすい', note: '田畑から米や野菜に吸収されやすさ', simple: true },
  { key: 'sedimentAffinity', label: '底質吸着性', note: '川底の泥（ヘドロ）に沈降・残留しやすさ' },
  { key: 'standardRemoval', label: '通常浄水除去率', simpleLabel: 'ふつうの浄水で減る', note: '一般的な浄水場で取り除ける割合 (%)', simple: true },
  { key: 'advancedRemoval', label: '高度浄水除去率', note: '活性炭・RO膜等での推定除去割合 (%)' },
];

export const CompareView: React.FC<CompareViewProps> = ({
  activePollutantId,
  onSimulate,
  compact = false,
  onSwitchToDetailed,
}) => {
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('bioaccumulationScore');
  const visibleMetrics = compact
    ? METRIC_OPTIONS.filter((m) => m.simple)
    : METRIC_OPTIONS;

  const getValue = (p: (typeof POLLUTANTS)[number], key: MetricKey) => {
    if (key === 'standardRemoval') return Math.round(p.removalRate.standard * 100);
    if (key === 'advancedRemoval') return Math.round(p.removalRate.advanced * 100);
    return p[key];
  };

  const activeMetricMeta =
    METRIC_OPTIONS.find((m) => m.key === selectedMetric) ?? METRIC_OPTIONS[0];

  const sorted = [...POLLUTANTS].sort(
    (a, b) => getValue(b, selectedMetric) - getValue(a, selectedMetric)
  );

  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          {compact ? '成分ごとの特徴くらべ' : '成分別の移動経路・浄水除去率の比較'}
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          {compact
            ? '同じ川へ流れても、成分によって「魚・米・地下水」のどこに集まりやすいかが変わります。'
            : '同じ河川へ流出しても、化学的性質（水溶性・電荷・分解性）によって地下水・土壌・魚介類のどこへ集まりやすいか、また通常の浄水場で取り除けるかが大きく異なります。'}
        </p>
      </div>

      {/* Interactive Metric Bar Comparison */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {compact && activeMetricMeta.simpleLabel
                ? activeMetricMeta.simpleLabel
                : `${activeMetricMeta.label}の比較`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{activeMetricMeta.note}</p>
          </div>

          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
            {visibleMetrics.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSelectedMetric(opt.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedMetric === opt.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {compact && opt.simpleLabel ? opt.simpleLabel : opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {sorted.map((p) => {
            const val = getValue(p, selectedMetric);
            const isCurrent = p.id === activePollutantId;
            return (
              <div
                key={p.id}
                className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-4"
              >
                <div className="sm:col-span-3 flex items-baseline gap-2 min-w-0">
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {p.shortName}
                  </span>
                  {!compact && (
                    <span className="text-xs font-mono text-slate-500 shrink-0">
                      {p.formula}
                    </span>
                  )}
                </div>
                <div className="sm:col-span-6 h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: `${val}%`,
                      backgroundColor: p.color,
                    }}
                  />
                </div>
                <div className="sm:col-span-1 text-right font-mono tabular-nums text-sm font-semibold text-slate-800">
                  {compact
                    ? val >= 70
                      ? '高い'
                      : val >= 40
                      ? '中'
                      : '低い'
                    : `${val}${selectedMetric.includes('Removal') ? '%' : ''}`}
                </div>
                <div className="sm:col-span-2 text-right">
                  <button
                    type="button"
                    onClick={() => onSimulate(p.id)}
                    className={`text-xs font-medium underline underline-offset-4 whitespace-nowrap cursor-pointer ${
                      isCurrent
                        ? 'text-slate-900'
                        : 'text-sky-700 hover:text-sky-900'
                    }`}
                  >
                    {isCurrent ? '選択中を開く' : '試す →'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Full Tabular Matrix (detailed mode only) */}
      {compact ? (
        onSwitchToDetailed && (
          <div className="text-center pt-1">
            <button
              type="button"
              onClick={onSwitchToDetailed}
              className="text-xs font-medium text-sky-700 hover:text-sky-900 underline underline-offset-4 cursor-pointer"
            >
              基準値や除去率の一覧表を見る（詳細モードへ）
            </button>
          </div>
        )
      ) : (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            水質基準・主要経路・標的臓器の一覧表
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">成分 / 化学式</th>
                <th className="py-3 px-4">主な発生源</th>
                <th className="py-3 px-4 text-right">基準値・目標値</th>
                <th className="py-3 px-4 text-right">最大生物濃縮</th>
                <th className="py-3 px-4 text-right">通常浄水</th>
                <th className="py-3 px-4 text-right">高度浄水</th>
                <th className="py-3 px-4">主な標的臓器</th>
                <th className="py-3 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {POLLUTANTS.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900">{p.name}</div>
                    <div className="text-xs font-mono text-slate-500 mt-0.5">
                      {p.formula} · {p.category}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 text-xs">
                    {p.sourceLabel}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-800">
                    {formatConc(p.standardValue, p.unit)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-800">
                    約 {p.maxBaf.toLocaleString('ja-JP')} 倍
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                    {Math.round(p.removalRate.standard * 100)}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold text-sky-700">
                    {Math.round(p.removalRate.advanced * 100)}%
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">
                    {p.targetOrgans.slice(0, 2).map((o) => o.name).join(' · ')}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onSimulate(p.id)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-900 hover:text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      シミュレート
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      )}
    </div>
  );
};
