import { getDb } from '@/lib/db/sqlite';
import { getSessionFromCookies } from '@/lib/security/auth';
import { jsonOk } from '@/lib/api/helpers';
import { assessProjectRisk, forecastMaterialPrice } from '@/lib/engineering/analytics';

export async function GET() {
  const db = getDb();
  const session = await getSessionFromCookies();

  // Market benchmark prices for Kochi default KPI cards
  const cementRow = db
    .prepare(
      `SELECT mp.current_price, mp.previous_price, mp.source_type
       FROM material_prices mp JOIN materials m ON m.id = mp.material_id
       WHERE m.code = 'CEMENT_OPC53' AND mp.city = 'Kochi' LIMIT 1`
    )
    .get() as { current_price: number; previous_price: number; source_type: string } | undefined;

  const steelRow = db
    .prepare(
      `SELECT mp.current_price, mp.previous_price, mp.source_type
       FROM material_prices mp JOIN materials m ON m.id = mp.material_id
       WHERE m.code = 'TMT_STEEL' AND mp.city = 'Kochi' LIMIT 1`
    )
    .get() as { current_price: number; previous_price: number; source_type: string } | undefined;

  const sandRow = db
    .prepare(
      `SELECT mp.current_price, mp.previous_price, mp.source_type
       FROM material_prices mp JOIN materials m ON m.id = mp.material_id
       WHERE m.code = 'M_SAND' AND mp.city = 'Kochi' LIMIT 1`
    )
    .get() as { current_price: number; previous_price: number; source_type: string } | undefined;

  let projects: Array<{
    id: string;
    name: string;
    location: string;
    status: string;
    budget_inr: number;
    spent_inr: number;
    progress_percent: number;
  }> = [];
  let tasks: Array<{
    id: string;
    project_id: string;
    title: string;
    status: string;
    priority: string;
    due_date: string;
    project_name?: string;
  }> = [];
  let activities: Array<{
    id: string;
    project_id: string;
    activity_date: string;
    summary: string;
    workforce_count: number;
  }> = [];
  let notifications: Array<{
    id: string;
    category: string;
    title: string;
    message: string;
    severity: string;
    is_read: number;
    created_at: string;
  }> = [];
  let expensesByCat: Array<{ category: string; total: number }> = [];

  if (session) {
    projects = db
      .prepare(
        `SELECT id, name, location, status, budget_inr, spent_inr, progress_percent
         FROM projects WHERE owner_id = ? ORDER BY updated_at DESC`
      )
      .all(session.userId) as typeof projects;

    tasks = db
      .prepare(
        `SELECT t.id, t.project_id, t.title, t.status, t.priority, t.due_date, p.name AS project_name
         FROM tasks t JOIN projects p ON p.id = t.project_id
         WHERE p.owner_id = ? AND t.status != 'DONE'
         ORDER BY t.due_date ASC LIMIT 8`
      )
      .all(session.userId) as typeof tasks;

    activities = db
      .prepare(
        `SELECT da.id, da.project_id, da.activity_date, da.summary, da.workforce_count
         FROM daily_activities da JOIN projects p ON p.id = da.project_id
         WHERE p.owner_id = ? ORDER BY da.activity_date DESC LIMIT 6`
      )
      .all(session.userId) as typeof activities;

    notifications = db
      .prepare(
        `SELECT id, category, title, message, severity, is_read, created_at
         FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 6`
      )
      .all(session.userId) as typeof notifications;

    expensesByCat = db
      .prepare(
        `SELECT pe.category, SUM(pe.amount_inr) AS total
         FROM project_expenses pe JOIN projects p ON p.id = pe.project_id
         WHERE p.owner_id = ? GROUP BY pe.category`
      )
      .all(session.userId) as typeof expensesByCat;
  }

  const activeProjectsCount = projects.filter((p) => p.status !== 'COMPLETED').length;
  const totalBudget = projects.reduce((s, p) => s + p.budget_inr, 0);
  const totalSpent = projects.reduce((s, p) => s + p.spent_inr, 0);
  const avgProgress =
    projects.length > 0
      ? Math.round(projects.reduce((s, p) => s + p.progress_percent, 0) / projects.length)
      : 0;
  const budgetUtilization = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  // Deterministic historical trend series (clearly tagged demo market benchmark series)
  const priceFluctuationSeries = [
    { month: 'Jul', cement: 398, steel: 75.5, sand: 54 },
    { month: 'Aug', cement: 404, steel: 74.8, sand: 55 },
    { month: 'Sep', cement: 408, steel: 74.2, sand: 56 },
    { month: 'Oct', cement: 412, steel: 74.0, sand: 56 },
    { month: 'Nov', cement: 419, steel: 73.1, sand: 57 },
    { month: 'Dec', cement: cementRow?.current_price ?? 425, steel: steelRow?.current_price ?? 72.5, sand: sandRow?.current_price ?? 58 },
  ];

  const monthlyExpenditureSeries = [
    { month: 'Jul', planned: 4200000, actual: 3950000 },
    { month: 'Aug', planned: 4800000, actual: 4650000 },
    { month: 'Sep', planned: 5300000, actual: 5510000 },
    { month: 'Oct', planned: 5900000, actual: 5720000 },
    { month: 'Nov', planned: 6400000, actual: 6180000 },
    { month: 'Dec', planned: 6800000, actual: totalSpent > 0 ? Math.round(totalSpent * 0.18) : 6450000 },
  ];

  const budgetDistributionSeries =
    projects.length > 0
      ? projects.map((p) => ({ name: p.name.slice(0, 20), budget: p.budget_inr, spent: p.spent_inr }))
      : [
          { name: 'Sample Commercial', budget: 48500000, spent: 29850000 },
          { name: 'Sample Residence', budget: 8400000, spent: 3620000 },
        ];

  const progressSeries =
    projects.length > 0
      ? projects.map((p) => ({ name: p.name.slice(0, 18), progress: p.progress_percent, target: Math.min(100, p.progress_percent + 8) }))
      : [
          { name: 'Substructure', progress: 100, target: 100 },
          { name: 'Superstructure', progress: 68, target: 72 },
          { name: 'MEP Rough-In', progress: 42, target: 50 },
        ];

  const consumptionSeries =
    expensesByCat.length > 0
      ? expensesByCat.map((e) => ({ name: e.category, value: e.total }))
      : [
          { name: 'Concrete & Cement', value: 642000 },
          { name: 'TMT Steel', value: 1305000 },
          { name: 'Labour', value: 780000 },
          { name: 'Aggregates & Masonry', value: 315000 },
        ];

  const cementForecast = forecastMaterialPrice(
    'Cement (OPC 53)',
    priceFluctuationSeries.map((p) => ({ date: p.month, price: p.cement }))
  );
  const topProjectRisk = projects[0]
    ? assessProjectRisk({
        budgetInr: projects[0].budget_inr,
        spentInr: projects[0].spent_inr,
        progressPercent: projects[0].progress_percent,
        overdueTasks: 1,
        totalTasks: Math.max(1, tasks.length),
        openDefectsHighSeverity: 0,
      })
    : null;

  return jsonOk({
    authenticated: Boolean(session),
    dataOriginNote: session
      ? 'KPIs reflect your workspace projects combined with labeled Kochi market demo benchmarks.'
      : 'Preview mode showing labeled sample benchmarks. Sign in to view and manage your private project portfolio.',
    kpis: {
      activeProjects: session ? activeProjectsCount : 3,
      totalBudgetInr: session ? totalBudget : 77900000,
      materialExpensesInr: session ? totalSpent : 35320000,
      cementPriceInr: cementRow?.current_price ?? 425,
      steelPriceInr: steelRow?.current_price ?? 72.5,
      sandPriceInr: sandRow?.current_price ?? 58,
      projectCompletionPercent: session ? avgProgress : 40,
      budgetUtilizationPercent: session ? budgetUtilization : 45,
    },
    charts: {
      priceFluctuationSeries,
      monthlyExpenditureSeries,
      budgetDistributionSeries,
      progressSeries,
      consumptionSeries,
    },
    activities,
    upcomingTasks: tasks,
    notifications,
    aiRecommendations: [
      {
        title: 'Cement Procurement Timing',
        detail: cementForecast.recommendation,
        tag: 'Price Forecast',
      },
      {
        title: topProjectRisk ? `Risk Check: ${projects[0].name}` : 'Portfolio Risk Telemetry',
        detail: topProjectRisk
          ? `${topProjectRisk.riskLevel} risk (CPI ${topProjectRisk.costPerformanceIndex}). ${topProjectRisk.recommendedActions[0]}`
          : 'Sign in to run live Cost Performance Index (CPI) & schedule diagnostics on your projects.',
        tag: 'Risk Engine',
      },
      {
        title: 'IS 10262 Mix Optimization',
        detail: 'Switching M25 superstructure mixes from OPC 53 to blended PPC where 28-day curing permits can trim binder cost by ~5-7%.',
        tag: 'Engineering',
      },
    ],
  });
}
