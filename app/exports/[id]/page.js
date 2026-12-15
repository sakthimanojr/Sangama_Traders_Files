'use client';
import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Txt, Sel } from '@/components/ui';
import DocForm, { downloadDoc, buildDocBlobUrl, missingDocSettings } from '@/components/DocForm';
import PdfPreviewModal from '@/components/PdfPreviewModal';
import { DOC_TYPES } from '@/lib/docdefs';
import { PAY_MODES, EXPENSE_CATS, STATUSES } from '@/lib/options';
import { totalValue, money, inr, fmtDate, today, num } from '@/lib/calc';

export default function ExportPage() {
  const { id } = useParams(); const router = useRouter();
  const [data, setData] = useState(null); const [s, setS] = useState(null); const [tab, setTab] = useState('docs'); const [open, setOpen] = useState(null); const [preview, setPreview] = useState(null); const [err, setErr] = useState('');
  const load = useCallback(async () => { const [x, st] = await Promise.all([api(`/exports/${id}`), api('/settings')]); setData(x); setS(st); }, [id]);
  useEffect(() => { load().catch((e) => setErr(e.message)); }, [load]);
  if (err) return <main className="wrap"><div className="err">{err}</div></main>;
  if (!data || !s) return <main className="wrap"><p className="sub">Loading…</p></main>;
  const ex = data.export.data, cur = ex.shipment.currency, total = totalValue(ex.items);
  const docs = Object.fromEntries(data.docs.map((d) => [d.type, d]));
  const received = data.payments.reduce((a, p) => a + num(p.amount), 0), recInr = data.payments.reduce((a, p) => a + num(p.amount) * num(p.rate), 0);
  const spent = data.expenses.reduce((a, p) => a + num(p.amount), 0);
  const del = async () => { if (window.confirm('Delete this export with all its documents, payments and expenses?')) { await api(`/exports/${id}`, 'DELETE'); router.push('/'); } };
  const viewDoc = async (t, d) => {
    try {
      const ctx = { s, ex, d: d.data, n: d.number, docs, ref: data.export.ref };
      const url = await buildDocBlobUrl(t.type, ctx);
      setPreview({
        url,
        title: `${t.label} — ${d.number}`,
        miss: missingDocSettings(t.type, ctx),
        downloadLabel: 'Download PDF',
        onDownload: () => downloadDoc(t.type, ctx),
      });
    } catch (e) { setErr(e.message); }
  };
  return (
    <main className="wrap">
      <div className="row"><div className="sp"><h1>{data.export.ref}</h1><p className="sub">{ex.buyer.name}, {ex.shipment.destCountry}. {ex.items.map((i) => i.product).join(', ')}.</p></div>
        <select style={{ width: 'auto' }} value={data.export.status} onChange={async (e) => { await api(`/exports/${id}`, 'PUT', { status: e.target.value }); load(); }}>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
        <Link className="btn alt" href={`/exports/${id}/edit`}>Edit export</Link><button className="btn del" onClick={del}>Delete</button></div>
      <div className="grid" style={{ margin: '12px 0 16px' }}>
        <div className="stat"><span>Export value</span><b>{money(total)} {cur}</b></div>
        <div className="stat"><span>Balance due</span><b>{money(total - received)} {cur}</b></div>
        <div className="stat"><span>Expenses</span><b>{inr(spent)}</b></div>
        <div className="stat"><span>Profit so far</span><b className={recInr - spent >= 0 ? 'pos' : 'neg'}>{inr(recInr - spent)}</b></div></div>
      <div className="tabs">{[['docs', 'Documents'], ['pay', 'Payments'], ['exp', 'Expenses']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>

      {tab === 'docs' && DOC_TYPES.map((t) => { const d = docs[t.type]; return (
        <div key={t.type}>
          <div className="card"><div className="row"><div className="sp"><b>{t.label}</b><div className="sub" style={{ margin: 0 }}>{t.note}</div></div>
            {d ? <span className="pill ok">{d.number}</span> : <span className="pill warn">Not created</span>}
            {d && <button className="btn alt sm" onClick={() => viewDoc(t, d)}>View PDF</button>}
            {d && <button className="btn alt sm" onClick={() => downloadDoc(t.type, { s, ex, d: d.data, n: d.number, docs, ref: data.export.ref })}>Download PDF</button>}
            <button className="btn sm" onClick={() => setOpen(open === t.type ? null : t.type)}>{d ? 'Edit' : 'Create'}</button></div></div>
          {open === t.type && <DocForm key={t.type + (d?.id || 0)} type={t.type} label={t.label} exportId={Number(id)} exportRef={data.export.ref} ex={ex} settings={s} docs={docs} existing={d} onSaved={load} onClose={() => setOpen(null)} />}
        </div>); })}

      <PdfPreviewModal preview={preview} onClose={() => setPreview(null)} />

      {tab === 'pay' && <Ledger kind="payments" id={id} rows={data.payments} cur={cur} reload={load} extra={<div className="card"><b>Balance due: {money(total - received)} {cur}</b><span className="sub"> &nbsp;Received {money(received)} of {money(total)} {cur}</span></div>} />}
      {tab === 'exp' && <Ledger kind="expenses" id={id} rows={data.expenses} cur="INR" reload={load} extra={<div className="card"><b>Total expenses: {inr(spent)}</b></div>} />}
    </main>
  );
}

function Ledger({ kind, id, rows, cur, reload, extra }) {
  const pay = kind === 'payments';
  const [f, setF] = useState({ date: today(), amount: '', rate: '', mode: PAY_MODES[0], reference: '', category: EXPENSE_CATS[0], note: '' }); const [err, setErr] = useState('');
  const add = async () => { setErr(''); try { await api(`/ledger/${kind}`, 'POST', { ...f, exportId: Number(id) }); setF({ ...f, amount: '', reference: '', note: '' }); reload(); } catch (e) { setErr(e.message); } };
  const rm = async (rid) => { if (window.confirm('Delete this entry?')) { await api(`/ledger/${kind}?id=${rid}`, 'DELETE'); reload(); } };
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  return (<div>{extra}
    <div className="card"><h2>{pay ? 'Record a payment received' : 'Add an expense'}</h2>{err && <div className="err">{err}</div>}
      <div className="grid"><Txt label="Date" type="date" value={f.date} onChange={set('date')} />
        <Txt label={pay ? `Amount (${cur})` : 'Amount (INR)'} type="number" value={f.amount} onChange={set('amount')} />
        {pay ? <><Txt label="Exchange rate (INR per 1 unit)" type="number" value={f.rate} onChange={set('rate')} ph="e.g. 84.50" /><Sel label="Mode" value={f.mode} onChange={set('mode')} opts={PAY_MODES} /><Txt label="Reference" value={f.reference} onChange={set('reference')} /></>
          : <Sel label="Category" value={f.category} onChange={set('category')} opts={EXPENSE_CATS} />}
        <Txt label="Note" value={f.note} onChange={set('note')} /></div>
      {pay && <p className="sub" style={{ marginTop: 8 }}>The exchange rate converts the payment to rupees for the profit and loss figures. Use the rate your bank credited.</p>}
      <button className="btn" onClick={add}>{pay ? 'Add payment' : 'Add expense'}</button></div>
    <div className="card">{rows.length === 0 ? <p className="sub">Nothing recorded yet.</p> :
      <table><thead><tr><th>Date</th>{pay ? <><th className="r">Amount</th><th className="r">Rate</th><th className="r">INR</th><th>Mode</th><th>Reference</th></> : <><th>Category</th><th className="r">Amount (INR)</th></>}<th>Note</th><th /></tr></thead><tbody>
        {rows.map((r) => (<tr key={r.id}><td>{fmtDate(pay ? r.paid_on : r.spent_on)}</td>
          {pay ? <><td className="r">{money(r.amount)}</td><td className="r">{money(r.rate)}</td><td className="r">{money(num(r.amount) * num(r.rate))}</td><td>{r.mode}</td><td>{r.reference}</td></> : <><td>{r.category}</td><td className="r">{money(r.amount)}</td></>}
          <td>{r.note}</td><td><button className="btn del sm" onClick={() => rm(r.id)}>Delete</button></td></tr>))}</tbody></table>}</div></div>);
}
