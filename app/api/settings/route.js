import { NextResponse } from 'next/server';
import { getSettings, saveSettings } from '@/lib/settingsServer';
export const dynamic = 'force-dynamic';

const fail = (e) => NextResponse.json({ error: e.message }, { status: 500 });
export async function GET() { try { return NextResponse.json(await getSettings()); } catch (e) { return fail(e); } }
export async function PUT(req) { try { await saveSettings(await req.json()); return NextResponse.json(await getSettings()); } catch (e) { return fail(e); } }
