export interface PricePoint {
  date: string;
  price: number;
}

export interface PriceForecastResult {
  materialName: string;
  currentPrice: number;
  projected30DayPrice: number;
  projected90DayPrice: number;
  trendDirection: 'UP' | 'DOWN' | 'STABLE';
  volatilityPercent: number;
  recommendation: string;
}

export function forecastMaterialPrice(materialName: string, history: PricePoint[]): PriceForecastResult {
  if (history.length === 0) {
    return {
      materialName,
      currentPrice: 0,
      projected30DayPrice: 0,
      projected90DayPrice: 0,
      trendDirection: 'STABLE',
      volatilityPercent: 0,
      recommendation: 'Insufficient historical observations for statistical trend projection.',
    };
  }

  const prices = history.map((h) => h.price);
  const n = prices.length;
  const currentPrice = prices[n - 1];

  if (n === 1) {
    return {
      materialName,
      currentPrice,
      projected30DayPrice: currentPrice,
      projected90DayPrice: currentPrice,
      trendDirection: 'STABLE',
      volatilityPercent: 0,
      recommendation: 'Single point observation; add supplier quotes to establish price trend.',
    };
  }

  // Ordinary least squares linear slope across observation steps
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += prices[i];
    sumXY += i * prices[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const mean = sumY / n;
  const variance = prices.reduce((acc, p) => acc + (p - mean) ** 2, 0) / n;
  const stdDev = Math.sqrt(variance);
  const volatilityPercent = mean > 0 ? Math.round((stdDev / mean) * 1000) / 10 : 0;

  // Assuming each step is ~2 weeks
  const projected30DayPrice = Math.max(1, Math.round((currentPrice + slope * 2) * 100) / 100);
  const projected90DayPrice = Math.max(1, Math.round((currentPrice + slope * 6) * 100) / 100);
  const pctMove = currentPrice > 0 ? ((projected30DayPrice - currentPrice) / currentPrice) * 100 : 0;

  let trendDirection: 'UP' | 'DOWN' | 'STABLE' = 'STABLE';
  if (pctMove > 1.2) trendDirection = 'UP';
  else if (pctMove < -1.2) trendDirection = 'DOWN';

  const recommendation =
    trendDirection === 'UP'
      ? `Upward drift (+${pctMove.toFixed(1)}% projected over 30d). Consider locking supplier rate agreements for upcoming phase quantities.`
      : trendDirection === 'DOWN'
        ? `Softening trend (${pctMove.toFixed(1)}% projected over 30d). Stage deliveries just-in-time rather than over-stocking.`
        : `Price band stable (±${volatilityPercent}% volatility). Procure per planned milestone schedule.`;

  return {
    materialName,
    currentPrice,
    projected30DayPrice,
    projected90DayPrice,
    trendDirection,
    volatilityPercent,
    recommendation,
  };
}

export interface ProjectRiskInput {
  budgetInr: number;
  spentInr: number;
  progressPercent: number;
  overdueTasks: number;
  totalTasks: number;
  openDefectsHighSeverity: number;
}

export interface ProjectRiskAssessment {
  riskScore: number; // 0-100
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  costPerformanceIndex: number;
  scheduleRiskFlags: string[];
  recommendedActions: string[];
}

export function assessProjectRisk(input: ProjectRiskInput): ProjectRiskAssessment {
  const budgetRatio = input.budgetInr > 0 ? input.spentInr / input.budgetInr : 0;
  const progressRatio = Math.max(0.01, input.progressPercent / 100);
  const cpi = budgetRatio > 0 ? Math.round((progressRatio / budgetRatio) * 100) / 100 : 1.0;

  const flags: string[] = [];
  const actions: string[] = [];
  let score = 15;

  if (cpi < 0.85) {
    score += 30;
    flags.push(`Cost overrun signal: CPI=${cpi} (${Math.round(budgetRatio * 100)}% budget spent at ${input.progressPercent}% completion).`);
    actions.push('Audit material wastage & renegotiate bulk cement/steel supplier rates.');
  } else if (cpi < 0.95) {
    score += 15;
    flags.push(`Tight budget margin: CPI=${cpi}.`);
  }

  const overdueRatio = input.totalTasks > 0 ? input.overdueTasks / input.totalTasks : 0;
  if (overdueRatio > 0.25) {
    score += 25;
    flags.push(`${input.overdueTasks} of ${input.totalTasks} tasks are past due date.`);
    actions.push('Reallocate crew capacity to critical-path structural & MEP milestones.');
  } else if (input.overdueTasks > 0) {
    score += 10;
    flags.push(`${input.overdueTasks} task(s) overdue.`);
  }

  if (input.openDefectsHighSeverity > 0) {
    score += Math.min(30, input.openDefectsHighSeverity * 12);
    flags.push(`${input.openDefectsHighSeverity} high-severity site inspection finding(s) pending engineer review.`);
    actions.push('Schedule on-site structural engineer inspection before next concrete pour or concealment.');
  }

  if (flags.length === 0) {
    flags.push('Budget burn and milestone velocity are within nominal tolerance.');
    actions.push('Maintain weekly progress logs and material price monitoring.');
  }

  const riskScore = Math.min(100, Math.max(0, score));
  const riskLevel =
    riskScore >= 75 ? 'CRITICAL' : riskScore >= 50 ? 'HIGH' : riskScore >= 30 ? 'MODERATE' : 'LOW';

  return {
    riskScore,
    riskLevel,
    costPerformanceIndex: cpi,
    scheduleRiskFlags: flags,
    recommendedActions: actions,
  };
}

export function estimateMaterialWaste(params: {
  cementBags: number;
  steelKg: number;
  bricksCount: number;
  tilesSqm: number;
}) {
  return {
    cementWasteBags: Math.ceil(params.cementBags * 0.03),
    steelOffcutKg: Math.round(params.steelKg * 0.035),
    brickBreakageCount: Math.ceil(params.bricksCount * 0.05),
    tileCutWasteSqm: Math.round(params.tilesSqm * 0.08 * 100) / 100,
    mitigationTips: [
      'Use automated Bar Bending Schedule (BBS) nesting to keep TMT offcuts under 2.5%.',
      'Store cement on raised wooden pallets 150mm above damp slab under waterproof tarpaulin.',
      'Stack AAC blocks/clay bricks on level pallets near hoist zones to cut handling breakage.',
    ],
  };
}

export function recommendMaterials(application: 'FOUNDATION' | 'SLAB' | 'MASONRY' | 'EXTERIOR_FINISH', climate: 'COASTAL_HUMID' | 'TROPICAL_RAIN' | 'DRY_INLAND') {
  const recommendations: Record<string, { primary: string; alternative: string; rationale: string }> = {
    FOUNDATION: {
      primary: climate === 'COASTAL_HUMID' ? 'PPC or PSC Cement + Fe-500D Corrosion-Resistant TMT + M25 Design Mix' : 'OPC 53 / PPC + Fe-500D TMT + M25 Design Mix',
      alternative: 'Sulphate-Resistant Cement if soil sulphate > 0.2%',
      rationale: 'Lower permeability and chloride resistance protect substructure reinforcement in groundwater/coastal exposure.',
    },
    SLAB: {
      primary: 'OPC 53 / PPC + M-Sand (Zone II) + 20mm Angular Aggregate + Waterproofing Admixture',
      alternative: 'Ready-Mix Concrete (RMC M25) with pumpable slump 100mm',
      rationale: 'Ensures uniform water-cement control and minimizes shrinkage cracking over large slab spans.',
    },
    MASONRY: {
      primary: 'AAC Blocks (400×200×200mm) + Polymer Thin-Bed Mortar',
      alternative: 'Solid Concrete Blocks with 1:6 Cement-M-Sand Mortar',
      rationale: 'AAC reduces structural dead load by ~45% vs clay bricks and lowers thermal cooling load.',
    },
    EXTERIOR_FINISH: {
      primary: climate === 'TROPICAL_RAIN' ? 'Elastomeric Acrylic Exterior Emulsion + Waterproof Putty' : 'Weather-Shield Silicon-Modified Acrylic Coating',
      alternative: 'Textured Mineral Exterior Render',
      rationale: 'Bridges hairline thermal/shrinkage cracks and resists monsoon algal growth.',
    },
  };
  return recommendations[application];
}
