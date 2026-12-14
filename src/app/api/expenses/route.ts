import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { assertProjectOwnership, jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';
import { expenseSchema } from '@/lib/security/validation';

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = expenseSchema.safeParse(body);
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
    `INSERT INTO project_expenses (id, project_id, user_id, category, description, amount_inr, vendor_name, expense_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, d.projectId, user.userId, d.category, d.description, d.amountInr, d.vendorName, d.expenseDate);

  db.prepare(`UPDATE projects SET spent_inr = spent_inr + ?, updated_at = datetime('now') WHERE id = ?`).run(
    d.amountInr,
    d.projectId
  );

  return jsonOk({ expense: db.prepare('SELECT * FROM project_expenses WHERE id = ?').get(id) }, 201);
}
