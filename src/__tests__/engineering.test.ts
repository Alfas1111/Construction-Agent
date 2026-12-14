import { describe, expect, it } from 'vitest';
import { calculateConcreteMix } from '@/lib/engineering/concrete-mix';
import { calculateQuantity, CALCULATOR_CATALOG, toMetres } from '@/lib/engineering/quantity-calculators';
import { estimateConstructionCost } from '@/lib/engineering/cost-estimator';
import { assessProjectRisk, forecastMaterialPrice } from '@/lib/engineering/analytics';
import { hashPassword, signSessionToken, verifyPassword, verifySessionToken } from '@/lib/security/auth';

describe('Concrete Mix Design Engine (IS 456 / IS 10262)', () => {
  it('uses nominal mix for M15 flooring and produces positive realistic quantities', () => {
    const res = calculateConcreteMix({
      grade: 'M15',
      volumeM3: 10,
      cementType: 'OPC_53',
      sandType: 'RIVER_SAND',
      aggregateSizeMm: 20,
      waterCementRatio: 0.55,
      application: 'FLOORING',
      wastagePercent: 5,
    });
    expect(res.methodology).toBe('NOMINAL_MIX');
    expect(res.totalVolumeWithWastageM3).toBe(10.5);
    expect(res.totals.cementBags).toBeGreaterThan(55);
    expect(res.totals.sandM3).toBeGreaterThan(4);
    expect(res.totals.aggregateM3).toBeGreaterThan(8);
  });

  it('enforces Design Mix for M25+ even if nominal is requested and warns clearly', () => {
    const res = calculateConcreteMix({
      grade: 'M25',
      volumeM3: 12,
      cementType: 'OPC_53',
      sandType: 'M_SAND',
      aggregateSizeMm: 20,
      waterCementRatio: 0.45,
      application: 'COLUMN',
      methodPreference: 'NOMINAL',
    });
    expect(res.methodology).toBe('DESIGN_MIX');
    expect(res.targetMeanStrengthMpa).toBeCloseTo(31.6, 1);
    expect(res.warnings.some((w) => w.includes('IS 456'))).toBe(true);
    expect(res.perM3.cementKg).toBeGreaterThanOrEqual(320);
  });

  it('caps excessive W/C ratio per IS 456 Table 5 durability limits', () => {
    const res = calculateConcreteMix({
      grade: 'M30',
      volumeM3: 5,
      cementType: 'PPC',
      sandType: 'M_SAND',
      aggregateSizeMm: 20,
      waterCementRatio: 0.65,
      application: 'RETAINING_WALL',
    });
    expect(res.effectiveWcRatio).toBe(0.45);
    expect(res.warnings.length).toBeGreaterThan(0);
  });

  it('rejects non-positive concrete volume', () => {
    expect(() =>
      calculateConcreteMix({
        grade: 'M20',
        volumeM3: 0,
        cementType: 'OPC_53',
        sandType: 'M_SAND',
        aggregateSizeMm: 20,
        waterCementRatio: 0.5,
        application: 'SLAB',
      })
    ).toThrow();
  });
});

describe('Material Quantity Calculators (All 11 types)', () => {
  it('converts length units accurately', () => {
    expect(toMetres(1000, 'mm')).toBeCloseTo(1, 5);
    expect(toMetres(10, 'ft')).toBeCloseTo(3.048, 3);
    expect(toMetres(12, 'in')).toBeCloseTo(0.3048, 4);
  });

  it('runs every calculator in CALCULATOR_CATALOG cleanly', () => {
    for (const calc of CALCULATOR_CATALOG) {
      const res = calculateQuantity({
        type: calc.id,
        unit: 'm',
        length: 10,
        width: 4,
        heightOrThickness: calc.id === 'plastering' ? 0.015 : 0.2,
        count: 1,
      });
      expect(res.primaryOutput.grossQuantity).toBeGreaterThan(0);
      expect(res.materials.length).toBeGreaterThan(0);
      expect(res.estimatedCostInr).toBeGreaterThan(0);
    }
  });
});

describe('Construction Cost Estimator & Risk/Forecast Analytics', () => {
  it('computes detailed BOQ cost estimate and updates immediately on price override', () => {
    const base = estimateConstructionCost({
      buildingType: 'RESIDENTIAL_VILLA',
      location: 'Kochi',
      builtUpAreaSqft: 2400,
      floors: 2,
      quality: 'STANDARD',
    });
    const higherCement = estimateConstructionCost({
      buildingType: 'RESIDENTIAL_VILLA',
      location: 'Kochi',
      builtUpAreaSqft: 2400,
      floors: 2,
      quality: 'STANDARD',
      overrides: { cementPerBag: 520 },
    });
    expect(base.breakdown.length).toBe(12);
    expect(higherCement.totalEstimatedBudgetInr).toBeGreaterThan(base.totalEstimatedBudgetInr);
  });

  it('forecasts upward trend and flags high-risk project signals', () => {
    const forecast = forecastMaterialPrice('Cement', [
      { date: '2026-10-01', price: 390 },
      { date: '2026-10-15', price: 405 },
      { date: '2026-11-01', price: 420 },
    ]);
    expect(forecast.trendDirection).toBe('UP');
    expect(forecast.projected30DayPrice).toBeGreaterThan(420);

    const risk = assessProjectRisk({
      budgetInr: 10_000_000,
      spentInr: 7_500_000,
      progressPercent: 40,
      overdueTasks: 4,
      totalTasks: 10,
      openDefectsHighSeverity: 2,
    });
    expect(risk.riskLevel === 'HIGH' || risk.riskLevel === 'CRITICAL').toBe(true);
    expect(risk.costPerformanceIndex).toBeLessThan(0.85);
  });
});

describe('Authentication & Session Security', () => {
  it('hashes passwords securely and verifies signed tokens', () => {
    const hash = hashPassword('StrongPass!123');
    expect(verifyPassword('StrongPass!123', hash)).toBe(true);
    expect(verifyPassword('WrongPass', hash)).toBe(false);

    const token = signSessionToken({ userId: 'u1', email: 'eng@buildwise.ai', role: 'engineer' });
    const parsed = verifySessionToken(token);
    expect(parsed?.userId).toBe('u1');
    expect(verifySessionToken(token + 'tampered')).toBeNull();
  });
});
