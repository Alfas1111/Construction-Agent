'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  Calculator,
  CheckSquare,
  Coins,
  FolderKanban,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';

interface DashboardData {
  authenticated: boolean;
  dataOriginNote: string;
  kpis: {
    activeProjects: number;
    totalBudgetInr: number;
    materialExpensesInr: number;
    cementPriceInr: number;
    steelPriceInr: number;
    sandPriceInr: number;
    projectCompletionPercent: number;
    budgetUtilizationPercent: number;
  };
  charts: {
    priceFluctuationSeries: Array<{ month: string; cement: number; steel: number; sand: number }>;
    monthlyExpenditureSeries: Array<{ month: string; planned: number; actual: number }>;
    budgetDistributionSeries: Array<{ name: string; budget: number; spent: number }>;
    progressSeries: Array<{ name: string; progress: number; target: number }>;
    consumptionSeries: Array<{ name: string; value: number }>;
  };
  activities: Array<{ id: string; activity_date: string; summary: string; workforce_count: number }>;
  upcomingTasks: Array<{ id: string; title: string; status: string; priority: string; due_date: string; project_name?: string }>;
  notifications: Array<{ id: string; category: string; title: string; message: string; severity: string; is_read: number }>;
  aiRecommendations: Array<{ title: string; detail: string; tag: string }>;
}

const ALL_WIDGETS = [
  { id: 'kpis', label: 'Core Engineering KPIs' },
  { id: 'priceChart', label: 'Material Price Fluctuation' },
  { id: 'expenditureChart', label: 'Monthly Expenditure' },
  { id: 'budgetDist', label: 'Project Budget Distribution' },
  { id: 'progressChart', label: 'Construction Progress' },
  { id: 'consumptionChart', label: 'Material Consumption' },
  { id: 'activities', label: 'Activities & Tasks' },
  { id: 'aiRecs', label: 'AI Insights & Price Alerts' },
];

const PIE_COLORS = ['#E32636', '#941824', '#F59E0B', '#38BDF8', '#10B981'];

function formatInrCompact(val: number): string {
  if (val >= 10_000_000) return `₹${(val / 10_000_000).toFixed(2)} Cr`;
  if (val >= 100_000) return `₹${(val / 100_000).toFixed(2)} L`;
  return `₹${val.toLocaleString('en-IN')}`;
}

