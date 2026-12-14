import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { getSessionFromCookies } from '@/lib/security/auth';
import { jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';
import { CostEstimatorInput, estimateConstructionCost } from '@/lib/engineering/cost-estimator';

export async function GET() {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, project_id, title, location, built_up_area_sqft, total_budget_inr, input_json, result_json, created_at
       FROM cost_estimates WHERE user_id = ? ORDER BY created_at DESC LIMIT 25`
    )
    .all(user.userId) as Array<{
    id: string;
    project_id: string | null;
    title: string;
    location: string;
    built_up_area_sqft: number;
    total_budget_inr: number;
    input_json: string;
    result_json: string;
    created_at: string;
  }>;

  return jsonOk({
    history: rows.map((r) => ({
      id: r.id,
      projectId: r.project_id,
      title: r.title,
      location: r.location,
      builtUpAreaSqft: r.built_up_area_sqft,
      totalBudgetInr: r.total_budget_inr,
      input: JSON.parse(r.input_json),
      result: JSON.parse(r.result_json),
      createdAt: r.created_at,
    })),
  });
}

export async function POST(req: NextRequest) {
  let body: {
    input: CostEstimatorInput;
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
    const result = estimateConstructionCost(body.input);
    let savedId: string | null = null;

    if (body.save) {
      const session = await getSessionFromCookies();
      if (!session) {
        return jsonError('Please sign in to save cost estimates.', 401);
      }
      const db = getDb();
      savedId = uid();
      const title =
        body.title?.trim() || `${body.input.builtUpAreaSqft} sq.ft ${body.input.buildingType} (${body.input.location})`;
      db.prepare(
        `INSERT INTO cost_estimates (id, user_id, project_id, title, location, built_up_area_sqft, total_budget_inr, input_json, result_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        savedId,
        session.userId,
        body.projectId || null,
        title,
        body.input.location,
        body.input.builtUpAreaSqft,
        result.totalEstimatedBudgetInr,
        JSON.stringify(body.input),
        JSON.stringify(result)
      );
    }

    return jsonOk({ result, savedId });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : 'Cost estimation error.', 400);
  }
}
