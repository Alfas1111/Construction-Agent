import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { assertProjectOwnership, jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';
import { taskSchema } from '@/lib/security/validation';

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = taskSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || 'Validation failed.', 400);
  }

  const d = parsed.data;
  if (!assertProjectOwnership(d.projectId, user.userId)) {
    return jsonError('Project access denied.', 403);
  }

  const db = getDb();
  const id = uid();
  db.prepare(
    `INSERT INTO tasks (id, project_id, title, phase, status, priority, assignee_name, due_date, is_milestone)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, d.projectId, d.title, d.phase, d.status, d.priority, d.assigneeName, d.dueDate, d.isMilestone ? 1 : 0);

  return jsonOk({ task: db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) }, 201);
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  let body: { id?: string; status?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  if (!body.id || !body.status) {
    return jsonError('Task id and status are required.', 400);
  }

  const db = getDb();
  const task = db.prepare('SELECT project_id FROM tasks WHERE id = ?').get(body.id) as
    | { project_id: string }
    | undefined;
  if (!task || !assertProjectOwnership(task.project_id, user.userId)) {
    return jsonError('Task not found or access denied.', 404);
  }

  db.prepare('UPDATE tasks SET status = ? WHERE id = ?').run(body.status, body.id);
  return jsonOk({ updated: true });
}

export async function DELETE(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return jsonError('Task ID required.', 400);

  const db = getDb();
  const task = db.prepare('SELECT project_id FROM tasks WHERE id = ?').get(id) as
    | { project_id: string }
    | undefined;
  if (!task || !assertProjectOwnership(task.project_id, user.userId)) {
    return jsonError('Task not found or access denied.', 404);
  }

  db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  return jsonOk({ deleted: true });
}
