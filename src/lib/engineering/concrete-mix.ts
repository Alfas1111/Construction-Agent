export type ConcreteGrade =
  | 'M10'
  | 'M15'
  | 'M20'
  | 'M25'
  | 'M30'
  | 'M35'
  | 'M40'
  | 'M45'
  | 'M50';

export type CementType = 'OPC_53' | 'OPC_43' | 'OPC_33' | 'PPC';
export type SandType = 'RIVER_SAND' | 'M_SAND';
export type AggregateSizeMm = 10 | 20 | 40;
export type ConcreteApplication =
  | 'FOUNDATION'
  | 'SLAB'
  | 'BEAM'
  | 'COLUMN'
  | 'FLOORING'
  | 'FOOTING'
  | 'RETAINING_WALL';

export type MixMethodPreference = 'AUTO' | 'NOMINAL' | 'DESIGN';

export interface ConcreteMixInput {
  grade: ConcreteGrade;
  volumeM3: number;
  cementType: CementType;
  sandType: SandType;
  aggregateSizeMm: AggregateSizeMm;
  waterCementRatio: number;
  application: ConcreteApplication;
  wastagePercent?: number;
  methodPreference?: MixMethodPreference;
  unitRates?: {
    cementPerBag?: number; // 50 kg bag in INR
    sandPerM3?: number;
    aggregatePerM3?: number;
    waterPer1000L?: number;
  };
}

export interface MixBreakdownPerM3 {
  cementKg: number;
  cementBags: number;
  sandKg: number;
  sandM3: number;
  aggregateKg: number;
  aggregateM3: number;
  waterLitres: number;
  mixRatioByWeight: string;
}

export interface ConcreteMixResult {
  input: ConcreteMixInput;
  methodology: 'NOMINAL_MIX' | 'DESIGN_MIX';
  methodologyLabel: string;
  characteristicStrengthMpa: number;
  targetMeanStrengthMpa: number;
  standardDeviationMpa: number;
  effectiveWcRatio: number;
  maxPermissibleWcRatio: number;
  minCementKgPerM3: number;
  exposureClass: string;
  perM3: MixBreakdownPerM3;
  netVolumeM3: number;
  wastagePercent: number;
  totalVolumeWithWastageM3: number;
  totals: {
    cementKg: number;
    cementBags: number;
    sandKg: number;
    sandM3: number;
    sandCft: number;
    aggregateKg: number;
    aggregateM3: number;
    aggregateCft: number;
    waterLitres: number;
  };
  estimatedCost: {
    cementCost: number;
    sandCost: number;
    aggregateCost: number;
    waterCost: number;
    totalMaterialCost: number;
    costPerM3: number;
    currency: 'INR';
    ratesUsed: {
      cementPerBag: number;
      sandPerM3: number;
      aggregatePerM3: number;
      waterPer1000L: number;
    };
  };
  assumptions: string[];
  warnings: string[];
  engineeringDisclaimer: string;
}

const GRADE_FCK: Record<ConcreteGrade, number> = {
  M10: 10,
  M15: 15,
  M20: 20,
  M25: 25,
  M30: 30,
  M35: 35,
  M40: 40,
  M45: 45,
  M50: 50,
};

// IS 10262:2019 Table 2 Assumed Standard Deviation (MPa)
const GRADE_STD_DEV: Record<ConcreteGrade, number> = {
  M10: 3.5,
  M15: 3.5,
  M20: 4.0,
  M25: 4.0,
  M30: 5.0,
  M35: 5.0,
  M40: 5.0,
  M45: 5.0,
  M50: 5.0,
};

// IS 10262:2019 Table 1 X factor
const GRADE_X_FACTOR: Record<ConcreteGrade, number> = {
  M10: 5.0,
  M15: 5.0,
  M20: 5.5,
  M25: 5.5,
  M30: 6.5,
  M35: 6.5,
  M40: 6.5,
  M45: 6.5,
  M50: 6.5,
};

