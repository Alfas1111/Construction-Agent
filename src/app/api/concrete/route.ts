import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { getSessionFromCookies } from '@/lib/security/auth';
import { jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';
import { calculateConcreteMix, ConcreteMixInput } from '@/lib/engineering/concrete-mix';

export async function GET() {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, project_id, title, grade, volume_m3, input_json, result_json, created_at
       FROM concrete_calculations WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`
    )
    .all(user.userId) as Array<{
    id: string;
    project_id: string | null;
    title: string;
    grade: string;
    volume_m3: number;
    input_json: string;
    result_json: string;
    created_at: string;
  }>;

  return jsonOk({
    history: rows.map((r) => ({
      id: r.id,
      projectId: r.project_id,
      title: r.title,
      grade: r.grade,
      volumeM3: r.volume_m3,
      input: JSON.parse(r.input_json),
      result: JSON.parse(r.result_json),
      createdAt: r.created_at,
    })),
  });
}

export async function POST(req: NextRequest) {
  let body: {
    input: ConcreteMixInput;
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
    const result = calculateConcreteMix(body.input);
    let savedId: string | null = null;

    if (body.save) {
      const session = await getSessionFromCookies();
      if (!session) {
        return jsonError('Please sign in to save calculations to your history.', 401);
      }
      const db = getDb();
      savedId = uid();
      const title =
        body.title?.trim() || `${body.input.grade} ${body.input.application} (${body.input.volumeM3} m³)`;
      db.prepare(
        `INSERT INTO concrete_calculations (id, user_id, project_id, title, grade, volume_m3, input_json, result_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        savedId,
        session.userId,
        body.projectId || null,
        title,
        body.input.grade,
        body.input.volumeM3,
        JSON.stringify(body.input),
        JSON.stringify(result)
      );
    }

    return jsonOk({ result, savedId });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : 'Concrete calculation error.', 400);
  }
}
