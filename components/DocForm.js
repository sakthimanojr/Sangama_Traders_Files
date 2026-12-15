'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { Txt, Sel, Area, Chk } from '@/components/ui';
import { FIELDS, docDefaults } from '@/lib/docdefs';
import PdfPreviewModal from '@/components/PdfPreviewModal';

export function missingDocSettings(type, ctx) {
  const s = ctx.s, miss = [];
  if (!s.reg.iec && ['commercial', 'packing'].includes(type)) miss.push('IEC');
  if (!s.bank.swift && (type === 'commercial' || (type === 'proforma' && ctx.d.showBank))) miss.push('SWIFT code');
  if (type === 'commercial' && ctx.d.tax !== 'igst' && ctx.d.tax !== 'exempt' && (!s.reg.lutArn || !s.reg.lutDate)) miss.push('LUT ARN and date');
  return miss;
}

export async function buildDocBlobUrl(type, ctx) {
  const { buildPdf } = await import('@/lib/pdf');
  const pdf = buildPdf(type, ctx);
  return URL.createObjectURL(pdf.output('blob'));
}

export async function downloadDoc(type, ctx) {
  const { buildPdf } = await import('@/lib/pdf');
  const miss = missingDocSettings(type, ctx);
  if (miss.length && !window.confirm(`These details are not added in Settings yet: ${miss.join(', ')}.\nThey will print as blank lines. Download anyway?`)) return;
  const pdf = buildPdf(type, ctx);
  pdf.save(`${ctx.n.replace(/\//g, '-')}.pdf`);
}

export default function DocForm({ type, label, exportId, exportRef = '', ex, settings, docs, existing, onSaved, onClose }) {
  const [d, setD] = useState(() => ({ ...docDefaults(type, ex, settings, docs), ...(existing?.data || {}) }));
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [preview, setPreview] = useState(null);
  const set = (k, v) => setD((p) => ({ ...p, [k]: v }));
  const save = async (dl) => {
    setBusy(true); setErr('');
    try {
      const r = await api('/docs', 'POST', { exportId, type, data: d });
      await onSaved();
      if (dl) await downloadDoc(type, { s: settings, ex, d: r.data, n: r.number, docs, ref: exportRef });
      if (!dl) onClose(); else setBusy(false);
    } catch (e) { setErr(e.message); setBusy(false); }
  };
  const viewPdf = async () => {
    setBusy(true); setErr('');
    try {
      const previewData = type === 'contract' && !d.poNo ? { ...d, poNo: 'DRAFT' } : d;
      const ctx = { s: settings, ex, d: previewData, n: existing?.number || 'DRAFT', docs, ref: exportRef };
      const url = await buildDocBlobUrl(type, ctx);
      setPreview({
        url,
        title: `${label || type} — ${existing?.number || 'Draft preview'}`,
        miss: missingDocSettings(type, ctx),
        downloadLabel: 'Save and download PDF',
        onDownload: () => { setPreview(null); save(true); },
      });
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const farmers = ex.farmers || [];
  const rows = d.rows || [];
  const setRow = (i, k, v) => setD((p) => ({ ...p, rows: p.rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }));
  return (
    <div className="card" style={{ borderColor: 'var(--o2)' }}>
      {err && <div className="err">{err}</div>}
      <div className="grid w2">
        {FIELDS[type].map((f) => {
          if (f.t === 'items') return null;
          if (f.t === 'spray') return null;
          const w = f.wide;
          if (f.t === 'check') return <Chk key={f.k} label={f.l} value={d[f.k]} onChange={(v) => set(f.k, v)} />;
          if (f.t === 'area') return <Area key={f.k} label={f.l} value={d[f.k]} onChange={(v) => set(f.k, v)} wide={w} />;
          if (f.t === 'select') return <Sel key={f.k} label={f.l} value={d[f.k]} onChange={(v) => set(f.k, v)} opts={f.opts} wide={f.k === 'tax'} />;
          return <Txt key={f.k} label={f.l} type={f.t} value={d[f.k]} onChange={(v) => set(f.k, v)} />;
        })}
      </div>
      {type === 'packing' && (<div className="items" style={{ marginTop: 14 }}><h3>Packages and weights per product</h3>
        <table><thead><tr><th>Product</th><th>Quantity</th><th>Packages</th><th>Net weight (kg)</th><th>Gross weight (kg)</th></tr></thead><tbody>
          {ex.items.map((it, i) => { const l = (d.lines || [])[i] || {}; const upd = (k, v) => setD((p) => { const lines = [...(p.lines || ex.items.map(() => ({})))]; lines[i] = { ...lines[i], [k]: v }; return { ...p, lines }; });
            return (<tr key={i}><td>{it.product}</td><td>{it.qty} {it.unit}</td>
              {['packages', 'net', 'gross'].map((k) => <td key={k}><input type="number" value={l[k] ?? ''} onChange={(e) => upd(k, e.target.value)} /></td>)}</tr>); })}
        </tbody></table></div>)}
      {type === 'spray' && (<div className="items" style={{ marginTop: 14 }}><h3>Spray log</h3>
        {farmers.length === 0 && <div className="note">No farmers saved on this export. Edit the export to add farmers. A blank form prints for handwriting.</div>}
        <table><thead><tr><th>Farmer</th><th>Crop / variety</th><th>Spray date</th><th>Pesticide / input</th><th>Active ingredient</th><th>Dose</th><th>Unit</th><th>Pest treated</th><th>Harvest date</th><th /></tr></thead><tbody>
          {rows.map((r, i) => (<tr key={i}>
            <td><select value={r.farmer ?? 0} onChange={(e) => setRow(i, 'farmer', e.target.value)}>{farmers.map((f, j) => <option key={j} value={j}>{f.name}</option>)}</select></td>
            {['crop', 'sprayDate', 'pesticide', 'ingredient', 'dose'].map((k) => <td key={k}><input type={k === 'sprayDate' ? 'date' : 'text'} value={r[k] ?? ''} onChange={(e) => setRow(i, k, e.target.value)} /></td>)}
            <td><select value={r.doseUnit || 'ml/litre'} onChange={(e) => setRow(i, 'doseUnit', e.target.value)}>{['ml/litre', 'g/litre', 'ml/acre', 'g/acre', 'kg/acre'].map((u) => <option key={u}>{u}</option>)}</select></td>
            <td><input value={r.purpose ?? ''} onChange={(e) => setRow(i, 'purpose', e.target.value)} /></td>
            <td><input type="date" value={r.harvest ?? ''} onChange={(e) => setRow(i, 'harvest', e.target.value)} /></td>
            <td><button className="btn del sm" onClick={() => setD((p) => ({ ...p, rows: p.rows.filter((_, j) => j !== i) }))}>Remove</button></td></tr>))}
        </tbody></table>
        {farmers.length > 0 && <button className="btn alt sm" style={{ marginTop: 8 }} onClick={() => setD((p) => ({ ...p, rows: [...(p.rows || []), { farmer: 0, doseUnit: 'ml/litre', crop: ex.items[0]?.product || '' }] }))}>Add spray entry</button>}</div>)}
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn" disabled={busy} onClick={() => save(true)}>{busy ? 'Working…' : 'Save and download PDF'}</button>
        <button className="btn alt" disabled={busy} onClick={viewPdf}>View PDF</button>
        <button className="btn alt" disabled={busy} onClick={() => save(false)}>Save</button>
        <button className="btn alt" disabled={busy} onClick={onClose}>Cancel</button></div>
      <PdfPreviewModal preview={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
