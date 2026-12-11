export type PollutantId =
  | 'methylmercury'
  | 'cadmium'
  | 'nitrate'
  | 'pfas'
  | 'lead'
  | 'arsenic';

export type TreatmentLevel = 'none' | 'standard' | 'advanced';

export type OrganId =
  | 'brain'
  | 'thyroid'
  | 'blood'
  | 'liver'
  | 'kidney'
  | 'bones'
  | 'gut'
  | 'skin';

export type PathwayNodeId =
  | 'source'
  | 'mixing'
  | 'sediment'
  | 'groundwater'
  | 'treatment'
  | 'crops'
  | 'fish'
  | 'human';

export interface OrganImpactInfo {
  organId: OrganId;
  name: string;
  severityWeight: number; // 0.1 to 1.0 relative vulnerability for this pollutant
  mechanism: string;
  acuteSymptom: string;
  chronicSymptom: string;
}

export interface Pollutant {
  id: PollutantId;
  name: string;
  shortName: string;
  englishName: string;
  formula: string;
  category: string;
  sourceLabel: string;
  sourceType: 'factory' | 'mine' | 'farm' | 'pipe';
  unit: 'mg/L' | 'ng/L';
  standardValue: number;
  standardLabel: string;
  standardNote: string;
  /** Default discharge concentration at outfall (before river dilution) */
  defaultDischarge: number;
  minDischarge: number;
  maxDischarge: number;
  dischargeStep: number;
  /** Visual particle & plume tint (high contrast against river azure) */
  color: string;
  plumeColor: string;
  /** Chemical equation or transformation expression */
  equation: string;
  mixingType: 'methylation' | 'adsorption' | 'dissolution' | 'persistent' | 'leaching' | 'redox';
  mixingSummary: string;
  mixingDetails: string;
  /** Environmental behavior scores (0..100) for visualization & model */
  solubility: number;
  sedimentAffinity: number;
  groundwaterMobility: number;
  cropUptake: number;
  bioaccumulationScore: number;
  /** Display bioaccumulation factor in apex fish */
  maxBaf: number;
  persistenceYears: string;
  /** Fraction removed by water treatment (0..1) */
  removalRate: Record<TreatmentLevel, number>;
  /** Relative dominance of each exposure pathway before scaling */
  exposureWeights: {
    drinkingWater: number;
    seafood: number;
    crops: number;
  };
  /** Biological half-life note */
  halfLifeInBody: string;
  vulnerableGroup: string;
  targetOrgans: OrganImpactInfo[];
  historicalNote: string;
  countermeasures: string[];
  nodeDescriptions: Record<PathwayNodeId, string>;
  /** Plain-language copy tailored for school Health (保健) classes */
  simple: {
    sourceShort: string;
    diseaseHint: string;
    flowText: string;
    mainRoute: string;
    symptomText: string;
    preventionText: string;
    vulnerableShort: string;
    organSymptoms: Partial<Record<OrganId, string>>;
    nodeText: Record<PathwayNodeId, string>;
  };
}

export const ORGAN_METADATA: Record<
  OrganId,
  { label: string; shortLabel: string; x: number; y: number }
> = {
  brain: { label: '脳・中枢神経', shortLabel: '脳・神経', x: 120, y: 52 },
  thyroid: { label: '甲状腺・免疫系', shortLabel: '甲状腺', x: 120, y: 102 },
  blood: { label: '血液・循環器', shortLabel: '血液', x: 100, y: 148 },
  liver: { label: '肝臓', shortLabel: '肝臓', x: 102, y: 192 },
  gut: { label: '消化管', shortLabel: '消化管', x: 132, y: 224 },
  kidney: { label: '腎臓', shortLabel: '腎臓', x: 142, y: 196 },
  bones: { label: '骨・関節', shortLabel: '骨・関節', x: 96, y: 292 },
  skin: { label: '皮膚・粘膜', shortLabel: '皮膚', x: 168, y: 158 },
};

