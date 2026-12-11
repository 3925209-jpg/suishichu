import { OrganId, Pollutant, TreatmentLevel } from '../data/pollutants';

export type RiskLevel = 'safe' | 'caution' | 'danger';

export interface SimulationParams {
  pollutant: Pollutant;
  /** Outfall discharge concentration in pollutant.unit */
  dischargeConc: number;
  /** River flow rate in m³/s (5 = drought/low dilution, 100 = high flow) */
  riverFlow: number;
  /** Water treatment tier */
  treatment: TreatmentLevel;
  /** Exposure duration in years (0.1 to 20) */
  exposureYears: number;
}

export interface ConcentrationPoint {
  km: number;
  riverConc: number;
  groundwaterConc: number;
  tapConc: number;
}

export interface SimulationResult {
  /** Diluted concentration just after complete river mixing (km 1) */
  riverConc: number;
  /** Downstream concentration at intake point (km 10) */
  intakeRiverConc: number;
  /** Sediment accumulation index (0..100) */
  sedimentIndex: number;
  /** Estimated groundwater concentration in pollutant.unit */
  groundwaterConc: number;
  /** Tap water concentration after selected treatment in pollutant.unit */
  tapWaterConc: number;
  /** Crop risk ratio relative to food safety threshold */
  cropRatio: number;
  /** Effective seafood bioaccumulation factor adjusted by exposure duration */
  effectiveBaf: number;
  /** Seafood risk ratio relative to safe intake threshold */
  seafoodRatio: number;
  /** Overall ratio against Japanese standard / safe intake (1.0 = threshold) */
  riverStandardRatio: number;
  tapStandardRatio: number;
  overallHazardRatio: number;
  /** Risk classification with explicit text */
  riskLevel: RiskLevel;
  riskLabel: string;
  riskGlyph: string;
  /** Normalized share of human exposure (sums to 100) */
  exposureShare: {
    drinkingWater: number;
    seafood: number;
    crops: number;
  };
  /** Impact intensity per organ (0..100) */
  organScores: Record<OrganId, number>;
  /** Spatial decay profile along 0..25 km downstream */
  profile: ConcentrationPoint[];
  /** Treatment removal percentage (0..100) */
  removalPercent: number;
}

export function formatConc(value: number, unit: 'mg/L' | 'ng/L'): string {
  if (unit === 'ng/L') {
    if (value >= 100) return `${Math.round(value).toLocaleString('ja-JP')} ng/L`;
    if (value >= 10) return `${value.toFixed(1)} ng/L`;
    return `${value.toFixed(2)} ng/L`;
  }
  if (value >= 10) return `${value.toFixed(1)} mg/L`;
  if (value >= 1) return `${value.toFixed(2)} mg/L`;
  if (value >= 0.01) return `${value.toFixed(3)} mg/L`;
  if (value >= 0.001) return `${value.toFixed(4)} mg/L`;
  return `${value.toFixed(5)} mg/L`;
}

