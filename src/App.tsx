import { useEffect, useMemo, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  StepForward,
} from 'lucide-react';
import {
  POLLUTANTS,
  PathwayNodeId,
  PollutantId,
  TREATMENT_OPTIONS,
  TreatmentLevel,
} from './data/pollutants';
import { formatConc, runSimulation } from './utils/simulation';
import { StageMode, WatershedStage } from './components/WatershedStage';
import { ConcentrationChart } from './components/ConcentrationChart';
import { HumanHealthPanel } from './components/HumanHealthPanel';
import { CompareView } from './components/CompareView';
import { LibraryView } from './components/LibraryView';

type AppView = 'simulate' | 'compare' | 'library';
type DetailMode = 'simple' | 'detailed';

const STAGE_TABS: { id: StageMode; label: string; targetProgress: number }[] = [
  { id: 'all', label: '全体表示', targetProgress: 100 },
  { id: 'mixing', label: '1. 流出・混合', targetProgress: 30 },
  { id: 'pathway', label: '2. 移動・濃縮', targetProgress: 66 },
  { id: 'health', label: '3. 健康影響', targetProgress: 100 },
];

const SIMPLE_STAGE_TABS: { id: StageMode; label: string; targetProgress: number }[] = [
  { id: 'all', label: '水の流れ', targetProgress: 100 },
  { id: 'health', label: '健康への影響', targetProgress: 100 },
];

