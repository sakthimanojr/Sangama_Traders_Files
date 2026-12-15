'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { totalValue, money, inr, num } from '@/lib/calc';

export default function Reports() {
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api('/report').then(setD).catch((e) => setErr(e.message)); }, []);
  if (err) return <main className="wrap"><div className="err">{err}</div></main>;
  if (!d) return <main className="wrap"><p className="sub">Loading…</p></main>;
  const rev = d.perExport.reduce((a, r) => a + num(r.rec_inr), 0), exp = d.perExport.reduce((a, r) => a + num(r.spent), 0);
  const P = ({ v }) => <span className={v >= 0 ? 'pos' : 'neg'}>{inr(v)}</span>;
  return (
    <main className="wrap">
      <h1>Profit and loss</h1><p className="sub">Revenue is payments received, converted to rupees at the rate you entered. Expenses are what you recorded per export.</p>
      <div className="grid" style={{ marginBottom: 16 }}>
        <div className="stat"><span>Revenue received</span><b>{inr(rev)}</b></div><div className="stat"><span>Expenses</span><b>{inr(exp)}</b></div>
        <div className="stat"><span>Profit</span><b className={rev - exp >= 0 ? 'pos' : 'neg'}>{inr(rev - exp)}</b></div>
        <div className="stat"><span>Margin</span><b>{rev ? ((rev - exp) / rev * 100).toFixed(1) + '%' : '-'}</b></div></div>
      <div className="card"><h2>Profit per export</h2>
        {d.perExport.length === 0 ? <p className="sub">No exports yet.</p> : <table><thead><tr><th>Export</th><th>Buyer</th><th className="r">Contract value</th><th className="r">Revenue (INR)</th><th className="r">Expenses (INR)</th><th className="r">Profit (INR)</th></tr></thead><tbody>
          {d.perExport.map((r) => (<tr key={r.id}><td><Link href={`/exports/${r.id}`}>{r.ref}</Link></td><td>{r.data.buyer.name}</td><td className="r">{money(totalValue(r.data.items))} {r.data.shipment.currency}</td>
            <td className="r">{money(r.rec_inr)}</td><td className="r">{money(r.spent)}</td><td className="r"><P v={num(r.rec_inr) - num(r.spent)} /></td></tr>))}</tbody></table>}</div>
      <div className="card"><h2>Profit per month</h2>
        {d.monthly.length === 0 ? <p className="sub">Record payments and expenses to see monthly figures.</p> : <table><thead><tr><th>Month</th><th className="r">Revenue (INR)</th><th className="r">Expenses (INR)</th><th className="r">Profit (INR)</th></tr></thead><tbody>
          {d.monthly.map((m) => (<tr key={m.month}><td>{m.month}</td><td className="r">{money(m.revenue)}</td><td className="r">{money(m.expenses)}</td><td className="r"><P v={num(m.revenue) - num(m.expenses)} /></td></tr>))}</tbody></table>}</div>
    </main>
  );
}
