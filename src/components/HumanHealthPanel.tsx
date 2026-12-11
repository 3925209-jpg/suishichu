import React, { useEffect, useState } from 'react';
import { ORGAN_METADATA, OrganId, Pollutant } from '../data/pollutants';
import { SimulationResult } from '../utils/simulation';

interface HumanHealthPanelProps {
  pollutant: Pollutant;
  result: SimulationResult;
  exposureYears: number;
  onBackToWatershed?: () => void;
  compact?: boolean;
}

export const HumanHealthPanel: React.FC<HumanHealthPanelProps> = ({
  pollutant,
  result,
  exposureYears,
  onBackToWatershed,
  compact = false,
}) => {
  const [selectedOrganId, setSelectedOrganId] = useState<OrganId>(
    pollutant.targetOrgans[0].organId
  );

  // Reset selected organ to primary target when switching pollutant
  useEffect(() => {
    setSelectedOrganId(pollutant.targetOrgans[0].organId);
  }, [pollutant.id, pollutant.targetOrgans]);

  const activeOrgan =
    pollutant.targetOrgans.find((o) => o.organId === selectedOrganId) ??
    pollutant.targetOrgans[0];

  const activeScore = result.organScores[activeOrgan.organId];

  const statusTextClass =
    result.riskLevel === 'danger'
      ? 'text-red-700'
      : result.riskLevel === 'caution'
      ? 'text-amber-700'
      : 'text-emerald-700';

  const getScoreLevelText = (score: number) => {
    if (score >= 65) return '■ 高負荷';
    if (score >= 35) return '▲ 中負荷';
    return '● 低負荷';
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {compact
              ? `${pollutant.name}による体への影響`
              : `人体への曝露経路と標的臓器（${pollutant.name}）`}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {!compact && (
              <>
                曝露期間 {exposureYears < 1 ? `${Math.round(exposureYears * 12)}か月` : `${exposureYears}年`}
                <span className="mx-1.5" aria-hidden="true">·</span>
                体内半減期 {pollutant.halfLifeInBody}
                <span className="mx-1.5" aria-hidden="true">·</span>
              </>
            )}
            <span className={`font-semibold ${statusTextClass}`}>
              {result.riskGlyph}{' '}
              {compact
                ? result.riskLevel === 'danger'
                  ? '影響が出やすい状態（危険）'
                  : result.riskLevel === 'caution'
                  ? '注意が必要'
                  : '安全な範囲'
                : result.riskLabel}
            </span>
          </p>
        </div>
        {onBackToWatershed && (
          <button
            type="button"
            onClick={onBackToWatershed}
            className="text-xs font-medium text-sky-700 hover:text-sky-900 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {compact ? '← 水の流れに戻る' : '← 流域マップに戻る'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        {/* Left: Interactive Anatomical Silhouette */}
        <div className="md:col-span-5 p-5 flex flex-col items-center justify-center bg-slate-50/50">
          <svg
            viewBox="0 0 240 360"
            className="w-full max-w-[230px] h-auto select-none"
            role="img"
            aria-label={`${pollutant.name}の標的臓器マップ`}
          >
            {/* Clean scientific human body silhouette */}
            <g fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.4" strokeLinejoin="round">
              {/* Head */}
              <ellipse cx="120" cy="52" rx="26" ry="31" />
              {/* Neck */}
              <rect x="108" y="81" width="24" height="20" rx="4" />
              {/* Torso & Arms */}
              <path d="M 74 108 Q 120 96 166 108 L 188 202 L 166 206 L 154 146 L 152 246 L 88 246 L 86 146 L 74 206 L 52 202 Z" />
              {/* Legs */}
              <path d="M 88 246 L 116 246 L 112 344 L 86 344 Z" />
              <path d="M 124 246 L 152 246 L 154 344 L 128 344 Z" />
            </g>

            {/* Subtle internal structural guide lines */}
            <path
              d="M 120 100 L 120 226"
              stroke="#CBD5E1"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />

            {/* Interactive Organ Nodes */}
            {pollutant.targetOrgans.map((organ) => {
              const meta = ORGAN_METADATA[organ.organId];
              const score = result.organScores[organ.organId];
              const isSelected = organ.organId === activeOrgan.organId;
              const radius = 10 + (score / 100) * 8;

              return (
                <g
                  key={organ.organId}
                  onClick={() => setSelectedOrganId(organ.organId)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`${organ.name}の影響を表示`}
                >
                  {/* Soft intensity halo */}
                  <circle
                    cx={meta.x}
                    cy={meta.y}
                    r={radius + 5}
                    fill={pollutant.color}
                    opacity={isSelected ? 0.24 : 0.12}
                  />
                  {/* Core marker */}
                  <circle
                    cx={meta.x}
                    cy={meta.y}
                    r={isSelected ? 11 : 8.5}
                    fill={pollutant.color}
                    opacity={Math.max(0.45, score / 100)}
                    stroke={isSelected ? '#0F172A' : '#FFFFFF'}
                    strokeWidth={isSelected ? 2.4 : 1.5}
                  />
                  {/* Short callout label */}
                  <text
                    x={meta.x >= 120 ? meta.x + 17 : meta.x - 17}
                    y={meta.y + 3.5}
                    textAnchor={meta.x >= 120 ? 'start' : 'end'}
                    className={`text-[10.5px] ${
                      isSelected ? 'font-bold fill-slate-900' : 'font-medium fill-slate-600'
                    }`}
                  >
                    {meta.shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>
          <p className="text-xs text-slate-500 text-center mt-2">
            臓器マーカーをクリックして作用機序と症状を確認できます
          </p>
        </div>

        {/* Right: Organ Details + Exposure Route Breakdown */}
        <div className="md:col-span-7 p-5 flex flex-col justify-between gap-5">
          {/* Organ Selector Tabs */}
          <div>
            <div className="text-xs text-slate-500 mb-2">主な標的臓器・器官</div>
            <div className="flex flex-wrap gap-1.5">
              {pollutant.targetOrgans.map((organ) => {
                const active = organ.organId === activeOrgan.organId;
                const score = result.organScores[organ.organId];
                return (
                  <button
                    key={organ.organId}
                    type="button"
                    onClick={() => setSelectedOrganId(organ.organId)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {organ.name}
                    {!compact && (
                      <span className="font-mono tabular-nums opacity-80 ml-1">{score}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Organ Mechanism & Symptoms */}
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {activeOrgan.name}
                </h3>
                <span
                  className={`text-xs font-mono tabular-nums font-semibold ${
                    activeScore >= 65
                      ? 'text-red-700'
                      : activeScore >= 35
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {compact
                    ? getScoreLevelText(activeScore)
                    : `${getScoreLevelText(activeScore)}（影響指数 ${activeScore}/100）`}
                </span>
              </div>

              {/* Simple linear intensity bar */}
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${activeScore}%`,
                    backgroundColor: pollutant.color,
                  }}
                />
              </div>

              {compact ? (
                <div className="space-y-3 pt-1">
                  <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
                    {pollutant.simple.organSymptoms[activeOrgan.organId] ??
                      activeOrgan.chronicSymptom}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                      <div className="text-slate-500">特に注意が必要な人</div>
                      <div className="text-slate-900 font-medium mt-0.5">
                        {pollutant.simple.vulnerableShort}
                      </div>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                      <div className="text-slate-500">防ぐ方法</div>
                      <div className="text-slate-900 mt-0.5 leading-snug">
                        {pollutant.simple.preventionText}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <div className="text-xs font-medium text-slate-500">作用メカニズム</div>
                    <p className="text-sm text-slate-800 mt-0.5 leading-relaxed">
                      {activeOrgan.mechanism}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                      <div className="text-xs font-medium text-slate-500">
                        急性影響（高濃度・短期）
                      </div>
                      <p className="text-sm text-slate-800 mt-1 leading-snug">
                        {activeOrgan.acuteSymptom}
                      </p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                      <div className="text-xs font-medium text-slate-500">
                        慢性影響（反復・長期蓄積）
                      </div>
                      <p className="text-sm text-slate-800 mt-1 leading-snug">
                        {activeOrgan.chronicSymptom}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Exposure Route Shares */}
          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-900">
                {compact ? 'どこから体に入りやすいか' : '現在の条件における摂取経路の内訳'}
              </span>
              {!compact && (
                <span className="text-slate-500">
                  特に注意が必要な層: <strong className="text-slate-700 font-medium">{pollutant.vulnerableGroup}</strong>
                </span>
              )}
            </div>

            <div className="space-y-2">
              {[
                { label: compact ? '飲み水' : '飲水（水道・井戸）', value: result.exposureShare.drinkingWater, color: '#0284C7' },
                { label: compact ? '魚・貝' : '魚介類（食物連鎖）', value: result.exposureShare.seafood, color: pollutant.color },
                { label: compact ? '米・野菜' : '米・野菜（農作物）', value: result.exposureShare.crops, color: '#059669' },
              ].map((row) => (
                <div key={row.label} className="grid grid-cols-12 items-center gap-2 text-xs">
                  <span className="col-span-4 text-slate-600 truncate">{row.label}</span>
                  <div className="col-span-6 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{ width: `${row.value}%`, backgroundColor: row.color }}
                    />
                  </div>
                  <span className="col-span-2 text-right font-mono tabular-nums text-slate-700 font-medium">
                    {row.value}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
