'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Droplets,
  FileDown,
  GitCompare,
  History,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';
import {
  AggregateSizeMm,
  CementType,
  ConcreteApplication,
  ConcreteGrade,
  ConcreteMixInput,
  ConcreteMixResult,
  MixMethodPreference,
  SandType,
} from '@/lib/engineering/concrete-mix';
import { downloadBuildWisePdf } from '@/lib/reports/export-pdf';

interface SavedConcreteRecord {
  id: string;
  title: string;
  grade: string;
  volumeM3: number;
  input: ConcreteMixInput;
  result: ConcreteMixResult;
  createdAt: string;
}

export default function ConcreteMixPage() {
  const { authenticated, addToast } = useBuildWise();

  const [form, setForm] = useState<ConcreteMixInput>({
    grade: 'M25',
    volumeM3: 15,
    cementType: 'OPC_53',
    sandType: 'M_SAND',
    aggregateSizeMm: 20,
    waterCementRatio: 0.45,
    application: 'SLAB',
    wastagePercent: 5,
    methodPreference: 'AUTO',
    unitRates: {
      cementPerBag: 425,
      sandPerM3: 1950,
      aggregatePerM3: 1650,
      waterPer1000L: 120,
    },
  });

  const [title, setTitle] = useState('');
  const [result, setResult] = useState<ConcreteMixResult | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [history, setHistory] = useState<SavedConcreteRecord[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  async function runCalculation(save = false) {
    setCalculating(true);
    try {
      const res = await fetch('/api/concrete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: form, save, title }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast({ title: 'Calculation Error', message: data.error, variant: 'error' });
        return;
      }
      setResult(data.result);
      if (save) {
        addToast({ title: 'Mix Design Saved', message: 'Added to your calculation history.', variant: 'success' });
        loadHistory();
      }
    } finally {
      setCalculating(false);
    }
  }

  async function loadHistory() {
    if (!authenticated) return;
    const res = await fetch('/api/concrete');
    if (res.ok) {
      const d = await res.json();
      setHistory(d.history || []);
    }
  }

  useEffect(() => {
    runCalculation(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated]);

  function toggleCompare(id: string) {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 2 ? [prev[1], id] : [...prev, id]
    );
  }

  const comparedRecords = history.filter((h) => compareIds.includes(h.id));

  function handleExportPdf() {
    if (!result) return;
    downloadBuildWisePdf({
      title: `Concrete Mix Design Report — ${result.input.grade}`,
      subtitle: `${result.methodologyLabel} | Application: ${result.input.application.replace('_', ' ')}`,
      fileName: `buildwise-concrete-${result.input.grade}-${result.netVolumeM3}m3.pdf`,
      sections: [
        {
          heading: 'Design Parameters',
          rows: [
            ['Concrete Grade', `${result.input.grade} (fck = ${result.characteristicStrengthMpa} MPa)`],
            ['Target Mean Strength (28d)', `${result.targetMeanStrengthMpa} MPa`],
            ['Methodology', result.methodologyLabel],
            ['Cement & Sand Type', `${result.input.cementType} / ${result.input.sandType}`],
            ['Aggregate Max Size', `${result.input.aggregateSizeMm} mm`],
            ['Effective W/C Ratio', `${result.effectiveWcRatio} (IS 456 Max: ${result.maxPermissibleWcRatio})`],
            ['Net / Gross Volume', `${result.netVolumeM3} m³ / ${result.totalVolumeWithWastageM3} m³ (+${result.wastagePercent}% wastage)`],
          ],
        },
      ],
      table: {
        head: ['Material', 'Per 1 m³', 'Total Required', 'Est. Cost (INR)'],
        body: [
          ['Cement (50 kg bags)', `${result.perM3.cementBags} bags (${result.perM3.cementKg} kg)`, `${result.totals.cementBags} bags (${result.totals.cementKg} kg)`, `INR ${result.estimatedCost.cementCost.toLocaleString('en-IN')}`],
          ['Fine Aggregate (Sand)', `${result.perM3.sandM3} m³`, `${result.totals.sandM3} m³ (${result.totals.sandCft} cu.ft)`, `INR ${result.estimatedCost.sandCost.toLocaleString('en-IN')}`],
          ['Coarse Aggregate', `${result.perM3.aggregateM3} m³`, `${result.totals.aggregateM3} m³ (${result.totals.aggregateCft} cu.ft)`, `INR ${result.estimatedCost.aggregateCost.toLocaleString('en-IN')}`],
          ['Mixing Water', `${result.perM3.waterLitres} L`, `${result.totals.waterLitres} L`, `INR ${result.estimatedCost.waterCost.toLocaleString('en-IN')}`],
        ],
      },
      assumptions: result.assumptions,
      disclaimer: result.engineeringDisclaimer,
    });
  }

  return (
    <AppShell
      title="AI Concrete Mix Designer"
      subtitle="Validated IS 456:2000 & IS 10262:2019 deterministic concrete proportioning"
      backgroundClass="bw-ambient-graphite bw-blueprint-pattern"
    >
      <div className="space-y-6">
        {/* Architectural Header Banner */}
        <div className="relative bw-card overflow-hidden p-5 sm:p-6">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-20"
            style={{ backgroundImage: "url('/images/concrete-structure.jpg')" }}
            aria-hidden="true"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#E32636]">
                Deterministic IS-Code Engine
              </span>
              <h2 className="text-xl font-bold text-white mt-0.5">
                Nominal Mix vs Laboratory Design Mix Engineering
              </h2>
              <p className="text-xs text-[#C7C9D1] max-w-2xl mt-1">
                Separates nominal proportions (M10–M20 ordinary work) from IS 10262:2019 absolute-volume design mixes (M25+ and critical structural RCC).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={handleExportPdf} disabled={!result} className="bw-btn-secondary px-3.5 py-2 text-xs flex items-center gap-1.5">
                <FileDown className="w-3.5 h-3.5 text-[#E32636]" /> Export PDF
              </button>
              <button
                onClick={() => runCalculation(true)}
                disabled={calculating}
                className="bw-btn-primary px-3.5 py-2 text-xs flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save to History
              </button>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Input Panel */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCalculation(false);
            }}
            className="lg:col-span-5 bw-card p-5 space-y-4 h-fit"
          >
            <h3 className="text-sm font-bold text-white border-b border-[#303238] pb-2.5">
              Mix & Structural Parameters
            </h3>

            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1">Calculation Label (for saving)</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bw-input"
                placeholder="e.g., Level 5 Column Pour M30"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Concrete Grade</label>
                <select
                  value={form.grade}
                  onChange={(e) => setForm({ ...form, grade: e.target.value as ConcreteGrade })}
                  className="bw-input"
                >
                  {(['M10', 'M15', 'M20', 'M25', 'M30', 'M35', 'M40', 'M45', 'M50'] as ConcreteGrade[]).map((g) => (
                    <option key={g} value={g}>
                      {g} ({parseInt(g.slice(1), 10)} MPa)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Wet Volume (m³)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={form.volumeM3}
                  onChange={(e) => setForm({ ...form, volumeM3: Number(e.target.value) })}
                  className="bw-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Structural Application</label>
                <select
                  value={form.application}
                  onChange={(e) => setForm({ ...form, application: e.target.value as ConcreteApplication })}
                  className="bw-input"
                >
                  <option value="FOUNDATION">Foundation</option>
                  <option value="FOOTING">Footing</option>
                  <option value="SLAB">Slab</option>
                  <option value="BEAM">Beam</option>
                  <option value="COLUMN">Column</option>
                  <option value="FLOORING">Flooring (PCC)</option>
                  <option value="RETAINING_WALL">Retaining Wall</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Mix Methodology</label>
                <select
                  value={form.methodPreference}
                  onChange={(e) => setForm({ ...form, methodPreference: e.target.value as MixMethodPreference })}
                  className="bw-input"
                >
                  <option value="AUTO">Auto (IS 456 Code Rule)</option>
                  <option value="DESIGN">Force Design Mix (IS 10262)</option>
                  <option value="NOMINAL">Nominal (≤ M20 only)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Cement Type</label>
                <select
                  value={form.cementType}
                  onChange={(e) => setForm({ ...form, cementType: e.target.value as CementType })}
                  className="bw-input"
                >
                  <option value="OPC_53">OPC 53 Grade</option>
                  <option value="OPC_43">OPC 43 Grade</option>
                  <option value="OPC_33">OPC 33 Grade</option>
                  <option value="PPC">PPC (Blended)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Fine Aggregate (Sand)</label>
                <select
                  value={form.sandType}
                  onChange={(e) => setForm({ ...form, sandType: e.target.value as SandType })}
                  className="bw-input"
                >
                  <option value="M_SAND">M-Sand (Manufactured)</option>
                  <option value="RIVER_SAND">River Sand</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Agg. Size</label>
                <select
                  value={form.aggregateSizeMm}
                  onChange={(e) => setForm({ ...form, aggregateSizeMm: Number(e.target.value) as AggregateSizeMm })}
                  className="bw-input"
                >
                  <option value={10}>10 mm</option>
                  <option value={20}>20 mm</option>
                  <option value={40}>40 mm</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">W/C Ratio</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.30"
                  max="0.75"
                  value={form.waterCementRatio}
                  onChange={(e) => setForm({ ...form, waterCementRatio: Number(e.target.value) })}
                  className="bw-input"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Wastage %</label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  max="25"
                  value={form.wastagePercent}
                  onChange={(e) => setForm({ ...form, wastagePercent: Number(e.target.value) })}
                  className="bw-input"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#303238]">
              <p className="text-[11px] font-semibold text-[#A5A5A5] mb-2">Local Rate Assumptions (INR)</p>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-[#A5A5A5]">Cement / Bag</label>
                  <input
                    type="number"
                    value={form.unitRates?.cementPerBag}
                    onChange={(e) =>
                      setForm({ ...form, unitRates: { ...form.unitRates, cementPerBag: Number(e.target.value) } })
                    }
                    className="bw-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#A5A5A5]">Sand / m³</label>
                  <input
                    type="number"
                    value={form.unitRates?.sandPerM3}
                    onChange={(e) =>
                      setForm({ ...form, unitRates: { ...form.unitRates, sandPerM3: Number(e.target.value) } })
                    }
                    className="bw-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#A5A5A5]">Agg. / m³</label>
                  <input
                    type="number"
                    value={form.unitRates?.aggregatePerM3}
                    onChange={(e) =>
                      setForm({ ...form, unitRates: { ...form.unitRates, aggregatePerM3: Number(e.target.value) } })
                    }
                    className="bw-input text-xs"
                  />
                </div>
              </div>
            </div>

            <button type="submit" disabled={calculating} className="bw-btn-primary w-full py-2.5 text-sm">
              {calculating ? 'Computing...' : 'Calculate Concrete Mix'}
            </button>
          </form>

          {/* Output Panel */}
          <div className="lg:col-span-7 space-y-5">
            {result && (
              <>
                {/* Visual Quantity Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bw-card p-4 border-t-2 border-t-[#E32636]">
                    <div className="flex items-center justify-between text-xs text-[#A5A5A5]">
                      <span>Cement</span>
                      <Boxes className="w-4 h-4 text-[#E32636]" />
                    </div>
                    <p className="text-2xl font-extrabold text-white mt-1 font-tech">{result.totals.cementBags}</p>
                    <p className="text-[11px] text-[#A5A5A5]">50 kg bags ({result.totals.cementKg} kg)</p>
                  </div>
                  <div className="bw-card p-4 border-t-2 border-t-[#F59E0B]">
                    <div className="flex items-center justify-between text-xs text-[#A5A5A5]">
                      <span>Fine Sand</span>
                      <Boxes className="w-4 h-4 text-[#F59E0B]" />
                    </div>
                    <p className="text-2xl font-extrabold text-white mt-1 font-tech">{result.totals.sandM3} m³</p>
                    <p className="text-[11px] text-[#A5A5A5]">{result.totals.sandCft} cu.ft</p>
                  </div>
                  <div className="bw-card p-4 border-t-2 border-t-[#38BDF8]">
                    <div className="flex items-center justify-between text-xs text-[#A5A5A5]">
                      <span>Coarse Agg.</span>
                      <Boxes className="w-4 h-4 text-[#38BDF8]" />
                    </div>
                    <p className="text-2xl font-extrabold text-white mt-1 font-tech">{result.totals.aggregateM3} m³</p>
                    <p className="text-[11px] text-[#A5A5A5]">{result.totals.aggregateCft} cu.ft</p>
                  </div>
                  <div className="bw-card p-4 border-t-2 border-t-emerald-500">
                    <div className="flex items-center justify-between text-xs text-[#A5A5A5]">
                      <span>Water</span>
                      <Droplets className="w-4 h-4 text-emerald-400" />
                    </div>
                    <p className="text-2xl font-extrabold text-white mt-1 font-tech">{result.totals.waterLitres} L</p>
                    <p className="text-[11px] text-[#A5A5A5]">W/C {result.effectiveWcRatio}</p>
                  </div>
                </div>

                {/* Warnings if any */}
                {result.warnings.length > 0 && (
                  <div className="bw-card p-4 bg-[#E32636]/10 border-[#E32636]/40 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#FF8C94]">
                      <AlertTriangle className="w-4 h-4 text-[#E32636]" />
                      <span>IS 456 / Durability Advisory</span>
                    </div>
                    {result.warnings.map((w) => (
                      <p key={w} className="text-xs text-[#E5E7EB]">
                        • {w}
                      </p>
                    ))}
                  </div>
                )}

                {/* Detailed Breakdown */}
                <div className="bw-card p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#303238] pb-3">
                    <div>
                      <span className="text-xs font-bold text-[#E32636] uppercase">{result.methodologyLabel}</span>
                      <h3 className="text-lg font-bold text-white">
                        Estimated Material Cost: ₹{result.estimatedCost.totalMaterialCost.toLocaleString('en-IN')}
                      </h3>
                    </div>
                    <div className="text-right text-xs text-[#A5A5A5]">
                      <div>₹{result.estimatedCost.costPerM3.toLocaleString('en-IN')} / m³ (materials only)</div>
                      <div>Target 28d Mean Strength: {result.targetMeanStrengthMpa} MPa</div>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                      <span className="text-[#A5A5A5]">Proportion by Weight (Per m³)</span>
                      <p className="font-bold text-white mt-0.5">{result.perM3.mixRatioByWeight}</p>
                    </div>
                    <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                      <span className="text-[#A5A5A5]">Gross Pour Volume (+{result.wastagePercent}% wastage)</span>
                      <p className="font-bold text-white mt-0.5">
                        {result.totalVolumeWithWastageM3} m³ (Net {result.netVolumeM3} m³)
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-white mb-2">Assumptions & Basis</p>
                    <ul className="space-y-1 text-xs text-[#A5A5A5]">
                      {result.assumptions.map((a) => (
                        <li key={a} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 rounded bg-[#14161B] border border-[#303238] flex items-start gap-2.5 text-xs text-[#D4D4D8]">
                    <ShieldAlert className="w-4 h-4 text-[#E32636] shrink-0 mt-0.5" />
                    <span>{result.engineeringDisclaimer}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Saved History & Comparison */}
        {authenticated && history.length > 0 && (
          <div className="bw-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <History className="w-4 h-4 text-[#E32636]" />
                Saved Concrete Mix Calculations (Select up to 2 to compare)
              </h3>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {history.map((item) => {
                const selected = compareIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-lg border transition-colors ${
                      selected ? 'border-[#E32636] bg-[#E32636]/10' : 'border-[#303238] bg-[#101114]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-white">{item.title}</p>
                        <p className="text-[11px] text-[#A5A5A5]">
                          {item.grade} • {item.volumeM3} m³ • {item.result.totals.cementBags} bags
                        </p>
                      </div>
                      <button
                        onClick={() => toggleCompare(item.id)}
                        className="text-[11px] px-2 py-1 rounded border border-[#303238] text-[#D4D4D8] hover:border-[#E32636] flex items-center gap-1"
                      >
                        <GitCompare className="w-3 h-3" /> {selected ? 'Selected' : 'Compare'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {comparedRecords.length === 2 && (
              <div className="overflow-x-auto pt-3 border-t border-[#303238]">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#E32636] mb-2">
                  Side-by-Side Mix Comparison
                </h4>
                <table className="w-full text-xs text-left">
                  <thead className="text-[#A5A5A5] border-b border-[#303238]">
                    <tr>
                      <th className="py-2">Metric</th>
                      <th className="py-2">{comparedRecords[0].title}</th>
                      <th className="py-2">{comparedRecords[1].title}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#303238]/60">
                    <tr>
                      <td className="py-2 text-[#A5A5A5]">Grade & Method</td>
                      <td>{comparedRecords[0].grade} ({comparedRecords[0].result.methodology})</td>
                      <td>{comparedRecords[1].grade} ({comparedRecords[1].result.methodology})</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-[#A5A5A5]">Total Cement Bags</td>
                      <td>{comparedRecords[0].result.totals.cementBags} bags</td>
                      <td>{comparedRecords[1].result.totals.cementBags} bags</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-[#A5A5A5]">Sand / Aggregate</td>
                      <td>{comparedRecords[0].result.totals.sandM3} / {comparedRecords[0].result.totals.aggregateM3} m³</td>
                      <td>{comparedRecords[1].result.totals.sandM3} / {comparedRecords[1].result.totals.aggregateM3} m³</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-[#A5A5A5]">Est. Material Cost</td>
                      <td className="font-bold text-white">₹{comparedRecords[0].result.estimatedCost.totalMaterialCost.toLocaleString('en-IN')}</td>
                      <td className="font-bold text-white">₹{comparedRecords[1].result.estimatedCost.totalMaterialCost.toLocaleString('en-IN')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
