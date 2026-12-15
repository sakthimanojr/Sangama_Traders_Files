import { NextResponse } from 'next/server';
import { q, nextNumber } from '@/lib/db';
import { fyOf } from '@/lib/calc';
export const dynamic = 'force-dynamic';
const fail = (e) => NextResponse.json({ error: e.message }, { status: 500 });

export async function GET() {
  try {
    const rows = await q(`select e.id, e.ref, e.status, e.data, e.created_at,
      coalesce((select sum(amount) from payments where export_id=e.id),0) as received,
      coalesce((select sum(amount*rate) from payments where export_id=e.id),0) as received_inr,
      coalesce((select sum(amount) from expenses where export_id=e.id),0) as spent
      from exports e order by e.id desc`);
    return NextResponse.json(rows);
  } catch (e) { return fail(e); }
}
export async function POST(req) {
  try {
    const { data } = await req.json();
    const n = await nextNumber('export-' + fyOf());
    const ref = `EXP/${fyOf()}/${String(n).padStart(3, '0')}`;
    const r = await q('insert into exports(ref,data) values($1,$2::jsonb) returning id', [ref, JSON.stringify(data)]);
    return NextResponse.json({ id: r[0].id, ref });
  } catch (e) { return fail(e); }
}