export const POLLUTANTS: Pollutant[] = [
  {
    id: 'methylmercury',
    name: 'メチル水銀',
    shortName: 'メチル水銀',
    englishName: 'Methylmercury',
    formula: 'CH₃Hg⁺',
    category: '有機重金属',
    sourceLabel: '化学工場排水',
    sourceType: 'factory',
    unit: 'mg/L',
    standardValue: 0.0005,
    standardLabel: '総水銀環境基準 0.0005 mg/L',
    standardNote: 'アルキル水銀は「検出されないこと」（総水銀基準 0.0005 mg/L を参照）',
    defaultDischarge: 0.008,
    minDischarge: 0.0005,
    maxDischarge: 0.05,
    dischargeStep: 0.0005,
    color: '#7C3AED',
    plumeColor: 'rgba(124, 58, 237, 0.36)',
    equation: 'Hg²⁺ + CH₃⁻（嫌気性細菌）→ CH₃Hg⁺',
    mixingType: 'methylation',
    mixingSummary: '底質沈降 → 微生物によるメチル化 → 食物連鎖で強濃縮',
    mixingDetails:
      '水中へ流出した無機水銀は泥（底質）に沈降し、嫌気性微生物の働きで毒性の高いメチル水銀へ変化します。脂溶性が高くプランクトンから小魚、大型魚へと進むにつれ数万倍に生物濃縮されます。',
    solubility: 28,
    sedimentAffinity: 92,
    groundwaterMobility: 12,
    cropUptake: 15,
    bioaccumulationScore: 98,
    maxBaf: 50000,
    persistenceYears: '数十年（底質中）',
    removalRate: {
      none: 0,
      standard: 0.62,
      advanced: 0.94,
    },
    exposureWeights: {
      drinkingWater: 0.08,
      seafood: 0.87,
      crops: 0.05,
    },
    halfLifeInBody: '約50〜70日',
    vulnerableGroup: '胎児・妊婦・乳幼児',
    targetOrgans: [
      {
        organId: 'brain',
        name: '脳・中枢神経',
        severityWeight: 1.0,
        mechanism: 'システインと結合して血液脳関門を通過し、大脳皮質や小脳の神経細胞を変性させます。',
        acuteSymptom: '手足のしびれ、めまい、言語のもつれ',
        chronicSymptom: '求心性視野狭窄、運動失調、聴力障害、胎児性神経発達障害',
      },
      {
        organId: 'kidney',
        name: '腎臓',
        severityWeight: 0.45,
        mechanism: '体内で一部が無機水銀へ分解され、腎皮質に蓄積して排泄機能に負担をかけます。',
        acuteSymptom: '一時的な尿タンパク増加',
        chronicSymptom: '軽度〜中等度の尿細管機能低下',
      },
      {
        organId: 'gut',
        name: '消化管',
        severityWeight: 0.35,
        mechanism: '魚介類として摂取されたメチル水銀の約95%が小腸から極めて効率よく吸収されます。',
        acuteSymptom: '吐き気・腹部の不快感（高濃度時）',
        chronicSymptom: '腸肝循環による体内滞留の長期化',
      },
    ],
    historicalNote:
      '1950〜60年代の水俣病・新潟水俣病の原因物質。排水処理の徹底と底質浚渫、食物連鎖モニタリングの重要性を示しました。',
    countermeasures: [
      '工場排水のクローズド化・水銀使用プロセスの廃止',
      '汚染底質（ヘドロ）の浚渫・封じ込め処理',
      '魚介類の水銀濃度検査と妊婦向けの摂食目安の周知',
    ],
    nodeDescriptions: {
      source: '化学工場の反応工程などから微量の水銀を含む排水が河川へ流出します。',
      mixing: '水と混ざりながら懸濁物に吸着し、流れの緩やかな場所で川底へ沈降します。',
      sediment: '川底のヘドロ中で嫌気性微生物によりメチル水銀（CH₃Hg⁺）へ変換されます。',
      groundwater: '泥粒子に強く吸着されるため、地下水への浸透量は比較的少なく抑えられます。',
      treatment: '凝集沈殿で懸濁態は除去されやすく、活性炭処理でさらに低減します。',
      crops: '通常の農作物への移行は限定的ですが、汚染土壌では微量検出されることがあります。',
      fish: 'プランクトン→小魚→大型魚と捕食されるたびに排出が遅れ、数万倍に生物濃縮されます。',
      human: '主な摂取経路は魚介類。腸から約95%が吸収され、脳・神経や胎盤へ到達します。',
    },
    simple: {
      sourceShort: '工場排水',
      diseaseHint: '水俣病の原因',
      flowText: '川底の泥から魚に取り込まれ、食物連鎖で濃くなって人の口に入ります。',
      mainRoute: '魚や貝',
      symptomText: '手足のしびれ、視野がせまくなる、耳が聞こえにくくなる、ふらつきなど。',
      preventionText: '工場の排水をきびしく管理し、魚介類の安全検査を行うことが大切です。',
      vulnerableShort: '赤ちゃん（胎児）・妊婦',
      organSymptoms: {
        brain: '手足のしびれ、視野がせまくなる、ことばや動きが不自由になる（水俣病の主な症状）。',
        kidney: '長い間とどまると、老廃物を出す腎臓のはたらきに負担がかかります。',
        gut: '食べた魚に含まれる水銀のほとんどが腸から体に吸収されます。',
      },
      nodeText: {
        source: '工場の排水にふくまれた水銀が川へ流れ出ます。',
        mixing: '川の水と混ざり、一部は川底へしずみます。',
        sediment: '川底の泥の中で、微生物のはたらきにより毒性の強いメチル水銀に変わります。',
        groundwater: '泥にくっつきやすいため、地下水へはあまりしみこみません。',
        treatment: '浄水場である程度とり除けます。',
        crops: '米や野菜にはあまり入りません。',
        fish: '小さな生き物から大きな魚へ食べられるたびに、体の中で濃くなります（生物濃縮）。',
        human: '主に魚や貝を食べることで体に入り、脳や神経に影響します。',
      },
    },
  },
  {
    id: 'cadmium',
    name: 'カドミウム',
    shortName: 'カドミウム',
    englishName: 'Cadmium',
    formula: 'Cd²⁺',
    category: '重金属',
    sourceLabel: '鉱山・精錬排水',
    sourceType: 'mine',
    unit: 'mg/L',
    standardValue: 0.003,
    standardLabel: '水道水質基準 0.003 mg/L',
    standardNote: '環境基準・水道水質基準ともに 0.003 mg/L 以下（玄米基準 0.4 mg/kg）',
    defaultDischarge: 0.045,
    minDischarge: 0.002,
    maxDischarge: 0.25,
    dischargeStep: 0.002,
    color: '#D97706',
    plumeColor: 'rgba(217, 119, 6, 0.34)',
    equation: 'CdS（鉱石）+ 2O₂ → Cd²⁺ + SO₄²⁻',
    mixingType: 'adsorption',
    mixingSummary: '懸濁粒子吸着 → 農業用水から水田土壌・米へ移行',
    mixingDetails:
      '鉱山や精錬所から流出したカドミウムは、水中でイオンまたは微粒子として下流へ運ばれます。農業用水として水田に取り込まれると、土壌が乾く酸化期に溶け出しイネの根から吸収されます。',
    solubility: 52,
    sedimentAffinity: 78,
    groundwaterMobility: 32,
    cropUptake: 92,
    bioaccumulationScore: 54,
    maxBaf: 800,
    persistenceYears: '数十年〜百年以上（土壌中）',
    removalRate: {
      none: 0,
      standard: 0.68,
      advanced: 0.95,
    },
    exposureWeights: {
      drinkingWater: 0.16,
      seafood: 0.18,
      crops: 0.66,
    },
    halfLifeInBody: '約10〜30年（極めて長い）',
    vulnerableGroup: '長期居住者・経産婦・鉄欠乏のある人',
    targetOrgans: [
      {
        organId: 'kidney',
        name: '腎臓',
        severityWeight: 1.0,
        mechanism: 'メタロチオネインと結合して腎皮質に長期間蓄積し、近位尿細管の再吸収機能を損ないます。',
        acuteSymptom: '通常は長期蓄積型のため初期症状に乏しい',
        chronicSymptom: '近位尿細管障害（低分子タンパク尿、糖尿、リン・カルシウム喪失）',
      },
      {
        organId: 'bones',
        name: '骨・関節',
        severityWeight: 0.92,
        mechanism: '腎障害によるビタミンD活性化低下とカルシウム・リンの尿中流出により骨が脆くなります。',
        acuteSymptom: '腰や関節の鈍痛',
        chronicSymptom: '骨軟化症、骨粗鬆症、激しい全身痛・病的骨折',
      },
      {
        organId: 'liver',
        name: '肝臓',
        severityWeight: 0.42,
        mechanism: '吸収後まず肝臓に取り込まれ、結合タンパク質を生成した後に徐々に腎臓へ移行します。',
        acuteSymptom: '肝酵素の軽度上昇（高濃度時）',
        chronicSymptom: '長期貯蔵部位としての負荷',
      },
    ],
    historicalNote:
      '富山県神通川流域のイタイイタイ病の原因物質。客土（汚染土壌の入れ替え）や湛水管理などの農業対策が確立されました。',
    countermeasures: [
      '鉱山排水の中和・沈殿処理と厳格な排出監視',
      '水田の客土（非汚染土への置換）と出穂期前後の湛水管理',
      '低カドミウム吸収性イネ品種の導入と玄米検査',
    ],
    nodeDescriptions: {
      source: '鉱山跡地や精錬・めっき工場の排水からカドミウムが河川へ流入します。',
      mixing: '弱酸性水ではイオン（Cd²⁺）として溶け、中性付近では泥粒子に吸着して流下します。',
      sediment: '川底や用水路の泥に蓄積し、増水時に再び巻き上げられて下流へ運ばれます。',
      groundwater: '土壌粘土に吸着されやすいため、酸性土壌を除き深層地下水への移行は緩やかです。',
      treatment: '凝集沈殿とpH調整である程度除去でき、高度浄水（RO膜等）で大部分を低減します。',
      crops: '農業用水から水田土壌に入り、落水期の酸化条件でイネ（米）や野菜に効率よく吸収されます。',
      fish: '魚類よりも貝類・甲殻類の内臓に蓄積しやすい性質があります。',
      human: '米などの農作物が主経路。体内半減期が10〜30年と長く、腎臓と骨に慢性影響を与えます。',
    },
    simple: {
      sourceShort: '鉱山排水',
      diseaseHint: 'イタイイタイ病の原因',
      flowText: '川の水が田んぼに引かれ、土にたまった成分を稲が吸ってお米から体に入ります。',
      mainRoute: '米や野菜',
      symptomText: '腎臓のはたらきが落ち、骨がもろくなって強い痛みや骨折が起きやすくなります。',
      preventionText: '排水処理と、田んぼの土の入れ替え・お米の安全検査で防ぎます。',
      vulnerableShort: '長く同じ地域で食べ続ける人',
      organSymptoms: {
        kidney: '長い年月をかけてたまり、尿をつくる腎臓のはたらきが弱くなります。',
        bones: 'カルシウムが失われて骨がもろくなり、強い痛みや骨折が起きます（イタイイタイ病）。',
        liver: '体に入ったあと一時的にたまり、少しずつ腎臓へ運ばれます。',
      },
      nodeText: {
        source: '鉱山や工場の排水から川へ流れ出ます。',
        mixing: '川の水に混ざって下流へ運ばれます。',
        sediment: '川底の泥にたまりやすく、大雨のときに再び流れます。',
        groundwater: '土にとどまりやすく、深い地下水には進みにくいです。',
        treatment: '浄水場である程度とり除けます。',
        crops: '田んぼの水から土にたまり、稲（お米）に吸収されやすいのが特徴です。',
        fish: '魚よりも貝類の内臓にたまりやすいです。',
        human: '主にお米などから体に入り、長い時間をかけて腎臓や骨に影響します。',
      },
    },
  },
  {
    id: 'nitrate',
    name: '硝酸性窒素',
    shortName: '硝酸性窒素',
    englishName: 'Nitrate Nitrogen',
    formula: 'NO₃⁻',
    category: '栄養塩・無機イオン',
    sourceLabel: '農地肥料・畜産排水',
    sourceType: 'farm',
    unit: 'mg/L',
    standardValue: 10,
    standardLabel: '水道水質基準 10 mg/L',
    standardNote: '硝酸性窒素及び亜硝酸性窒素の合算で 10 mg/L 以下',
    defaultDischarge: 85,
    minDischarge: 10,
    maxDischarge: 240,
    dischargeStep: 5,
    color: '#059669',
    plumeColor: 'rgba(5, 150, 105, 0.30)',
    equation: 'NH₄⁺ + 2O₂ → NO₃⁻ + H₂O + 2H⁺（硝化）',
    mixingType: 'dissolution',
    mixingSummary: '完全溶解 → 土壌を素通りして地下水へ浸透',
    mixingDetails:
      '化学肥料や家畜排せつ物由来のアンモニアが土壌細菌に酸化され硝酸イオン（NO₃⁻）になります。水に極めて溶けやすく、土壌粒子と電気的に反発するため地下水帯水層へ直接浸透します。',
    solubility: 98,
    sedimentAffinity: 8,
    groundwaterMobility: 96,
    cropUptake: 45,
    bioaccumulationScore: 10,
    maxBaf: 2,
    persistenceYears: '数年〜十数年（滞留地下水）',
    removalRate: {
      none: 0,
      standard: 0.06,
      advanced: 0.86,
    },
    exposureWeights: {
      drinkingWater: 0.78,
      seafood: 0.04,
      crops: 0.18,
    },
    halfLifeInBody: '数時間〜1日（尿中排泄）',
    vulnerableGroup: '生後6か月未満の乳児（調乳用水）',
    targetOrgans: [
      {
        organId: 'blood',
        name: '血液・循環器',
        severityWeight: 1.0,
        mechanism: '乳児の胃腸で亜硝酸（NO₂⁻）に還元され、ヘモグロビンの鉄を酸化して酸素運搬能を奪います。',
        acuteSymptom: 'チアノーゼ（唇・皮膚の青紫色化）、呼吸促迫、倦怠感',
        chronicSymptom: '低酸素状態による発達・循環器への負担（乳児メトヘモグロビン血症）',
      },
      {
        organId: 'gut',
        name: '消化管',
        severityWeight: 0.52,
        mechanism: '口腔・胃内の細菌で亜硝酸に変化し、胃酸が少ない環境では還元反応が進行しやすくなります。',
        acuteSymptom: '胃腸炎併発時の症状悪化',
        chronicSymptom: 'ニトロソ化合物生成の関与が研究されている',
      },
      {
        organId: 'thyroid',
        name: '甲状腺・免疫系',
        severityWeight: 0.35,
        mechanism: '高濃度の硝酸イオンは甲状腺へのヨウ素取り込みを競合的に抑制する場合があります。',
        acuteSymptom: '急性症状はまれ',
        chronicSymptom: 'ヨウ素不足環境での甲状腺機能への影響懸念',
      },
    ],
    historicalNote:
      '「ブルーベビー症候群」として知られ、未検査の井戸水で粉ミルクを溶かした乳児の発症例から厳格な基準値（10 mg/L）が設定されました。',
    countermeasures: [
      '農地での適正施肥（緩効性肥料の活用）と家畜排せつ物の適正管理',
      '飲用井戸水の定期的な水質検査（煮沸では濃縮されるため逆効果）',
      'イオン交換樹脂・逆浸透（RO）膜・生物脱窒による高度処理',
    ],
    nodeDescriptions: {
      source: '農地の余剰肥料や畜産排水、未処理の生活排水から窒素成分が流出します。',
      mixing: '極めて水溶性が高く、河川水と瞬時に均一混合します。富栄養化（アオコ等）も招きます。',
      sediment: 'マイナス電荷の硝酸イオンは泥に吸着されにくく、沈降はわずかです。',
      groundwater: '最大の懸念経路。雨水とともに土壌をすり抜け、浅井戸・深井戸の地下水を汚染します。',
      treatment: '通常の浄水処理や家庭での煮沸では除去できません。RO膜やイオン交換が必要です。',
      crops: 'ホウレンソウなどの葉物野菜は生育条件により硝酸塩を蓄積することがあります。',
      fish: '生物濃縮はほぼ起きませんが、水域の富栄養化・貧酸素化で生態系に影響します。',
      human: '汚染された井戸水・水道水の飲用が主経路。特に乳児の血液酸素運搬を阻害します。',
    },
    simple: {
      sourceShort: '農地の肥料',
      diseaseHint: '乳児の酸欠（ブルーベビー）',
      flowText: '水にとても溶けやすく、土をすり抜けて地下水（井戸水）に入り、飲み水から体に入ります。',
      mainRoute: '飲み水',
      symptomText: '赤ちゃんが飲むと血液が酸素を運べなくなり、くちびるや顔色が青紫色になります。',
      preventionText: '肥料の使いすぎを防ぎ、井戸水は定期的に検査します（わかしても減りません）。',
      vulnerableShort: '生後6か月未満の赤ちゃん',
      organSymptoms: {
        blood: '赤ちゃんの体内で酸素を運ぶはたらきがさまたげられ、酸欠になります。',
        gut: 'おなかの中で別の物質に変わり、血液への影響を引き起こします。',
        thyroid: '量が多いと、のどにある甲状腺のはたらきに影響することがあります。',
      },
      nodeText: {
        source: '畑の肥料や家畜のふん尿、生活排水から流れ出ます。',
        mixing: '水にすぐ溶け、川の水に均一に広がります。',
        sediment: '川底の泥にはほとんどたまりません。',
        groundwater: '土をすり抜けて地下水に入りやすく、井戸水が汚染される原因になります。',
        treatment: 'ふつうの浄水場やわかす方法ではほとんど取り除けません。高度処理が必要です。',
        crops: '葉物野菜などに少しふくまれることがあります。',
        fish: '魚の体内で濃くなることはほとんどありません。',
        human: '主に井戸水などの飲み水から体に入り、特に赤ちゃんの血液に影響します。',
      },
    },
  },
  {
    id: 'pfas',
    name: 'PFAS (PFOS/PFOA)',
    shortName: 'PFAS',
    englishName: 'PFOS / PFOA',
    formula: 'C₈F₁₇SO₃⁻',
    category: '有機フッ素化合物',
    sourceLabel: '泡消火薬剤・工業排水',
    sourceType: 'factory',
    unit: 'ng/L',
    standardValue: 50,
    standardLabel: '暫定目標値 50 ng/L',
    standardNote: 'PFOS及びPFOAの合算値として 50 ng/L 以下（令和2年設定）',
    defaultDischarge: 650,
    minDischarge: 20,
    maxDischarge: 2500,
    dischargeStep: 20,
    color: '#0D9488',
    plumeColor: 'rgba(13, 148, 136, 0.34)',
    equation: 'R–CF₂–CF₂–SO₃⁻（C–F結合: 極めて難分解）',
    mixingType: 'persistent',
    mixingSummary: '難分解のまま広域拡散 → 地下水・通常浄水を通過',
    mixingDetails:
      '炭素とフッ素の強固な結合により自然界の微生物や光でほとんど分解されません。親水基と疎水基を併せ持ち、河川や地下水を長距離移動し、通常の浄水処理でもすり抜けます。',
    solubility: 78,
    sedimentAffinity: 44,
    groundwaterMobility: 82,
    cropUptake: 38,
    bioaccumulationScore: 76,
    maxBaf: 3500,
    persistenceYears: '数十年〜百年以上（永遠の化学物質）',
    removalRate: {
      none: 0,
      standard: 0.12,
      advanced: 0.89,
    },
    exposureWeights: {
      drinkingWater: 0.62,
      seafood: 0.26,
      crops: 0.12,
    },
    halfLifeInBody: '約3〜5年（血中タンパク質と結合）',
    vulnerableGroup: '妊婦・胎児・乳幼児・長期飲用者',
    targetOrgans: [
      {
        organId: 'liver',
        name: '肝臓',
        severityWeight: 0.95,
        mechanism: '脂質代謝に関わる核内受容体（PPARα等）に作用し、肝臓に蓄積して代謝バランスを変化させます。',
        acuteSymptom: '環境濃度レベルでの急性症状はほぼなし',
        chronicSymptom: '血清コレステロール値上昇、肝酵素（ALT）の軽度上昇',
      },
      {
        organId: 'thyroid',
        name: '甲状腺・免疫系',
        severityWeight: 0.88,
        mechanism: '免疫細胞の応答低下や甲状腺ホルモン輸送タンパクとの競合が疫学研究で示唆されています。',
        acuteSymptom: '急性症状なし',
        chronicSymptom: '小児のワクチン抗体価低下、甲状腺機能変動',
      },
      {
        organId: 'kidney',
        name: '腎臓',
        severityWeight: 0.72,
        mechanism: '尿細管で再吸収されやすいため体外排泄が極めて遅く、腎臓組織への長期曝露が続きます。',
        acuteSymptom: '急性症状なし',
        chronicSymptom: '高濃度長期曝露群での腎機能低下・腎臓がんリスク増加の懸念',
      },
      {
        organId: 'blood',
        name: '血液・循環器',
        severityWeight: 0.65,
        mechanism: '脂肪ではなく血漿アルブミンなどのタンパク質に強く結合して全身を循環します。',
        acuteSymptom: '急性症状なし',
        chronicSymptom: '血中濃度の長期滞留、妊娠高血圧・出生体重低下との関連指摘',
      },
    ],
    historicalNote:
      '撥水加工や泡消火薬剤として広く使われましたが、現在はストックホルム条約等で製造・使用が規制され、世界各地で水源の活性炭対策が進んでいます。',
    countermeasures: [
      '粒状活性炭（GAC）・イオン交換樹脂・RO膜による高度浄水処理',
      '汚染源周辺の水源切り替えと定期モニタリング',
      'PFASフリー泡消火薬剤への代替と土壌浄化',
    ],
    nodeDescriptions: {
      source: '泡消火薬剤の使用地点やフッ素樹脂関連工場から河川・土壌へ流出します。',
      mixing: '分解されずに水と混ざり、界面活性の性質を持ちながら下流へ広く拡散します。',
      sediment: '長鎖PFASの一部は川底や有機物に吸着し、長期的な二次汚染源となります。',
      groundwater: '土壌浸透性が高く、一度帯水層に入ると広範囲かつ長期間にわたり残留します。',
      treatment: '通常の凝集沈殿・塩素消毒ではほぼ除去できません。活性炭処理で大幅に低減できます。',
      crops: '汚染された灌漑水を用いると、野菜や穀物へも微量ながら移行します。',
      fish: '魚類の血液・肝臓のタンパク質に結合し、数千倍規模で生体蓄積します。',
      human: '飲水と魚介類が主経路。排泄が遅く、数年かけて血中・肝臓・腎臓・免疫系へ影響します。',
    },
    simple: {
      sourceShort: '泡消火剤・工場',
      diseaseHint: '分解されにくい化学物質',
      flowText: '自然の中でほとんど分解されず、川や地下水に広がって飲み水や魚から体に入ります。',
      mainRoute: '飲み水・魚',
      symptomText: '長い間とどまると、コレステロールの上昇や免疫の低下、腎臓への負担が心配されます。',
      preventionText: '製造・使用の規制と、活性炭などを使った高度浄水処理で減らせます。',
      vulnerableShort: '妊婦・赤ちゃん・長く飲む人',
      organSymptoms: {
        liver: 'コレステロール値が上がりやすくなるなど、肝臓のはたらきに影響します。',
        thyroid: '子どもの免疫（ワクチンの効きやすさ）や甲状腺のはたらきへの影響が心配されます。',
        kidney: '外に出にくいため、長い間腎臓に負担がかかります。',
        blood: '血液の中で数年ほどとどまり続けます。',
      },
      nodeText: {
        source: '泡消火剤や工場の排水から川や土へ流れ出ます。',
        mixing: '自然にはほとんど分解されず、水に混ざって遠くまで広がります。',
        sediment: '一部は川底の泥に長くとどまります。',
        groundwater: '土にしみこみやすく、地下水に長く残ります。',
        treatment: 'ふつうの浄水場では取り除きにくく、活性炭などの高度処理が有効です。',
        crops: '汚染された水で育てた野菜にも少し移ることがあります。',
        fish: '魚の体内に少しずつたまります。',
        human: '主に飲み水や魚から体に入り、外に出にくく数年とどまります。',
      },
    },
  },
  {
    id: 'lead',
    name: '鉛',
    shortName: '鉛',
    englishName: 'Lead',
    formula: 'Pb²⁺',
    category: '重金属',
    sourceLabel: '老朽給水管・工業排水',
    sourceType: 'pipe',
    unit: 'mg/L',
    standardValue: 0.01,
    standardLabel: '水道水質基準 0.01 mg/L',
    standardNote: '環境基準・水道水質基準ともに 0.01 mg/L 以下',
    defaultDischarge: 0.14,
    minDischarge: 0.005,
    maxDischarge: 0.8,
    dischargeStep: 0.005,
    color: '#475569',
    plumeColor: 'rgba(71, 85, 105, 0.36)',
    equation: 'Pb(s) + 2H⁺ + ½O₂ → Pb²⁺ + H₂O（低pHで溶出促進）',
    mixingType: 'leaching',
    mixingSummary: '弱酸性・滞留水でイオン溶出 → 飲水経路で体内へ',
    mixingDetails:
      '工業排水のほか、老朽化した鉛製給水管の内壁から水が長時間滞留した際や弱酸性（低pH）条件下で鉛イオン（Pb²⁺）が溶け出します。河川では一部が底質へ沈降します。',
    solubility: 48,
    sedimentAffinity: 76,
    groundwaterMobility: 28,
    cropUptake: 30,
    bioaccumulationScore: 42,
    maxBaf: 300,
    persistenceYears: '数十年（底質・土壌）',
    removalRate: {
      none: 0,
      standard: 0.72,
      advanced: 0.96,
    },
    exposureWeights: {
      drinkingWater: 0.72,
      seafood: 0.12,
      crops: 0.16,
    },
    halfLifeInBody: '血中 約30日 / 骨中 約10〜20年',
    vulnerableGroup: '乳幼児・小児（消化管吸収率が成人の約4〜5倍）',
    targetOrgans: [
      {
        organId: 'blood',
        name: '血液・循環器',
        severityWeight: 0.95,
        mechanism: 'ヘモグロビンのヘム合成酵素を阻害し、赤血球の産生と寿命を低下させます。',
        acuteSymptom: '顔色不良、だるさ、頭痛',
        chronicSymptom: '鉛貧血、血圧上昇',
      },
      {
        organId: 'brain',
        name: '脳・中枢神経',
        severityWeight: 0.98,
        mechanism: 'カルシウムイオンの働きを模倣してシナプス伝達を妨げ、発達期の神経回路形成に影響します。',
        acuteSymptom: '集中力低下、イライラ、手首の下垂（高濃度）',
        chronicSymptom: '小児の認知・学習発達への影響、末梢神経障害',
      },
      {
        organId: 'bones',
        name: '骨・関節',
        severityWeight: 0.70,
        mechanism: '体内に取り込まれた鉛の約90%はカルシウムと置き換わって骨に長期貯蔵されます。',
        acuteSymptom: '自覚症状なし',
        chronicSymptom: '妊娠期や加齢時の骨吸収に伴い血中へ再放出される',
      },
      {
        organId: 'kidney',
        name: '腎臓',
        severityWeight: 0.58,
        mechanism: '長期曝露により尿細管や間質が障害され、尿酸排泄能が低下します。',
        acuteSymptom: '軽度の尿細管変化',
        chronicSymptom: '慢性腎臓病リスク、痛風傾向',
      },
    ],
    historicalNote:
      '水道インフラの更新とpH調整（腐食防止）が不可欠です。朝一番の滞留水は飲用以外に使う「捨て水」も有効な日常対策です。',
    countermeasures: [
      '老朽鉛製給水管のステンレス管・ポリエチレン管への布設替え',
      '浄水場でのpH・アルカリ度調整による管内腐食抑制',
      '活性炭・イオン交換浄水器の利用と朝一番の捨て水',
    ],
    nodeDescriptions: {
      source: '工場排水やバッテリー廃液、さらに配水段階の老朽鉛管から溶出します。',
      mixing: '低pHの軟水ほどイオンとして溶け出しやすく、硬水やアルカリ側では炭酸塩皮膜を作ります。',
      sediment: '河川に入った鉛の多くは懸濁物と結びついて川底に沈積します。',
      groundwater: '土壌表層に吸着されやすく、中性土壌では深層への移動は限定的です。',
      treatment: '原水の鉛は浄水処理でよく除去できますが、浄水後の老朽管での再溶出に注意が必要です。',
      crops: '根菜や葉物の表面付着・根からの吸収が微量に生じます。',
      fish: '魚類のエラや骨に蓄積しますが、メチル水銀ほどの極端な食物連鎖濃縮は起きません。',
      human: '飲水が主経路。小児は吸収率が約40〜50%と高く、神経発達と造血系への影響が懸念されます。',
    },
    simple: {
      sourceShort: '古い水道管・工場',
      diseaseHint: '貧血・子どもの発達への影響',
      flowText: '工場排水や古い鉛製の水道管から水に溶け出し、主に飲み水から体に入ります。',
      mainRoute: '飲み水',
      symptomText: '貧血やだるさのほか、子どもは脳や神経の発達に影響が出やすくなります。',
      preventionText: '古い水道管の交換や、朝一番の水を少し流してから使う対策が有効です。',
      vulnerableShort: '乳幼児・子ども',
      organSymptoms: {
        blood: '赤血球がつくられにくくなり、貧血やだるさの原因になります。',
        brain: '成長期の子どもでは、学習や神経の発達に影響することがあります。',
        bones: '体に入った鉛の多くは骨に長くたまります。',
        kidney: '長く取り続けると腎臓のはたらきが低下することがあります。',
      },
      nodeText: {
        source: '工場の排水や、古い鉛の水道管から水に溶け出します。',
        mixing: '水が長くたまった状態などで少しずつ溶け出します。',
        sediment: '川では泥にくっついて川底にしずみます。',
        groundwater: '土の表面にとどまりやすく、深い地下水にはあまり進みません。',
        treatment: '浄水場でよく取り除けますが、その後の古い水道管に注意が必要です。',
        crops: '野菜などに少しつくことがあります。',
        fish: '魚の体内に極端に濃くなることはありません。',
        human: '主に飲み水から体に入り、子どもは大人より吸収しやすいので注意が必要です。',
      },
    },
  },
  {
    id: 'arsenic',
    name: 'ヒ素',
    shortName: 'ヒ素',
    englishName: 'Arsenic',
    formula: 'As(III) / As(V)',
    category: '半金属（有毒元素）',
    sourceLabel: '工場排水・地質由来',
    sourceType: 'mine',
    unit: 'mg/L',
    standardValue: 0.01,
    standardLabel: '水道水質基準 0.01 mg/L',
    standardNote: '環境基準・水道水質基準ともに 0.01 mg/L 以下',
    defaultDischarge: 0.16,
    minDischarge: 0.005,
    maxDischarge: 0.8,
    dischargeStep: 0.005,
    color: '#DC2626',
    plumeColor: 'rgba(220, 38, 38, 0.32)',
    equation: 'H₃AsO₄（5価）+ 2H⁺ + 2e⁻ ⇌ H₃AsO₃（3価・高毒性）+ H₂O',
    mixingType: 'redox',
    mixingSummary: '嫌気性地下水で3価へ還元・溶出 → 井戸水飲用で曝露',
    mixingDetails:
      '鉱山・半導体関連排水のほか、自然の地層からも溶出します。酸素の乏しい地下水（還元状態）では、より溶けやすく毒性の強い3価ヒ素（亜ヒ酸）に変化して拡散します。',
    solubility: 74,
    sedimentAffinity: 56,
    groundwaterMobility: 78,
    cropUptake: 62,
    bioaccumulationScore: 34,
    maxBaf: 120,
    persistenceYears: '半永久的（元素のため不分解）',
    removalRate: {
      none: 0,
      standard: 0.48,
      advanced: 0.93,
    },
    exposureWeights: {
      drinkingWater: 0.64,
      seafood: 0.10,
      crops: 0.26,
    },
    halfLifeInBody: '約2〜4日（メチル化され尿中排泄）',
    vulnerableGroup: '未処理井戸水の長期飲用者・栄養状態の低い層',
    targetOrgans: [
      {
        organId: 'skin',
        name: '皮膚・粘膜',
        severityWeight: 1.0,
        mechanism: '皮膚のケラチンタンパク質（SH基）に親和性が高く、慢性曝露の典型的な初期徴候が現れます。',
        acuteSymptom: '発赤・浮腫（高濃度曝露時）',
        chronicSymptom: '色素沈着・白斑、手のひらや足裏の角化症、皮膚がんリスク',
      },
      {
        organId: 'brain',
        name: '脳・中枢神経',
        severityWeight: 0.72,
        mechanism: '細胞のエネルギー代謝（ATP産生酵素）を阻害し、主に末梢神経軸索を障害します。',
        acuteSymptom: '頭痛、脱力感、めまい',
        chronicSymptom: '手足のしびれ・感覚低下（末梢神経障害）',
      },
      {
        organId: 'liver',
        name: '肝臓',
        severityWeight: 0.68,
        mechanism: '無機ヒ素を解毒（メチル化）する主要臓器であり、過剰負荷で酸化ストレスが生じます。',
        acuteSymptom: '肝機能値上昇',
        chronicSymptom: '肝線維化・肝障害リスク',
      },
      {
        organId: 'gut',
        name: '消化管',
        severityWeight: 0.62,
        mechanism: '無機ヒ素は消化管から速やかに吸収され、高濃度では粘膜血管を強く障害します。',
        acuteSymptom: '激しい吐き気、嘔吐、下痢、腹痛',
        chronicSymptom: '慢性的な消化器不調',
      },
    ],
    historicalNote:
      '世界的にはバングラデシュ等の地下水汚染が深刻な公衆衛生課題であり、日本でも鉱山周辺や温泉・地質由来地下水の監視が継続されています。',
    countermeasures: [
      '酸化処理（3価→5価）後の鉄塩凝集沈殿・吸着材処理',
      'RO膜処理および安全な上水道・代替水源への切り替え',
      '水田の中干しによる無機ヒ素吸収の抑制',
    ],
    nodeDescriptions: {
      source: '鉱山・工業排水のほか、ヒ素を含む地層から自然溶出することもあります。',
      mixing: '酸素の多い河川では5価ヒ素として存在し、鉄酸化物粒子に一部吸着されます。',
      sediment: '嫌気状態になると鉄鉱物が溶け、吸着されていたヒ素が3価として再溶出します。',
      groundwater: '酸素の少ない帯水層では毒性の高い3価（亜ヒ酸）として高濃度に溶け込みます。',
      treatment: '3価は通常浄水で除去しにくいため、塩素等で5価に酸化してから凝集・吸着処理します。',
      crops: '湛水状態の水田ではイネがケイ酸と似た経路で無機ヒ素を吸収しやすくなります。',
      fish: '海産生物のヒ素の多くは毒性の低い有機ヒ素（アルセノベタイン）として存在します。',
      human: '未処理の地下水飲用と一部穀物が主経路。皮膚病変・末梢神経・肝臓へ影響します。',
    },
    simple: {
      sourceShort: '工場・自然の地層',
      diseaseHint: '皮膚や神経の障害',
      flowText: '工場排水や自然の地層から地下水に溶け出し、井戸水などを飲むことで体に入ります。',
      mainRoute: '飲み水（井戸水）',
      symptomText: '皮膚の色が変わったりかたくなったりするほか、手足のしびれや胃腸の不調が起きます。',
      preventionText: '井戸水の水質検査と、安全な水道水や高度浄水への切り替えが大切です。',
      vulnerableShort: '未検査の井戸水を長く飲む人',
      organSymptoms: {
        skin: '皮膚の色が濃くなったり、手のひら・足裏がかたくなったりします。',
        brain: '手足のしびれや感覚のにぶさなど、神経の症状が出ます。',
        liver: '体内で分解する肝臓に負担がかかります。',
        gut: '高濃度で飲むと、強い吐き気や腹痛・下痢が起きます。',
      },
      nodeText: {
        source: '鉱山・工場の排水や、自然の地層から溶け出します。',
        mixing: '水に溶けて広がり、一部は泥にくっつきます。',
        sediment: '酸素が少ないと泥から再び水へ溶け出すことがあります。',
        groundwater: '地下水に溶け込みやすく、世界でも井戸水の汚染が問題になっています。',
        treatment: '特別な処理（高度浄水）をすると大部分を取り除けます。',
        crops: '田んぼの水からお米に少し取り込まれることがあります。',
        fish: '海の生き物のヒ素は、毒性の低い形が多いです。',
        human: '主に未処理の井戸水から体に入り、皮膚や神経に影響します。',
      },
    },
  },
];

export const TREATMENT_OPTIONS: {
  id: TreatmentLevel;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'none',
    label: '未処理（井戸・直接）',
    shortLabel: '未処理',
    description: '浄水場を通さず井戸水や河川水を直接利用する状態。',
  },
  {
    id: 'standard',
    label: '通常浄水（凝集・ろ過）',
    shortLabel: '通常浄水',
    description: '凝集沈殿・砂ろ過・塩素消毒。懸濁態は除去しやすいが溶解性物質は残りやすい。',
  },
  {
    id: 'advanced',
    label: '高度浄水（活性炭・RO）',
    shortLabel: '高度浄水',
    description: 'オゾン・粒状活性炭・逆浸透（RO）膜を併用し、PFASや硝酸イオンも大幅低減。',
  },
];
