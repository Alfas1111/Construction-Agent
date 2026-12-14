import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db/sqlite';
import { jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';
import { hashPassword, verifyPassword } from '@/lib/security/auth';

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const db = getDb();

  if (body.currentPassword && body.newPassword) {
    const u = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.userId) as
      | { password_hash: string }
      | undefined;
    if (!u || !verifyPassword(String(body.currentPassword), u.password_hash)) {
      return jsonError('Current password is incorrect.', 400);
    }
    const nextPw = String(body.newPassword);
    if (nextPw.length < 8) {
      return jsonError('New password must be at least 8 characters.', 400);
    }
    db.prepare(`UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`).run(
      hashPassword(nextPw),
      user.userId
    );
    return jsonOk({ passwordUpdated: true });
  }

  const existing = db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(user.userId) as
    | Record<string, unknown>
    | undefined;

  if (!existing) {
    return jsonError('Profile not found.', 404);
  }

  db.prepare(
    `UPDATE user_profiles
     SET full_name = ?, company = ?, phone = ?, location = ?, license_number = ?, bio = ?,
         preferred_theme = ?, preferred_unit_system = ?, preferred_currency = ?, dashboard_widgets = ?,
         updated_at = datetime('now')
     WHERE user_id = ?`
  ).run(
    body.fullName !== undefined ? String(body.fullName) : String(existing.full_name ?? ''),
    body.company !== undefined ? String(body.company) : String(existing.company ?? ''),
    body.phone !== undefined ? String(body.phone) : String(existing.phone ?? ''),
    body.location !== undefined ? String(body.location) : String(existing.location ?? ''),
    body.licenseNumber !== undefined ? String(body.licenseNumber) : String(existing.license_number ?? ''),
    body.bio !== undefined ? String(body.bio) : String(existing.bio ?? ''),
    body.preferredTheme !== undefined ? String(body.preferredTheme) : String(existing.preferred_theme ?? 'architectural-premium'),
    body.preferredUnitSystem !== undefined ? String(body.preferredUnitSystem) : String(existing.preferred_unit_system ?? 'metric'),
    body.preferredCurrency !== undefined ? String(body.preferredCurrency) : String(existing.preferred_currency ?? 'INR'),
    body.dashboardWidgets !== undefined ? JSON.stringify(body.dashboardWidgets) : String(existing.dashboard_widgets ?? '[]'),
    user.userId
  );

  return jsonOk({ updated: true });
}
