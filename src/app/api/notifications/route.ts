import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db/sqlite';
import { jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';

export async function GET() {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const db = getDb();
  const notifications = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50')
    .all(user.userId);

  return jsonOk({ notifications });
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  let body: { id?: string; markAllRead?: boolean };
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const db = getDb();
  if (body.markAllRead) {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(user.userId);
  } else if (body.id) {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(body.id, user.userId);
  }

  return jsonOk({ updated: true });
}
