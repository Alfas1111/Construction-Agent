export type LengthUnit = 'm' | 'mm' | 'ft' | 'in';

export type CalculatorType =
  | 'concrete-volume'
  | 'brickwork'
  | 'blockwork'
  | 'plastering'
  | 'flooring'
  | 'painting'
  | 'excavation'
  | 'steel'
  | 'tile'
  | 'wall-area'
  | 'roofing';

export interface QuantityInput {
  type: CalculatorType;
  unit: LengthUnit;
  length: number;
  width: number;
  heightOrThickness?: number;
  count?: number;
  wastagePercent?: number;
  // Optional calculator-specific parameters
  mixRatio?: '1:1.5:3' | '1:2:4' | '1:3:6' | '1:4' | '1:5' | '1:6';
  coats?: number;
  steelRatioKgPerM3?: number; // OR bar diameter mm + total bar length
  barDiameterMm?: number;
  tileLengthMm?: number;
  tileWidthMm?: number;
  roofPitchDeg?: number;
  deductionAreaSqm?: number; // windows/doors
  unitRateInr?: number;
}

export interface QuantityMaterialLine {
  item: string;
  quantity: number;
  unit: string;
  secondaryQuantity?: number;
  secondaryUnit?: string;
}

export interface QuantityResult {
  type: CalculatorType;
  title: string;
  formula: string;
  explanation: string;
  dimensionsMetres: {
    lengthM: number;
    widthM: number;
    heightOrThicknessM: number;
  };
  primaryOutput: {
    netQuantity: number;
    grossQuantity: number;
    unit: string;
    imperialEquivalent: number;
    imperialUnit: string;
  };
  wastagePercent: number;
  materials: QuantityMaterialLine[];
  estimatedCostInr: number;
  rateAssumedInr: number;
  rateUnit: string;
}

export function toMetres(value: number, unit: LengthUnit): number {
  switch (unit) {
    case 'm':
      return value;
    case 'mm':
      return value / 1000;
    case 'ft':
      return value * 0.3048;
    case 'in':
      return value * 0.0254;
  }
}

export function sqmToSqft(sqm: number): number {
  return sqm * 10.7639104;
}

export function cumToCuft(cum: number): number {
  return cum * 35.3146667;
}

export function kgToTonnes(kg: number): number {
  return kg / 1000;
}

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function assertPositive(val: number, label: string) {
  if (!Number.isFinite(val) || val <= 0) {
    throw new Error(`${label} must be a positive number.`);
  }
}

