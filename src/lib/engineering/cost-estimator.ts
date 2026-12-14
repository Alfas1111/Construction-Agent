export type BuildingType =
  | 'RESIDENTIAL_VILLA'
  | 'APARTMENT_MIDRISE'
  | 'COMMERCIAL_OFFICE'
  | 'WAREHOUSE_INDUSTRIAL';

export type ConstructionQuality = 'BASIC' | 'STANDARD' | 'PREMIUM' | 'LUXURY';

export interface CostEstimatorInput {
  buildingType: BuildingType;
  location: string;
  builtUpAreaSqft: number;
  floors: number;
  quality: ConstructionQuality;
  projectDurationMonths?: number;
  cementPreference?: 'OPC_53' | 'OPC_43' | 'PPC';
  sandPreference?: 'M_SAND' | 'RIVER_SAND';
  // Live price overrides
  overrides?: {
    cementPerBag?: number;
    steelPerKg?: number;
    sandPerCft?: number;
    aggregatePerCft?: number;
    brickPerUnit?: number;
    labourPerSqft?: number;
  };
}

export interface CostCategoryLine {
  key: string;
  label: string;
  category: 'MATERIAL' | 'LABOUR' | 'MEP_FINISH' | 'OVERHEAD';
  quantityLabel: string;
  amountInr: number;
  percentage: number;
}

export interface CostEstimateResult {
  input: CostEstimatorInput;
  locationIndexMultiplier: number;
  estimatedDurationMonths: number;
  totalEstimatedBudgetInr: number;
  costPerSqftInr: number;
  materialQuantities: {
    cementBags: number;
    steelKg: number;
    steelTonnes: number;
    sandCft: number;
    aggregateCft: number;
    bricksOrBlocks: number;
  };
  breakdown: CostCategoryLine[];
  totalsByGroup: {
    structuralMaterialsInr: number;
    labourInr: number;
    mepAndFinishingInr: number;
    transportAndContingencyInr: number;
  };
  optimizationSuggestions: Array<{
    title: string;
    potentialSavingsInr: number;
    tradeoff: string;
  }>;
  ratesUsed: {
    cementPerBag: number;
    steelPerKg: number;
    sandPerCft: number;
    aggregatePerCft: number;
    brickPerUnit: number;
    labourPerSqft: number;
  };
}

const LOCATION_COST_INDEX: Record<string, number> = {
  Kochi: 1.04,
  Thiruvananthapuram: 1.01,
  Kozhikode: 1.02,
  Thrissur: 1.0,
  Kannur: 0.99,
  Bengaluru: 1.12,
  Mumbai: 1.24,
  Chennai: 1.06,
  Delhi: 1.1,
};

const BASE_RATE_PER_SQFT: Record<ConstructionQuality, number> = {
  BASIC: 1750,
  STANDARD: 2250,
  PREMIUM: 2950,
  LUXURY: 3900,
};

