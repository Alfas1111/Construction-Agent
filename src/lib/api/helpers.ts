import { NextResponse } from 'next/server';
import { getSessionFromCookies, SessionPayload } from '@/lib/security/auth';
import { getDb } from '@/lib/db/sqlite';

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: message, ...(details ? { details } : {}) }, { status });
}

export async function requireAuthUser(): Promise<
  { user: SessionPayload; errorResponse: null } | { user: null; errorResponse: NextResponse }
> {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      user: null,
      errorResponse: jsonError('Authentication required. Please sign in.', 401),
    };
  }
  const db = getDb();
  const exists = db.prepare('SELECT id FROM users WHERE id = ?').get(session.userId) as
    | { id: string }
    | undefined;
  if (!exists) {
    return {
      user: null,
      errorResponse: jsonError('Session user no longer exists. Please sign in again.', 401),
    };
  }
  return { user: session, errorResponse: null };
}

export function assertProjectOwnership(projectId: string, userId: string): boolean {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.id FROM projects p
       LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?
       WHERE p.id = ? AND (p.owner_id = ? OR pm.user_id = ?)`
    )
    .get(userId, projectId, userId, userId) as { id: string } | undefined;
  return Boolean(row);
}
