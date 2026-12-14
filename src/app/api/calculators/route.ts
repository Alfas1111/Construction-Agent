import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { getSessionFromCookies } from '@/lib/security/auth';
import { jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';
import { calculateQuantity, QuantityInput } from '@/lib/engineering/quantity-calculators';

export async function GET() {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, project_id, calculator_type, title, input_json, result_json, created_at
       FROM quantity_calculations WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`
    )
    .all(user.userId) as Array<{
    id: string;
    project_id: string | null;
    calculator_type: string;
    title: string;
    input_json: string;
    result_json: string;
    created_at: string;
  }>;

  return jsonOk({
    history: rows.map((r) => ({
      id: r.id,
      projectId: r.project_id,
      calculatorType: r.calculator_type,
      title: r.title,
      input: JSON.parse(r.input_json),
      result: JSON.parse(r.result_json),
      createdAt: r.created_at,
    })),
  });
}

export async function POST(req: NextRequest) {
  let body: {
    input: QuantityInput;
    save?: boolean;
    title?: string;
    projectId?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  try {
    const result = calculateQuantity(body.input);
    let savedId: string | null = null;

    if (body.save) {
      const session = await getSessionFromCookies();
      if (!session) {
        return jsonError('Please sign in to save quantity calculations.', 401);
      }
      const db = getDb();
      savedId = uid();
      const title = body.title?.trim() || `${result.title}`;
      db.prepare(
        `INSERT INTO quantity_calculations (id, user_id, project_id, calculator_type, title, input_json, result_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(
        savedId,
        session.userId,
        body.projectId || null,
        body.input.type,
        title,
        JSON.stringify(body.input),
        JSON.stringify(result)
      );
    }

    return jsonOk({ result, savedId });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : 'Quantity calculation error.', 400);
  }
}
