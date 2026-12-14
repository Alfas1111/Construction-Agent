import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { assertProjectOwnership, jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  let body: {
    projectId?: string;
    activityDate?: string;
    summary?: string;
    weather?: string;
    workforceCount?: number;
  };
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  if (!body.projectId || !body.summary?.trim()) {
    return jsonError('Project ID and activity summary are required.', 400);
  }
  if (!assertProjectOwnership(body.projectId, user.userId)) {
    return jsonError('Project access denied.', 403);
  }

  const db = getDb();
  const id = uid();
  db.prepare(
    `INSERT INTO daily_activities (id, project_id, user_id, activity_date, summary, weather, workforce_count)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    body.projectId,
    user.userId,
    body.activityDate || new Date().toISOString().slice(0, 10),
    body.summary.trim(),
    body.weather || 'Clear',
    Number(body.workforceCount || 0)
  );

  return jsonOk({ activity: db.prepare('SELECT * FROM daily_activities WHERE id = ?').get(id) }, 201);
}