export function runSimulation(params: SimulationParams): SimulationResult {
  const { pollutant, dischargeConc, riverFlow, treatment, exposureYears } = params;

  // Outfall flow assumed at 2.5 m³/s mixing into riverFlow m³/s
  const outfallFlow = 2.5;
  const dilutionFactor = outfallFlow / (outfallFlow + riverFlow);
  const riverConc = dischargeConc * dilutionFactor;

  // Downstream attenuation rate (higher for sediment-binding pollutants, near-zero for PFAS/Nitrate)
  const decayPerKm =
    pollutant.mixingType === 'persistent'
      ? 0.006
      : pollutant.mixingType === 'dissolution'
      ? 0.012
      : 0.018 + (pollutant.sedimentAffinity / 100) * 0.032;

  const intakeKm = 10;
  const intakeRiverConc = riverConc * Math.exp(-decayPerKm * intakeKm);

  // Groundwater concentration (driven by mobility & solubility)
  const gwTransfer =
    (pollutant.groundwaterMobility / 100) * 0.82 * (0.4 + 0.6 * Math.min(1, exposureYears / 3));
  const groundwaterConc = riverConc * gwTransfer;

  // Removal rate from treatment
  const removalRate = pollutant.removalRate[treatment];
  const removalPercent = Math.round(removalRate * 100);

  // Tap water source blends river intake (or groundwater when untreated well)
  const rawSupplyConc =
    treatment === 'none'
      ? Math.max(intakeRiverConc, groundwaterConc * 1.15)
      : intakeRiverConc;
  const tapWaterConc = rawSupplyConc * (1 - removalRate);

  // Sediment accumulation grows with exposure duration & sediment affinity
  const riverStandardRatio = riverConc / pollutant.standardValue;
  const tapStandardRatio = tapWaterConc / pollutant.standardValue;
  const timeFactor = Math.min(1.6, 0.35 + Math.log10(1 + exposureYears * 3.5) * 0.72);

  const sedimentIndex = Math.min(
    100,
    Math.round(
      (pollutant.sedimentAffinity / 100) * Math.min(2.5, riverStandardRatio) * 36 * timeFactor
    )
  );

  // Bioaccumulation factor approaches maxBaf over multi-year persistence
  const effectiveBaf = Math.max(
    1,
    Math.round(pollutant.maxBaf * (0.25 + 0.75 * Math.min(1, exposureYears / 5)))
  );

  // Crop & Seafood hazard ratios relative to benchmark
  const cropRatio =
    riverStandardRatio * (pollutant.cropUptake / 100) * 1.35 * (0.45 + 0.55 * Math.min(1, exposureYears / 4));
  const seafoodRatio =
    riverStandardRatio *
    (pollutant.bioaccumulationScore / 100) *
    (pollutant.id === 'methylmercury' ? 3.2 : 1.35) *
    (0.4 + 0.6 * Math.min(1, exposureYears / 3));

  // Weighted exposure contributions
  const rawDrink = tapStandardRatio * pollutant.exposureWeights.drinkingWater * 1.6;
  const rawFish = seafoodRatio * pollutant.exposureWeights.seafood;
  const rawCrop = cropRatio * pollutant.exposureWeights.crops;
  const rawTotal = Math.max(0.0001, rawDrink + rawFish + rawCrop);

  const drinkingShare = Math.round((rawDrink / rawTotal) * 100);
  const seafoodShare = Math.round((rawFish / rawTotal) * 100);
  const cropsShare = Math.max(0, 100 - drinkingShare - seafoodShare);

  // Overall cumulative health hazard quotient (1.0 = reference benchmark)
  const durationMultiplier =
    pollutant.id === 'nitrate'
      ? Math.min(1.25, 0.85 + exposureYears * 0.05) // acute risk dominates for infants
      : Math.min(1.85, 0.45 + Math.log10(1 + exposureYears * 4) * 0.78);

  const overallHazardRatio = (rawDrink + rawFish + rawCrop) * durationMultiplier;

  let riskLevel: RiskLevel = 'safe';
  let riskLabel = '基準内（低リスク）';
  let riskGlyph = '●';
  if (overallHazardRatio >= 1.2 || tapStandardRatio > 1.0) {
    riskLevel = 'danger';
    riskLabel = '基準超過（要対策）';
    riskGlyph = '■';
  } else if (overallHazardRatio >= 0.55 || riverStandardRatio >= 1.0) {
    riskLevel = 'caution';
    riskLabel = '注意域（監視必要）';
    riskGlyph = '▲';
  }

  // Organ scores (0..100)
  const organScores: Record<OrganId, number> = {
    brain: 0,
    thyroid: 0,
    blood: 0,
    liver: 0,
    kidney: 0,
    bones: 0,
    gut: 0,
    skin: 0,
  };

  for (const organ of pollutant.targetOrgans) {
    const scaled = Math.min(
      100,
      Math.round((1 - Math.exp(-overallHazardRatio * 0.75 * organ.severityWeight)) * 100)
    );
    organScores[organ.organId] = Math.max(6, scaled);
  }

  // Downstream distance profile (0..25 km)
  const profile: ConcentrationPoint[] = [];
  for (let km = 0; km <= 25; km += 2.5) {
    const r = riverConc * Math.exp(-decayPerKm * km);
    const gw = r * gwTransfer * (km === 0 ? 0.4 : Math.min(1.1, 0.55 + km / 18));
    const tap = (treatment === 'none' ? Math.max(r, gw * 1.1) : r) * (1 - removalRate);
    profile.push({
      km,
      riverConc: r,
      groundwaterConc: gw,
      tapConc: tap,
    });
  }

  return {
    riverConc,
    intakeRiverConc,
    sedimentIndex,
    groundwaterConc,
    tapWaterConc,
    cropRatio,
    effectiveBaf,
    seafoodRatio,
    riverStandardRatio,
    tapStandardRatio,
    overallHazardRatio,
    riskLevel,
    riskLabel,
    riskGlyph,
    exposureShare: {
      drinkingWater: drinkingShare,
      seafood: seafoodShare,
      crops: cropsShare,
    },
    organScores,
    profile,
    removalPercent,
  };
}
