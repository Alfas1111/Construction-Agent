import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { assertProjectOwnership, jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';
import { projectSchema } from '@/lib/security/validation';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (!assertProjectOwnership(id, user.userId)) {
    return jsonError('Project not found or access denied.', 404);
  }

  const db = getDb();
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  const tasks = db
    .prepare('SELECT * FROM tasks WHERE project_id = ? ORDER BY is_milestone DESC, due_date ASC')
    .all(id);
  const expenses = db
    .prepare('SELECT * FROM project_expenses WHERE project_id = ? ORDER BY expense_date DESC')
    .all(id);
  const activities = db
    .prepare('SELECT * FROM daily_activities WHERE project_id = ? ORDER BY activity_date DESC')
    .all(id);
  const members = db.prepare('SELECT * FROM project_members WHERE project_id = ?').all(id);
  const inspections = db
    .prepare('SELECT * FROM site_inspections WHERE project_id = ? ORDER BY created_at DESC')
    .all(id);

  return jsonOk({ project, tasks, expenses, activities, members, inspections });
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (!assertProjectOwnership(id, user.userId)) {
    return jsonError('Project not found or access denied.', 404);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  // Allow adding a team member directly via action or updating project fields
  const obj = body as Record<string, unknown>;
  const db = getDb();

  if (obj.action === 'addMember') {
    const memberName = String(obj.memberName || '').trim();
    const memberEmail = String(obj.memberEmail || '').trim();
    const projectRole = String(obj.projectRole || 'Engineer').trim();
    if (!memberName || !memberEmail) {
      return jsonError('Member name and email are required.', 400);
    }
    const mid = uid();
    db.prepare(
      'INSERT INTO project_members (id, project_id, member_name, member_email, project_role) VALUES (?, ?, ?, ?, ?)'
    ).run(mid, id, memberName, memberEmail, projectRole);
    return jsonOk({ memberId: mid });
  }

  const parsed = projectSchema.partial().safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || 'Validation failed.', 400);
  }

  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as Record<string, unknown>;
  const d = parsed.data;
  db.prepare(
    `UPDATE projects
     SET name = ?, location = ?, building_type = ?, status = ?, budget_inr = ?, spent_inr = ?, progress_percent = ?,
         built_up_area_sqft = ?, floors = ?, start_date = ?, target_end_date = ?, description = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    d.name ?? String(existing.name ?? ''),
    d.location ?? String(existing.location ?? ''),
    d.buildingType ?? String(existing.building_type ?? ''),
    d.status ?? String(existing.status ?? 'PLANNING'),
    d.budgetInr ?? Number(existing.budget_inr ?? 0),
    d.spentInr ?? Number(existing.spent_inr ?? 0),
    d.progressPercent ?? Number(existing.progress_percent ?? 0),
    d.builtUpAreaSqft ?? Number(existing.built_up_area_sqft ?? 0),
    d.floors ?? Number(existing.floors ?? 1),
    d.startDate ?? String(existing.start_date ?? ''),
    d.targetEndDate ?? String(existing.target_end_date ?? ''),
    d.description ?? String(existing.description ?? ''),
    id
  );

  const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  return jsonOk({ project: updated });
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const db = getDb();
  const res = db.prepare('DELETE FROM projects WHERE id = ? AND owner_id = ?').run(id, user.userId);
  if (res.changes === 0) {
    return jsonError('Project not found or only owner may delete.', 404);
  }
  return jsonOk({ deleted: true });
}