export const CALCULATOR_CATALOG: Array<{
  id: CalculatorType;
  label: string;
  shortDesc: string;
  defaultWastage: number;
  needsThickness: boolean;
  thicknessLabel: string;
}> = [
  {
    id: 'concrete-volume',
    label: 'Concrete Volume',
    shortDesc: 'Wet & dry concrete volume with cement, sand & aggregate split',
    defaultWastage: 5,
    needsThickness: true,
    thicknessLabel: 'Depth / Thickness',
  },
  {
    id: 'brickwork',
    label: 'Brickwork',
    shortDesc: 'Modular clay bricks & mortar cement-sand requirements',
    defaultWastage: 5,
    needsThickness: true,
    thicknessLabel: 'Wall Thickness',
  },
  {
    id: 'blockwork',
    label: 'Blockwork',
    shortDesc: 'Solid/AAC concrete blocks (400x200x200mm) & mortar',
    defaultWastage: 5,
    needsThickness: true,
    thicknessLabel: 'Wall Thickness',
  },
  {
    id: 'plastering',
    label: 'Plastering',
    shortDesc: 'Wall/ceiling plaster area, dry mortar, cement & sand',
    defaultWastage: 10,
    needsThickness: true,
    thicknessLabel: 'Plaster Thickness',
  },
  {
    id: 'flooring',
    label: 'Flooring',
    shortDesc: 'Screed / stone flooring area, bedding mortar & adhesive',
    defaultWastage: 7,
    needsThickness: true,
    thicknessLabel: 'Screed / Bed Thickness',
  },
  {
    id: 'painting',
    label: 'Painting',
    shortDesc: 'Surface area, primer & multi-coat emulsion litres',
    defaultWastage: 5,
    needsThickness: false,
    thicknessLabel: 'Not applicable',
  },
  {
    id: 'excavation',
    label: 'Excavation',
    shortDesc: 'Foundation trench bank volume & loose haulage volume',
    defaultWastage: 0,
    needsThickness: true,
    thicknessLabel: 'Excavation Depth',
  },
  {
    id: 'steel',
    label: 'Steel Estimation',
    shortDesc: 'Reinforcement steel weight from D²/162 or concrete steel ratio',
    defaultWastage: 4,
    needsThickness: true,
    thicknessLabel: 'Member Depth (if volumetric)',
  },
  {
    id: 'tile',
    label: 'Tile Estimation',
    shortDesc: 'Tile count, box count, adhesive & grout with cut wastage',
    defaultWastage: 10,
    needsThickness: false,
    thicknessLabel: 'Not applicable',
  },
  {
    id: 'wall-area',
    label: 'Wall Area',
    shortDesc: 'Gross & net wall area after door/window deductions',
    defaultWastage: 0,
    needsThickness: false,
    thicknessLabel: 'Not applicable',
  },
  {
    id: 'roofing',
    label: 'Roofing',
    shortDesc: 'Sloped roof true area using sec(pitch) & sheet/tile count',
    defaultWastage: 8,
    needsThickness: false,
    thicknessLabel: 'Not applicable',
  },
];

