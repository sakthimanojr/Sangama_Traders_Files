import { NextResponse } from 'next/server';
import { q, nextNumber } from '@/lib/db';
import { fyOf } from '@/lib/calc';
import { getSettings } from '@/lib/settingsServer';
export const dynamic = 'force-dynamic';
const fail = (e) => NextResponse.json({ error: e.message }, { status: 500 });
const pad = (n) => String(n).padStart(3, '0');

export async function POST(req) {
  try {
    const { exportId, type, data } = await req.json();
    const fy = fyOf(data.date);
    const existing = await q('select id, number, data from documents where export_id=$1 and type=$2', [exportId, type]);
    let number = existing[0]?.number;
    if (!number) {
      const s = await getSettings();
      const pre = { commercial: s.defaults.invoicePrefix || 'SANG', proforma: 'PI', packing: 'PL', contract: 'AGR', spray: 'SR' }[type];
      number = `${pre}/${fy}/${pad(await nextNumber(`${type}-${fy}`))}`;
    }
    if (type === 'contract') data.poNo = existing[0]?.data?.poNo || `PO/${fy}/${pad(await nextNumber(`po-${fy}`))}`;
    await q(`insert into documents(export_id,type,number,data) values($1,$2,$3,$4::jsonb)
      on conflict(export_id,type) do update set data=$4::jsonb`, [exportId, type, number, JSON.stringify(data)]);
    return NextResponse.json({ type, number, data });
  } catch (e) { return fail(e); }
}
export async function DELETE(req) {
  try {
    const id = new URL(req.url).searchParams.get('id');
    await q('delete from documents where id=$1', [Number(id)]);
    return NextResponse.json({ ok: true });
  } catch (e) { return fail(e); }
}
