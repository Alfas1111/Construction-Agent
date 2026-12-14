import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { jsonError, jsonOk } from '@/lib/api/helpers';
import { buildSessionCookieOptions, hashPassword, signSessionToken } from '@/lib/security/auth';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { registerSchema } from '@/lib/security/validation';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`register:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return jsonError('Too many registration attempts. Please try again shortly.', 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || 'Validation failed.', 400, parsed.error.issues);
  }

  const { email, password, fullName, role, company, location } = parsed.data;
  const normalizedEmail = email.toLowerCase();
  const db = getDb();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail) as
    | { id: string }
    | undefined;
  if (existing) {
    return jsonError('An account with this email already exists.', 409);
  }

  const userId = uid();
  const passwordHash = hashPassword(password);

  db.prepare('INSERT INTO users (id, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
    userId,
    normalizedEmail,
    passwordHash,
    role
  );

  db.prepare(
    `INSERT INTO user_profiles (user_id, full_name, company, location) VALUES (?, ?, ?, ?)`
  ).run(userId, fullName, company, location);

  db.prepare(
    `INSERT INTO notifications (id, user_id, category, title, message, severity) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    uid(),
    userId,
    'SYSTEM',
    'Welcome to BUILDWISE AI',
    'Your engineering workspace is ready. Create a project or launch a concrete mix & cost estimation.',
    'INFO'
  );

  const token = signSessionToken({ userId, email: normalizedEmail, role });
  const res = jsonOk(
    {
      user: { id: userId, email: normalizedEmail, role, fullName, company, location },
    },
    201
  );
  res.cookies.set({ ...buildSessionCookieOptions(), value: token });
  return res;
}
