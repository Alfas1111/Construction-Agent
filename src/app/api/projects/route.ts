import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';
import { projectSchema } from '@/lib/security/validation';
import { assessProjectRisk } from '@/lib/engineering/analytics';

export async function GET() {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const db = getDb();
  const projects = db
    .prepare(
      `SELECT p.* FROM projects p
       LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?
       WHERE p.owner_id = ? OR pm.user_id = ?
       GROUP BY p.id
       ORDER BY p.updated_at DESC`
    )
    .all(user.userId, user.userId, user.userId) as Array<Record<string, unknown>>;

  const enriched = projects.map((p) => {
    const pid = String(p.id);
    const taskStats = db
      .prepare(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN status = 'DONE' THEN 1 ELSE 0 END) AS done,
                SUM(CASE WHEN status != 'DONE' AND due_date != '' AND due_date < date('now') THEN 1 ELSE 0 END) AS overdue
         FROM tasks WHERE project_id = ?`
      )
      .get(pid) as { total: number; done: number; overdue: number };

    const highDefects = db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM site_inspections WHERE project_id = ? AND severity = 'HIGH'`
      )
      .get(pid) as { cnt: number };

    const risk = assessProjectRisk({
      budgetInr: Number(p.budget_inr || 0),
      spentInr: Number(p.spent_inr || 0),
      progressPercent: Number(p.progress_percent || 0),
      overdueTasks: Number(taskStats?.overdue || 0),
      totalTasks: Number(taskStats?.total || 0),
      openDefectsHighSeverity: Number(highDefects?.cnt || 0),
    });

    return {
      ...p,
      taskStats,
      risk,
    };
  });

  return jsonOk({ projects: enriched });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = projectSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || 'Validation failed.', 400);
  }

  const d = parsed.data;
  const db = getDb();
  const id = uid();
  db.prepare(
    `INSERT INTO projects (id, owner_id, name, location, building_type, status, budget_inr, spent_inr, progress_percent, built_up_area_sqft, floors, start_date, target_end_date, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    user.userId,
    d.name,
    d.location,
    d.buildingType,
    d.status,
    d.budgetInr,
    d.spentInr,
    d.progressPercent,
    d.builtUpAreaSqft,
    d.floors,
    d.startDate,
    d.targetEndDate,
    d.description
  );

  const created = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  return jsonOk({ project: created }, 201);
}
