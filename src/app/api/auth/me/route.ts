import { getDb } from '@/lib/db/sqlite';
import { getSessionFromCookies } from '@/lib/security/auth';
import { jsonOk } from '@/lib/api/helpers';
import { getAiConfigStatus } from '@/lib/ai/provider';

export async function GET() {
  const session = await getSessionFromCookies();
  const aiStatus = getAiConfigStatus();

  if (!session) {
    return jsonOk({ authenticated: false, user: null, aiStatus });
  }

  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.role, p.full_name, p.company, p.phone, p.location, p.license_number, p.bio,
              p.preferred_theme, p.preferred_unit_system, p.preferred_currency, p.dashboard_widgets
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = ?`
    )
    .get(session.userId) as
    | {
        id: string;
        email: string;
        role: string;
        full_name: string | null;
        company: string | null;
        phone: string | null;
        location: string | null;
        license_number: string | null;
        bio: string | null;
        preferred_theme: string | null;
        preferred_unit_system: string | null;
        preferred_currency: string | null;
        dashboard_widgets: string | null;
      }
    | undefined;

  if (!row) {
    return jsonOk({ authenticated: false, user: null, aiStatus });
  }

  return jsonOk({
    authenticated: true,
    user: {
      id: row.id,
      email: row.email,
      role: row.role,
      fullName: row.full_name || row.email,
      company: row.company || '',
      phone: row.phone || '',
      location: row.location || 'Kochi, Kerala',
      licenseNumber: row.license_number || '',
      bio: row.bio || '',
      preferredTheme: row.preferred_theme || 'architectural-premium',
      preferredUnitSystem: row.preferred_unit_system || 'metric',
      preferredCurrency: row.preferred_currency || 'INR',
      dashboardWidgets: row.dashboard_widgets ? JSON.parse(row.dashboard_widgets) : [],
    },
    aiStatus,
  });
}
