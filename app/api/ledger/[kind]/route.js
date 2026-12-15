import { NextResponse } from 'next/server';
import { q } from '@/lib/db';
export const dynamic = 'force-dynamic';
const fail = (e) => NextResponse.json({ error: e.message }, { status: 500 });

export async function POST(req, { params }) {
  try {
    const b = await req.json();
    if (!(Number(b.amount) > 0)) return NextResponse.json({ error: 'Enter an amount greater than zero.' }, { status: 400 });
    if (params.kind === 'payments') {
      await q('insert into payments(export_id,paid_on,amount,rate,mode,reference,note) values($1,$2,$3,$4,$5,$6,$7)',
        [b.exportId, b.date, b.amount, Number(b.rate) > 0 ? b.rate : 1, b.mode, b.reference || '', b.note || '']);
    } else if (params.kind === 'expenses') {
      await q('insert into expenses(export_id,spent_on,category,amount,note) values($1,$2,$3,$4,$5)', [b.exportId, b.date, b.category, b.amount, b.note || '']);
    } else return NextResponse.json({ error: 'Unknown ledger' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) { return fail(e); }
}
export async function DELETE(req, { params }) {
  try {
    const id = Number(new URL(req.url).searchParams.get('id'));
    if (params.kind === 'payments') await q('delete from payments where id=$1', [id]);
    else if (params.kind === 'expenses') await q('delete from expenses where id=$1', [id]);
    return NextResponse.json({ ok: true });
  } catch (e) { return fail(e); }
}