export function calculateQuantity(input: QuantityInput): QuantityResult {
  assertPositive(input.length, 'Length');
  assertPositive(input.width, 'Width / Height');

  const count = input.count ?? 1;
  assertPositive(count, 'Count / Multiplier');

  const catalogMeta = CALCULATOR_CATALOG.find((c) => c.id === input.type);
  const wastagePercent = input.wastagePercent ?? catalogMeta?.defaultWastage ?? 5;
  if (!Number.isFinite(wastagePercent) || wastagePercent < 0 || wastagePercent > 35) {
    throw new Error('Wastage percentage must be between 0% and 35%.');
  }

  const lengthM = toMetres(input.length, input.unit);
  const widthM = toMetres(input.width, input.unit);
  const thicknessM =
    input.heightOrThickness !== undefined ? toMetres(input.heightOrThickness, input.unit) : 0.15;

  if (catalogMeta?.needsThickness) {
    assertPositive(thicknessM, catalogMeta.thicknessLabel);
  }

  const factor = 1 + wastagePercent / 100;
  const deductionSqm = Math.max(0, input.deductionAreaSqm ?? 0);

  switch (input.type) {
    case 'concrete-volume': {
      const netVol = lengthM * widthM * thicknessM * count;
      const grossVol = netVol * factor;
      const dryVol = grossVol * 1.54;
      const ratioParts = input.mixRatio === '1:1.5:3' ? [1, 1.5, 3] : input.mixRatio === '1:3:6' ? [1, 3, 6] : [1, 2, 4];
      const sum = ratioParts[0] + ratioParts[1] + ratioParts[2];
      const cementBags = Math.ceil(((ratioParts[0] / sum) * dryVol * 1440) / 50);
      const sandM3 = r2((ratioParts[1] / sum) * dryVol);
      const aggM3 = r2((ratioParts[2] / sum) * dryVol);
      const rate = input.unitRateInr ?? 5400;
      return {
        type: input.type,
        title: 'Concrete Volume & Batch Material Estimate',
        formula: 'V_net = L × W × D × Count; V_dry = V_gross × 1.54',
        explanation:
          'Computes wet poured concrete volume in m³ and converts to dry loose ingredient volume (1.54 bulking factor) for nominal proportion estimation.',
        dimensionsMetres: { lengthM: r2(lengthM), widthM: r2(widthM), heightOrThicknessM: r2(thicknessM) },
        primaryOutput: {
          netQuantity: r2(netVol),
          grossQuantity: r2(grossVol),
          unit: 'm³',
          imperialEquivalent: r2(cumToCuft(grossVol)),
          imperialUnit: 'ft³',
        },
        wastagePercent,
        materials: [
          { item: 'Cement (50 kg bags)', quantity: cementBags, unit: 'bags', secondaryQuantity: r2(cementBags * 50), secondaryUnit: 'kg' },
          { item: 'Fine Aggregate (Sand)', quantity: sandM3, unit: 'm³', secondaryQuantity: r2(cumToCuft(sandM3)), secondaryUnit: 'ft³' },
          { item: 'Coarse Aggregate', quantity: aggM3, unit: 'm³', secondaryQuantity: r2(cumToCuft(aggM3)), secondaryUnit: 'ft³' },
        ],
        estimatedCostInr: r2(grossVol * rate),
        rateAssumedInr: rate,
        rateUnit: 'INR / m³',
      };
    }

    case 'brickwork': {
      // Standard modular brick with 10mm mortar joint = 0.20 × 0.10 × 0.10 m = 0.002 m³ -> 500 bricks/m³
      const netVol = Math.max(0.01, (lengthM * widthM - deductionSqm) * thicknessM * count);
      const grossVol = netVol * factor;
      const bricks = Math.ceil(grossVol * 500);
      const mortarDryVol = grossVol * 0.28 * 1.33; // ~28% mortar wet + 33% dry bulking
      const mortarRatio = input.mixRatio === '1:4' ? 4 : input.mixRatio === '1:5' ? 5 : 6;
      const cementBags = Math.ceil(((1 / (1 + mortarRatio)) * mortarDryVol * 1440) / 50);
      const sandM3 = r2((mortarRatio / (1 + mortarRatio)) * mortarDryVol);
      const rate = input.unitRateInr ?? 5800;
      return {
        type: input.type,
        title: 'Modular Clay Brickwork & Mortar Quantity',
        formula: 'Bricks = V_gross × 500 bricks/m³ (200×100×100 mm nominal with mortar)',
        explanation:
          'Uses standard IS modular brick dimension (190×90×90 mm, 200×100×100 mm with 10 mm mortar joint) giving 500 bricks/m³ plus 1:6 cement-sand mortar.',
        dimensionsMetres: { lengthM: r2(lengthM), widthM: r2(widthM), heightOrThicknessM: r2(thicknessM) },
        primaryOutput: {
          netQuantity: r2(netVol),
          grossQuantity: r2(grossVol),
          unit: 'm³',
          imperialEquivalent: r2(cumToCuft(grossVol)),
          imperialUnit: 'ft³',
        },
        wastagePercent,
        materials: [
          { item: 'Modular Clay Bricks', quantity: bricks, unit: 'nos' },
          { item: `Cement for 1:${mortarRatio} Mortar`, quantity: cementBags, unit: 'bags' },
          { item: 'Plaster/Masonry Sand', quantity: sandM3, unit: 'm³', secondaryQuantity: r2(cumToCuft(sandM3)), secondaryUnit: 'ft³' },
        ],
        estimatedCostInr: r2(grossVol * rate),
        rateAssumedInr: rate,
        rateUnit: 'INR / m³',
      };
    }

    case 'blockwork': {
      // Standard concrete/AAC block 400×200×200 mm -> 0.016 m³ per block -> 62.5 blocks/m³ (with joint ~60 blocks/m³)
      const area = Math.max(0.1, (lengthM * widthM - deductionSqm) * count);
      const vol = area * thicknessM;
      const grossVol = vol * factor;
      const blocks = Math.ceil((area * factor) / (0.41 * 0.21)); // 10mm mortar allowance
      const mortarDry = grossVol * 0.14 * 1.33;
      const cementBags = Math.ceil(((1 / 7) * mortarDry * 1440) / 50);
      const sandM3 = r2((6 / 7) * mortarDry);
      const rate = input.unitRateInr ?? 4400;
      return {
        type: input.type,
        title: 'Concrete / AAC Blockwork Quantity',
        formula: 'Blocks = (Net Wall Area × Wastage) / (0.41 m × 0.21 m face area)',
        explanation:
          'Calculates 400×200×200 mm solid/AAC blocks accounting for 10 mm mortar joints and door/window opening deductions.',
        dimensionsMetres: { lengthM: r2(lengthM), widthM: r2(widthM), heightOrThicknessM: r2(thicknessM) },
        primaryOutput: {
          netQuantity: r2(vol),
          grossQuantity: r2(grossVol),
          unit: 'm³',
          imperialEquivalent: r2(cumToCuft(grossVol)),
          imperialUnit: 'ft³',
        },
        wastagePercent,
        materials: [
          { item: 'Concrete / AAC Blocks (400×200×200mm)', quantity: blocks, unit: 'blocks' },
          { item: 'Cement (1:6 Mortar)', quantity: cementBags, unit: 'bags' },
          { item: 'Masonry Sand', quantity: sandM3, unit: 'm³' },
        ],
        estimatedCostInr: r2(grossVol * rate),
        rateAssumedInr: rate,
        rateUnit: 'INR / m³',
      };
    }

    case 'plastering': {
      const netArea = Math.max(0.1, (lengthM * widthM - deductionSqm) * count);
      const grossArea = netArea * factor;
      const mortarWet = grossArea * thicknessM * 1.2; // 20% extra for uneven joints/dubbing
      const mortarDry = mortarWet * 1.33;
      const ratio = input.mixRatio === '1:4' ? 4 : input.mixRatio === '1:5' ? 5 : 6;
      const cementBags = Math.ceil(((1 / (1 + ratio)) * mortarDry * 1440) / 50);
      const sandM3 = r2((ratio / (1 + ratio)) * mortarDry);
      const rate = input.unitRateInr ?? 260;
      return {
        type: input.type,
        title: 'Cement Plastering Material Estimate',
        formula: 'Dry Mortar = Area × Thickness × 1.20 (joint fill) × 1.33 (dry bulking)',
        explanation:
          'Estimates 1:4 / 1:6 cement plaster mortar including 20% masonry joint filling allowance and 33% dry volume bulking.',
        dimensionsMetres: { lengthM: r2(lengthM), widthM: r2(widthM), heightOrThicknessM: r2(thicknessM) },
        primaryOutput: {
          netQuantity: r2(netArea),
          grossQuantity: r2(grossArea),
          unit: 'm²',
          imperialEquivalent: r2(sqmToSqft(grossArea)),
          imperialUnit: 'ft²',
        },
        wastagePercent,
        materials: [
          { item: `Cement (1:${ratio} Plaster)`, quantity: cementBags, unit: 'bags' },
          { item: 'Fine Plastering Sand', quantity: sandM3, unit: 'm³' },
        ],
        estimatedCostInr: r2(grossArea * rate),
        rateAssumedInr: rate,
        rateUnit: 'INR / m²',
      };
    }

    case 'flooring': {
      const netArea = lengthM * widthM * count;
      const grossArea = netArea * factor;
      const screedVol = grossArea * thicknessM * 1.33;
      const cementBags = Math.ceil(((1 / 7) * screedVol * 1440) / 50);
      const sandM3 = r2((6 / 7) * screedVol);
      const rate = input.unitRateInr ?? 950;
      return {
        type: input.type,
        title: 'Flooring Area & Bedding Screed Estimate',
        formula: 'Screed Dry Vol = Gross Area × Bed Thickness × 1.33 (1:6 Cement-Sand)',
        explanation:
          'Calculates finished floor surface coverage plus 1:6 cement-sand leveling screed / bedding mortar.',
        dimensionsMetres: { lengthM: r2(lengthM), widthM: r2(widthM), heightOrThicknessM: r2(thicknessM) },
        primaryOutput: {
          netQuantity: r2(netArea),
          grossQuantity: r2(grossArea),
          unit: 'm²',
          imperialEquivalent: r2(sqmToSqft(grossArea)),
          imperialUnit: 'ft²',
        },
        wastagePercent,
        materials: [
          { item: 'Flooring Finish Material (with wastage)', quantity: r2(grossArea), unit: 'm²', secondaryQuantity: r2(sqmToSqft(grossArea)), secondaryUnit: 'ft²' },
          { item: 'Bedding Cement (1:6)', quantity: cementBags, unit: 'bags' },
          { item: 'Bedding Sand', quantity: sandM3, unit: 'm³' },
        ],
        estimatedCostInr: r2(grossArea * rate),
        rateAssumedInr: rate,
        rateUnit: 'INR / m²',
      };
    }

    case 'painting': {
      const netArea = Math.max(0.1, (lengthM * widthM - deductionSqm) * count);
      const grossArea = netArea * factor;
      const coats = input.coats ?? 2;
      // Typical coverage: primer 11 m²/L, emulsion 12 m²/L per coat, putty 1.2 kg/m² for 2 coats
      const primerLitres = r2(grossArea / 11);
      const paintLitres = r2((grossArea * coats) / 12);
      const puttyKg = r2(grossArea * 1.2);
      const rate = input.unitRateInr ?? 195;
      return {
        type: input.type,
        title: 'Interior / Exterior Painting Estimate',
        formula: `Paint (L) = (Net Area × ${coats} coats) / 12 m²/L; Primer = Area / 11 m²/L`,
        explanation:
          'Computes wall putty, primer, and multi-coat emulsion paint requirement based on standard manufacturer spreading rates.',
        dimensionsMetres: { lengthM: r2(lengthM), widthM: r2(widthM), heightOrThicknessM: 0 },
        primaryOutput: {
          netQuantity: r2(netArea),
          grossQuantity: r2(grossArea),
          unit: 'm²',
          imperialEquivalent: r2(sqmToSqft(grossArea)),
          imperialUnit: 'ft²',
        },
        wastagePercent,
        materials: [
          { item: 'Acrylic Wall Putty (2 coats)', quantity: puttyKg, unit: 'kg' },
          { item: 'Wall Primer (1 coat)', quantity: primerLitres, unit: 'Litres' },
          { item: `Emulsion Paint (${coats} coats)`, quantity: paintLitres, unit: 'Litres' },
        ],
        estimatedCostInr: r2(grossArea * rate),
        rateAssumedInr: rate,
        rateUnit: 'INR / m²',
      };
    }

    case 'excavation': {
      const netVol = lengthM * widthM * thicknessM * count;
      const grossVol = netVol * factor;
      const swellFactor = 1.25; // typical soil swell 25%
      const haulageVol = r2(grossVol * swellFactor);
      const tripperTrips = Math.ceil(haulageVol / 6); // 6 m³ mini-tipper load
      const rate = input.unitRateInr ?? 320;
      return {
        type: input.type,
        title: 'Earthwork & Foundation Excavation Volume',
        formula: 'Bank Volume = L × W × Depth; Loose Haulage = Bank × 1.25 swell factor',
        explanation:
          'Computes in-situ bank excavation volume and loose spoil haulage volume assuming 25% average soil swell.',
        dimensionsMetres: { lengthM: r2(lengthM), widthM: r2(widthM), heightOrThicknessM: r2(thicknessM) },
        primaryOutput: {
          netQuantity: r2(netVol),
          grossQuantity: r2(grossVol),
          unit: 'm³',
          imperialEquivalent: r2(cumToCuft(grossVol)),
          imperialUnit: 'ft³',
        },
        wastagePercent,
        materials: [
          { item: 'In-Situ Bank Excavation', quantity: r2(grossVol), unit: 'm³' },
          { item: 'Loose Spoil Volume (25% Swell)', quantity: haulageVol, unit: 'm³' },
          { item: '6 m³ Tipper Trips (Approx)', quantity: tripperTrips, unit: 'trips' },
        ],
        estimatedCostInr: r2(grossVol * rate),
        rateAssumedInr: rate,
        rateUnit: 'INR / m³',
      };
    }

    case 'steel': {
      const barD = input.barDiameterMm ?? 12;
      const steelRatio = input.steelRatioKgPerM3 ?? 95; // typical RCC average kg/m³
      const concreteVol = lengthM * widthM * thicknessM * count;
      // Also compute D^2/162 unit weight per metre for bar length = lengthM * count
      const unitWeightPerM = (barD * barD) / 162.2;
      const netKg = concreteVol * steelRatio;
      const grossKg = netKg * factor;
      const bindingWireKg = r2(grossKg * 0.01); // 1% of steel weight
      const rate = input.unitRateInr ?? 72;
      return {
        type: input.type,
        title: 'TMT Reinforcement Steel Estimation',
        formula: `Steel (kg) = Concrete Vol × ${steelRatio} kg/m³; Bar Unit Wt = D² / 162.2 kg/m`,
        explanation:
          'Estimates structural TMT rebar tonnage from concrete volume & reinforcement density plus 1% GI binding wire.',
        dimensionsMetres: { lengthM: r2(lengthM), widthM: r2(widthM), heightOrThicknessM: r2(thicknessM) },
        primaryOutput: {
          netQuantity: r2(netKg),
          grossQuantity: r2(grossKg),
          unit: 'kg',
          imperialEquivalent: r2(kgToTonnes(grossKg)),
          imperialUnit: 'tonnes',
        },
        wastagePercent,
        materials: [
          { item: 'TMT Steel Rebar (Fe-500D/550D)', quantity: r2(grossKg), unit: 'kg', secondaryQuantity: r2(kgToTonnes(grossKg)), secondaryUnit: 'tonnes' },
          { item: `Reference ${barD}mm Bar Unit Weight`, quantity: r2(unitWeightPerM), unit: 'kg/m' },
          { item: '12m Standard Bars Equivalent', quantity: Math.ceil(grossKg / (unitWeightPerM * 12)), unit: 'bars (12m)' },
          { item: 'GI Binding Wire (1%)', quantity: bindingWireKg, unit: 'kg' },
        ],
        estimatedCostInr: r2(grossKg * rate),
        rateAssumedInr: rate,
        rateUnit: 'INR / kg',
      };
    }

    case 'tile': {
      const netArea = lengthM * widthM * count;
      const grossArea = netArea * factor;
      const tileL = (input.tileLengthMm ?? 600) / 1000;
      const tileW = (input.tileWidthMm ?? 600) / 1000;
      const tileArea = tileL * tileW;
      const tileCount = Math.ceil(grossArea / tileArea);
      const boxes = Math.ceil(tileCount / 4); // common 4 tiles/box for 600x600
      const adhesiveBags20Kg = Math.ceil((grossArea * 4.5) / 20);
      const groutKg = r2(grossArea * 0.4);
      const rate = input.unitRateInr ?? 880;
      return {
        type: input.type,
        title: 'Ceramic / Vitrified Tile Estimation',
        formula: `Tiles = (Area × (1 + Wastage)) / (${tileL}m × ${tileW}m)`,
        explanation:
          'Computes exact tile piece count, carton boxes, polymer tile adhesive (4.5 kg/m²), and epoxy/cement grout.',
        dimensionsMetres: { lengthM: r2(lengthM), widthM: r2(widthM), heightOrThicknessM: 0 },
        primaryOutput: {
          netQuantity: r2(netArea),
          grossQuantity: r2(grossArea),
          unit: 'm²',
          imperialEquivalent: r2(sqmToSqft(grossArea)),
          imperialUnit: 'ft²',
        },
        wastagePercent,
        materials: [
          { item: `Tiles (${Math.round(tileL * 1000)}×${Math.round(tileW * 1000)} mm)`, quantity: tileCount, unit: 'tiles' },
          { item: 'Cartons (4 tiles/box ref)', quantity: boxes, unit: 'boxes' },
          { item: 'Tile Adhesive (20 kg bags)', quantity: adhesiveBags20Kg, unit: 'bags' },
          { item: 'Joint Grout', quantity: groutKg, unit: 'kg' },
        ],
        estimatedCostInr: r2(grossArea * rate),
        rateAssumedInr: rate,
        rateUnit: 'INR / m²',
      };
    }

    case 'wall-area': {
      const grossWall = lengthM * widthM * count;
      const netWall = Math.max(0, grossWall - deductionSqm);
      const rate = input.unitRateInr ?? 140;
      return {
        type: input.type,
        title: 'Net Wall Surface Area Calculation',
        formula: 'Net Area = (Length × Height × Walls) - Openings (Doors/Windows)',
        explanation:
          'Calculates gross and net wall elevation area after subtracting door, window, and ventilator openings.',
        dimensionsMetres: { lengthM: r2(lengthM), widthM: r2(widthM), heightOrThicknessM: 0 },
        primaryOutput: {
          netQuantity: r2(netWall),
          grossQuantity: r2(grossWall),
          unit: 'm²',
          imperialEquivalent: r2(sqmToSqft(netWall)),
          imperialUnit: 'ft²',
        },
        wastagePercent,
        materials: [
          { item: 'Gross Wall Area', quantity: r2(grossWall), unit: 'm²', secondaryQuantity: r2(sqmToSqft(grossWall)), secondaryUnit: 'ft²' },
          { item: 'Openings Deducted', quantity: r2(deductionSqm), unit: 'm²' },
          { item: 'Net Paintable / Finish Area', quantity: r2(netWall), unit: 'm²', secondaryQuantity: r2(sqmToSqft(netWall)), secondaryUnit: 'ft²' },
        ],
        estimatedCostInr: r2(netWall * rate),
        rateAssumedInr: rate,
        rateUnit: 'INR / m²',
      };
    }

    case 'roofing': {
      const pitchDeg = Math.min(60, Math.max(0, input.roofPitchDeg ?? 18));
      const pitchRad = (pitchDeg * Math.PI) / 180;
      const planArea = lengthM * widthM * count;
      const slopedArea = planArea / Math.cos(pitchRad);
      const grossArea = slopedArea * factor;
      // Standard corrugated/profile sheet effective coverage 1.0m × 3.0m = 3.0 m²
      const sheets = Math.ceil(grossArea / 3.0);
      const fasteners = Math.ceil(grossArea * 7);
      const rate = input.unitRateInr ?? 720;
      return {
        type: input.type,
        title: 'Pitched / Flat Roofing Area & Sheet Count',
        formula: `Sloped Area = Plan Area / cos(${pitchDeg}°) = Plan Area × ${r2(1 / Math.cos(pitchRad))}`,
        explanation:
          'Applies trigonometric slope multiplier sec(pitch) to plan footprint to derive true roofing area, sheet count, and self-drilling fasteners.',
        dimensionsMetres: { lengthM: r2(lengthM), widthM: r2(widthM), heightOrThicknessM: 0 },
        primaryOutput: {
          netQuantity: r2(slopedArea),
          grossQuantity: r2(grossArea),
          unit: 'm²',
          imperialEquivalent: r2(sqmToSqft(grossArea)),
          imperialUnit: 'ft²',
        },
        wastagePercent,
        materials: [
          { item: 'Horizontal Plan Footprint', quantity: r2(planArea), unit: 'm²' },
          { item: 'Roofing Sheets (1m × 3m effective)', quantity: sheets, unit: 'sheets' },
          { item: 'Roofing Screws / Fasteners', quantity: fasteners, unit: 'nos' },
        ],
        estimatedCostInr: r2(grossArea * rate),
        rateAssumedInr: rate,
        rateUnit: 'INR / m²',
      };
    }
  }
}
