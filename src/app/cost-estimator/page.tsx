'use client';

import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Coins, FileDown, Lightbulb, Save, Sliders } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';
import {
  BuildingType,
  ConstructionQuality,
  CostEstimateResult,
  CostEstimatorInput,
} from '@/lib/engineering/cost-estimator';
import { downloadBuildWisePdf } from '@/lib/reports/export-pdf';

const COLORS = ['#E32636', '#941824', '#F59E0B', '#38BDF8', '#10B981', '#8B5CF6'];

export default function CostEstimatorPage() {
  const { authenticated, addToast } = useBuildWise();

  const [form, setForm] = useState<CostEstimatorInput>({
    buildingType: 'RESIDENTIAL_VILLA',
    location: 'Kochi',
    builtUpAreaSqft: 2400,
    floors: 2,
    quality: 'STANDARD',
    cementPreference: 'OPC_53',
    sandPreference: 'M_SAND',
    overrides: {},
  });

  const [result, setResult] = useState<CostEstimateResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function calculate(save = false, nextInput = form) {
    setLoading(true);
    try {
      const res = await fetch('/api/cost-estimator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: nextInput, save }),
      });
      const d = await res.json();
      if (!res.ok) {
        addToast({ title: 'Estimation Error', message: d.error, variant: 'error' });
        return;
      }
      setResult(d.result);
      if (save) {
        addToast({ title: 'Cost Estimate Saved', message: 'Added to your reports repository.', variant: 'success' });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    calculate(false, form);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateOverride(key: keyof NonNullable<CostEstimatorInput['overrides']>, val: number) {
    const next: CostEstimatorInput = {
      ...form,
      overrides: { ...form.overrides, [key]: val > 0 ? val : undefined },
    };
    setForm(next);
    calculate(false, next);
  }

  function exportPdf() {
    if (!result) return;
    downloadBuildWisePdf({
      title: 'Construction Cost & BOQ Estimation Report',
      subtitle: `${result.input.buildingType.replace('_', ' ')} | ${result.input.builtUpAreaSqft} sq.ft | ${result.input.location}`,
      fileName: `buildwise-cost-estimate-${result.input.location}.pdf`,
      sections: [
        {
          heading: 'Project Summary',
          rows: [
            ['Total Estimated Budget', `INR ${result.totalEstimatedBudgetInr.toLocaleString('en-IN')}`],
            ['Unit Rate', `INR ${result.costPerSqftInr.toLocaleString('en-IN')} / sq.ft`],
            ['Estimated Duration', `${result.estimatedDurationMonths} months`],
            ['Location Index Multiplier', `${result.locationIndexMultiplier}x`],
          ],
        },
      ],
      table: {
        head: ['Line Item', 'Quantity / Scope', 'Amount (INR)', 'Share %'],
        body: result.breakdown.map((b) => [
          b.label,
          b.quantityLabel,
          `INR ${b.amountInr.toLocaleString('en-IN')}`,
          `${b.percentage}%`,
        ]),
      },
    });
  }

  return (
    <AppShell
      title="AI Construction Cost Estimator"
      subtitle="Parametric BOQ generation, trade-wise cost distribution, and live rate recalculation"
    >
      <div className="space-y-6">
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Parameters & Live Overrides */}
          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                calculate(false, form);
              }}
              className="bw-card p-5 space-y-4"
            >
              <h2 className="text-sm font-bold text-white border-b border-[#303238] pb-2">
                Building Specifications
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Building Type</label>
                  <select
                    value={form.buildingType}
                    onChange={(e) => setForm({ ...form, buildingType: e.target.value as BuildingType })}
                    className="bw-input text-xs"
                  >
                    <option value="RESIDENTIAL_VILLA">Residential Villa</option>
                    <option value="APARTMENT_MIDRISE">Apartment Mid-Rise</option>
                    <option value="COMMERCIAL_OFFICE">Commercial Office</option>
                    <option value="WAREHOUSE_INDUSTRIAL">Industrial / Warehouse</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">City / Region</label>
                  <select
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="bw-input text-xs"
                  >
                    {['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kannur', 'Bengaluru', 'Chennai', 'Mumbai', 'Delhi'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Built-Up (sq.ft)</label>
                  <input
                    type="number"
                    min="200"
                    value={form.builtUpAreaSqft}
                    onChange={(e) => setForm({ ...form, builtUpAreaSqft: Number(e.target.value) })}
                    className="bw-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Floors</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={form.floors}
                    onChange={(e) => setForm({ ...form, floors: Number(e.target.value) })}
                    className="bw-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Finish Quality</label>
                  <select
                    value={form.quality}
                    onChange={(e) => setForm({ ...form, quality: e.target.value as ConstructionQuality })}
                    className="bw-input text-xs"
                  >
                    <option value="BASIC">Basic</option>
                    <option value="STANDARD">Standard</option>
                    <option value="PREMIUM">Premium</option>
                    <option value="LUXURY">Luxury</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Cement Grade</label>
                  <select
                    value={form.cementPreference}
                    onChange={(e) => setForm({ ...form, cementPreference: e.target.value as 'OPC_53' | 'OPC_43' | 'PPC' })}
                    className="bw-input text-xs"
                  >
                    <option value="OPC_53">OPC 53</option>
                    <option value="OPC_43">OPC 43</option>
                    <option value="PPC">PPC Blended</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Sand Type</label>
                  <select
                    value={form.sandPreference}
                    onChange={(e) => setForm({ ...form, sandPreference: e.target.value as 'M_SAND' | 'RIVER_SAND' })}
                    className="bw-input text-xs"
                  >
                    <option value="M_SAND">M-Sand</option>
                    <option value="RIVER_SAND">River Sand</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2">
                <button type="submit" disabled={loading} className="bw-btn-primary flex-1 py-2.5 text-xs">
                  Recalculate Budget
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!authenticated) {
                      addToast({ title: 'Sign in required', message: 'Sign in to save cost estimates.', variant: 'error' });
                      return;
                    }
                    calculate(true, form);
                  }}
                  className="bw-btn-secondary px-3.5 py-2.5 text-xs flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5 text-[#E32636]" /> Save
                </button>
                <button
                  type="button"
                  onClick={exportPdf}
                  disabled={!result}
                  className="bw-btn-secondary px-3.5 py-2.5 text-xs flex items-center gap-1.5"
                >
                  <FileDown className="w-3.5 h-3.5 text-[#E32636]" /> PDF
                </button>
              </div>
            </form>

            {/* Instant Rate Override Panel */}
            {result && (
              <div className="bw-card p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Sliders className="w-4 h-4 text-[#E32636]" />
                  <span>Live Material & Labour Rate Overrides (Instant Recalc)</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-[#A5A5A5]">Cement (₹/bag)</label>
                    <input
                      type="number"
                      value={form.overrides?.cementPerBag ?? result.ratesUsed.cementPerBag}
                      onChange={(e) => updateOverride('cementPerBag', Number(e.target.value))}
                      className="bw-input mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[#A5A5A5]">Steel (₹/kg)</label>
                    <input
                      type="number"
                      value={form.overrides?.steelPerKg ?? result.ratesUsed.steelPerKg}
                      onChange={(e) => updateOverride('steelPerKg', Number(e.target.value))}
                      className="bw-input mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[#A5A5A5]">Sand (₹/cu.ft)</label>
                    <input
                      type="number"
                      value={form.overrides?.sandPerCft ?? result.ratesUsed.sandPerCft}
                      onChange={(e) => updateOverride('sandPerCft', Number(e.target.value))}
                      className="bw-input mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[#A5A5A5]">Labour (₹/sq.ft)</label>
                    <input
                      type="number"
                      value={form.overrides?.labourPerSqft ?? result.ratesUsed.labourPerSqft}
                      onChange={(e) => updateOverride('labourPerSqft', Number(e.target.value))}
                      className="bw-input mt-1 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Estimation Output */}
          <div className="lg:col-span-7 space-y-5">
            {result && (
              <>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="bw-card p-4 border-l-4 border-l-[#E32636]">
                    <span className="text-xs text-[#A5A5A5]">Total Estimated Budget</span>
                    <p className="text-2xl font-extrabold text-white mt-1 font-tech">
                      ₹{result.totalEstimatedBudgetInr.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="bw-card p-4">
                    <span className="text-xs text-[#A5A5A5]">Cost per sq.ft</span>
                    <p className="text-2xl font-extrabold text-white mt-1 font-tech">
                      ₹{result.costPerSqftInr.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="bw-card p-4">
                    <span className="text-xs text-[#A5A5A5]">Estimated Duration</span>
                    <p className="text-2xl font-extrabold text-white mt-1 font-tech">
                      {result.estimatedDurationMonths} Months
                    </p>
                  </div>
                </div>

                {/* Key Material Quantities */}
                <div className="bw-card p-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div>
                    <span className="text-[#A5A5A5]">Cement</span>
                    <p className="font-bold text-white">{result.materialQuantities.cementBags.toLocaleString()} bags</p>
                  </div>
                  <div>
                    <span className="text-[#A5A5A5]">TMT Steel</span>
                    <p className="font-bold text-white">{result.materialQuantities.steelTonnes} tonnes</p>
                  </div>
                  <div>
                    <span className="text-[#A5A5A5]">Sand</span>
                    <p className="font-bold text-white">{result.materialQuantities.sandCft.toLocaleString()} cu.ft</p>
                  </div>
                  <div>
                    <span className="text-[#A5A5A5]">Aggregate</span>
                    <p className="font-bold text-white">{result.materialQuantities.aggregateCft.toLocaleString()} cu.ft</p>
                  </div>
                  <div>
                    <span className="text-[#A5A5A5]">Bricks/Blocks</span>
                    <p className="font-bold text-white">{result.materialQuantities.bricksOrBlocks.toLocaleString()} nos</p>
                  </div>
                </div>

                {/* Charts */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="bw-card p-4">
                    <h3 className="text-xs font-bold text-white mb-3 flex items-center gap-1.5">
                      <Coins className="w-3.5 h-3.5 text-[#E32636]" /> Cost Group Split
                    </h3>
                    <div className="h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={[
                              { name: 'Structural Materials', value: result.totalsByGroup.structuralMaterialsInr },
                              { name: 'Labour', value: result.totalsByGroup.labourInr },
                              { name: 'MEP & Finishing', value: result.totalsByGroup.mepAndFinishingInr },
                              { name: 'Logistics & Contingency', value: result.totalsByGroup.transportAndContingencyInr },
                            ]}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={40}
                            outerRadius={70}
                          >
                            {[0, 1, 2, 3].map((i) => (
                              <Cell key={i} fill={COLORS[i]} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
                            contentStyle={{ backgroundColor: '#191A1E', borderColor: '#303238', color: '#fff' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bw-card p-4">
                    <h3 className="text-xs font-bold text-white mb-3">Top Expenditure Heads</h3>
                    <div className="h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={result.breakdown.slice(0, 6)}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#303238" />
                          <XAxis dataKey="label" stroke="#A5A5A5" fontSize={9} />
                          <YAxis stroke="#A5A5A5" fontSize={10} tickFormatter={(v) => `${Math.round(v / 100000)}L`} />
                          <Tooltip
                            formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
                            contentStyle={{ backgroundColor: '#191A1E', borderColor: '#303238', color: '#fff' }}
                          />
                          <Bar dataKey="amountInr" fill="#E32636" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Detailed Table */}
                <div className="bw-card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#101114] text-[#A5A5A5] border-b border-[#303238]">
                        <tr>
                          <th className="px-4 py-2.5">Cost Component</th>
                          <th className="px-4 py-2.5">Estimated Qty</th>
                          <th className="px-4 py-2.5">Amount (INR)</th>
                          <th className="px-4 py-2.5">Share</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#303238]/60">
                        {result.breakdown.map((b) => (
                          <tr key={b.key}>
                            <td className="px-4 py-2.5 font-medium text-white">{b.label}</td>
                            <td className="px-4 py-2.5 text-[#A5A5A5]">{b.quantityLabel}</td>
                            <td className="px-4 py-2.5 font-semibold text-white">₹{b.amountInr.toLocaleString('en-IN')}</td>
                            <td className="px-4 py-2.5 text-[#A5A5A5]">{b.percentage}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Optimization Suggestions */}
                <div className="bw-card p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-[#E32636]" />
                    Budget Optimization Recommendations
                  </h3>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {result.optimizationSuggestions.map((opt) => (
                      <div key={opt.title} className="p-3 rounded-lg bg-[#101114] border border-[#303238] text-xs space-y-1">
                        <p className="font-bold text-white">{opt.title}</p>
                        <p className="text-emerald-400 font-semibold">
                          Est. Savings: ₹{opt.potentialSavingsInr.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[#A5A5A5]">{opt.tradeoff}</p>
                      </div>
                    ))}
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
