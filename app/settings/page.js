'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Txt, Sel, Area } from '@/components/ui';

const Miss = ({ v }) => (v ? null : <span className="miss"> Not added</span>);

function resize(file, max) {
  return new Promise((res) => {
    const im = new Image(); im.onload = () => { const r = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = im.width * r; c.height = im.height * r; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/png')); };
    im.src = URL.createObjectURL(file);
  });
}

export default function Settings() {
  const [s, setS] = useState(null); const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { api('/settings').then(setS).catch((e) => setErr(e.message)); }, []);
  if (!s) return <main className="wrap">{err ? <div className="err">{err}</div> : <p className="sub">Loading…</p>}</main>;
  const set = (sec, k) => (v) => setS((p) => ({ ...p, [sec]: { ...p[sec], [k]: v } }));
  const save = async () => { setMsg(''); setErr(''); try { setS(await api('/settings', 'PUT', s)); setMsg('Settings saved. New documents will use them.'); window.scrollTo(0, 0); } catch (e) { setErr(e.message); } };
  const up = async (k, file) => { if (!file) return; const data = await resize(file, k === 'logo' ? 900 : 450); setS((p) => ({ ...p, images: { ...p.images, [k]: data } })); };
  const b = s.business, r = s.reg, bk = s.bank, c = s.contact, df = s.defaults;
  return (
    <main className="wrap">
      <h1>Settings</h1><p className="sub">These details print on every new document. Documents already created keep the details they had.</p>
      {msg && <div className="note">{msg}</div>}{err && <div className="err">{err}</div>}
      <div className="card"><h2>Tax and registration</h2><div className="grid">
        <div><Txt label="IEC (Importer-Exporter Code)" value={r.iec} onChange={set('reg', 'iec')} /><Miss v={r.iec} /></div>
        <div><Txt label="LUT ARN" value={r.lutArn} onChange={set('reg', 'lutArn')} /><Miss v={r.lutArn} /></div>
        <div><Txt label="LUT date" type="date" value={r.lutDate} onChange={set('reg', 'lutDate')} /><Miss v={r.lutDate} /></div>
        <Txt label="GSTIN" value={r.gstin} onChange={set('reg', 'gstin')} /><Txt label="Udyam number" value={r.udyam} onChange={set('reg', 'udyam')} />
        <Txt label="REX number (EU only, optional)" value={r.rex} onChange={set('reg', 'rex')} /></div></div>
      <div className="card"><h2>Bank details</h2><div className="grid">
        <Txt label="Account name" value={bk.accountName} onChange={set('bank', 'accountName')} /><Txt label="Bank" value={bk.bank} onChange={set('bank', 'bank')} />
        <Txt label="Branch" value={bk.branch} onChange={set('bank', 'branch')} /><Txt label="Account number" value={bk.account} onChange={set('bank', 'account')} />
        <Txt label="Account type" value={bk.accountType} onChange={set('bank', 'accountType')} /><Txt label="IFSC" value={bk.ifsc} onChange={set('bank', 'ifsc')} />
        <div><Txt label="SWIFT code" value={bk.swift} onChange={set('bank', 'swift')} /><Miss v={bk.swift} /></div>
        <Txt label="Bank address" value={bk.address} onChange={set('bank', 'address')} wide /></div></div>
      <div className="card"><h2>Business details</h2><div className="grid">
        <Txt label="Trade name" value={b.tradeName} onChange={set('business', 'tradeName')} /><Txt label="Legal name" value={b.legalName} onChange={set('business', 'legalName')} />
        <Txt label="Proprietor" value={b.proprietor} onChange={set('business', 'proprietor')} /><Txt label="Address line 1" value={b.address1} onChange={set('business', 'address1')} />
        <Txt label="Address line 2" value={b.address2} onChange={set('business', 'address2')} /><Txt label="City" value={b.city} onChange={set('business', 'city')} />
        <Txt label="District" value={b.district} onChange={set('business', 'district')} /><Txt label="State" value={b.state} onChange={set('business', 'state')} />
        <Txt label="PIN code" value={b.pin} onChange={set('business', 'pin')} /><Txt label="Country" value={b.country} onChange={set('business', 'country')} /></div></div>
      <div className="card"><h2>Contact lines</h2><div className="grid">
        <Txt label="Customer care phone" value={c.carePhone} onChange={set('contact', 'carePhone')} /><Txt label="Customer care email" value={c.careEmail} onChange={set('contact', 'careEmail')} />
        <Txt label="Udyam phone" value={c.udyamPhone} onChange={set('contact', 'udyamPhone')} /><Txt label="Udyam email" value={c.udyamEmail} onChange={set('contact', 'udyamEmail')} />
        <Sel label="Print on documents" value={c.use} onChange={set('contact', 'use')} opts={[['care', 'Customer care contact'], ['udyam', 'Udyam contact']]} /></div></div>
      <div className="card"><h2>Defaults for new exports</h2><div className="grid">
        <Txt label="Default currency" value={df.currency} onChange={set('defaults', 'currency')} /><Txt label="Default Incoterm" value={df.incoterm} onChange={set('defaults', 'incoterm')} />
        <Txt label="Invoice number prefix" value={df.invoicePrefix} onChange={set('defaults', 'invoicePrefix')} /><Txt label="Default payment terms" value={df.paymentTerms} onChange={set('defaults', 'paymentTerms')} wide />
        <Area label="Default proforma terms (use {incoterm}, {port}, {payment})" value={df.terms} onChange={set('defaults', 'terms')} wide /></div></div>
      <div className="card"><h2>Logo, signature and seal</h2><div className="grid w2">
        {[['logo', 'Full logo'], ['emblem', 'Emblem'], ['signature', 'Signature'], ['roundSeal', 'Round seal']].map(([k, l]) => (
          <div key={k} className="imgbox"><img src={s.images[k]} alt={l} /><label>{l}<input type="file" accept="image/*" onChange={(e) => up(k, e.target.files[0])} /></label></div>))}</div>
        <p className="sub" style={{ marginTop: 10 }}>Use PNG images with a transparent background for the signature and seal.</p></div>
      <button className="btn" onClick={save}>Save settings</button>
    </main>
  );
}