export default function App() {
  const [view, setView] = useState<AppView>('simulate');
  const [detailMode, setDetailMode] = useState<DetailMode>('simple');
  const [pollutantId, setPollutantId] = useState<PollutantId>('methylmercury');

  const isSimple = detailMode === 'simple';

  const pollutant = useMemo(
    () => POLLUTANTS.find((p) => p.id === pollutantId) ?? POLLUTANTS[0],
    [pollutantId]
  );

  const [dischargeConc, setDischargeConc] = useState<number>(
    POLLUTANTS[0].defaultDischarge
  );
  const [riverFlow, setRiverFlow] = useState<number>(30);
  const [treatment, setTreatment] = useState<TreatmentLevel>('standard');
  const [exposureYears, setExposureYears] = useState<number>(5);

  const [stageMode, setStageMode] = useState<StageMode>('all');
  const [selectedNode, setSelectedNode] = useState<PathwayNodeId>('mixing');
  const [progress, setProgress] = useState<number>(100);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  const handleSetDetailMode = (next: DetailMode) => {
    setDetailMode(next);
    if (next === 'simple' && (stageMode === 'mixing' || stageMode === 'pathway')) {
      setStageMode('all');
    }
  };

  // Switch pollutant & initialize realistic default discharge concentration
  const handleSelectPollutant = (id: PollutantId, openSim = false) => {
    const next = POLLUTANTS.find((p) => p.id === id) ?? POLLUTANTS[0];
    setPollutantId(next.id);
    setDischargeConc(next.defaultDischarge);
    setSelectedNode('mixing');
    setProgress(12);
    setIsPlaying(true);
    if (openSim) {
      setView('simulate');
      setStageMode('all');
    }
  };

  // Reset current pollutant simulation to defaults & replay from 0%
  const handleReset = () => {
    setDischargeConc(pollutant.defaultDischarge);
    setRiverFlow(30);
    setTreatment('standard');
    setExposureYears(5);
    setStageMode('all');
    setSelectedNode('source');
    setProgress(0);
    setIsPlaying(true);
  };

  // Advance simulation timeline from 0 -> 100 when playing
  useEffect(() => {
    if (!isPlaying || view !== 'simulate') return;
    if (progress >= 100) return;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return Math.min(100, prev + 2.5);
      });
    }, 90);

    return () => window.clearInterval(timer);
  }, [isPlaying, progress, view]);

  const handleTogglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  const handleReplayFlow = () => {
    setProgress(0);
    setStageMode('all');
    setSelectedNode('source');
    setIsPlaying(true);
  };

  const handleStepForward = () => {
    if (stageMode === 'all' || stageMode === 'health') {
      setStageMode('mixing');
      setProgress(30);
      setSelectedNode('mixing');
    } else if (stageMode === 'mixing') {
      setStageMode('pathway');
      setProgress(66);
      setSelectedNode(
        pollutant.id === 'methylmercury'
          ? 'fish'
          : pollutant.id === 'cadmium'
          ? 'crops'
          : pollutant.groundwaterMobility >= 75
          ? 'groundwater'
          : 'treatment'
      );
    } else if (stageMode === 'pathway') {
      setStageMode('health');
      setProgress(100);
      setSelectedNode('human');
    }
  };

  const handleStageSelect = (mode: StageMode) => {
    setStageMode(mode);
    const meta = STAGE_TABS.find((t) => t.id === mode);
    if (meta && progress < meta.targetProgress) {
      setProgress(meta.targetProgress);
    }
    if (mode === 'mixing') setSelectedNode('mixing');
    if (mode === 'pathway') {
      setSelectedNode(
        pollutant.id === 'methylmercury'
          ? 'fish'
          : pollutant.id === 'cadmium'
          ? 'crops'
          : pollutant.groundwaterMobility >= 75
          ? 'groundwater'
          : 'treatment'
      );
    }
    if (mode === 'health') setSelectedNode('human');
  };

  const result = useMemo(
    () =>
      runSimulation({
        pollutant,
        dischargeConc,
        riverFlow,
        treatment,
        exposureYears,
      }),
    [pollutant, dischargeConc, riverFlow, treatment, exposureYears]
  );

  const riskBadgeColor =
    result.riskLevel === 'danger'
      ? 'text-red-700'
      : result.riskLevel === 'caution'
      ? 'text-amber-700'
      : 'text-emerald-700';

  const currentPhaseLabel =
    progress < 32
      ? '流出・河川混合中'
      : progress < 68
      ? '環境経路・濃縮へ移行'
      : '人体曝露・定常状態';

  const visibleStageTabs = isSimple ? SIMPLE_STAGE_TABS : STAGE_TABS;

  const primaryExposureLabel =
    result.exposureShare.seafood >= result.exposureShare.drinkingWater &&
    result.exposureShare.seafood >= result.exposureShare.crops
      ? `魚介類 (${result.exposureShare.seafood}%)`
      : result.exposureShare.crops >= result.exposureShare.drinkingWater
      ? `農作物 (${result.exposureShare.crops}%)`
      : `飲水 (${result.exposureShare.drinkingWater}%)`;

  const modeToggle = (
    <div
      className="inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-lg shrink-0"
      role="group"
      aria-label="情報量の切り替え"
    >
      <button
        type="button"
        onClick={() => handleSetDetailMode('simple')}
        aria-pressed={isSimple}
        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          isSimple
            ? 'bg-white text-slate-900 shadow-sm'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        授業用
      </button>
      <button
        type="button"
        onClick={() => handleSetDetailMode('detailed')}
        aria-pressed={!isSimple}
        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          !isSimple
            ? 'bg-white text-slate-900 shadow-sm'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        詳細
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setView('simulate')}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            水質汚濁シミュレーター
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="メインナビゲーション"
            className="flex items-center gap-5 sm:gap-7 text-sm font-medium"
          >
            {(
              [
                { id: 'simulate', label: 'シミュレーション' },
                { id: 'compare', label: '経路比較' },
                { id: 'library', label: '成分図鑑' },
              ] as const
            ).map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-sky-600 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              リセット
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {view === 'simulate' && (
          <div className="space-y-5">
            {/* Compact Header Row: Title + Stage Tabs + Simple/Detailed Switch */}
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
              <div>
                {!isSimple && (
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2">
                    <span>{pollutant.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-700">{pollutant.formula}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pollutant.standardLabel}</span>
                  </div>
                )}
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
                  {isSimple
                    ? pollutant.name
                    : `${pollutant.name}の水質混合・移動経路・健康影響`}
                </h1>
                {isSimple && (
                  <p className="text-sm text-slate-600 mt-0.5 flex flex-wrap items-center gap-x-2">
                    <span>{pollutant.simple.diseaseHint}</span>
                    <span aria-hidden="true">·</span>
                    <span>主な入り方: {pollutant.simple.mainRoute}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${riskBadgeColor}`}>
                      {result.riskGlyph}{' '}
                      {result.riskLevel === 'danger'
                        ? '危険'
                        : result.riskLevel === 'caution'
                        ? '注意'
                        : '安全'}
                    </span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
                {/* Interactive Stage Progression Tabs */}
                <div
                  className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full"
                  role="tablist"
                  aria-label="表示ステージ"
                >
                  {visibleStageTabs.map((tab) => {
                    const active = stageMode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleStageSelect(tab.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {modeToggle}
              </div>
            </div>

            {/* 4-Column Quantitative Summary Strip (detailed mode only) */}
            {!isSimple && (
              <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 divide-x divide-slate-200">
                <div className="p-4">
                  <div className="text-xs text-slate-500">混合後の河川濃度</div>
                  <div className="text-lg sm:text-xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
                    {formatConc(result.riverConc, pollutant.unit)}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                    環境基準比 {result.riverStandardRatio.toFixed(2)} 倍
                  </div>
                </div>

                <div className="p-4">
                  <div className="text-xs text-slate-500">
                    処理後の給水濃度（除去 {result.removalPercent}%）
                  </div>
                  <div className="text-lg sm:text-xl font-mono font-semibold tabular-nums text-sky-700 mt-1">
                    {formatConc(result.tapWaterConc, pollutant.unit)}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                    水道基準比 {result.tapStandardRatio.toFixed(2)} 倍
                  </div>
                </div>

                <div className="p-4">
                  <div className="text-xs text-slate-500">魚介類の生物濃縮係数</div>
                  <div className="text-lg sm:text-xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
                    約 {result.effectiveBaf.toLocaleString('ja-JP')} 倍
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">
                    主経路: {primaryExposureLabel}
                  </div>
                </div>

                <div className="p-4">
                  <div className="text-xs text-slate-500">総合健康リスク判定</div>
                  <div className={`text-base sm:text-lg font-bold mt-1.5 ${riskBadgeColor}`}>
                    {result.riskGlyph} {result.riskLabel}
                  </div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                    ハザード比 HQ = {result.overallHazardRatio.toFixed(2)}
                  </div>
                </div>
              </div>
            )}

            {/* Two-Zone Sandbox Layout (~66% Stage / ~34% Control & Concept Deck) */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* LEFT ZONE: Interactive Visual Stage */}
              <div className="xl:col-span-8 space-y-4">
                {stageMode === 'health' ? (
                  <HumanHealthPanel
                    pollutant={pollutant}
                    result={result}
                    exposureYears={exposureYears}
                    onBackToWatershed={() => setStageMode('all')}
                    compact={isSimple}
                  />
                ) : (
                  <WatershedStage
                    pollutant={pollutant}
                    result={result}
                    dischargeConc={dischargeConc}
                    riverFlow={riverFlow}
                    treatment={treatment}
                    progress={progress}
                    isPlaying={isPlaying}
                    stageMode={stageMode}
                    selectedNode={selectedNode}
                    onSelectNode={setSelectedNode}
                    onOpenHealthStage={() => handleStageSelect('health')}
                    compact={isSimple}
                  />
                )}

                {/* Playback & Timeline Scrubber Bar */}
                {(!isSimple || stageMode !== 'health') && (
                  <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="w-3.5 h-3.5" />
                            一時停止
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            再生
                          </>
                        )}
                      </button>
                      {!isSimple && (
                        <button
                          type="button"
                          onClick={handleStepForward}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <StepForward className="w-3.5 h-3.5" />
                          次の段階
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleReplayFlow}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        title="流出開始から再生"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        最初から
                      </button>
                    </div>

                    {!isSimple && (
                      <div className="flex-1 min-w-[160px] flex items-center gap-3">
                        <label htmlFor="timeline-range" className="sr-only">
                          拡散タイムライン
                        </label>
                        <input
                          id="timeline-range"
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={Math.round(progress)}
                          onChange={(e) => {
                            setProgress(Number(e.target.value));
                          }}
                          className="sim-slider"
                        />
                        <span className="text-xs text-slate-600 whitespace-nowrap shrink-0 font-mono tabular-nums">
                          {Math.round(progress)}% · {currentPhaseLabel}
                        </span>
                      </div>
                    )}
                    {isSimple && (
                      <span className="text-xs text-slate-500 ml-auto">
                        図の中の四角をクリックすると説明が出ます
                      </span>
                    )}
                  </div>
                )}

                {/* Detailed-only Concentration Decay Curve & Secondary Health Panel */}
                {!isSimple && (
                  <>
                    <ConcentrationChart pollutant={pollutant} result={result} />
                    {stageMode !== 'health' && (
                      <HumanHealthPanel
                        pollutant={pollutant}
                        result={result}
                        exposureYears={exposureYears}
                      />
                    )}
                  </>
                )}
              </div>

              {/* RIGHT ZONE: Control & Concept Deck */}
              <aside className="xl:col-span-4 space-y-4 xl:sticky xl:top-20">
                {/* 1. Pollutant Selector */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
                  <div className="flex items-baseline justify-between mb-3">
                    <h2 className="text-sm font-semibold text-slate-900">
                      1. 流出する成分を選ぶ
                    </h2>
                    {!isSimple && (
                      <span className="text-xs text-slate-500">6種類</span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {POLLUTANTS.map((item) => {
                      const active = item.id === pollutant.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectPollutant(item.id)}
                          className={`text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold truncate">
                              {item.shortName}
                            </span>
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                              aria-hidden="true"
                            />
                          </div>
                          {!isSimple && (
                            <div
                              className={`text-[11px] font-mono mt-0.5 truncate ${
                                active ? 'text-slate-300' : 'text-slate-500'
                              }`}
                            >
                              {item.formula}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* 2. Environmental & Treatment Parameters */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                  <h2 className="text-sm font-semibold text-slate-900">
                    {isSimple ? '2. 条件を変える' : '2. 流出・環境条件を調整'}
                  </h2>

                  {/* Discharge concentration: 3-level presets in 授業用 mode, exact slider in 詳細 mode */}
                  {isSimple ? (
                    <div>
                      <span className="block text-xs font-medium text-slate-700 mb-1.5">
                        流れ出る量
                      </span>
                      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                        {(
                          [
                            { label: '少ない', factor: 0.25 },
                            { label: 'ふつう', factor: 1 },
                            { label: '多い', factor: 2.8 },
                          ] as const
                        ).map((preset) => {
                          const targetVal = Math.min(
                            pollutant.maxDischarge,
                            Math.max(
                              pollutant.minDischarge,
                              Number((pollutant.defaultDischarge * preset.factor).toFixed(4))
                            )
                          );
                          const isActive =
                            preset.label === '少ない'
                              ? dischargeConc <= pollutant.defaultDischarge * 0.55
                              : preset.label === '多い'
                              ? dischargeConc >= pollutant.defaultDischarge * 1.8
                              : dischargeConc > pollutant.defaultDischarge * 0.55 &&
                                dischargeConc < pollutant.defaultDischarge * 1.8;
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => setDischargeConc(targetVal)}
                              className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isActive
                                  ? 'bg-white text-slate-900 shadow-sm'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-baseline justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="discharge-slider"
                          className="text-xs font-medium text-slate-700"
                        >
                          流出濃度（排水口）
                        </label>
                        <span className="text-xs font-mono font-semibold tabular-nums text-slate-900">
                          {formatConc(dischargeConc, pollutant.unit)}
                        </span>
                      </div>
                      <input
                        id="discharge-slider"
                        type="range"
                        min={pollutant.minDischarge}
                        max={pollutant.maxDischarge}
                        step={pollutant.dischargeStep}
                        value={dischargeConc}
                        onChange={(e) => setDischargeConc(Number(e.target.value))}
                        className="sim-slider"
                      />
                      <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1 tabular-nums">
                        <span>{formatConc(pollutant.minDischarge, pollutant.unit)}</span>
                        <span>{formatConc(pollutant.maxDischarge, pollutant.unit)}</span>
                      </div>
                    </div>
                  )}

                  {/* River flow & exposure duration sliders (detailed mode only) */}
                  {!isSimple && (
                    <>
                      <div>
                        <div className="flex items-baseline justify-between gap-2 mb-1.5">
                          <label
                            htmlFor="flow-slider"
                            className="text-xs font-medium text-slate-700"
                          >
                            河川流量（希釈度）
                          </label>
                          <span className="text-xs font-mono font-semibold tabular-nums text-slate-900">
                            {riverFlow} m³/s
                          </span>
                        </div>
                        <input
                          id="flow-slider"
                          type="range"
                          min={5}
                          max={100}
                          step={5}
                          value={riverFlow}
                          onChange={(e) => setRiverFlow(Number(e.target.value))}
                          className="sim-slider"
                        />
                        <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                          <span>渇水 (5 m³/s)</span>
                          <span>平水 (30)</span>
                          <span>増水 (100 m³/s)</span>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-baseline justify-between gap-2 mb-1.5">
                          <label
                            htmlFor="duration-slider"
                            className="text-xs font-medium text-slate-700"
                          >
                            曝露・蓄積期間
                          </label>
                          <span className="text-xs font-mono font-semibold tabular-nums text-slate-900">
                            {exposureYears < 1
                              ? `${Math.round(exposureYears * 12)}か月`
                              : `${exposureYears}年`}
                          </span>
                        </div>
                        <input
                          id="duration-slider"
                          type="range"
                          min={0.25}
                          max={20}
                          step={0.25}
                          value={exposureYears}
                          onChange={(e) => setExposureYears(Number(e.target.value))}
                          className="sim-slider"
                        />
                        <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                          <span>3か月</span>
                          <span>5年</span>
                          <span>20年</span>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Water Treatment segmented control */}
                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <span className="text-xs font-medium text-slate-700">
                        浄水処理
                      </span>
                      {!isSimple && (
                        <span className="text-xs font-mono tabular-nums text-sky-700 font-semibold">
                          除去 {result.removalPercent}%
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                      {TREATMENT_OPTIONS.map((opt) => {
                        const active = treatment === opt.id;
                        const label = isSimple
                          ? opt.id === 'none'
                            ? 'なし'
                            : opt.id === 'standard'
                            ? 'ふつう'
                            : '高度'
                          : opt.shortLabel;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setTreatment(opt.id)}
                            className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              active
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    {!isSimple && (
                      <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                        {
                          TREATMENT_OPTIONS.find((t) => t.id === treatment)
                            ?.description
                        }
                      </p>
                    )}
                  </div>
                </section>

                {/* 3. Contextual Chemical & Mixing Callout */}
                {isSimple ? (
                  <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                    <h2 className="text-sm font-semibold text-slate-900">
                      まとめ（{pollutant.shortName}）
                    </h2>
                    <dl className="space-y-2.5 text-sm">
                      <div>
                        <dt className="text-xs text-slate-500">体への入り方</dt>
                        <dd className="text-slate-800 mt-0.5 leading-relaxed">
                          {pollutant.simple.flowText}
                        </dd>
                      </div>
                      <div className="pt-2 border-t border-slate-100">
                        <dt className="text-xs text-slate-500">主な健康影響</dt>
                        <dd className="text-slate-800 mt-0.5 leading-relaxed">
                          {pollutant.simple.symptomText}
                        </dd>
                      </div>
                      <div className="pt-2 border-t border-slate-100">
                        <dt className="text-xs text-slate-500">防ぐ方法</dt>
                        <dd className="text-slate-800 mt-0.5 leading-relaxed">
                          {pollutant.simple.preventionText}
                        </dd>
                      </div>
                    </dl>
                  </section>
                ) : (
                  <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                    <h2 className="text-sm font-semibold text-slate-900">
                      水中での化学変化とポイント
                    </h2>
                    <div className="px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-lg font-mono text-xs text-slate-800 overflow-x-auto">
                      {pollutant.equation}
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {pollutant.mixingDetails}
                    </p>
                    <div className="pt-2.5 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                      <span className="font-semibold text-slate-900">基準の補足: </span>
                      {pollutant.standardNote}
                    </div>
                    <div className="pt-1 flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => setView('compare')}
                        className="font-medium text-sky-700 hover:text-sky-900 underline underline-offset-4 cursor-pointer"
                      >
                        他成分と比較する
                      </button>
                      <button
                        type="button"
                        onClick={() => setView('library')}
                        className="font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                      >
                        対策・歴史を見る
                      </button>
                    </div>
                  </section>
                )}
              </aside>
            </div>
          </div>
        )}

        {view === 'compare' && (
          <div className="space-y-4">
            <div className="flex justify-end">{modeToggle}</div>
            <CompareView
              activePollutantId={pollutant.id}
              onSimulate={(id) => handleSelectPollutant(id, true)}
              compact={isSimple}
              onSwitchToDetailed={() => handleSetDetailMode('detailed')}
            />
          </div>
        )}

        {view === 'library' && (
          <div className="space-y-4">
            <div className="flex justify-end">{modeToggle}</div>
            <LibraryView
              onSimulate={(id) => handleSelectPollutant(id, true)}
              compact={isSimple}
              onSwitchToDetailed={() => handleSetDetailMode('detailed')}
            />
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
          <span>水質汚濁シミュレーター · 環境科学学習用モデル</span>
          <span>参照基準: 日本の環境基準・水道水質基準</span>
        </div>
      </footer>
    </div>
  );
}
