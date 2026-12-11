import React, { useEffect, useRef, useState } from 'react';
import {
  PathwayNodeId,
  Pollutant,
  TREATMENT_OPTIONS,
  TreatmentLevel,
} from '../data/pollutants';
import { formatConc, SimulationResult } from '../utils/simulation';

export type StageMode = 'all' | 'mixing' | 'pathway' | 'health';

interface WatershedStageProps {
  pollutant: Pollutant;
  result: SimulationResult;
  dischargeConc: number;
  riverFlow: number;
  treatment: TreatmentLevel;
  progress: number; // 0..100 timeline
  isPlaying: boolean;
  stageMode: StageMode;
  selectedNode: PathwayNodeId;
  onSelectNode: (node: PathwayNodeId) => void;
  onOpenHealthStage: () => void;
  compact?: boolean;
}

interface CurveDef {
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
}

function evalQuad(c: CurveDef, t: number): [number, number] {
  const u = 1 - t;
  const x = u * u * c.p0[0] + 2 * u * t * c.p1[0] + t * t * c.p2[0];
  const y = u * u * c.p0[1] + 2 * u * t * c.p1[1] + t * t * c.p2[1];
  return [x, y];
}

const CURVES: Record<string, CurveDef> = {
  discharge: { p0: [124, 152], p1: [165, 162], p2: [186, 206] },
  riverMain: { p0: [186, 212], p1: [340, 215], p2: [520, 224] },
  toSediment: { p0: [248, 225], p1: [302, 258], p2: [358, 282] },
  sedimentToFish: { p0: [412, 282], p1: [478, 266], p2: [534, 236] },
  toGroundwater: { p0: [280, 240], p1: [340, 326], p2: [435, 360] },
  toTreatment: { p0: [336, 200], p1: [368, 134], p2: [432, 114] },
  toCrops: { p0: [416, 202], p1: [498, 158], p2: [578, 138] },
  treatmentToHuman: { p0: [516, 110], p1: [660, 108], p2: [754, 178] },
  groundwaterToHuman: { p0: [520, 360], p1: [676, 355], p2: [758, 236] },
  cropsToHuman: { p0: [654, 138], p1: [712, 150], p2: [752, 190] },
  fishToHuman: { p0: [648, 228], p1: [702, 222], p2: [750, 206] },
};

const NODE_TITLES: Record<PathwayNodeId, string> = {
  source: '発生源・流出口',
  mixing: '河川混合ゾーン',
  sediment: '底質（ヘドロ層）',
  groundwater: '地下水・帯水層',
  treatment: '浄水場',
  crops: '水田・農作物',
  fish: '食物連鎖（魚介類）',
  human: '人体への曝露',
};

const SIMPLE_NODE_TITLES: Record<PathwayNodeId, string> = {
  source: '流れ出るところ',
  mixing: '川の水と混ざる',
  sediment: '川底の泥',
  groundwater: '地下水・井戸水',
  treatment: '浄水場',
  crops: '米・野菜',
  fish: '魚・貝',
  human: '人の体',
};

