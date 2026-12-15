'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { totalValue, money, inr } from '@/lib/calc';

export default function Home() {
  const [rows, setRows] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api('/exports').then(setRows).catch((e) => setErr(e.message)); }, []);
  const rec = (rows || []).reduce((a, r) => a + Number(r.received_inr), 0), spent = (rows || []).reduce((a, r) => a + Number(r.spent), 0);
  return (
    <main className="wrap">
      <div className="row"><div className="sp"><h1>Exports</h1><p className="sub">Every shipment, with its documents, payments and costs.</p></div><Link className="btn" href="/exports/new">Start export</Link></div>
      {err && <div className="err">{err}</div>}
      {rows && <div className="grid" style={{ marginBottom: 16 }}>
        <div className="stat"><span>Exports</span><b>{rows.length}</b></div>
        <div className="stat"><span>Payments received</span><b>{inr(rec)}</b></div>
        <div className="stat"><span>Expenses</span><b>{inr(spent)}</b></div>
        <div className="stat"><span>Profit so far</span><b className={rec - spent >= 0 ? 'pos' : 'neg'}>{inr(rec - spent)}</b></div></div>}
      <div className="card">
        {!rows ? <p className="sub">Loading…</p> : rows.length === 0 ? <p className="sub">No exports yet. Select Start export to create your first one.</p> :
          <table><thead><tr><th>Reference</th><th>Buyer</th><th>Destination</th><th className="r">Value</th><th className="r">Balance due</th><th>Status</th></tr></thead><tbody>
            {rows.map((r) => { const t = totalValue(r.data.items), cur = r.data.shipment.currency; return (
              <tr key={r.id}><td><Link href={`/exports/${r.id}`}>{r.ref}</Link></td><td>{r.data.buyer.name}</td><td>{r.data.shipment.destCountry}</td>
                <td className="r">{money(t)} {cur}</td><td className="r">{money(t - Number(r.received))} {cur}</td><td><span className="pill">{r.status}</span></td></tr>); })}
          </tbody></table>}
      </div>
    </main>
  );
}
