import { today, totalValue, num } from './calc';
import { fmtDate } from './calc';

export const DOC_TYPES = [
  { type: 'commercial', label: 'Commercial invoice', note: 'GST compliant, with tax statement' },
  { type: 'proforma', label: 'Proforma invoice', note: 'Quote for the buyer, with bank details' },
  { type: 'packing', label: 'Packing list', note: 'One container per export' },
  { type: 'contract', label: 'Sales contract and purchase order', note: 'Agreement plus a one-page PO' },
  { type: 'spray', label: 'Spray record', note: 'One page per farmer' },
];

const T = (k, l, t = 'text', extra = {}) => ({ k, l, t, ...extra });
const SIGN = [T('signature', 'Print signature', 'check'), T('roundSeal', 'Print round seal', 'check')];

export const FIELDS = {
  commercial: [
    T('date', 'Invoice date', 'date'), T('payTerms', 'Payment terms'),
    T('tax', 'Tax statement', 'select', { opts: [['lut', 'Export under LUT without payment of IGST'], ['igst', 'Export with payment of IGST'], ['exempt', 'Export of exempt / nil-rated goods']] }),
    T('igstRate', 'IGST rate % (only if paying IGST)', 'number'),
    T('containerNo', 'Container number'), T('sealNo', 'Container / line seal number'), T('vessel', 'Vessel name'),
    T('etd', 'ETD', 'date'), T('eta', 'ETA', 'date'), T('marks', 'Marks and numbers'),
    T('packDesc', 'Packing description', 'area'), T('packages', 'Total packages', 'number'),
    T('netWt', 'Total net weight (kg)', 'number'), T('grossWt', 'Total gross weight (kg)', 'number'),
    T('shipBill', 'Shipping bill number (optional)'), T('shipBillDate', 'Shipping bill date', 'date'), T('portCode', 'Port code (optional)'),
    T('rex', 'REX number (optional, EU only)'), T('trailer', 'Trailer number'), T('logger', 'Logger ID'), T('agentSeal', 'Agent seal'), T('eSeal', 'E-seal'),
    T('rodtep', 'Declare intention to claim RoDTEP', 'check'), T('drawback', 'Declare intention to claim duty drawback', 'check'), ...SIGN,
  ],
  proforma: [
    T('date', 'Proforma date', 'date'), T('packages', 'Total number of packages', 'number'), T('grossWt', 'Total gross weight (kg)', 'number'),
    T('terms', 'Terms and conditions (one per line)', 'area', { wide: true }), T('showBank', 'Show bank details', 'check'), ...SIGN,
  ],
  packing: [
    T('date', 'Packing list date', 'date'), T('containerType', 'Container type (e.g. 1X40 REEFER)'), T('containerNo', 'Container number'),
    T('sealNo', 'Seal number'), T('lotNo', 'Lot number'), T('packType', 'Package type', 'select', { opts: ['Carton', 'Box', 'Bag', 'Crate', 'Punnet', 'Pallet'] }),
    T('vessel', 'Vessel / flight number'), T('preCarriage', 'Pre-carriage by (optional)'), T('placeOfReceipt', 'Place of receipt (optional)'),
    T('cartonSize', 'Carton size (optional, e.g. 5 kg net / 6 kg gross)'), T('pallets', 'Number of pallets (optional)'), T('reeferTemp', 'Reefer temperature (optional)'),
    { k: 'lines', t: 'items' }, ...SIGN,
  ],
  contract: [
    T('date', 'Agreement date', 'date'), T('exporterLine', 'Exporter description', 'area', { wide: true }), T('importerLine', 'Importer description', 'area', { wide: true }),
    T('termYears', 'Agreement term (years)', 'number'), T('claimDays', 'Quality claims within (days of arrival)', 'number'),
    T('law', 'Governing law'), T('seat', 'Arbitration seat'),
    T('poDate', 'Purchase order date', 'date'), T('shipDate', 'Required shipment date', 'date'), T('poPay', 'PO payment terms'), T('poRemarks', 'PO remarks', 'area', { wide: true }), ...SIGN,
  ],
  spray: [
    T('date', 'Record date', 'date'), { k: 'rows', t: 'spray' }, T('declaration', 'Farmer declaration', 'area', { wide: true }), ...SIGN,
  ],
};

export function resolveTerms(tpl, ex, s) {
  const sh = ex.shipment || {};
  return String(tpl || '').replace('{incoterm}', sh.incoterm || '').replace('{port}', (sh.incoterm || '').match(/^(EXW|FCA|FOB|FAS)$/) ? sh.portLoading || '' : sh.portDischarge || '')
    .replace('{payment}', sh.paymentTerms || s.defaults.paymentTerms);
}

export function docDefaults(type, ex, s, docs = {}) {
  const sh = ex.shipment || {}, b = ex.buyer || {}, items = ex.items || [];
  const base = { date: today(), signature: true, roundSeal: true };
  const productList = items.map((i) => i.product).filter(Boolean).join(', ');
  const addr = s.business;
  const exAddr = `${addr.address1}, ${addr.address2 ? addr.address2 + ', ' : ''}${addr.city}, ${addr.district}, ${addr.state} - ${addr.pin}, ${addr.country}`;
  if (type === 'commercial') {
    const pk = docs.packing?.data?.lines || [];
    return { ...base, payTerms: sh.paymentTerms || s.defaults.paymentTerms, tax: 'lut', igstRate: 5,
      packDesc: items.map((i) => `${i.product}${i.spec ? ' - ' + i.spec : ''}`).join('\n'),
      packages: pk.reduce((a, l) => a + num(l.packages), 0) || '', netWt: pk.reduce((a, l) => a + num(l.net), 0) || '', grossWt: pk.reduce((a, l) => a + num(l.gross), 0) || '',
      containerNo: docs.packing?.data?.containerNo || '', sealNo: docs.packing?.data?.sealNo || '', vessel: docs.packing?.data?.vessel || '' };
  }
  if (type === 'proforma') return { ...base, packages: '', grossWt: '', showBank: true, terms: resolveTerms(s.defaults.terms, ex, s) };
  if (type === 'packing') return { ...base, packType: 'Carton', lines: items.map(() => ({ packages: '', net: '', gross: '' })) };
  if (type === 'contract') return { ...base, poDate: today(), termYears: 1, claimDays: 7, law: 'the laws of India', seat: 'Chennai, Tamil Nadu, India', poPay: sh.paymentTerms || s.defaults.paymentTerms,
    exporterLine: `${s.business.tradeName.toUpperCase()} (the "Exporter"), a proprietorship firm registered in India under the laws of the State of ${addr.state}, India, represented by its proprietor ${s.business.proprietor}, with its head office located at: ${exAddr}.`,
    importerLine: `${(b.name || '[IMPORTER NAME]').toUpperCase()} (the "Importer"), a ${(b.type || 'company').toLowerCase()} organized and existing under the laws of ${b.state || '[STATE/PROVINCE]'}, ${b.country || '[COUNTRY]'}, with its head office located at: ${b.address || '[COMPLETE ADDRESS]'}.` };
  if (type === 'spray') return { ...base, rows: [], declaration: 'I declare that the above details are true and correct, and that only the pesticides and inputs listed above were applied to this crop.' };
  return base;
}
export { fmtDate };
