import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db/sqlite';
import { jsonError, jsonOk } from '@/lib/api/helpers';
import { buildSessionCookieOptions, signSessionToken, verifyPassword } from '@/lib/security/auth';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { loginSchema } from '@/lib/security/validation';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`login:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return jsonError('Too many login attempts. Please wait a minute.', 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('Please provide a valid email and password.', 400);
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const db = getDb();
  const user = db
    .prepare(
      `SELECT u.id, u.email, u.password_hash, u.role, p.full_name, p.company, p.location, p.preferred_theme
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.email = ?`
    )
    .get(normalizedEmail) as
    | {
        id: string;
        email: string;
        password_hash: string;
        role: string;
        full_name: string | null;
        company: string | null;
        location: string | null;
        preferred_theme: string | null;
      }
    | undefined;

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return jsonError('Invalid email or password.', 401);
  }

  const token = signSessionToken({ userId: user.id, email: user.email, role: user.role });
  const res = jsonOk({
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.full_name || user.email,
      company: user.company || '',
      location: user.location || 'Kochi, Kerala',
      preferredTheme: user.preferred_theme || 'architectural-premium',
    },
  });
  res.cookies.set({ ...buildSessionCookieOptions(), value: token });
  return res;
}
