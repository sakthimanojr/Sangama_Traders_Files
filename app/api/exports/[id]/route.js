import { NextResponse } from 'next/server';
import { q } from '@/lib/db';
export const dynamic = 'force-dynamic';
const fail = (e) => NextResponse.json({ error: e.message }, { status: 500 });

export async function GET(_req, { params }) {
  try {
    const id = Number(params.id);
    const ex = await q('select id,ref,status,data,created_at from exports where id=$1', [id]);
    if (!ex[0]) return NextResponse.json({ error: 'Export not found' }, { status: 404 });
    const [docs, payments, expenses] = await Promise.all([
      q('select id,type,number,data from documents where export_id=$1', [id]),
      q(`select id,to_char(paid_on,'YYYY-MM-DD') as paid_on,amount,rate,mode,reference,note from payments where export_id=$1 order by paid_on, id`, [id]),
      q(`select id,to_char(spent_on,'YYYY-MM-DD') as spent_on,category,amount,note from expenses where export_id=$1 order by spent_on, id`, [id]),
    ]);
    return NextResponse.json({ export: ex[0], docs, payments, expenses });
  } catch (e) { return fail(e); }
}
export async function PUT(req, { params }) {
  try {
    const b = await req.json(); const id = Number(params.id);
    if (b.data) await q('update exports set data=$2::jsonb where id=$1', [id, JSON.stringify(b.data)]);
    if (b.status) await q('update exports set status=$2 where id=$1', [id, b.status]);
    return NextResponse.json({ ok: true });
  } catch (e) { return fail(e); }
}
export async function DELETE(_req, { params }) {
  try { await q('delete from exports where id=$1', [Number(params.id)]); return NextResponse.json({ ok: true }); } catch (e) { return fail(e); }
}
