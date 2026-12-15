import { NextResponse } from 'next/server';
import { q } from '@/lib/db';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const perExport = await q(`select e.id, e.ref, e.status, e.data,
      coalesce(p.rec_inr,0) as rec_inr, coalesce(p.rec,0) as rec, coalesce(x.spent,0) as spent
      from exports e
      left join (select export_id, sum(amount*rate) rec_inr, sum(amount) rec from payments group by 1) p on p.export_id=e.id
      left join (select export_id, sum(amount) spent from expenses group by 1) x on x.export_id=e.id
      order by e.id desc`);
    const monthly = await q(`select to_char(date_trunc('month', d),'YYYY-MM') as month, sum(rev) as revenue, sum(exp) as expenses
      from (select paid_on d, amount*rate rev, 0::numeric exp from payments
            union all select spent_on d, 0::numeric, amount from expenses) t
      where d is not null group by 1 order by 1 desc`);
    return NextResponse.json({ perExport, monthly });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
