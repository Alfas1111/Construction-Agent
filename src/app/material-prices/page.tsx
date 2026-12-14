'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, AlertCircle, ArrowDownRight, ArrowUpRight, Minus, PlusCircle, TrendingUp } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';

interface MaterialRow {
  material_id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  current_price: number;
  previous_price: number;
  supplier_name: string;
  source_type: string;
  recorded_at: string;
  city: string;
  pctChange: number;
  trend: 'UP' | 'DOWN' | 'STABLE';
  historySeries: Array<{ date: string; price: number }>;
  forecast: {
    projected30DayPrice: number;
    projected90DayPrice: number;
    trendDirection: 'UP' | 'DOWN' | 'STABLE';
    volatilityPercent: number;
    recommendation: string;
  };
}

export default function MaterialPricesPage() {
  const { authenticated, addToast } = useBuildWise();
  const [city, setCity] = useState('Kochi');
  const [availableCities, setAvailableCities] = useState<string[]>([
    'Kochi',
    'Thiruvananthapuram',
    'Kozhikode',
    'Thrissur',
    'Kannur',
    'Bengaluru',
    'Chennai',
    'Mumbai',
    'Delhi',
  ]);
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [cityComparison, setCityComparison] = useState<Array<Record<string, string | number>>>([]);
  const [externalFeedConfigured, setExternalFeedConfigured] = useState(false);
  const [selectedCode, setSelectedCode] = useState('CEMENT_OPC53');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [impactAreaSqft, setImpactAreaSqft] = useState(2400);

  // Manual supplier quotation form
  const [quoteForm, setQuoteForm] = useState({
    materialCode: 'CEMENT_OPC53',
    supplierName: '',
    quotedPrice: '',
    notes: '',
  });
  const [submittingQuote, setSubmittingQuote] = useState(false);

  async function fetchPrices(targetCity: string) {
    const res = await fetch(`/api/materials?city=${encodeURIComponent(targetCity)}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setMaterials(data.materials || []);
      setAvailableCities(data.availableCities || []);
      setCityComparison(data.cityComparison || []);
      setExternalFeedConfigured(Boolean(data.externalFeedConfigured));
    }
  }

  useEffect(() => {
    fetchPrices(city);
  }, [city]);

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(materials.map((m) => m.category)))],
    [materials]
  );

  const filteredMaterials = useMemo(
    () => (categoryFilter === 'ALL' ? materials : materials.filter((m) => m.category === categoryFilter)),
    [materials, categoryFilter]
  );

  const selectedMaterial = useMemo(
    () => materials.find((m) => m.code === selectedCode) || materials[0],
    [materials, selectedCode]
  );

  // Project budget impact estimation based on selected city's cement + steel + sand
  const budgetImpact = useMemo(() => {
    const cement = materials.find((m) => m.code === 'CEMENT_OPC53');
    const steel = materials.find((m) => m.code === 'TMT_STEEL');
    const sand = materials.find((m) => m.code === 'M_SAND');
    if (!cement || !steel || !sand) return null;
    const bags = Math.ceil(impactAreaSqft * 0.42);
    const steelKg = Math.ceil(impactAreaSqft * 3.8);
    const sandCft = Math.ceil(impactAreaSqft * 1.85);
    const currentCost = bags * cement.current_price + steelKg * steel.current_price + sandCft * sand.current_price;
    const previousCost = bags * cement.previous_price + steelKg * steel.previous_price + sandCft * sand.previous_price;
    return {
      currentCost: Math.round(currentCost),
      delta: Math.round(currentCost - previousCost),
    };
  }, [materials, impactAreaSqft]);

  async function handleQuoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!authenticated) {
      addToast({ title: 'Sign in required', message: 'Please sign in to log a supplier quotation.', variant: 'error' });
      return;
    }
    const mat = materials.find((m) => m.code === quoteForm.materialCode);
    setSubmittingQuote(true);
    try {
      const res = await fetch('/api/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materialCode: quoteForm.materialCode,
          supplierName: quoteForm.supplierName,
          city,
          quotedPrice: Number(quoteForm.quotedPrice),
          unit: mat?.unit || 'unit',
          notes: quoteForm.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast({ title: 'Quote Error', message: data.error, variant: 'error' });
        return;
      }
      addToast({ title: 'Supplier Quotation Saved', message: `Updated ${city} price for ${data.materialName}.`, variant: 'success' });
      setQuoteForm({ ...quoteForm, supplierName: '', quotedPrice: '', notes: '' });
      fetchPrices(city);
    } finally {
      setSubmittingQuote(false);
    }
  }

  return (
    <AppShell
      title="Material Price Intelligence"
      subtitle="Regional Kerala & metro benchmark rates, supplier quotations, and price forecasting"
    >
      <div className="space-y-6">
        {/* Source Transparency Banner + Filters */}
        <div className="bw-card p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-2.5 text-xs">
            <AlertCircle className="w-4 h-4 text-[#E32636] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">
                {externalFeedConfigured
                  ? 'External Market API Feed Active + Local Supplier Quotes'
                  : 'Demo Benchmark Mode Active (No Unverified Live Scraping)'}
              </p>
              <p className="text-[#A5A5A5]">
                Prices tagged <span className="text-amber-300 font-mono">DEMO_BENCHMARK</span> are illustrative reference rates. Submit verified dealer quotes below to switch a material to{' '}
                <span className="text-emerald-300 font-mono">SUPPLIER_QUOTE</span>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Select city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="bw-input w-auto text-xs"
            >
              {availableCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter material category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bw-input w-auto text-xs"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'ALL' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 12-Material Price Table */}
        <div className="bw-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#303238] flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#E32636]" />
              <span>{city} Construction Material Matrix ({filteredMaterials.length} items)</span>
            </h2>
            <span className="text-[11px] text-[#A5A5A5]">Click any row to inspect trend & 90-day forecast</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#101114] text-[#A5A5A5] border-b border-[#303238]">
                <tr>
                  <th className="px-4 py-3">Material</th>
                  <th className="px-4 py-3">Current</th>
                  <th className="px-4 py-3">Previous</th>
                  <th className="px-4 py-3">Change</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#303238]/60">
                {filteredMaterials.map((m) => (
                  <tr
                    key={m.code}
                    onClick={() => setSelectedCode(m.code)}
                    className={`cursor-pointer transition-colors ${
                      selectedCode === m.code ? 'bg-[#E32636]/10' : 'hover:bg-white/5'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white">{m.name}</div>
                      <div className="text-[11px] text-[#A5A5A5]">
                        {m.category} • per {m.unit}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-bold text-white font-tech">
                      ₹{m.current_price.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-[#A5A5A5]">₹{m.previous_price.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          m.trend === 'UP'
                            ? 'text-[#FF6B77]'
                            : m.trend === 'DOWN'
                              ? 'text-emerald-400'
                              : 'text-[#A5A5A5]'
                        }`}
                      >
                        {m.trend === 'UP' ? (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        ) : m.trend === 'DOWN' ? (
                          <ArrowDownRight className="w-3.5 h-3.5" />
                        ) : (
                          <Minus className="w-3.5 h-3.5" />
                        )}
                        {m.pctChange > 0 ? `+${m.pctChange}%` : `${m.pctChange}%`}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#D4D4D8]">{m.supplier_name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                          m.source_type === 'SUPPLIER_QUOTE'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {m.source_type}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Analytics & Forecast + City Comparison */}
        <div className="grid lg:grid-cols-12 gap-6">
          {selectedMaterial && (
            <div className="lg:col-span-6 bw-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#E32636]">
                    Statistical Trend & Forecast
                  </span>
                  <h3 className="text-base font-bold text-white">{selectedMaterial.name} ({city})</h3>
                </div>
                <TrendingUp className="w-4 h-4 text-[#E32636]" />
              </div>

              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={selectedMaterial.historySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#303238" />
                    <XAxis dataKey="date" stroke="#A5A5A5" fontSize={11} />
                    <YAxis stroke="#A5A5A5" fontSize={11} domain={['auto', 'auto']} />
                    <Tooltip contentStyle={{ backgroundColor: '#191A1E', borderColor: '#303238', color: '#fff' }} />
                    <Line type="monotone" dataKey="price" stroke="#E32636" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="p-2.5 rounded bg-[#101114] border border-[#303238]">
                  <span className="text-[#A5A5A5]">30d Projection</span>
                  <p className="font-bold text-white mt-0.5">₹{selectedMaterial.forecast.projected30DayPrice}</p>
                </div>
                <div className="p-2.5 rounded bg-[#101114] border border-[#303238]">
                  <span className="text-[#A5A5A5]">90d Projection</span>
                  <p className="font-bold text-white mt-0.5">₹{selectedMaterial.forecast.projected90DayPrice}</p>
                </div>
                <div className="p-2.5 rounded bg-[#101114] border border-[#303238]">
                  <span className="text-[#A5A5A5]">Volatility</span>
                  <p className="font-bold text-white mt-0.5">{selectedMaterial.forecast.volatilityPercent}%</p>
                </div>
              </div>
              <p className="text-xs text-[#D4D4D8]">{selectedMaterial.forecast.recommendation}</p>
            </div>
          )}

          <div className="lg:col-span-6 bw-card p-5 space-y-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#E32636]">
                Regional Matrix
              </span>
              <h3 className="text-base font-bold text-white">Cement Rate Comparison Across Cities (₹ / 50kg)</h3>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cityComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#303238" />
                  <XAxis dataKey="city" stroke="#A5A5A5" fontSize={10} />
                  <YAxis stroke="#A5A5A5" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#191A1E', borderColor: '#303238', color: '#fff' }} />
                  <Bar dataKey="CEMENT_OPC53" name="Cement (₹)" fill="#E32636" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {budgetImpact && (
              <div className="p-3.5 rounded-lg bg-[#101114] border border-[#303238] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[#A5A5A5]">Core Structural Material Cost Impact ({impactAreaSqft} sq.ft)</span>
                  <p className="text-sm font-bold text-white mt-0.5">
                    ₹{budgetImpact.currentCost.toLocaleString('en-IN')}{' '}
                    <span className={budgetImpact.delta >= 0 ? 'text-[#FF6B77]' : 'text-emerald-400'}>
                      ({budgetImpact.delta >= 0 ? `+₹${budgetImpact.delta.toLocaleString('en-IN')}` : `-₹${Math.abs(budgetImpact.delta).toLocaleString('en-IN')}`} vs prior)
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-[#A5A5A5]">Area sq.ft:</label>
                  <input
                    type="number"
                    min="200"
                    value={impactAreaSqft}
                    onChange={(e) => setImpactAreaSqft(Number(e.target.value) || 1000)}
                    className="bw-input w-24 text-xs py-1"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Log Verified Supplier Quotation */}
        <form onSubmit={handleQuoteSubmit} className="bw-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-[#E32636]" />
            <h3 className="text-sm font-bold text-white">Enter Live Supplier Quotation ({city})</h3>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={quoteForm.materialCode}
              onChange={(e) => setQuoteForm({ ...quoteForm, materialCode: e.target.value })}
              className="bw-input text-xs"
            >
              {materials.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.name} ({m.unit})
                </option>
              ))}
            </select>
            <input
              required
              value={quoteForm.supplierName}
              onChange={(e) => setQuoteForm({ ...quoteForm, supplierName: e.target.value })}
              placeholder="Supplier / Dealer Name"
              className="bw-input text-xs"
            />
            <input
              required
              type="number"
              step="0.01"
              min="1"
              value={quoteForm.quotedPrice}
              onChange={(e) => setQuoteForm({ ...quoteForm, quotedPrice: e.target.value })}
              placeholder="Quoted Rate (INR)"
              className="bw-input text-xs"
            />
            <input
              value={quoteForm.notes}
              onChange={(e) => setQuoteForm({ ...quoteForm, notes: e.target.value })}
              placeholder="Delivery / GST notes"
              className="bw-input text-xs"
            />
            <button type="submit" disabled={submittingQuote} className="bw-btn-primary py-2 text-xs">
              {submittingQuote ? 'Saving...' : 'Update Market Quote'}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
