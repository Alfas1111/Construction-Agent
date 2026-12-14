import { NextResponse } from 'next/server';
import { buildSessionCookieOptions } from '@/lib/security/auth';

export async function POST() {
  const res = NextResponse.json({ success: true });
  res.cookies.set({ ...buildSessionCookieOptions(0), value: '' });
  return res;
}