const BUILDING_MULTIPLIER: Record<BuildingType, number> = {
  RESIDENTIAL_VILLA: 1.0,
  APARTMENT_MIDRISE: 1.08,
  COMMERCIAL_OFFICE: 1.16,
  WAREHOUSE_INDUSTRIAL: 0.84,
};

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function estimateConstructionCost(input: CostEstimatorInput): CostEstimateResult {
  if (!Number.isFinite(input.builtUpAreaSqft) || input.builtUpAreaSqft < 100) {
    throw new Error('Built-up area must be at least 100 sq.ft.');
  }
  if (!Number.isFinite(input.floors) || input.floors < 1 || input.floors > 60) {
    throw new Error('Number of floors must be between 1 and 60.');
  }

  const area = input.builtUpAreaSqft;
  const locMultiplier = LOCATION_COST_INDEX[input.location] ?? 1.0;
  const bldgMultiplier = BUILDING_MULTIPLIER[input.buildingType];
  const floorHeightFactor = 1 + Math.max(0, input.floors - 2) * 0.025; // extra foundation/lift/pumping for multi-storey
  const qualityScale = BASE_RATE_PER_SQFT[input.quality] / BASE_RATE_PER_SQFT.STANDARD;

  // Parametric thumb-rules calibrated to Indian residential/commercial BOQ norms per sq.ft
  const cementBags = Math.ceil(area * (input.buildingType === 'WAREHOUSE_INDUSTRIAL' ? 0.34 : 0.42) * (1 + (input.floors - 1) * 0.02));
  const steelKg = Math.ceil(
    area *
      (input.buildingType === 'COMMERCIAL_OFFICE'
        ? 4.6
        : input.buildingType === 'APARTMENT_MIDRISE'
          ? 4.3
          : 3.8) *
      (1 + Math.max(0, input.floors - 1) * 0.04)
  );
  const sandCft = Math.ceil(area * 1.85);
  const aggregateCft = Math.ceil(area * 1.38);
  const bricksOrBlocks = Math.ceil(area * (input.buildingType === 'WAREHOUSE_INDUSTRIAL' ? 5.5 : 8.5));

  const ratesUsed = {
    cementPerBag: input.overrides?.cementPerBag ?? (input.cementPreference === 'PPC' ? 395 : 420),
    steelPerKg: input.overrides?.steelPerKg ?? 72,
    sandPerCft: input.overrides?.sandPerCft ?? (input.sandPreference === 'RIVER_SAND' ? 84 : 58),
    aggregatePerCft: input.overrides?.aggregatePerCft ?? 48,
    brickPerUnit: input.overrides?.brickPerUnit ?? 10.5,
    labourPerSqft:
      input.overrides?.labourPerSqft ?? Math.round(470 * locMultiplier * qualityScale * bldgMultiplier),
  };

  const cementCost = cementBags * ratesUsed.cementPerBag;
  const steelCost = steelKg * ratesUsed.steelPerKg;
  const sandCost = sandCft * ratesUsed.sandPerCft;
  const aggregateCost = aggregateCft * ratesUsed.aggregatePerCft;
  const masonryCost = bricksOrBlocks * ratesUsed.brickPerUnit;

  const labourCost = Math.round(area * ratesUsed.labourPerSqft * floorHeightFactor);
  const electricalCost = Math.round(area * 165 * qualityScale * locMultiplier * bldgMultiplier);
  const plumbingCost = Math.round(area * 185 * qualityScale * locMultiplier * bldgMultiplier);
  const flooringCost = Math.round(area * 245 * qualityScale * locMultiplier);
  const paintingCost = Math.round(area * 135 * qualityScale * locMultiplier);

  const directSubtotal =
    cementCost +
    steelCost +
    sandCost +
    aggregateCost +
    masonryCost +
    labourCost +
    electricalCost +
    plumbingCost +
    flooringCost +
    paintingCost;

  const transportCost = Math.round(directSubtotal * 0.045);
  const contingencyCost = Math.round(directSubtotal * 0.06);

  const totalBudget = directSubtotal + transportCost + contingencyCost;
  const estimatedDurationMonths =
    input.projectDurationMonths && input.projectDurationMonths > 0
      ? input.projectDurationMonths
      : Math.max(5, Math.round(5 + area / 1200 + input.floors * 1.5));

  const rawLines: Array<Omit<CostCategoryLine, 'percentage'>> = [
    { key: 'cement', label: 'Cement', category: 'MATERIAL', quantityLabel: `${cementBags.toLocaleString()} bags`, amountInr: cementCost },
    { key: 'steel', label: 'TMT Steel', category: 'MATERIAL', quantityLabel: `${(steelKg / 1000).toFixed(2)} tonnes`, amountInr: steelCost },
    { key: 'sand', label: input.sandPreference === 'RIVER_SAND' ? 'River Sand' : 'M-Sand', category: 'MATERIAL', quantityLabel: `${sandCft.toLocaleString()} cu.ft`, amountInr: sandCost },
    { key: 'aggregate', label: 'Coarse Aggregate', category: 'MATERIAL', quantityLabel: `${aggregateCft.toLocaleString()} cu.ft`, amountInr: aggregateCost },
    { key: 'masonry', label: 'Bricks / Concrete Blocks', category: 'MATERIAL', quantityLabel: `${bricksOrBlocks.toLocaleString()} units`, amountInr: masonryCost },
    { key: 'labour', label: 'Skilled & Unskilled Labour', category: 'LABOUR', quantityLabel: `${area.toLocaleString()} sq.ft`, amountInr: labourCost },
    { key: 'electrical', label: 'Electrical & Conduits', category: 'MEP_FINISH', quantityLabel: 'MEP Package', amountInr: electricalCost },
    { key: 'plumbing', label: 'Plumbing & Sanitary', category: 'MEP_FINISH', quantityLabel: 'MEP Package', amountInr: plumbingCost },
    { key: 'flooring', label: 'Flooring & Tiling', category: 'MEP_FINISH', quantityLabel: `${area.toLocaleString()} sq.ft`, amountInr: flooringCost },
    { key: 'painting', label: 'Putty & Painting', category: 'MEP_FINISH', quantityLabel: 'Interior + Exterior', amountInr: paintingCost },
    { key: 'transport', label: 'Material Logistics & Haulage', category: 'OVERHEAD', quantityLabel: '4.5% of direct cost', amountInr: transportCost },
    { key: 'contingency', label: 'Contingency Reserve', category: 'OVERHEAD', quantityLabel: '6.0% buffer', amountInr: contingencyCost },
  ];

  const breakdown: CostCategoryLine[] = rawLines.map((line) => ({
    ...line,
    percentage: r2((line.amountInr / totalBudget) * 100),
  }));

  const structuralMaterialsInr = cementCost + steelCost + sandCost + aggregateCost + masonryCost;
  const mepAndFinishingInr = electricalCost + plumbingCost + flooringCost + paintingCost;
  const transportAndContingencyInr = transportCost + contingencyCost;

  const optimizationSuggestions: CostEstimateResult['optimizationSuggestions'] = [
    {
      title: 'Adopt PPC Cement for Non-Fast-Track Masonry & Plastering',
      potentialSavingsInr: Math.round(cementCost * 0.06),
      tradeoff: 'Requires 14-day moist curing discipline; slower early strength gain vs OPC 53.',
    },
    {
      title: 'Standardize M-Sand & AAC Blocks Over Clay Bricks',
      potentialSavingsInr: Math.round(masonryCost * 0.14 + sandCost * 0.12),
      tradeoff: 'Reduces dead load on RCC frames by ~18% and cuts mortar consumption.',
    },
    {
      title: 'Bulk Steel Rate-Lock & Bar Bending Schedule (BBS) Optimization',
      potentialSavingsInr: Math.round(steelCost * 0.05),
      tradeoff: 'Requires upfront storage space and bar-cut planning to minimize scrap below 2.5%.',
    },
  ];

  return {
    input,
    locationIndexMultiplier: locMultiplier,
    estimatedDurationMonths,
    totalEstimatedBudgetInr: totalBudget,
    costPerSqftInr: Math.round(totalBudget / area),
    materialQuantities: {
      cementBags,
      steelKg,
      steelTonnes: r2(steelKg / 1000),
      sandCft,
      aggregateCft,
      bricksOrBlocks,
    },
    breakdown,
    totalsByGroup: {
      structuralMaterialsInr,
      labourInr: labourCost,
      mepAndFinishingInr,
      transportAndContingencyInr,
    },
    optimizationSuggestions,
    ratesUsed,
  };
}
