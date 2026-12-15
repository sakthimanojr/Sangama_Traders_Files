'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Txt, Sel, Area, Chk } from '@/components/ui';
import { HSN, COUNTRIES, CURRENCIES, INCOTERMS, UNITS, BASES, TRANSPORT, BUYER_TYPES, PORTS } from '@/lib/options';
import { itemAmount, totalValue, money, unitMismatch } from '@/lib/calc';

const blankItem = { product: '', hsn: '', spec: '', qty: '', unit: 'Kg', rate: '', basis: 'Per Kg' };
const blankFarmer = { name: '', village: '', taluk: '', district: '', survey: '', mobile: '', area: '' };

export default function ExportForm({ initial, onSave, label }) {
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (initial) return setD(initial);
    api('/settings').then((s) => setD({
      buyer: { name: '', type: 'Company', address: '', state: '', country: 'United Arab Emirates', email: '', phone: '', contact: '' },
      consignee: { same: true }, notify: { same: true },
      shipment: { currency: s.defaults.currency, incoterm: s.defaults.incoterm, transport: 'Sea', portLoading: '', portDischarge: '', finalDestination: '', destCountry: 'United Arab Emirates', countryOrigin: 'INDIA', paymentTerms: s.defaults.paymentTerms },
      items: [{ ...blankItem }], farmers: [{ ...blankFarmer }], notes: '',
    }));
  }, [initial]);
  if (!d) return <p className="sub">Loading…</p>;
  const set = (path, v) => setD((p) => { const n = structuredClone(p); let o = n; const k = path.split('.'); k.slice(0, -1).forEach((x) => (o = o[x])); o[k.at(-1)] = v; return n; });
  const setItem = (i, k, v) => setD((p) => { const n = structuredClone(p); n.items[i][k] = v;
    if (k === 'hsn') { const m = HSN.find((h) => h[0] === v); if (m && !n.items[i].product) n.items[i].product = m[1]; }
    if (k === 'unit' && n.items[i].basis === `Per ${p.items[i].unit}`) n.items[i].basis = `Per ${v}`;
    return n; });
  const setFarmer = (i, k, v) => setD((p) => { const n = structuredClone(p); n.farmers[i][k] = v; return n; });
  const b = d.buyer, sh = d.shipment;
  const save = async () => {
    setErr('');
    if (!b.name.trim()) return setErr('Enter the buyer name.');
    if (!d.items.some((i) => i.product.trim())) return setErr('Add at least one product.');
    setBusy(true);
    try { await onSave({ ...d, items: d.items.filter((i) => i.product.trim()), farmers: d.farmers.filter((f) => f.name.trim()) }); } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <div>
      {err && <div className="err">{err}</div>}
      <div className="card"><h2>Buyer</h2><div className="grid">
        <Txt label="Buyer name" value={b.name} onChange={(v) => set('buyer.name', v)} />
        <Sel label="Buyer type" value={b.type} onChange={(v) => set('buyer.type', v)} opts={BUYER_TYPES} />
        <Sel label="Country" value={b.country} onChange={(v) => { set('buyer.country', v); if (!sh.destCountry || sh.destCountry === b.country) set('shipment.destCountry', v); }} opts={COUNTRIES} />
        <Txt label="State / province" value={b.state} onChange={(v) => set('buyer.state', v)} />
        <Txt label="Contact person" value={b.contact} onChange={(v) => set('buyer.contact', v)} />
        <Txt label="Email" value={b.email} onChange={(v) => set('buyer.email', v)} />
        <Txt label="Phone" value={b.phone} onChange={(v) => set('buyer.phone', v)} />
        <Area label="Full address" value={b.address} onChange={(v) => set('buyer.address', v)} wide />
      </div>
        <div className="row" style={{ marginTop: 12 }}><Chk label="Consignee is the same as buyer" value={d.consignee.same !== false} onChange={(v) => set('consignee', v ? { same: true } : { same: false, name: b.name, address: b.address, country: b.country })} />
          <Chk label="Notify party is the same as consignee" value={d.notify.same !== false} onChange={(v) => set('notify', v ? { same: true } : { same: false, name: '', address: '', country: b.country })} /></div>
        {['consignee', 'notify'].map((k) => d[k].same === false && (
          <div key={k}><h3>{k === 'consignee' ? 'Consignee' : 'Notify party'}</h3><div className="grid">
            <Txt label="Name" value={d[k].name} onChange={(v) => set(`${k}.name`, v)} /><Txt label="Country" value={d[k].country} onChange={(v) => set(`${k}.country`, v)} />
            <Txt label="Email" value={d[k].email} onChange={(v) => set(`${k}.email`, v)} /><Txt label="Phone" value={d[k].phone} onChange={(v) => set(`${k}.phone`, v)} />
            <Area label="Address" value={d[k].address} onChange={(v) => set(`${k}.address`, v)} wide /></div></div>))}
      </div>

      <div className="card"><h2>Shipment</h2><div className="grid">
        <Sel label="Currency" value={sh.currency} onChange={(v) => set('shipment.currency', v)} opts={CURRENCIES} />
        <Sel label="Incoterm" value={sh.incoterm} onChange={(v) => set('shipment.incoterm', v)} opts={INCOTERMS} />
        <Sel label="Mode of transport" value={sh.transport} onChange={(v) => set('shipment.transport', v)} opts={TRANSPORT} />
        <Txt label="Port of loading" value={sh.portLoading} list="ports" onChange={(v) => set('shipment.portLoading', v)} />
        <Txt label="Port of discharge" value={sh.portDischarge} onChange={(v) => set('shipment.portDischarge', v)} />
        <Txt label="Final destination" value={sh.finalDestination} onChange={(v) => set('shipment.finalDestination', v)} />
        <Sel label="Destination country" value={sh.destCountry} onChange={(v) => set('shipment.destCountry', v)} opts={COUNTRIES} />
        <Txt label="Country of origin" value={sh.countryOrigin} onChange={(v) => set('shipment.countryOrigin', v)} />
        <Txt label="Payment terms" value={sh.paymentTerms} onChange={(v) => set('shipment.paymentTerms', v)} wide />
      </div><datalist id="ports">{PORTS.map((p) => <option key={p} value={p} />)}</datalist></div>

      <div className="card"><h2>Products</h2>
        <p className="sub">Pick an HSN code from the list or type your own. Check the 8-digit ITC-HS code with your CHA or CA before shipping.</p>
        <div className="items"><table><thead><tr><th>HSN</th><th>Product</th><th>Specification / grade / size / packing</th><th>Quantity</th><th>Unit</th><th>Rate</th><th>Price basis</th><th className="r">Amount</th><th /></tr></thead><tbody>
          {d.items.map((it, i) => (<tr key={i}>
            <td><input list="hsn" value={it.hsn} onChange={(e) => setItem(i, 'hsn', e.target.value)} style={{ width: 90 }} /></td>
            <td><input value={it.product} onChange={(e) => setItem(i, 'product', e.target.value)} /></td>
            <td><input value={it.spec} onChange={(e) => setItem(i, 'spec', e.target.value)} /></td>
            <td><input type="number" value={it.qty} onChange={(e) => setItem(i, 'qty', e.target.value)} style={{ width: 80 }} /></td>
            <td><select value={it.unit} onChange={(e) => setItem(i, 'unit', e.target.value)}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></td>
            <td><input type="number" value={it.rate} onChange={(e) => setItem(i, 'rate', e.target.value)} style={{ width: 80 }} /></td>
            <td><select value={it.basis} onChange={(e) => setItem(i, 'basis', e.target.value)}>{BASES.map((u) => <option key={u}>{u}</option>)}</select></td>
            <td className="r">{money(itemAmount(it))}{unitMismatch(it) && <div className="miss">Unit and basis differ</div>}</td>
            <td>{d.items.length > 1 && <button className="btn del sm" onClick={() => setD((p) => ({ ...p, items: p.items.filter((_, j) => j !== i) }))}>Remove</button>}</td></tr>))}
        </tbody></table></div>
        <datalist id="hsn">{HSN.map((h) => <option key={h[0]} value={h[0]}>{h[1]}</option>)}</datalist>
        <div className="row" style={{ marginTop: 10 }}><button className="btn alt sm" onClick={() => setD((p) => ({ ...p, items: [...p.items, { ...blankItem }] }))}>Add product</button><span className="sp" />
          <b>Total: {money(totalValue(d.items))} {sh.currency}</b></div>
      </div>

      <div className="card"><h2>Farmers</h2><p className="sub">Saved with this export and used on the spray records.</p>
        {d.farmers.map((f, i) => (<div key={i} style={{ marginBottom: 14 }}><div className="grid">
          <Txt label="Farmer name" value={f.name} onChange={(v) => setFarmer(i, 'name', v)} /><Txt label="Village" value={f.village} onChange={(v) => setFarmer(i, 'village', v)} />
          <Txt label="Taluk" value={f.taluk} onChange={(v) => setFarmer(i, 'taluk', v)} /><Txt label="District" value={f.district} onChange={(v) => setFarmer(i, 'district', v)} />
          <Txt label="Survey number" value={f.survey} onChange={(v) => setFarmer(i, 'survey', v)} /><Txt label="Mobile" value={f.mobile} onChange={(v) => setFarmer(i, 'mobile', v)} />
          <Txt label="Farm area (acres)" value={f.area} onChange={(v) => setFarmer(i, 'area', v)} /></div>
          {d.farmers.length > 1 && <button className="btn del sm" style={{ marginTop: 6 }} onClick={() => setD((p) => ({ ...p, farmers: p.farmers.filter((_, j) => j !== i) }))}>Remove farmer</button>}</div>))}
        <button className="btn alt sm" onClick={() => setD((p) => ({ ...p, farmers: [...p.farmers, { ...blankFarmer }] }))}>Add farmer</button></div>

      <div className="card"><Area label="Internal notes (not printed)" value={d.notes} onChange={(v) => set('notes', v)} /></div>
      <button className="btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : label}</button>
    </div>
  );
}