export const WatershedStage: React.FC<WatershedStageProps> = ({
  pollutant,
  result,
  dischargeConc,
  riverFlow,
  treatment,
  progress,
  isPlaying,
  stageMode,
  selectedNode,
  onSelectNode,
  onOpenHealthStage,
  compact = false,
}) => {
  const [phase, setPhase] = useState(0);
  const lastTimeRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !isPlaying) {
      lastTimeRef.current = null;
      return;
    }

    let frameId = 0;
    const speedFactor = 0.22 + (riverFlow / 100) * 0.22;

    const tick = (now: number) => {
      if (lastTimeRef.current !== null) {
        const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
        setPhase((prev) => (prev + dt * speedFactor) % 1000);
      }
      lastTimeRef.current = now;
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, riverFlow]);

  const treatmentMeta =
    TREATMENT_OPTIONS.find((t) => t.id === treatment) ?? TREATMENT_OPTIONS[1];

  // Progress gating (0..100)
  const reachMixing = Math.min(1, progress / 28);
  const reachBranches = Math.max(0, Math.min(1, (progress - 22) / 42));
  const reachHuman = Math.max(0, Math.min(1, (progress - 58) / 36));

  // Highlight opacity for stage focus
  const dimFor = (group: 'mixing' | 'pathway' | 'human') => {
    if (stageMode === 'all') return 1;
    if (stageMode === group) return 1;
    return 0.32;
  };

  // Particle intensity scaling
  const loadScale = Math.max(
    0.35,
    Math.min(1.8, Math.log10(1 + result.riverStandardRatio * 4) * 1.1)
  );
  const tapPassThrough = 1 - pollutant.removalRate[treatment];

  const renderParticles = (
    curveKey: keyof typeof CURVES,
    count: number,
    reach: number,
    baseRadius: number,
    opacity: number,
    growAlongPath = false,
    speedMul = 1
  ) => {
    if (reach <= 0.02 || count <= 0) return null;
    const curve = CURVES[curveKey];
    const items = [];
    for (let i = 0; i < count; i++) {
      const rawT = (phase * speedMul + i / count) % 1;
      if (rawT > reach) continue;
      const [x, y] = evalQuad(curve, rawT);
      const r = growAlongPath ? baseRadius * (0.65 + rawT * 0.95) : baseRadius;
      const jitterY = Math.sin(i * 4.7 + rawT * 10) * 2.2;
      items.push(
        <circle
          key={`${curveKey}-${i}`}
          cx={x}
          cy={y + jitterY}
          r={r}
          fill={pollutant.color}
          opacity={opacity * (1 - rawT * 0.12)}
        />
      );
    }
    return items;
  };

  // Water surface wave lines driven by phase
  const waveOffset = (phase * 64) % 48;

  // Risk color for human outline
  const riskStroke =
    result.riskLevel === 'danger'
      ? '#DC2626'
      : result.riskLevel === 'caution'
      ? '#D97706'
      : '#059669';

  const getNodeMetric = (id: PathwayNodeId): string => {
    switch (id) {
      case 'source':
        return `排出濃度 ${formatConc(dischargeConc, pollutant.unit)}`;
      case 'mixing':
        return `河川濃度 ${formatConc(result.riverConc, pollutant.unit)}（基準比 ${result.riverStandardRatio.toFixed(2)}倍）`;
      case 'sediment':
        return `底質蓄積指数 ${result.sedimentIndex} / 100`;
      case 'groundwater':
        return `推定地下水 ${formatConc(result.groundwaterConc, pollutant.unit)}`;
      case 'treatment':
        return `${treatmentMeta.shortLabel}・除去率 ${result.removalPercent}% → 給水 ${formatConc(result.tapWaterConc, pollutant.unit)}`;
      case 'crops':
        return `農作物移行比 ${result.cropRatio.toFixed(2)}倍`;
      case 'fish':
        return `生物濃縮 約 ${result.effectiveBaf.toLocaleString('ja-JP')} 倍`;
      case 'human':
        return `総合リスク ${result.riskGlyph} ${result.riskLabel}（ハザード比 ${result.overallHazardRatio.toFixed(2)}）`;
    }
  };

  const selectedRing = (id: PathwayNodeId) =>
    selectedNode === id ? '#0284C7' : '#CBD5E1';
  const selectedWidth = (id: PathwayNodeId) => (selectedNode === id ? 2.4 : 1.2);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* SVG Interactive Watershed Cross-Section */}
      <div className="relative w-full overflow-x-auto bg-slate-50/40">
        <svg
          viewBox="0 0 880 420"
          className="w-full h-auto min-w-[640px] block select-none"
          role="img"
          aria-label={`${pollutant.name}の水質汚濁・環境移動経路シミュレーション図`}
        >
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#EFF6FF" />
            </linearGradient>
            <linearGradient id="riverGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="35%" stopColor="#BAE6FD" />
              <stop offset="100%" stopColor="#7DD3FC" />
            </linearGradient>
            <linearGradient id="plumeGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={pollutant.color} stopOpacity="0.48" />
              <stop offset="55%" stopColor={pollutant.color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={pollutant.color} stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="soilGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
            <linearGradient id="aquiferGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#DBEAFE" />
              <stop offset="100%" stopColor="#BFDBFE" />
            </linearGradient>
            <marker
              id="arrowMuted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#94A3B8" />
            </marker>
          </defs>

          {/* Background Hydrological Layers */}
          <rect x="0" y="0" width="880" height="176" fill="url(#skyGrad)" />
          {/* Left landmass slope */}
          <path d="M 0 156 L 154 156 L 176 176 L 0 176 Z" fill="#E2E8F0" />
          {/* Right human terrace */}
          <path d="M 702 168 L 880 168 L 880 420 L 702 420 Z" fill="#F1F5F9" />

          {/* River Channel */}
          <rect x="0" y="176" width="702" height="90" fill="url(#riverGrad)" />
          {/* Ambient clean upstream wave lines */}
          <g stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.2" fill="none">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((idx) => (
              <path
                key={idx}
                d={`M ${idx * 48 - waveOffset} 196 q 12 -4 24 0 t 24 0`}
              />
            ))}
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((idx) => (
              <path
                key={`b-${idx}`}
                d={`M ${idx * 48 - waveOffset * 0.7} 244 q 12 3 24 0 t 24 0`}
                strokeOpacity="0.3"
              />
            ))}
          </g>

          {/* Pollutant Mixing Plume inside River */}
          {reachMixing > 0.05 && (
            <path
              d={`M 176 196 Q ${176 + 180 * reachMixing} ${178} ${176 + 520 * Math.max(reachMixing * 0.45, reachBranches)} 184 L ${176 + 520 * Math.max(reachMixing * 0.45, reachBranches)} 264 Q ${176 + 190 * reachMixing} 266 176 232 Z`}
              fill="url(#plumeGrad)"
              opacity={Math.min(0.92, 0.25 + loadScale * 0.42)}
            />
          )}

          {/* Riverbed Sediment Layer */}
          <rect x="0" y="266" width="702" height="36" fill="#CBD5E1" />
          <path
            d="M 180 266 Q 360 274 560 266 L 560 302 L 180 302 Z"
            fill={pollutant.color}
            opacity={
              reachBranches *
              Math.min(0.32, (pollutant.sedimentAffinity / 100) * 0.32)
            }
          />

          {/* Subsurface Soil & Groundwater Aquifer */}
          <rect x="0" y="302" width="702" height="118" fill="url(#soilGrad)" />
          <path
            d="M 0 342 Q 220 332 450 346 T 702 338 L 702 388 Q 460 396 240 384 T 0 390 Z"
            fill="url(#aquiferGrad)"
          />
          <path
            d="M 260 340 Q 450 348 702 338 L 702 388 Q 460 396 260 384 Z"
            fill={pollutant.color}
            opacity={
              reachBranches *
              Math.min(0.28, (pollutant.groundwaterMobility / 100) * 0.28)
            }
          />

          {/* Subtle Layer Labels (left margin, quiet unboxed metadata) */}
          <g className="text-[10px] fill-slate-500 font-medium">
            <text x="14" y="193">{compact ? '河川' : `河川表層 (${riverFlow} m³/s)`}</text>
            <text x="14" y="288">{compact ? '川底' : '底質・ヘドロ層'}</text>
            {!compact && <text x="14" y="324">土壌浸透層</text>}
            <text x="14" y="368" fill="#1E40AF" opacity="0.7">地下水</text>
          </g>

          {/* Hairline Pathway Connectors */}
          <g fill="none" strokeLinecap="round" markerEnd="url(#arrowMuted)">
            {/* Outfall pipe */}
            <path
              d="M 124 152 Q 165 162 186 206"
              stroke="#64748B"
              strokeWidth="8"
              markerEnd="none"
            />
            <path
              d="M 124 152 Q 165 162 186 206"
              stroke="#E2E8F0"
              strokeWidth="4"
              markerEnd="none"
            />

            {/* River main */}
            <path
              d="M 186 212 Q 340 215 520 224"
              stroke="#64748B"
              strokeOpacity="0.45"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
            {/* To sediment */}
            <path
              d="M 248 225 Q 302 258 358 282"
              stroke={pollutant.sedimentAffinity >= 50 ? pollutant.color : '#94A3B8'}
              strokeOpacity={pollutant.sedimentAffinity >= 50 ? 0.55 : 0.3}
              strokeWidth={1.2 + (pollutant.sedimentAffinity / 100) * 1.8}
              strokeDasharray="4 4"
            />
            {/* Sediment to fish */}
            <path
              d="M 412 282 Q 478 266 534 236"
              stroke={pollutant.bioaccumulationScore >= 50 ? pollutant.color : '#94A3B8'}
              strokeOpacity={pollutant.bioaccumulationScore >= 50 ? 0.55 : 0.25}
              strokeWidth={1.2 + (pollutant.bioaccumulationScore / 100) * 1.8}
              strokeDasharray="4 4"
            />
            {/* To groundwater */}
            <path
              d="M 280 240 Q 340 326 435 360"
              stroke={pollutant.groundwaterMobility >= 50 ? pollutant.color : '#94A3B8'}
              strokeOpacity={pollutant.groundwaterMobility >= 50 ? 0.6 : 0.25}
              strokeWidth={1.2 + (pollutant.groundwaterMobility / 100) * 2}
              strokeDasharray="4 4"
            />
            {/* To treatment */}
            <path
              d="M 336 200 Q 368 134 432 114"
              stroke="#0284C7"
              strokeOpacity="0.45"
              strokeWidth="2"
            />
            {/* To crops */}
            <path
              d="M 416 202 Q 498 158 578 138"
              stroke={pollutant.cropUptake >= 50 ? pollutant.color : '#94A3B8'}
              strokeOpacity={pollutant.cropUptake >= 50 ? 0.55 : 0.3}
              strokeWidth={1.2 + (pollutant.cropUptake / 100) * 1.8}
            />
            {/* Treatment to human (tap water) */}
            <path
              d="M 516 110 Q 660 108 754 178"
              stroke="#0284C7"
              strokeOpacity={0.35 + tapPassThrough * 0.45}
              strokeWidth="2"
            />
            {/* Groundwater (well) to human */}
            <path
              d="M 520 360 Q 676 355 758 236"
              stroke={treatment === 'none' ? pollutant.color : '#94A3B8'}
              strokeOpacity={treatment === 'none' ? 0.6 : 0.28}
              strokeWidth={treatment === 'none' ? 2.2 : 1.2}
              strokeDasharray="3 4"
            />
            {/* Crops to human */}
            <path
              d="M 654 138 Q 712 150 752 190"
              stroke={pollutant.cropUptake >= 50 ? pollutant.color : '#94A3B8'}
              strokeOpacity="0.48"
              strokeWidth="1.6"
            />
            {/* Fish to human */}
            <path
              d="M 648 228 Q 702 222 750 206"
              stroke={pollutant.bioaccumulationScore >= 50 ? pollutant.color : '#94A3B8'}
              strokeOpacity="0.55"
              strokeWidth="1.8"
            />
          </g>

          {/* Animated Flow Particles */}
          <g className="sim-particle" pointerEvents="none">
            {renderParticles(
              'discharge',
              Math.round(5 + loadScale * 4),
              reachMixing,
              3.2,
              0.9,
              false,
              1.4
            )}
            {renderParticles(
              'riverMain',
              Math.round(6 + loadScale * 6),
              Math.max(reachMixing * 0.5, reachBranches),
              3.0,
              0.78,
              false,
              1.0
            )}
            {renderParticles(
              'toSediment',
              Math.max(1, Math.round((pollutant.sedimentAffinity / 100) * 7 * loadScale)),
              reachBranches,
              2.6,
              0.78,
              false,
              0.65
            )}
            {renderParticles(
              'sedimentToFish',
              Math.max(1, Math.round((pollutant.bioaccumulationScore / 100) * 6)),
              reachBranches,
              2.8,
              0.85,
              pollutant.bioaccumulationScore > 60,
              0.75
            )}
            {renderParticles(
              'toGroundwater',
              Math.max(1, Math.round((pollutant.groundwaterMobility / 100) * 8 * loadScale)),
              reachBranches,
              2.6,
              0.82,
              false,
              0.6
            )}
            {renderParticles(
              'toTreatment',
              Math.round(4 + loadScale * 3),
              reachBranches,
              2.7,
              0.75,
              false,
              0.9
            )}
            {renderParticles(
              'toCrops',
              Math.max(1, Math.round((pollutant.cropUptake / 100) * 6 * loadScale)),
              reachBranches,
              2.6,
              0.8,
              false,
              0.8
            )}
            {/* Post-treatment particles shrink/drop based on removal rate */}
            {renderParticles(
              'treatmentToHuman',
              tapPassThrough < 0.08
                ? 1
                : Math.max(1, Math.round(tapPassThrough * 7 * loadScale)),
              reachHuman,
              Math.max(1.8, 3.0 * (0.4 + tapPassThrough * 0.6)),
              Math.max(0.25, tapPassThrough * 0.9),
              false,
              0.95
            )}
            {renderParticles(
              'groundwaterToHuman',
              treatment === 'none'
                ? Math.max(2, Math.round((pollutant.groundwaterMobility / 100) * 7))
                : 1,
              reachHuman,
              treatment === 'none' ? 2.8 : 1.7,
              treatment === 'none' ? 0.85 : 0.25,
              false,
              0.7
            )}
            {renderParticles(
              'cropsToHuman',
              Math.max(1, Math.round((pollutant.cropUptake / 100) * 5)),
              reachHuman,
              2.8,
              0.82,
              false,
              0.85
            )}
            {renderParticles(
              'fishToHuman',
              Math.max(1, Math.round((pollutant.bioaccumulationScore / 100) * 6)),
              reachHuman,
              pollutant.bioaccumulationScore >= 70 ? 4.2 : 2.6,
              0.9,
              true,
              0.9
            )}
          </g>

          {/* Pathway route labels near Human intake */}
          <g className="text-[10.5px] fill-slate-500 font-medium" opacity={dimFor('human')}>
            <text x="646" y="108">
              {compact ? '飲み水' : `水道水 (${result.exposureShare.drinkingWater}%)`}
            </text>
            <text x="676" y="150">
              {compact ? '米・野菜' : `農作物 (${result.exposureShare.crops}%)`}
            </text>
            <text x="674" y="216">
              {compact ? '魚・貝' : `魚介類 (${result.exposureShare.seafood}%)`}
            </text>
            {treatment === 'none' && (
              <text x="596" y="348" fill={pollutant.color}>
                {compact ? '井戸水をそのまま飲む' : '未処理井戸水の直接利用'}
              </text>
            )}
          </g>

          {/* INTERACTIVE NODES */}

          {/* 1. Source Node */}
          <g
            onClick={() => onSelectNode('source')}
            className="cursor-pointer transition-opacity"
            opacity={dimFor('mixing')}
            role="button"
            tabIndex={0}
            aria-label="発生源・流出口の詳細を見る"
          >
            <rect
              x="26"
              y="74"
              width="112"
              height="82"
              rx="10"
              fill="#FFFFFF"
              stroke={selectedRing('source')}
              strokeWidth={selectedWidth('source')}
            />
            {/* Dynamic source silhouette */}
            {pollutant.sourceType === 'factory' && (
              <g fill="#334155" transform="translate(56, 86)">
                <rect x="6" y="18" width="40" height="20" rx="1" />
                <polygon points="6,18 18,10 18,18 30,10 30,18 42,10 42,18" />
                <rect x="36" y="0" width="6" height="14" />
                <rect x="25" y="4" width="5" height="10" />
              </g>
            )}
            {pollutant.sourceType === 'mine' && (
              <g fill="#334155" transform="translate(54, 88)">
                <polygon points="0,34 22,4 44,34" fill="#64748B" />
                <polygon points="18,34 36,12 54,34" fill="#475569" />
                <path d="M 18 34 L 18 22 Q 24 16 30 22 L 30 34 Z" fill="#0F172A" />
              </g>
            )}
            {pollutant.sourceType === 'farm' && (
              <g transform="translate(54, 88)">
                <rect x="4" y="24" width="48" height="10" rx="2" fill="#059669" opacity="0.25" />
                <path d="M 10 24 L 10 14 M 18 24 L 18 11 M 26 24 L 26 14 M 34 24 L 34 11 M 42 24 L 42 14" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" />
                <rect x="18" y="2" width="18" height="7" rx="1" fill="#475569" />
              </g>
            )}
            {pollutant.sourceType === 'pipe' && (
              <g transform="translate(52, 92)">
                <rect x="2" y="10" width="48" height="10" rx="2" fill="#475569" />
                <rect x="16" y="7" width="6" height="16" rx="1" fill="#334155" />
                <rect x="34" y="7" width="6" height="16" rx="1" fill="#334155" />
                <circle cx="28" cy="24" r="3" fill={pollutant.color} />
              </g>
            )}
            <text x="82" y={compact ? 142 : 137} textAnchor="middle" className="text-[11px] font-bold fill-slate-900">
              {compact ? pollutant.simple.sourceShort : pollutant.sourceLabel}
            </text>
            {!compact && (
              <text x="82" y="150" textAnchor="middle" className="text-[10px] font-mono fill-slate-500">
                {formatConc(dischargeConc, pollutant.unit)}
              </text>
            )}
          </g>

          {/* 2. Mixing Zone Node */}
          <g
            onClick={() => onSelectNode('mixing')}
            className="cursor-pointer transition-opacity"
            opacity={dimFor('mixing')}
            role="button"
            tabIndex={0}
            aria-label="河川混合ゾーンの詳細を見る"
          >
            <rect
              x="194"
              y={compact ? 194 : 188}
              width="112"
              height={compact ? 36 : 52}
              rx="10"
              fill="#FFFFFF"
              fillOpacity="0.94"
              stroke={selectedRing('mixing')}
              strokeWidth={selectedWidth('mixing')}
            />
            <text x="250" y={compact ? 216 : 207} textAnchor="middle" className="text-[11px] font-bold fill-slate-900">
              {compact ? '川の水と混ざる' : '1. 混合・希釈'}
            </text>
            {!compact && (
              <>
                <text x="250" y="222" textAnchor="middle" className="text-[10.5px] font-mono font-semibold fill-slate-800">
                  {formatConc(result.riverConc, pollutant.unit)}
                </text>
                <text x="250" y="234" textAnchor="middle" className="text-[9.5px] fill-slate-500">
                  基準比 {result.riverStandardRatio.toFixed(1)}倍
                </text>
              </>
            )}
          </g>

          {/* 3. Sediment Node */}
          <g
            onClick={() => onSelectNode('sediment')}
            className="cursor-pointer transition-opacity"
            opacity={dimFor('pathway')}
            role="button"
            tabIndex={0}
            aria-label="底質の詳細を見る"
          >
            <rect
              x="324"
              y="269"
              width="104"
              height="30"
              rx="7"
              fill="#FFFFFF"
              fillOpacity="0.94"
              stroke={selectedRing('sediment')}
              strokeWidth={selectedWidth('sediment')}
            />
            <text
              x="376"
              y={compact ? 288 : 282}
              textAnchor="middle"
              className="text-[10.5px] font-bold fill-slate-900"
            >
              {compact
                ? pollutant.sedimentAffinity >= 75
                  ? '川底にたまる'
                  : '川底の泥'
                : `底質吸着 ${pollutant.sedimentAffinity >= 75 ? '・高' : ''}`}
            </text>
            {!compact && (
              <text x="376" y="294" textAnchor="middle" className="text-[9.5px] font-mono fill-slate-600">
                蓄積指数 {result.sedimentIndex}
              </text>
            )}
          </g>

          {/* 4. Groundwater Node */}
          <g
            onClick={() => onSelectNode('groundwater')}
            className="cursor-pointer transition-opacity"
            opacity={dimFor('pathway')}
            role="button"
            tabIndex={0}
            aria-label="地下水の詳細を見る"
          >
            <rect
              x="420"
              y={compact ? 344 : 338}
              width="120"
              height={compact ? 36 : 46}
              rx="9"
              fill="#FFFFFF"
              fillOpacity="0.95"
              stroke={selectedRing('groundwater')}
              strokeWidth={selectedWidth('groundwater')}
            />
            <text x="480" y={compact ? 366 : 356} textAnchor="middle" className="text-[11px] font-bold fill-slate-900">
              {compact
                ? pollutant.groundwaterMobility >= 70
                  ? '地下水（入りやすい）'
                  : '地下水・井戸'
                : '地下水・井戸水'}
            </text>
            {!compact && (
              <>
                <text x="480" y="370" textAnchor="middle" className="text-[10px] font-mono fill-slate-700">
                  {formatConc(result.groundwaterConc, pollutant.unit)}
                </text>
                <text x="480" y="380" textAnchor="middle" className="text-[9px] fill-slate-500">
                  浸透性 {pollutant.groundwaterMobility}%
                </text>
              </>
            )}
          </g>

          {/* 5. Water Treatment Plant Node */}
          <g
            onClick={() => onSelectNode('treatment')}
            className="cursor-pointer transition-opacity"
            opacity={dimFor('pathway')}
            role="button"
            tabIndex={0}
            aria-label="浄水場の詳細を見る"
          >
            <rect
              x="412"
              y="72"
              width="124"
              height={compact ? 60 : 68}
              rx="10"
              fill="#FFFFFF"
              stroke={selectedRing('treatment')}
              strokeWidth={selectedWidth('treatment')}
            />
            {/* Minimal tank bars */}
            <g transform="translate(446, 82)">
              <rect x="0" y="6" width="16" height="12" rx="1.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.2" />
              <rect x="20" y="6" width="16" height="12" rx="1.5" fill={treatment === 'none' ? '#F1F5F9' : '#BAE6FD'} stroke="#0284C7" strokeWidth="1.2" />
              <rect x="40" y="6" width="16" height="12" rx="1.5" fill={treatment === 'advanced' ? '#0284C7' : '#F1F5F9'} stroke="#0284C7" strokeWidth="1.2" />
            </g>
            <text x="474" y={compact ? 117 : 114} textAnchor="middle" className="text-[11px] font-bold fill-slate-900">
              {compact
                ? treatment === 'none'
                  ? '浄水なし'
                  : treatment === 'standard'
                  ? '浄水場（ふつう）'
                  : '浄水場（高度）'
                : treatmentMeta.shortLabel}
            </text>
            {!compact && (
              <text x="474" y="128" textAnchor="middle" className="text-[10px] font-mono fill-sky-700 font-semibold">
                除去率 {result.removalPercent}%
              </text>
            )}
          </g>

          {/* 6. Crops / Rice Paddy Node */}
          <g
            onClick={() => onSelectNode('crops')}
            className="cursor-pointer transition-opacity"
            opacity={dimFor('pathway')}
            role="button"
            tabIndex={0}
            aria-label="水田・農作物の詳細を見る"
          >
            <rect
              x="566"
              y={compact ? 114 : 108}
              width="102"
              height={compact ? 38 : 52}
              rx="9"
              fill="#FFFFFF"
              stroke={selectedRing('crops')}
              strokeWidth={selectedWidth('crops')}
            />
            <text x="617" y={compact ? 137 : 126} textAnchor="middle" className="text-[11px] font-bold fill-slate-900">
              {compact
                ? pollutant.cropUptake >= 75
                  ? '米・野菜（主経路）'
                  : '米・野菜'
                : '水田・農作物'}
            </text>
            {!compact && (
              <>
                <text x="617" y="140" textAnchor="middle" className="text-[10px] font-mono fill-slate-700">
                  移行比 {result.cropRatio.toFixed(2)}倍
                </text>
                <text x="617" y="152" textAnchor="middle" className="text-[9px] fill-slate-500">
                  吸収性 {pollutant.cropUptake}%
                </text>
              </>
            )}
          </g>

          {/* 7. Fish / Food Chain Node */}
          <g
            onClick={() => onSelectNode('fish')}
            className="cursor-pointer transition-opacity"
            opacity={dimFor('pathway')}
            role="button"
            tabIndex={0}
            aria-label="食物連鎖の詳細を見る"
          >
            <rect
              x="528"
              y="196"
              width="126"
              height={compact ? 54 : 60}
              rx="10"
              fill="#FFFFFF"
              fillOpacity="0.94"
              stroke={selectedRing('fish')}
              strokeWidth={selectedWidth('fish')}
            />
            {/* Simple plankton -> small fish -> big fish vector */}
            <g transform="translate(546, 206)">
              <circle cx="8" cy="8" r="2.2" fill="#0284C7" />
              <circle cx="13" cy="11" r="1.8" fill={pollutant.color} />
              <path d="M 22 9 L 27 9" stroke="#94A3B8" strokeWidth="1.2" />
              {/* Small fish */}
              <ellipse cx="40" cy="9" rx="7" ry="3.8" fill="#64748B" />
              <polygon points="32,9 28,6 28,12" fill="#64748B" />
              <path d="M 51 9 L 56 9" stroke="#94A3B8" strokeWidth="1.2" />
              {/* Large fish */}
              <ellipse cx="74" cy="9" rx="11" ry="6" fill={pollutant.bioaccumulationScore >= 70 ? pollutant.color : '#334155'} />
              <polygon points="62,9 57,4 57,14" fill={pollutant.bioaccumulationScore >= 70 ? pollutant.color : '#334155'} />
              <circle cx="80" cy="7.5" r="1.2" fill="#FFFFFF" />
            </g>
            <text x="591" y={compact ? 238 : 234} textAnchor="middle" className="text-[11px] font-bold fill-slate-900">
              {compact
                ? pollutant.bioaccumulationScore >= 70
                  ? '魚・貝（生物濃縮）'
                  : '魚・貝'
                : '食物連鎖・魚介'}
            </text>
            {!compact && (
              <text x="591" y="247" textAnchor="middle" className="text-[10px] font-mono font-semibold fill-slate-700">
                約 {result.effectiveBaf.toLocaleString('ja-JP')} 倍濃縮
              </text>
            )}
          </g>

          {/* 8. Human Exposure Node */}
          <g
            onClick={() => {
              onSelectNode('human');
              onOpenHealthStage();
            }}
            className="cursor-pointer transition-opacity"
            opacity={dimFor('human')}
            role="button"
            tabIndex={0}
            aria-label="人体への影響・臓器詳細を開く"
          >
            <rect
              x="744"
              y="102"
              width="116"
              height="212"
              rx="12"
              fill="#FFFFFF"
              stroke={selectedNode === 'human' ? '#0284C7' : riskStroke}
              strokeWidth={selectedNode === 'human' ? 2.5 : 1.6}
            />
            <text x="802" y="124" textAnchor="middle" className="text-[11.5px] font-bold fill-slate-900">
              {compact ? '人の体' : '3. 人体への影響'}
            </text>

            {/* Compact human silhouette */}
            <g transform="translate(772, 134)">
              <circle cx="30" cy="14" r="11" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
              <path
                d="M 14 32 Q 30 26 46 32 L 50 74 L 42 74 L 40 50 L 39 116 L 31 116 L 30 82 L 29 116 L 21 116 L 20 50 L 18 74 L 10 74 Z"
                fill="#E2E8F0"
                stroke="#64748B"
                strokeWidth="1.2"
              />
              {/* Active organ indicators */}
              {result.organScores.brain > 0 && (
                <circle
                  cx="30"
                  cy="12"
                  r={4.2}
                  fill={pollutant.color}
                  opacity={Math.max(0.25, result.organScores.brain / 100)}
                />
              )}
              {result.organScores.thyroid > 0 && (
                <circle
                  cx="30"
                  cy="27"
                  r={3.2}
                  fill={pollutant.color}
                  opacity={Math.max(0.25, result.organScores.thyroid / 100)}
                />
              )}
              {result.organScores.blood > 0 && (
                <circle
                  cx="26"
                  cy="44"
                  r={3.8}
                  fill={pollutant.color}
                  opacity={Math.max(0.25, result.organScores.blood / 100)}
                />
              )}
              {result.organScores.liver > 0 && (
                <circle
                  cx="26"
                  cy="56"
                  r={4}
                  fill={pollutant.color}
                  opacity={Math.max(0.25, result.organScores.liver / 100)}
                />
              )}
              {result.organScores.kidney > 0 && (
                <circle
                  cx="35"
                  cy="59"
                  r={3.8}
                  fill={pollutant.color}
                  opacity={Math.max(0.25, result.organScores.kidney / 100)}
                />
              )}
              {result.organScores.bones > 0 && (
                <rect
                  x="23"
                  y="85"
                  width="4"
                  height="18"
                  rx="2"
                  fill={pollutant.color}
                  opacity={Math.max(0.25, result.organScores.bones / 100)}
                />
              )}
              {result.organScores.skin > 0 && (
                <circle
                  cx="46"
                  cy="52"
                  r={3.2}
                  fill={pollutant.color}
                  opacity={Math.max(0.25, result.organScores.skin / 100)}
                />
              )}
            </g>

            <text
              x="802"
              y="272"
              textAnchor="middle"
              className="text-[11px] font-bold"
              fill={riskStroke}
            >
              {result.riskGlyph}{' '}
              {compact
                ? result.riskLevel === 'danger'
                  ? '危険'
                  : result.riskLevel === 'caution'
                  ? '注意'
                  : '安全'
                : result.riskLevel === 'danger'
                ? '基準超過'
                : result.riskLevel === 'caution'
                ? '注意域'
                : '基準内'}
            </text>
            {!compact && (
              <text x="802" y="287" textAnchor="middle" className="text-[9.5px] font-mono fill-slate-500">
                HQ {result.overallHazardRatio.toFixed(2)}
              </text>
            )}
            <text x="802" y={compact ? 294 : 303} textAnchor="middle" className="text-[9.5px] font-medium fill-sky-700">
              {compact ? '症状を見る →' : '臓器詳細を見る →'}
            </text>
          </g>
        </svg>
      </div>

      {/* Selected Node Inspection Strip (clean hairline divider, zero pills) */}
      <div className="px-5 py-3.5 border-t border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
            <span className="font-semibold text-slate-900">
              {compact ? SIMPLE_NODE_TITLES[selectedNode] : NODE_TITLES[selectedNode]}
            </span>
            {!compact && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-700">
                  {getNodeMetric(selectedNode)}
                </span>
              </>
            )}
          </div>
          <p className="text-sm text-slate-700 mt-1 leading-relaxed">
            {compact
              ? pollutant.simple.nodeText[selectedNode]
              : pollutant.nodeDescriptions[selectedNode]}
          </p>
        </div>
        {selectedNode !== 'human' && (
          <button
            type="button"
            onClick={onOpenHealthStage}
            className="text-xs font-medium text-sky-700 hover:text-sky-900 underline underline-offset-4 whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
          >
            健康影響を見る
          </button>
        )}
      </div>
    </div>
  );
};
