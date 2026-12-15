import { NextResponse } from 'next/server';
import { sign } from '@/lib/sign';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { password } = await req.json();
  if (!process.env.APP_PASSWORD || !process.env.AUTH_SECRET) return NextResponse.json({ error: 'APP_PASSWORD and AUTH_SECRET must be set in the environment.' }, { status: 500 });
  if (password !== process.env.APP_PASSWORD) return NextResponse.json({ error: 'Wrong password' }, { status: 401 });
  const exp = Date.now() + 30 * 864e5;
  const res = NextResponse.json({ ok: true });
  res.cookies.set('sg_session', `${exp}.${await sign(exp)}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 30 * 86400 });
  return res;
}