const NOMINAL_RATIOS: Partial<Record<ConcreteGrade, [number, number, number]>> = {
  M10: [1, 3, 6],
  M15: [1, 2, 4],
  M20: [1, 1.5, 3],
};

const APPLICATION_PROFILE: Record<
  ConcreteApplication,
  {
    exposure: string;
    maxWcRcc: number;
    minCementRcc: number;
    targetSlumpMm: number;
    requiresDesignForCritical: boolean;
  }
> = {
  FLOORING: {
    exposure: 'Mild (PCC / Sub-base)',
    maxWcRcc: 0.6,
    minCementRcc: 220,
    targetSlumpMm: 50,
    requiresDesignForCritical: false,
  },
  FOUNDATION: {
    exposure: 'Moderate (Soil Contact)',
    maxWcRcc: 0.5,
    minCementRcc: 300,
    targetSlumpMm: 75,
    requiresDesignForCritical: true,
  },
  FOOTING: {
    exposure: 'Moderate (Substructure RCC)',
    maxWcRcc: 0.5,
    minCementRcc: 300,
    targetSlumpMm: 75,
    requiresDesignForCritical: true,
  },
  SLAB: {
    exposure: 'Mild to Moderate (Superstructure)',
    maxWcRcc: 0.55,
    minCementRcc: 300,
    targetSlumpMm: 75,
    requiresDesignForCritical: false,
  },
  BEAM: {
    exposure: 'Moderate (Flexural RCC)',
    maxWcRcc: 0.5,
    minCementRcc: 300,
    targetSlumpMm: 100,
    requiresDesignForCritical: true,
  },
  COLUMN: {
    exposure: 'Moderate / High-Stress Compression',
    maxWcRcc: 0.45,
    minCementRcc: 320,
    targetSlumpMm: 100,
    requiresDesignForCritical: true,
  },
  RETAINING_WALL: {
    exposure: 'Severe (Earth & Moisture Retention)',
    maxWcRcc: 0.45,
    minCementRcc: 320,
    targetSlumpMm: 100,
    requiresDesignForCritical: true,
  },
};

const CEMENT_SG: Record<CementType, number> = {
  OPC_53: 3.15,
  OPC_43: 3.15,
  OPC_33: 3.15,
  PPC: 2.9,
};

// IS 10262:2019 Table 4 maximum water content for 25-50 mm slump, angular aggregate
const BASE_WATER_KG: Record<AggregateSizeMm, number> = {
  10: 208,
  20: 186,
  40: 165,
};

// IS 10262:2019 Table 3 entrapped air percentage
const ENTRAPPED_AIR_FRACTION: Record<AggregateSizeMm, number> = {
  10: 0.015,
  20: 0.01,
  40: 0.008,
};

// IS 10262:2019 Table 5 coarse aggregate volume ratio for Zone II fine aggregate at W/C = 0.50
const BASE_CA_VOLUME_FRACTION: Record<AggregateSizeMm, number> = {
  10: 0.5,
  20: 0.62,
  40: 0.71,
};

