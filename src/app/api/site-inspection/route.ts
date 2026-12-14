import fs from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';
import { analyzeSiteInspectionImage, getAiConfigStatus } from '@/lib/ai/provider';

export async function GET() {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const db = getDb();
  const inspections = db
    .prepare(
      `SELECT si.*, p.name AS project_name
       FROM site_inspections si
       LEFT JOIN projects p ON p.id = si.project_id
       WHERE si.user_id = ?
       ORDER BY si.created_at DESC LIMIT 30`
    )
    .all(user.userId);

  return jsonOk({ inspections, aiStatus: getAiConfigStatus() });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  let body: {
    title?: string;
    projectId?: string | null;
    imageUrl?: string;
    comparisonImageUrl?: string;
    notes?: string;
    manualCategory?: string;
    manualSeverity?: 'LOW' | 'MODERATE' | 'HIGH' | 'UNVERIFIED';
  };
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  if (!body.imageUrl) {
    return jsonError('An uploaded or sample image URL is required.', 400);
  }

  // Read image bytes safely from uploads/ or public/images/
  let base64Image = '';
  let mimeType = 'image/jpeg';

  if (body.imageUrl.startsWith('/api/uploads/')) {
    const filename = body.imageUrl.replace('/api/uploads/', '');
    if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(filename)) {
      return jsonError('Invalid uploaded image reference.', 400);
    }
    const db = getDb();
    const imgRow = db
      .prepare('SELECT user_id, mime_type FROM uploaded_images WHERE filename = ?')
      .get(filename) as { user_id: string; mime_type: string } | undefined;
    if (!imgRow || imgRow.user_id !== user.userId) {
      return jsonError('Uploaded image not found or unauthorized.', 404);
    }
    const fp = path.resolve(process.cwd(), 'uploads', filename);
    if (fs.existsSync(fp)) {
      base64Image = fs.readFileSync(fp).toString('base64');
      mimeType = imgRow.mime_type;
    }
  } else if (body.imageUrl === '/images/site-inspection-sample.jpg') {
    const fp = path.resolve(process.cwd(), 'public', 'images', 'site-inspection-sample.jpg');
    if (fs.existsSync(fp)) {
      base64Image = fs.readFileSync(fp).toString('base64');
      mimeType = 'image/jpeg';
    }
  } else {
    return jsonError('Unsupported image path.', 400);
  }

  const aiAnalysis = await analyzeSiteInspectionImage({
    base64Image,
    mimeType,
    notes: body.notes,
  });

  // If user added manual field classification while Vision API is unconfigured, preserve it cleanly
  const defectCategory =
    body.manualCategory && aiAnalysis.analysisMode === 'AWAITING_VISION_API_KEY'
      ? body.manualCategory
      : aiAnalysis.defectCategory;
  const severity =
    body.manualSeverity && aiAnalysis.analysisMode === 'AWAITING_VISION_API_KEY'
      ? body.manualSeverity
      : aiAnalysis.severity;

  const observations =
    body.notes && aiAnalysis.analysisMode === 'AWAITING_VISION_API_KEY'
      ? `${aiAnalysis.observations} Field Engineer Notes: "${body.notes}"`
      : aiAnalysis.observations;

  const db = getDb();
  const id = uid();
  db.prepare(
    `INSERT INTO site_inspections
     (id, user_id, project_id, title, image_url, comparison_image_url, analysis_mode, defect_category, severity, confidence_score, observations, recommended_next_inspection, raw_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    user.userId,
    body.projectId || null,
    body.title?.trim() || 'Site Surface Inspection',
    body.imageUrl,
    body.comparisonImageUrl || '',
    aiAnalysis.analysisMode,
    defectCategory,
    severity,
    aiAnalysis.confidenceScore,
    observations,
    aiAnalysis.recommendedNextInspection,
    JSON.stringify(aiAnalysis.rawPayload)
  );

  const created = db.prepare('SELECT * FROM site_inspections WHERE id = ?').get(id);
  return jsonOk({ inspection: created }, 201);
}
