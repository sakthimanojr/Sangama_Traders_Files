import { NextResponse } from 'next/server';
import { sign } from '@/lib/sign';

export async function middleware(req) {
  const { pathname } = req.nextUrl;
  if (pathname === '/login' || pathname === '/api/login') return NextResponse.next();
  const c = req.cookies.get('sg_session')?.value || '';
  const [exp, sig] = c.split('.');
  if (process.env.AUTH_SECRET && exp && sig && Number(exp) > Date.now() && sig === (await sign(exp))) return NextResponse.next();
  if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.redirect(new URL('/login', req.url));
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|emblem.png|logo.png).*)'] };
