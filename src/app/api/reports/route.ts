import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';

export async function GET() {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const db = getDb();
  const reports = db
    .prepare('SELECT * FROM reports WHERE user_id = ? ORDER BY created_at DESC LIMIT 40')
    .all(user.userId);
  const concrete = db
    .prepare('SELECT id, title, grade, volume_m3, result_json, created_at FROM concrete_calculations WHERE user_id = ? ORDER BY created_at DESC LIMIT 10')
    .all(user.userId);
  const quantities = db
    .prepare('SELECT id, calculator_type, title, result_json, created_at FROM quantity_calculations WHERE user_id = ? ORDER BY created_at DESC LIMIT 10')
    .all(user.userId);
  const estimates = db
    .prepare('SELECT id, title, location, built_up_area_sqft, total_budget_inr, result_json, created_at FROM cost_estimates WHERE user_id = ? ORDER BY created_at DESC LIMIT 10')
    .all(user.userId);
  const inspections = db
    .prepare('SELECT id, title, defect_category, severity, confidence_score, observations, recommended_next_inspection, created_at FROM site_inspections WHERE user_id = ? ORDER BY created_at DESC LIMIT 10')
    .all(user.userId);
  const projects = db
    .prepare('SELECT id, name, location, status, budget_inr, spent_inr, progress_percent FROM projects WHERE owner_id = ? ORDER BY updated_at DESC')
    .all(user.userId);

  return jsonOk({
    reports,
    sources: {
      concrete,
      quantities,
      estimates,
      inspections,
      projects,
    },
  });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  let body: {
    reportType?: string;
    title?: string;
    format?: string;
    projectId?: string | null;
    payload?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  if (!body.reportType || !body.title) {
    return jsonError('Report type and title are required.', 400);
  }

  const db = getDb();
  const id = uid();
  db.prepare(
    `INSERT INTO reports (id, user_id, project_id, report_type, title, format, payload_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    user.userId,
    body.projectId || null,
    body.reportType,
    body.title,
    body.format || 'PDF',
    JSON.stringify(body.payload || {})
  );

  return jsonOk({ id }, 201);
}