export default function DashboardPage() {
  const { authenticated, user, addToast } = useBuildWise();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [visibleWidgets, setVisibleWidgets] = useState<string[]>(ALL_WIDGETS.map((w) => w.id));

  useEffect(() => {
    if (user?.dashboardWidgets && user.dashboardWidgets.length > 0) {
      setVisibleWidgets(user.dashboardWidgets);
    }
  }, [user]);

  useEffect(() => {
    setLoading(true);
    fetch('/api/dashboard', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => addToast({ title: 'Failed to load dashboard telemetry', variant: 'error' }))
      .finally(() => setLoading(false));
  }, [authenticated, addToast]);

  function toggleWidget(id: string) {
    const next = visibleWidgets.includes(id)
      ? visibleWidgets.filter((w) => w !== id)
      : [...visibleWidgets, id];
    setVisibleWidgets(next);
    if (authenticated) {
      fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dashboardWidgets: next }),
      }).catch(() => {});
    }
  }

  const show = (id: string) => visibleWidgets.includes(id);

  return (
    <AppShell
      title="Engineering Command Dashboard"
      subtitle="Portfolio financials, live market benchmarks, and construction telemetry"
    >
      <div className="space-y-6">
        {/* Top Action & Origin Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#A5A5A5] bg-[#191A1E]/80 border border-[#303238] px-3 py-1.5 rounded-md">
            {data?.dataOriginNote || 'Loading portfolio telemetry...'}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCustomizeOpen((v) => !v)}
              className="bw-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#E32636]" />
              <span>Customize Widgets</span>
            </button>
            <Link href="/concrete-mix" className="bw-btn-primary px-3 py-1.5 text-xs flex items-center gap-1">
              <span>Quick Mix Design</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Widget Customizer Panel */}
        {customizeOpen && (
          <div className="bw-card p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E32636] mb-3">
              Toggle Dashboard Widgets
            </p>
            <div className="flex flex-wrap gap-2">
              {ALL_WIDGETS.map((w) => {
                const active = visibleWidgets.includes(w.id);
                return (
                  <button
                    key={w.id}
                    onClick={() => toggleWidget(w.id)}
                    className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                      active
                        ? 'bg-[#E32636] border-[#E32636] text-white font-medium'
                        : 'bg-[#101114] border-[#303238] text-[#A5A5A5]'
                    }`}
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {loading || !data ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bw-card p-5 h-28 animate-pulse bg-[#191A1E]/60" />
            ))}
          </div>
        ) : (
          <>
            {/* 8 Core KPI Cards */}
            {show('kpis') && (
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Key Performance Indicators">
                {[
                  { label: 'Active Projects', value: String(data.kpis.activeProjects), sub: 'Portfolio sites', icon: FolderKanban },
                  { label: 'Total Project Budget', value: formatInrCompact(data.kpis.totalBudgetInr), sub: 'Approved cap', icon: Coins },
                  { label: 'Material Expenses', value: formatInrCompact(data.kpis.materialExpensesInr), sub: 'Recorded spend', icon: Activity },
                  { label: 'Budget Utilization', value: `${data.kpis.budgetUtilizationPercent}%`, sub: `${data.kpis.projectCompletionPercent}% avg completion`, icon: CheckSquare },
                  { label: 'Cement Market (Demo)', value: `₹${data.kpis.cementPriceInr}`, sub: 'Per 50 kg bag (Kochi)', icon: Boxes },
                  { label: 'TMT Steel (Demo)', value: `₹${data.kpis.steelPriceInr}`, sub: 'Per kg Fe-500D', icon: Boxes },
                  { label: 'M-Sand Market (Demo)', value: `₹${data.kpis.sandPriceInr}`, sub: 'Per cu.ft Zone II', icon: Boxes },
                  { label: 'Avg Project Completion', value: `${data.kpis.projectCompletionPercent}%`, sub: 'Physical progress', icon: Sparkles },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={kpi.label} className="bw-card p-4 flex items-start justify-between">
                      <div>
                        <p className="text-xs text-[#A5A5A5]">{kpi.label}</p>
                        <p className="text-2xl font-extrabold text-white mt-1 font-tech">{kpi.value}</p>
                        <p className="text-[11px] text-[#A5A5A5] mt-1">{kpi.sub}</p>
                      </div>
                      <div className="p-2 rounded-md bg-[#E32636]/15 border border-[#E32636]/30">
                        <Icon className="w-4 h-4 text-[#E32636]" />
                      </div>
                    </div>
                  );
                })}
              </section>
            )}

            {/* Quick Calculator Access Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Concrete Mix (IS 10262)', href: '/concrete-mix', icon: Boxes },
                { label: '11 Quantity Calculators', href: '/calculators', icon: Calculator },
                { label: 'Cost & BOQ Estimator', href: '/cost-estimator', icon: Coins },
                { label: 'AI Site Inspector', href: '/site-inspection', icon: Sparkles },
              ].map((q) => {
                const Icon = q.icon;
                return (
                  <Link
                    key={q.href}
                    href={q.href}
                    className="bw-card-interactive px-4 py-3 flex items-center justify-between text-xs font-semibold text-white"
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-[#E32636]" />
                      {q.label}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#A5A5A5]" />
                  </Link>
                );
              })}
            </div>

            {/* Primary Charts Row */}
            <div className="grid lg:grid-cols-2 gap-5">
              {show('priceChart') && (
                <div className="bw-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-sm font-bold text-white">Material Price Fluctuation (Demo Index)</h2>
                      <p className="text-xs text-[#A5A5A5]">6-month Kochi benchmark trend: Cement (₹/bag), Steel (₹/kg), Sand (₹/cft)</p>
                    </div>
                    <Link href="/material-prices" className="text-xs text-[#E32636] hover:underline">
                      Full Matrix
                    </Link>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={data.charts.priceFluctuationSeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#303238" />
                        <XAxis dataKey="month" stroke="#A5A5A5" fontSize={12} />
                        <YAxis stroke="#A5A5A5" fontSize={12} />
                        <Tooltip contentStyle={{ backgroundColor: '#191A1E', borderColor: '#303238', color: '#fff' }} />
                        <Legend />
                        <Line type="monotone" dataKey="cement" name="Cement (₹/bag)" stroke="#E32636" strokeWidth={2.5} dot={{ r: 3 }} />
                        <Line type="monotone" dataKey="steel" name="TMT Steel (₹/kg)" stroke="#38BDF8" strokeWidth={2} />
                        <Line type="monotone" dataKey="sand" name="M-Sand (₹/cft)" stroke="#F59E0B" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {show('expenditureChart') && (
                <div className="bw-card p-5">
                  <div className="mb-4">
                    <h2 className="text-sm font-bold text-white">Monthly Expenditure vs Planned Cashflow</h2>
                    <p className="text-xs text-[#A5A5A5]">Cumulative monthly execution drawdowns (INR)</p>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.charts.monthlyExpenditureSeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#303238" />
                        <XAxis dataKey="month" stroke="#A5A5A5" fontSize={12} />
                        <YAxis stroke="#A5A5A5" fontSize={11} tickFormatter={(v) => `₹${Math.round(v / 100000)}L`} />
                        <Tooltip
                          formatter={(val: number) => formatInrCompact(val)}
                          contentStyle={{ backgroundColor: '#191A1E', borderColor: '#303238', color: '#fff' }}
                        />
                        <Legend />
                        <Bar dataKey="planned" name="Planned" fill="#4B5563" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="actual" name="Actual Spend" fill="#E32636" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>

            {/* Secondary Charts Row */}
            <div className="grid lg:grid-cols-3 gap-5">
              {show('budgetDist') && (
                <div className="bw-card p-5">
                  <h2 className="text-sm font-bold text-white mb-1">Project Budget Distribution</h2>
                  <p className="text-xs text-[#A5A5A5] mb-4">Budget vs spent across portfolio</p>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.charts.budgetDistributionSeries} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#303238" />
                        <XAxis type="number" stroke="#A5A5A5" fontSize={10} tickFormatter={(v) => `${Math.round(v / 100000)}L`} />
                        <YAxis type="category" dataKey="name" stroke="#A5A5A5" fontSize={10} width={95} />
                        <Tooltip
                          formatter={(val: number) => formatInrCompact(val)}
                          contentStyle={{ backgroundColor: '#191A1E', borderColor: '#303238', color: '#fff' }}
                        />
                        <Bar dataKey="budget" name="Budget" fill="#374151" />
                        <Bar dataKey="spent" name="Spent" fill="#E32636" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {show('progressChart') && (
                <div className="bw-card p-5">
                  <h2 className="text-sm font-bold text-white mb-1">Construction Progress (%)</h2>
                  <p className="text-xs text-[#A5A5A5] mb-4">Actual completion vs milestone target</p>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.charts.progressSeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#303238" />
                        <XAxis dataKey="name" stroke="#A5A5A5" fontSize={10} />
                        <YAxis stroke="#A5A5A5" fontSize={11} domain={[0, 100]} />
                        <Tooltip contentStyle={{ backgroundColor: '#191A1E', borderColor: '#303238', color: '#fff' }} />
                        <Bar dataKey="progress" name="Actual %" fill="#E32636" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="target" name="Target %" fill="#6B7280" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {show('consumptionChart') && (
                <div className="bw-card p-5">
                  <h2 className="text-sm font-bold text-white mb-1">Material Consumption Share</h2>
                  <p className="text-xs text-[#A5A5A5] mb-4">Expense split by engineering category</p>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.charts.consumptionSeries}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={42}
                          outerRadius={74}
                          paddingAngle={3}
                        >
                          {data.charts.consumptionSeries.map((entry, idx) => (
                            <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val: number) => formatInrCompact(val)}
                          contentStyle={{ backgroundColor: '#191A1E', borderColor: '#303238', color: '#fff' }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>

            {/* Operational Streams Row */}
            <div className="grid lg:grid-cols-2 gap-5">
              {show('activities') && (
                <div className="bw-card p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">Upcoming Tasks & Recent Site Logs</h2>
                    <Link href="/projects" className="text-xs text-[#E32636] hover:underline">
                      Manage Projects
                    </Link>
                  </div>

                  {data.upcomingTasks.length === 0 && data.activities.length === 0 ? (
                    <p className="text-xs text-[#A5A5A5]">
                      Sign in with your account or Demo Engineer login to inspect live project tasks and site logs.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {data.upcomingTasks.slice(0, 4).map((t) => (
                        <div key={t.id} className="p-3 rounded-md bg-[#101114] border border-[#303238] flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">{t.title}</p>
                            <p className="text-[11px] text-[#A5A5A5]">
                              {t.project_name || 'Project'} • Due {t.due_date || 'TBD'}
                            </p>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#E32636]/20 text-[#FF8C94] shrink-0">
                            {t.priority}
                          </span>
                        </div>
                      ))}

                      {data.activities.slice(0, 2).map((act) => (
                        <div key={act.id} className="p-3 rounded-md bg-[#14161B] border border-[#303238]/60 text-xs">
                          <div className="flex justify-between text-[#A5A5A5] mb-1">
                            <span>Site Log • {act.activity_date}</span>
                            <span>{act.workforce_count} crew</span>
                          </div>
                          <p className="text-[#E5E7EB]">{act.summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {show('aiRecs') && (
                <div className="bw-card p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">AI Recommendations & Price Alerts</h2>
                    <Link href="/notifications" className="text-xs text-[#E32636] hover:underline">
                      All Alerts
                    </Link>
                  </div>

                  <div className="space-y-3">
                    {data.aiRecommendations.map((rec) => (
                      <div key={rec.title} className="p-3 rounded-md bg-[#101114] border border-[#303238]">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#E32636]" />
                            {rec.title}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-[#A5A5A5]">{rec.tag}</span>
                        </div>
                        <p className="text-xs text-[#A5A5A5] leading-relaxed">{rec.detail}</p>
                      </div>
                    ))}

                    {data.notifications.slice(0, 2).map((n) => (
                      <div key={n.id} className="p-3 rounded-md bg-[#E32636]/10 border border-[#E32636]/30 flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-[#E32636] shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-semibold text-white">{n.title}</p>
                          <p className="text-[#D4D4D8] mt-0.5">{n.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
