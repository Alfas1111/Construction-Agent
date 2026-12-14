import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';
import { supplierSchema } from '@/lib/security/validation';
import { getSessionFromCookies } from '@/lib/security/auth';

export async function GET() {
  const db = getDb();
  const session = await getSessionFromCookies();
  const rows = session
    ? db
        .prepare(
          `SELECT id, owner_id, name, city, categories, phone, email, rating, reliability_score, verified, created_at
           FROM suppliers WHERE owner_id IS NULL OR owner_id = ? ORDER BY verified DESC, rating DESC`
        )
        .all(session.userId)
    : db
        .prepare(
          `SELECT id, owner_id, name, city, categories, phone, email, rating, reliability_score, verified, created_at
           FROM suppliers WHERE verified = 1 ORDER BY rating DESC`
        )
        .all();

  return jsonOk({ suppliers: rows });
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

  const parsed = supplierSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || 'Validation failed.', 400);
  }

  const db = getDb();
  const id = uid();
  db.prepare(
    `INSERT INTO suppliers (id, owner_id, name, city, categories, phone, email, rating, reliability_score, verified)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
  ).run(
    id,
    user.userId,
    parsed.data.name,
    parsed.data.city,
    parsed.data.categories,
    parsed.data.phone,
    parsed.data.email,
    parsed.data.rating,
    parsed.data.reliabilityScore
  );

  return jsonOk({ id }, 201);
}

export async function DELETE(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return jsonError('Supplier ID required.', 400);

  const db = getDb();
  const res = db.prepare('DELETE FROM suppliers WHERE id = ? AND owner_id = ?').run(id, user.userId);
  if (res.changes === 0) {
    return jsonError('Supplier not found or permission denied.', 404);
  }
  return jsonOk({ deleted: true });
}
