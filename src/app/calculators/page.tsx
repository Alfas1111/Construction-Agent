'use client';

import React, { useEffect, useState } from 'react';
import { Calculator, FileDown, Save } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';
import {
  CALCULATOR_CATALOG,
  CalculatorType,
  LengthUnit,
  QuantityInput,
  QuantityResult,
} from '@/lib/engineering/quantity-calculators';
import { downloadBuildWisePdf } from '@/lib/reports/export-pdf';

export default function CalculatorsPage() {
  const { authenticated, addToast } = useBuildWise();
  const [activeType, setActiveType] = useState<CalculatorType>('brickwork');
  const [unit, setUnit] = useState<LengthUnit>('m');
  const [length, setLength] = useState(12);
  const [width, setWidth] = useState(3);
  const [thickness, setThickness] = useState(0.23);
  const [count, setCount] = useState(1);
  const [wastage, setWastage] = useState(5);
  const [deductionSqm, setDeductionSqm] = useState(2.4);
  const [coats, setCoats] = useState(2);
  const [roofPitch, setRoofPitch] = useState(18);
  const [barDiameterMm, setBarDiameterMm] = useState(12);
  const [steelRatio, setSteelRatio] = useState(95);
  const [tileL, setTileL] = useState(600);
  const [tileW, setTileW] = useState(600);
  const [mixRatio, setMixRatio] = useState<QuantityInput['mixRatio']>('1:6');
  const [result, setResult] = useState<QuantityResult | null>(null);

  const meta = CALCULATOR_CATALOG.find((c) => c.id === activeType)!;

  async function runCalc(save = false) {
    const payload: QuantityInput = {
      type: activeType,
      unit,
      length,
      width,
      heightOrThickness: thickness,
      count,
      wastagePercent: wastage,
      deductionAreaSqm: deductionSqm,
      coats,
      roofPitchDeg: roofPitch,
      barDiameterMm,
      steelRatioKgPerM3: steelRatio,
      tileLengthMm: tileL,
      tileWidthMm: tileW,
      mixRatio,
    };

    const res = await fetch('/api/calculators', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: payload, save }),
    });
    const d = await res.json();
    if (!res.ok) {
      addToast({ title: 'Validation Error', message: d.error, variant: 'error' });
      return;
    }
    setResult(d.result);
    if (save) {
      addToast({ title: 'Calculation Saved', message: d.result.title, variant: 'success' });
    }
  }

  useEffect(() => {
    setWastage(meta.defaultWastage);
    if (activeType === 'plastering') setThickness(unit === 'mm' ? 15 : unit === 'ft' ? 0.05 : 0.015);
    else if (activeType === 'brickwork' || activeType === 'blockwork') setThickness(unit === 'mm' ? 200 : unit === 'ft' ? 0.75 : 0.2);
    else if (activeType === 'flooring') setThickness(unit === 'mm' ? 50 : unit === 'ft' ? 0.16 : 0.05);
    else if (activeType === 'excavation') setThickness(unit === 'mm' ? 1500 : unit === 'ft' ? 5 : 1.5);
    else if (activeType === 'concrete-volume' || activeType === 'steel') setThickness(unit === 'mm' ? 150 : unit === 'ft' ? 0.5 : 0.15);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeType]);

  useEffect(() => {
    runCalc(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeType]);

  function handlePdf() {
    if (!result) return;
    downloadBuildWisePdf({
      title: result.title,
      subtitle: `Unit System: ${unit.toUpperCase()} | Wastage Allowance: ${result.wastagePercent}%`,
      fileName: `buildwise-calc-${result.type}.pdf`,
      sections: [
        {
          heading: 'Calculation Formula & Output',
          rows: [
            ['Formula', result.formula],
            ['Net Quantity', `${result.primaryOutput.netQuantity} ${result.primaryOutput.unit}`],
            ['Gross Quantity (with wastage)', `${result.primaryOutput.grossQuantity} ${result.primaryOutput.unit}`],
            ['Imperial Equivalent', `${result.primaryOutput.imperialEquivalent} ${result.primaryOutput.imperialUnit}`],
            ['Estimated Cost', `INR ${result.estimatedCostInr.toLocaleString('en-IN')} (@ ${result.rateAssumedInr} ${result.rateUnit})`],
          ],
        },
      ],
      table: {
        head: ['Material Item', 'Quantity', 'Unit'],
        body: result.materials.map((m) => [m.item, m.quantity, m.unit]),
      },
      assumptions: [result.explanation],
    });
  }

  return (
    <AppShell
      title="Material Quantity Calculators"
      subtitle="11 engineering takeoff tools with metric/imperial unit conversion & wastage control"
    >
      <div className="space-y-6">
        {/* 11-Calculator Selector Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {CALCULATOR_CATALOG.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveType(c.id)}
              className={`px-3 py-2.5 text-xs font-semibold text-left border transition-colors ${
                activeType === c.id
                  ? 'bg-[#E32636] border-[#E32636] text-white'
                  : 'bg-[#191A1E] border-[#303238] text-[#A5A5A5] hover:text-white'
              }`}
              style={{ borderRadius: 'var(--bw-radius-sm)' }}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCalc(false);
            }}
            className="lg:col-span-5 bw-card p-5 space-y-4 h-fit"
          >
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Calculator className="w-4 h-4 text-[#E32636]" />
                {meta.label}
              </h2>
              <p className="text-xs text-[#A5A5A5] mt-0.5">{meta.shortDesc}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Dimension Unit</label>
                <select value={unit} onChange={(e) => setUnit(e.target.value as LengthUnit)} className="bw-input text-xs">
                  <option value="m">Metres (m)</option>
                  <option value="mm">Millimetres (mm)</option>
                  <option value="ft">Feet (ft)</option>
                  <option value="in">Inches (in)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Count / Multiplier</label>
                <input
                  type="number"
                  min="1"
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="bw-input text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Length ({unit})</label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  value={length}
                  onChange={(e) => setLength(Number(e.target.value))}
                  className="bw-input text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Width / Height ({unit})</label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value))}
                  className="bw-input text-xs"
                />
              </div>
            </div>

            {meta.needsThickness && (
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">
                  {meta.thicknessLabel} ({unit})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.001"
                  value={thickness}
                  onChange={(e) => setThickness(Number(e.target.value))}
                  className="bw-input text-xs"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Wastage (%)</label>
                <input
                  type="number"
                  min="0"
                  max="35"
                  value={wastage}
                  onChange={(e) => setWastage(Number(e.target.value))}
                  className="bw-input text-xs"
                />
              </div>
              {['brickwork', 'blockwork', 'plastering', 'painting', 'wall-area'].includes(activeType) && (
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Openings Deduction (m²)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={deductionSqm}
                    onChange={(e) => setDeductionSqm(Number(e.target.value))}
                    className="bw-input text-xs"
                  />
                </div>
              )}
              {activeType === 'painting' && (
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Coats</label>
                  <input type="number" min="1" max="5" value={coats} onChange={(e) => setCoats(Number(e.target.value))} className="bw-input text-xs" />
                </div>
              )}
              {activeType === 'roofing' && (
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Roof Pitch (deg)</label>
                  <input type="number" min="0" max="60" value={roofPitch} onChange={(e) => setRoofPitch(Number(e.target.value))} className="bw-input text-xs" />
                </div>
              )}
              {activeType === 'steel' && (
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Steel Density (kg/m³)</label>
                  <input type="number" min="20" max="300" value={steelRatio} onChange={(e) => setSteelRatio(Number(e.target.value))} className="bw-input text-xs" />
                </div>
              )}
            </div>

            {activeType === 'steel' && (
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Reference Bar Diameter (mm)</label>
                <select value={barDiameterMm} onChange={(e) => setBarDiameterMm(Number(e.target.value))} className="bw-input text-xs">
                  {[8, 10, 12, 16, 20, 25, 32].map((d) => (
                    <option key={d} value={d}>
                      {d} mm TMT
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeType === 'tile' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Tile Length (mm)</label>
                  <input type="number" value={tileL} onChange={(e) => setTileL(Number(e.target.value))} className="bw-input text-xs" />
                </div>
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Tile Width (mm)</label>
                  <input type="number" value={tileW} onChange={(e) => setTileW(Number(e.target.value))} className="bw-input text-xs" />
                </div>
              </div>
            )}

            {['concrete-volume', 'brickwork', 'plastering'].includes(activeType) && (
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Mix / Mortar Ratio</label>
                <select
                  value={mixRatio}
                  onChange={(e) => setMixRatio(e.target.value as QuantityInput['mixRatio'])}
                  className="bw-input text-xs"
                >
                  {activeType === 'concrete-volume' ? (
                    <>
                      <option value="1:1.5:3">1:1.5:3 (M20 Nominal)</option>
                      <option value="1:2:4">1:2:4 (M15 Nominal)</option>
                      <option value="1:3:6">1:3:6 (M10 Nominal)</option>
                    </>
                  ) : (
                    <>
                      <option value="1:4">1:4 Rich Mortar</option>
                      <option value="1:5">1:5 Standard Mortar</option>
                      <option value="1:6">1:6 Masonry/Plaster Mortar</option>
                    </>
                  )}
                </select>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button type="submit" className="bw-btn-primary flex-1 py-2.5 text-xs">
                Calculate Quantity
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!authenticated) {
                    addToast({ title: 'Sign in required', message: 'Sign in to save calculations.', variant: 'error' });
                    return;
                  }
                  runCalc(true);
                }}
                className="bw-btn-secondary px-3 py-2.5 text-xs flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5 text-[#E32636]" /> Save
              </button>
              <button type="button" onClick={handlePdf} disabled={!result} className="bw-btn-secondary px-3 py-2.5 text-xs flex items-center gap-1">
                <FileDown className="w-3.5 h-3.5 text-[#E32636]" /> PDF
              </button>
            </div>
          </form>

          {/* Output Display */}
          <div className="lg:col-span-7 space-y-5">
            {result && (
              <>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="bw-card p-4 border-l-4 border-l-[#E32636]">
                    <span className="text-xs text-[#A5A5A5]">Gross Output (+{result.wastagePercent}%)</span>
                    <p className="text-2xl font-extrabold text-white mt-1 font-tech">
                      {result.primaryOutput.grossQuantity} {result.primaryOutput.unit}
                    </p>
                    <p className="text-[11px] text-[#A5A5A5]">Net: {result.primaryOutput.netQuantity} {result.primaryOutput.unit}</p>
                  </div>
                  <div className="bw-card p-4">
                    <span className="text-xs text-[#A5A5A5]">Imperial Equivalent</span>
                    <p className="text-2xl font-extrabold text-white mt-1 font-tech">
                      {result.primaryOutput.imperialEquivalent} {result.primaryOutput.imperialUnit}
                    </p>
                  </div>
                  <div className="bw-card p-4">
                    <span className="text-xs text-[#A5A5A5]">Estimated Material Cost</span>
                    <p className="text-2xl font-extrabold text-white mt-1 font-tech">
                      ₹{result.estimatedCostInr.toLocaleString('en-IN')}
                    </p>
                    <p className="text-[11px] text-[#A5A5A5]">Rate: ₹{result.rateAssumedInr} ({result.rateUnit})</p>
                  </div>
                </div>

                <div className="bw-card p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-white">{result.title}</h3>
                    <p className="text-xs text-[#E32636] font-mono mt-1">{result.formula}</p>
                    <p className="text-xs text-[#A5A5A5] mt-1.5">{result.explanation}</p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#101114] text-[#A5A5A5] border-b border-[#303238]">
                        <tr>
                          <th className="px-4 py-2.5">Required Material / Metric</th>
                          <th className="px-4 py-2.5">Quantity</th>
                          <th className="px-4 py-2.5">Secondary Equivalent</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#303238]/60">
                        {result.materials.map((m) => (
                          <tr key={m.item}>
                            <td className="px-4 py-2.5 font-medium text-white">{m.item}</td>
                            <td className="px-4 py-2.5 font-bold text-white">
                              {m.quantity.toLocaleString('en-IN')} {m.unit}
                            </td>
                            <td className="px-4 py-2.5 text-[#A5A5A5]">
                              {m.secondaryQuantity !== undefined ? `${m.secondaryQuantity} ${m.secondaryUnit}` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