const M3_TO_CFT = 35.3147;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculateConcreteMix(input: ConcreteMixInput): ConcreteMixResult {
  if (!Number.isFinite(input.volumeM3) || input.volumeM3 <= 0) {
    throw new Error('Concrete volume must be a positive number greater than 0 m³.');
  }
  if (!Number.isFinite(input.waterCementRatio) || input.waterCementRatio < 0.3 || input.waterCementRatio > 0.75) {
    throw new Error('Water-cement ratio must be between 0.30 and 0.75.');
  }

  const wastagePercent = input.wastagePercent ?? 5;
  if (!Number.isFinite(wastagePercent) || wastagePercent < 0 || wastagePercent > 25) {
    throw new Error('Wastage allowance must be between 0% and 25%.');
  }

  const fck = GRADE_FCK[input.grade];
  const stdDev = GRADE_STD_DEV[input.grade];
  const xFactor = GRADE_X_FACTOR[input.grade];
  const targetMeanStrengthMpa = round2(Math.max(fck + 1.65 * stdDev, fck + xFactor));
  const appProfile = APPLICATION_PROFILE[input.application];
  const warnings: string[] = [];
  const assumptions: string[] = [];

  const isNominalEligible = Boolean(NOMINAL_RATIOS[input.grade]);
  let methodology: 'NOMINAL_MIX' | 'DESIGN_MIX';

  if (input.methodPreference === 'NOMINAL') {
    if (!isNominalEligible) {
      methodology = 'DESIGN_MIX';
      warnings.push(
        `IS 456:2000 Clause 9.1 restricts nominal mixes to M20 or lower. ${input.grade} automatically uses IS 10262:2019 Design Mix methodology.`
      );
    } else {
      methodology = 'NOMINAL_MIX';
      if (appProfile.requiresDesignForCritical && input.grade === 'M20') {
        warnings.push(
          `Although M20 nominal mix (1:1.5:3) is permitted for ordinary work, ${input.application.replace('_', ' ').toLowerCase()} members benefit from a laboratory Design Mix under IS 10262:2019.`
        );
      }
    }
  } else if (input.methodPreference === 'DESIGN') {
    methodology = 'DESIGN_MIX';
  } else {
    // AUTO: Nominal only for M10/M15 (or M20 non-critical PCC/slab); Design Mix for M25+ and critical structural M20
    methodology =
      isNominalEligible && (!appProfile.requiresDesignForCritical || fck < 20)
        ? 'NOMINAL_MIX'
        : 'DESIGN_MIX';
  }

  let effectiveWcRatio = input.waterCementRatio;
  if (input.waterCementRatio > appProfile.maxWcRcc) {
    warnings.push(
      `Entered W/C ratio (${input.waterCementRatio.toFixed(2)}) exceeds IS 456 Table 5 durability limit (${appProfile.maxWcRcc.toFixed(2)}) for ${appProfile.exposure}. Calculations enforce ${appProfile.maxWcRcc.toFixed(2)} for durability compliance.`
    );
    effectiveWcRatio = appProfile.maxWcRcc;
  }

  if (fck < 20 && ['COLUMN', 'BEAM', 'SLAB', 'FOOTING', 'RETAINING_WALL'].includes(input.application)) {
    warnings.push(
      `IS 456:2000 Clause 6.1.2 mandates minimum grade M20 for Reinforced Cement Concrete (RCC). ${input.grade} is suitable only for Plain Cement Concrete (PCC) / levelling courses.`
    );
  }

  const sandBulkDensity = input.sandType === 'M_SAND' ? 1650 : 1600;
  const caBulkDensity = 1520;
  const sgCement = CEMENT_SG[input.cementType];
  const sgSand = input.sandType === 'M_SAND' ? 2.68 : 2.65;
  const sgCa = 2.74;

  let cementKgPerM3: number;
  let sandKgPerM3: number;
  let sandM3PerM3: number;
  let caKgPerM3: number;
  let caM3PerM3: number;
  let waterLitresPerM3: number;
  let mixRatioByWeight: string;

  if (methodology === 'NOMINAL_MIX') {
    const ratio = NOMINAL_RATIOS[input.grade]!;
    const sumParts = ratio[0] + ratio[1] + ratio[2];
    const dryVolumeFactor = 1.54;
    const cementVolM3 = (ratio[0] / sumParts) * dryVolumeFactor;
    sandM3PerM3 = round2((ratio[1] / sumParts) * dryVolumeFactor);
    caM3PerM3 = round2((ratio[2] / sumParts) * dryVolumeFactor);

    cementKgPerM3 = round2(cementVolM3 * 1440);
    sandKgPerM3 = round2(sandM3PerM3 * sandBulkDensity);
    caKgPerM3 = round2(caM3PerM3 * caBulkDensity);
    waterLitresPerM3 = round2(cementKgPerM3 * effectiveWcRatio);
    mixRatioByWeight = `1 : ${round2(sandKgPerM3 / cementKgPerM3)} : ${round2(caKgPerM3 / cementKgPerM3)} (Nominal Vol ${ratio.join(':')})`;

    assumptions.push(
      `Nominal volumetric proportion ${ratio.join(':')} (Cement : Sand : Aggregate) per IS 456:2000 Table 9 with 1.54 dry-to-wet volume bulking factor.`,
      `Cement bulk density assumed at 1440 kg/m³ (50 kg/bag); ${input.sandType === 'M_SAND' ? 'M-Sand' : 'River Sand'} at ${sandBulkDensity} kg/m³; Coarse Aggregate at ${caBulkDensity} kg/m³.`
    );
  } else {
    // IS 10262:2019 Design Mix using Absolute Volume Method
    const baseWater = BASE_WATER_KG[input.aggregateSizeMm];
    // +3% per 25mm slump above 50mm
    const slumpIncreaseSteps = Math.max(0, (appProfile.targetSlumpMm - 50) / 25);
    let waterContent = baseWater * (1 + 0.03 * slumpIncreaseSteps);
    if (input.sandType === 'M_SAND') {
      // M-Sand angularity slightly increases water demand unless superplasticizer is dosed; assume mild 2% adjustment
      waterContent *= 1.02;
    }
    waterLitresPerM3 = round2(waterContent);

    let cementContent = waterLitresPerM3 / effectiveWcRatio;
    if (cementContent < appProfile.minCementRcc) {
      cementContent = appProfile.minCementRcc;
      warnings.push(
        `Calculated cement content was raised to IS 456 Table 5 minimum of ${appProfile.minCementRcc} kg/m³ for ${appProfile.exposure}.`
      );
    }
    if (cementContent > 450) {
      warnings.push(
        `Cement content (${round2(cementContent)} kg/m³) exceeds IS 456 Clause 8.2.4.2 normal ceiling of 450 kg/m³. Consider water-reducing admixtures (plasticizers) to lower water demand.`
      );
    }
    cementKgPerM3 = round2(cementContent);

    const airFraction = ENTRAPPED_AIR_FRACTION[input.aggregateSizeMm];
    const volCement = cementKgPerM3 / (sgCement * 1000);
    const volWater = waterLitresPerM3 / 1000;
    const volTotalAgg = Math.max(0.1, 1 - airFraction - volCement - volWater);

    // Adjust coarse aggregate proportion for W/C difference from 0.50 per IS 10262:2019 Clause 5.5.2
    const wcDelta = 0.5 - effectiveWcRatio;
    const caFractionAdjustment = (wcDelta / 0.05) * 0.01;
    const caProportion = Math.min(
      0.78,
      Math.max(0.42, BASE_CA_VOLUME_FRACTION[input.aggregateSizeMm] + caFractionAdjustment)
    );
    const faProportion = 1 - caProportion;

    const volCa = volTotalAgg * caProportion;
    const volFa = volTotalAgg * faProportion;

    caKgPerM3 = round2(volCa * sgCa * 1000);
    sandKgPerM3 = round2(volFa * sgSand * 1000);
    sandM3PerM3 = round2(sandKgPerM3 / sandBulkDensity);
    caM3PerM3 = round2(caKgPerM3 / caBulkDensity);

    mixRatioByWeight = `1 : ${round2(sandKgPerM3 / cementKgPerM3)} : ${round2(caKgPerM3 / cementKgPerM3)}`;

    assumptions.push(
      `IS 10262:2019 Absolute Volume Method targeting mean 28-day strength ${targetMeanStrengthMpa} MPa (fck=${fck} MPa, S=${stdDev} MPa).`,
      `Specific gravities assumed (SSD): Cement=${sgCement}, ${input.sandType === 'M_SAND' ? 'M-Sand' : 'River Sand'}=${sgSand} (Zone II), ${input.aggregateSizeMm}mm Angular Aggregate=${sgCa}.`,
      `Target workability slump ${appProfile.targetSlumpMm} mm with ${(airFraction * 100).toFixed(1)}% entrapped air and no chemical admixture dosage assumed.`
    );
  }

  const totalVolumeWithWastageM3 = round2(input.volumeM3 * (1 + wastagePercent / 100));

  const totalCementKg = round2(cementKgPerM3 * totalVolumeWithWastageM3);
  const totalCementBags = round2(totalCementKg / 50);
  const totalSandKg = round2(sandKgPerM3 * totalVolumeWithWastageM3);
  const totalSandM3 = round2(sandM3PerM3 * totalVolumeWithWastageM3);
  const totalCaKg = round2(caKgPerM3 * totalVolumeWithWastageM3);
  const totalCaM3 = round2(caM3PerM3 * totalVolumeWithWastageM3);
  const totalWaterLitres = round2(waterLitresPerM3 * totalVolumeWithWastageM3);

  const ratesUsed = {
    cementPerBag: input.unitRates?.cementPerBag ?? 415,
    sandPerM3: input.unitRates?.sandPerM3 ?? (input.sandType === 'M_SAND' ? 1950 : 2850),
    aggregatePerM3: input.unitRates?.aggregatePerM3 ?? 1650,
    waterPer1000L: input.unitRates?.waterPer1000L ?? 120,
  };

  const cementCost = round2(Math.ceil(totalCementBags) * ratesUsed.cementPerBag);
  const sandCost = round2(totalSandM3 * ratesUsed.sandPerM3);
  const aggregateCost = round2(totalCaM3 * ratesUsed.aggregatePerM3);
  const waterCost = round2((totalWaterLitres / 1000) * ratesUsed.waterPer1000L);
  const totalMaterialCost = round2(cementCost + sandCost + aggregateCost + waterCost);

  return {
    input,
    methodology,
    methodologyLabel:
      methodology === 'NOMINAL_MIX'
        ? 'Nominal Mix (IS 456:2000 Table 9)'
        : 'Design Mix (IS 10262:2019 Absolute Volume)',
    characteristicStrengthMpa: fck,
    targetMeanStrengthMpa,
    standardDeviationMpa: stdDev,
    effectiveWcRatio: round2(effectiveWcRatio),
    maxPermissibleWcRatio: appProfile.maxWcRcc,
    minCementKgPerM3: appProfile.minCementRcc,
    exposureClass: appProfile.exposure,
    perM3: {
      cementKg: cementKgPerM3,
      cementBags: round2(cementKgPerM3 / 50),
      sandKg: sandKgPerM3,
      sandM3: sandM3PerM3,
      aggregateKg: caKgPerM3,
      aggregateM3: caM3PerM3,
      waterLitres: waterLitresPerM3,
      mixRatioByWeight,
    },
    netVolumeM3: round2(input.volumeM3),
    wastagePercent,
    totalVolumeWithWastageM3,
    totals: {
      cementKg: totalCementKg,
      cementBags: Math.ceil(totalCementBags),
      sandKg: totalSandKg,
      sandM3: totalSandM3,
      sandCft: round2(totalSandM3 * M3_TO_CFT),
      aggregateKg: totalCaKg,
      aggregateM3: totalCaM3,
      aggregateCft: round2(totalCaM3 * M3_TO_CFT),
      waterLitres: totalWaterLitres,
    },
    estimatedCost: {
      cementCost,
      sandCost,
      aggregateCost,
      waterCost,
      totalMaterialCost,
      costPerM3: round2(totalMaterialCost / input.volumeM3),
      currency: 'INR',
      ratesUsed,
    },
    assumptions,
    warnings,
    engineeringDisclaimer:
      'Preliminary engineering estimation only. Structural concrete mixes (especially M25 and above or load-bearing RCC members) must be validated by laboratory trial batches, aggregate sieve/moisture testing, and approved by a licensed Structural Engineer prior to batching.',
  };
}
