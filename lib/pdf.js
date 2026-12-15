'use client';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { itemAmount, totalValue, money, fmtDate, amountWords, num } from './calc';

const G = {
  theme: 'grid', margin: { left: 10, right: 10 },
  styles: { fontSize: 8, cellPadding: 1.6, lineColor: [0, 0, 0], lineWidth: 0.2, textColor: [0, 0, 0], valign: 'top', font: 'helvetica' },
  headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center', lineWidth: 0.2 },
};
const BLUE = [189, 215, 238];
const blank = (v, n = 18) => (v ? String(v) : '_'.repeat(n));
const tbl = (doc, o) => autoTable(doc, { ...G, ...o, styles: { ...G.styles, ...(o.styles || {}) } });
const endY = (doc) => doc.lastAutoTable.finalY;

function img(doc, data, x, y, maxW, maxH, align = 'left') {
  if (!data) return { w: 0, h: 0 };
  const p = doc.getImageProperties(data);
  const r = Math.min(maxW / p.width, maxH / p.height);
  const w = p.width * r, h = p.height * r;
  doc.addImage(data, p.fileType || 'PNG', align === 'right' ? x - w : x, y, w, h);
  return { w, h };
}
const phone = (s) => (s.contact.use === 'udyam' ? s.contact.udyamPhone : s.contact.carePhone);
const email = (s) => (s.contact.use === 'udyam' ? s.contact.udyamEmail : s.contact.careEmail);
const exporterLines = (s) => {
  const b = s.business;
  return [b.tradeName.toUpperCase(), b.address1, b.address2, `${b.city}, ${b.district}, ${b.state} - ${b.pin}`, b.country, `Phone: ${phone(s)}  Email: ${email(s)}`].filter(Boolean);
};
const buyerLines = (p) => [p.name, p.address, p.state ? `${p.state}, ${p.country || ''}` : p.country, p.email && `Email: ${p.email}`, p.phone && `Phone: ${p.phone}`, p.contact && `Attn: ${p.contact}`].filter(Boolean);
const consignee = (ex) => (ex.consignee?.same === false ? ex.consignee : ex.buyer) || {};
const notify = (ex) => (ex.notify?.same === false ? ex.notify : consignee(ex)) || {};

function header(doc, s, title) {
  img(doc, s.images.logo, 10, 7, 58, 18);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(title, 200, 17, { align: 'right' });
  doc.setLineWidth(0.5); doc.line(10, 27, 200, 27);
  return 30;
}
function needSpace(doc, y, h) { if (y + h > 285) { doc.addPage(); return 15; } return y; }

function signBlock(doc, s, d, y, label = 'AUTHORISED SIGNATORY') {
  y = needSpace(doc, y, 48);
  const x = 200 - 78;
  doc.setLineWidth(0.2); doc.rect(x, y, 78, 44);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text(`FOR ${s.business.tradeName.toUpperCase()}`, x + 39, y + 6, { align: 'center' });
  if (d.roundSeal !== false) img(doc, s.images.roundSeal, x + 3, y + 9, 26, 26);
  if (d.signature !== false) img(doc, s.images.signature, x + 32, y + 10, 40, 18);
  doc.setFontSize(8); doc.text('PROPRIETOR', x + 39, y + 36, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.text(label, x + 39, y + 41, { align: 'center' });
  return y + 46;
}
function bankLines(s) {
  const b = s.bank;
  return [`Account name: ${b.accountName}`, `Bank: ${b.bank}, ${b.branch} branch`, b.address && `Bank address: ${b.address}`, `Account no.: ${b.account} (${b.accountType})`, `IFSC: ${b.ifsc}`, `SWIFT code: ${blank(b.swift, 14)}`].filter(Boolean);
}
const itemDesc = (it) => [it.product, it.spec, `HSN: ${it.hsn}`].filter(Boolean).join('\n');
const rateTxt = (it, cur) => `${money(it.rate)} ${cur}\n${it.basis || ''}`;
const qtyTxt = (it) => `${money(it.qty, num(it.qty) % 1 ? 2 : 0)} ${it.unit}`;
const dline = (l, v) => (v ? `${l}: ${v}` : null);

/* ---------------- COMMERCIAL INVOICE ---------------- */
function commercial(c) {
  const { s, ex, d, n } = c; const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const sh = ex.shipment || {}, cur = sh.currency, items = ex.items || [];
  let y = header(doc, s, 'COMMERCIAL INVOICE');
  const cs = consignee(ex), np = notify(ex);
  tbl(doc, { startY: y, body: [
    [{ content: ['EXPORTER', ...exporterLines(s)].join('\n') }, { content: [`INVOICE NO.: ${n}`, `DATE: ${fmtDate(d.date)}`, `IEC: ${blank(s.reg.iec, 12)}`, `GSTIN: ${s.reg.gstin}`, `UDYAM: ${s.reg.udyam}`, dline('REX NO.', d.rex || ''), dline('SHIPPING BILL NO.', d.shipBill && `${d.shipBill} dt ${fmtDate(d.shipBillDate)}`), dline('PORT CODE', d.portCode)].filter(Boolean).join('\n') }],
    [{ content: ['CONSIGNEE', ...buyerLines(cs)].join('\n') }, { content: ['NOTIFY PARTY', ...buyerLines(np)].join('\n') }],
    [{ content: [`COUNTRY OF ORIGIN OF GOODS: ${sh.countryOrigin || 'INDIA'}`, `DESTINATION COUNTRY: ${sh.destCountry || ''}`].join('\n') }, { content: `PAYMENT TERMS: ${d.payTerms || ''}` }],
  ], columnStyles: { 0: { cellWidth: 95 }, 1: { cellWidth: 95 } } });
  tbl(doc, { startY: endY(doc), body: [
    [`MEANS OF CONVEYANCE: ${(sh.transport || 'Sea').toUpperCase()}`, `FINAL DESTINATION: ${sh.finalDestination || ''}`, `TERMS OF DELIVERY: ${sh.incoterm} ${sh.incoterm?.match(/^(EXW|FCA|FOB|FAS)$/) ? sh.portLoading || '' : sh.portDischarge || ''}`],
    [`PORT OF LOADING: ${sh.portLoading || ''}`, `PORT OF DISCHARGE: ${sh.portDischarge || ''}`, `VESSEL: ${d.vessel || ''}`],
    [`ETD: ${fmtDate(d.etd)}`, `ETA: ${fmtDate(d.eta)}`, ''],
  ] });
  const side = ['CONTAINER NO.', blank(d.containerNo, 14), d.sealNo && `LINE SEAL: ${d.sealNo}`, d.agentSeal && `AGENT SEAL: ${d.agentSeal}`, d.eSeal && `E-SEAL: ${d.eSeal}`, d.trailer && `TRAILER NO.: ${d.trailer}`, d.logger && `LOGGER ID: ${d.logger}`, d.marks && `MARKS: ${d.marks}`].filter(Boolean).join('\n');
  const sub = totalValue(items);
  const body = items.map((it, i) => [i === 0 ? { content: side, rowSpan: items.length } : null, itemDesc(it), qtyTxt(it), rateTxt(it, cur), money(itemAmount(it))].filter((v) => v !== null));
  body.push([{ content: [d.packDesc && `PACKING: ${d.packDesc}`, d.packages && `TOTAL PACKAGES: ${d.packages}`, d.netWt && `TOTAL NET WT: ${money(d.netWt)} KGS`, d.grossWt && `TOTAL GROSS WT: ${money(d.grossWt)} KGS`].filter(Boolean).join('\n'), colSpan: 5 }]);
  let total = sub;
  if (d.tax === 'igst') { const t = (sub * num(d.igstRate)) / 100; body.push([{ content: `IGST @ ${d.igstRate}%`, colSpan: 4, styles: { halign: 'right' } }, money(t)]); total += t; }
  body.push([{ content: `TOTAL ${sh.incoterm} ${cur}`, colSpan: 4, styles: { halign: 'right', fontStyle: 'bold' } }, { content: money(total), styles: { fontStyle: 'bold' } }]);
  tbl(doc, { startY: endY(doc), head: [['Marks & Nos / Container', 'Description of Goods', 'Quantity', `Rate (${cur})`, `Amount (${cur})`]], body,
    columnStyles: { 0: { cellWidth: 42 }, 2: { halign: 'right', cellWidth: 25 }, 3: { halign: 'right', cellWidth: 28 }, 4: { halign: 'right', cellWidth: 30 } } });
  tbl(doc, { startY: endY(doc), body: [[{ content: `IN WORDS: ${amountWords(total, cur)}`, styles: { fontStyle: 'bold' } }]] });
  const taxTxt = { lut: `SUPPLY MEANT FOR EXPORT UNDER LETTER OF UNDERTAKING (LUT) WITHOUT PAYMENT OF IGST.  LUT ARN: ${blank(s.reg.lutArn, 14)}  DATED: ${s.reg.lutDate ? fmtDate(s.reg.lutDate) : '__________'}`, igst: 'SUPPLY MEANT FOR EXPORT ON PAYMENT OF IGST.', exempt: 'EXPORT OF EXEMPT / NIL-RATED GOODS. NO GST CHARGED.' }[d.tax || 'lut'];
  const decl = [taxTxt];
  if (d.rex) decl.push(`${s.business.tradeName.toUpperCase()}, REX No. ${d.rex}, declares that, except where otherwise clearly indicated, these products are of Indian preferential origin.`);
  if (d.rodtep) decl.push('We intend to claim RoDTEP on the export items covered by this invoice.');
  if (d.drawback) decl.push('We intend to claim duty drawback on this shipment.');
  decl.push('We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.');
  tbl(doc, { startY: endY(doc), body: [[{ content: ['PAYMENT DETAILS', ...bankLines(s)].join('\n') }], [{ content: decl.join('\n') }]] });
  signBlock(doc, s, d, endY(doc) + 3);
  return doc;
}

/* ---------------- PROFORMA INVOICE ---------------- */
function proforma(c) {
  const { s, ex, d, n } = c; const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const sh = ex.shipment || {}, cur = sh.currency, items = ex.items || [];
  let y = header(doc, s, 'PROFORMA INVOICE');
  tbl(doc, { startY: y, body: [[`DATE: ${fmtDate(d.date)}`, `INVOICE NO.: ${n}`]] });
  tbl(doc, { startY: endY(doc), head: [['SUPPLIER', 'CONSIGNEE']], headStyles: { ...G.headStyles, fillColor: BLUE },
    body: [[exporterLines(s).join('\n') + `\nGSTIN: ${s.reg.gstin}  IEC: ${blank(s.reg.iec, 10)}`, buyerLines(consignee(ex)).join('\n')]], columnStyles: { 0: { cellWidth: 95 }, 1: { cellWidth: 95 } } });
  tbl(doc, { startY: endY(doc), body: [[{ content: `DELIVERY: ${sh.incoterm} ${sh.incoterm?.match(/^(EXW|FCA|FOB|FAS)$/) ? sh.portLoading || '' : sh.portDischarge || ''}${sh.destCountry ? ', ' + sh.destCountry : ''}`, styles: { fillColor: BLUE, fontStyle: 'bold' } }]] });
  tbl(doc, { startY: endY(doc), body: [[`MODE OF TRANSPORT: ${(sh.transport || 'Sea').toUpperCase()}`, `TOTAL NO. OF PACKAGES: ${d.packages || ''}`, `TOTAL GROSS WEIGHT: ${d.grossWt ? money(d.grossWt) + ' KG' : ''}`]] });
  const total = totalValue(items);
  const body = items.map((it, i) => [i + 1, itemDesc(it), qtyTxt(it), `${money(it.rate)}\n${it.basis || ''}`, money(itemAmount(it))]);
  body.push(['', '', { content: 'TAX', styles: { halign: 'right' } }, '', d.tax === 'igst' ? '' : 'NA']);
  body.push(['', '', { content: 'TOTAL', styles: { halign: 'right', fontStyle: 'bold' } }, '', { content: `${money(total)} ${cur}`, styles: { fontStyle: 'bold' } }]);
  tbl(doc, { startY: endY(doc), head: [['NO', 'DESCRIPTION', 'QUANTITY', `UNIT PRICE (${cur})`, `TOTAL (${cur})`]],
    columnStyles: { 0: { cellWidth: 10 }, 2: { cellWidth: 28, halign: 'right' }, 3: { cellWidth: 32, halign: 'right' }, 4: { cellWidth: 32, halign: 'right' } }, body });
  tbl(doc, { startY: endY(doc), body: [[{ content: `AMOUNT IN WORDS: ${amountWords(total, cur)}`, styles: { fontStyle: 'bold' } }]] });
  const terms = String(d.terms || '').split('\n').filter(Boolean).map((t, i) => `${i + 1}. ${t}`).join('\n');
  tbl(doc, { startY: endY(doc), body: [[{ content: `TERMS AND CONDITIONS:\n${terms}` }, { content: `AUTHORISED SIGNATORY FOR:\n${s.business.tradeName.toUpperCase()}` }]], columnStyles: { 0: { cellWidth: 120 } } });
  if (d.showBank) tbl(doc, { startY: endY(doc), body: [[{ content: ['BANK DETAILS FOR PAYMENT', ...bankLines(s)].join('\n') }]] });
  tbl(doc, { startY: endY(doc), body: [[{ content: 'We declare that the actual price of the goods is as stated and that all particulars are true.\nThis proforma invoice is not valid for customs clearance or as a tax invoice.' }]] });
  signBlock(doc, s, d, endY(doc) + 3);
  return doc;
}

/* ---------------- PACKING LIST ---------------- */
function packing(c) {
  const { s, ex, d, n, docs } = c; const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const sh = ex.shipment || {}, items = ex.items || [], lines = d.lines || [];
  let y = header(doc, s, 'PACKING LIST');
  const inv = docs.commercial, pi = docs.proforma, ct = docs.contract;
  tbl(doc, { startY: y, body: [
    [{ content: ['EXPORTER:', ...exporterLines(s).slice(0, 5)].join('\n') }, { content: [`PACKING LIST NO.: ${n}  DT.: ${fmtDate(d.date)}`, `INVOICE NO.: ${inv?.number || ''}  DT.: ${fmtDate(inv?.data?.date)}`, `PI NO.: ${pi?.number || ''}  DT.: ${fmtDate(pi?.data?.date)}`, `IEC NO.: ${blank(s.reg.iec, 12)}  GSTIN: ${s.reg.gstin}`, `CONTRACT NO.: ${ct?.number || ''}  DT.: ${fmtDate(ct?.data?.date)}`].join('\n') }],
    [{ content: ['CONSIGNEE:', ...buyerLines(consignee(ex))].join('\n') }, { content: ['NOTIFY PARTY:', ...buyerLines(notify(ex))].join('\n') }],
  ], columnStyles: { 0: { cellWidth: 95 }, 1: { cellWidth: 95 } } });
  const grid = [[`COUNTRY OF ORIGIN: ${sh.countryOrigin || 'INDIA'}`, `COUNTRY OF FINAL DESTINATION: ${sh.destCountry || ''}`], [`PORT OF LOADING: ${sh.portLoading || ''}`, `PORT OF DISCHARGE: ${sh.portDischarge || ''}`], [`VESSEL / FLIGHT NO.: ${d.vessel || ''}`, `FINAL DESTINATION: ${sh.finalDestination || ''}`]];
  if (d.preCarriage || d.placeOfReceipt) grid.unshift([`PRE-CARRIAGE BY: ${d.preCarriage || ''}`, `PLACE OF RECEIPT BY PRE-CARRIER: ${d.placeOfReceipt || ''}`]);
  tbl(doc, { startY: endY(doc), body: grid });
  let tq = 0, tn = 0, tg = 0, tp = 0;
  const body = items.map((it, i) => { const l = lines[i] || {}; tq += num(it.qty); tn += num(l.net); tg += num(l.gross); tp += num(l.packages);
    return [i + 1, `${l.packages || ''} ${d.packType || ''}`.trim(), `${it.product}${it.spec ? '\n' + it.spec : ''}`, it.hsn, qtyTxt(it), l.net ? `${money(l.net)} KG` : '', l.gross ? `${money(l.gross)} KG` : '']; });
  body.push([{ content: 'TOTAL', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold' } }, { content: '', styles: {} }, { content: money(tn) + ' KG', styles: { fontStyle: 'bold' } }, { content: money(tg) + ' KG', styles: { fontStyle: 'bold' } }]);
  tbl(doc, { startY: endY(doc), head: [['SR.', 'NO. OF PACKAGES', 'DESCRIPTION OF GOODS', 'HSN CODE', 'QTY.', 'NET WT.', 'GROSS WT.']], body,
    columnStyles: { 0: { cellWidth: 10 }, 1: { cellWidth: 26 }, 3: { cellWidth: 18 }, 4: { cellWidth: 24 }, 5: { cellWidth: 26 }, 6: { cellWidth: 26 } }, styles: { minCellHeight: 8 } });
  const detail = [`PACKING DETAIL`, `TOTAL PACKAGES: ${tp}  ${d.packType || ''}`, `TOTAL NET WEIGHT: ${money(tn)} KG`, `TOTAL GROSS WEIGHT: ${money(tg)} KG`, d.containerType, d.cartonSize && `CARTON SIZE: ${d.cartonSize}`, d.pallets && `PALLETS: ${d.pallets}`, d.reeferTemp && `REEFER TEMPERATURE: ${d.reeferTemp}`].filter(Boolean).join('\n');
  tbl(doc, { startY: endY(doc), body: [[{ content: detail, styles: { halign: 'center' } }]] });
  tbl(doc, { startY: endY(doc), head: [['CONTAINER NO.', 'SEAL NO.', 'LOT NO.', 'NOS. & KIND OF PKGS.', 'NET WT.']], body: [[d.containerNo || '', d.sealNo || '', d.lotNo || '', `${tp} ${d.packType || ''}`, `${money(tn)} KG`]], styles: { halign: 'center' } });
  const yy = signBlock(doc, s, d, endY(doc) + 3);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
  doc.text(`Customer Care: ${s.contact.carePhone}   ${s.contact.careEmail}`, 105, Math.min(yy + 6, 290), { align: 'center' });
  return doc;
}

/* ---------------- CONTRACT + PURCHASE ORDER ---------------- */
function contract(c) {
  const { s, ex, d, n } = c; const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const sh = ex.shipment || {}, cur = sh.currency, items = ex.items || [];
  const W = 170, X = 20; let y = 20;
  const page = () => { doc.addPage(); y = 20; };
  const para = (t, o = {}) => { doc.setFont('helvetica', o.bold ? 'bold' : 'normal'); doc.setFontSize(o.size || 10);
    const lines = doc.splitTextToSize(t, W - (o.indent || 0)); if (y + lines.length * 5 > 280) page();
    doc.text(lines, X + (o.indent || 0), y); y += lines.length * 5 + (o.gap ?? 3); };
  const head = (t) => { if (y > 255) page(); y += 3; para(t, { bold: true, gap: 2 }); };
  const goods = items.map((i) => i.product).filter(Boolean).join(', ');
  const term = (sh.incoterm || '') + ' ' + (sh.incoterm?.match(/^(EXW|FCA|FOB|FAS)$/) ? sh.portLoading || '' : sh.portDischarge || '');
  img(doc, s.images.logo, X, 8, 48, 14);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text('IMPORT EXPORT AGREEMENT', X, 34); doc.setLineWidth(0.7); doc.line(X, 37, X + W, 37);
  doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.text(`Agreement No.: ${n}`, X + W, 43, { align: 'right' }); y = 52;
  para(`This Import Export Agreement (the "Agreement") is made and effective this ${fmtDate(d.date)},`);
  para('BETWEEN:', { bold: true, gap: 1 }); para(d.exporterLine || '', { indent: 8 });
  para('AND:', { bold: true, gap: 1 }); para(d.importerLine || '', { indent: 8 });
  para('WHEREAS, the Exporter agrees to sell and the Importer agrees to purchase the goods described herein;');
  para('IT IS HEREBY AGREED THAT:');
  const clauses = [
    ['1. GOODS', [`1.1 The goods covered by this Agreement include: ${goods || '[LIST OF GOODS]'}.`, '1.2 The goods shall meet the specifications and quality standards set forth in the attached specifications document (Appendix A).']],
    ['2. ORDERING AND DELIVERY', ['2.1 The Importer shall submit purchase orders to the Exporter in accordance with the Exporter\'s ordering procedures.', '2.2 The Exporter agrees to use reasonable efforts to fulfil all purchase orders submitted by the Importer.', `2.3 Delivery terms shall be INCOTERMS 2020 ${term.trim() || '[SPECIFY DELIVERY TERMS]'} and shall be specified in each purchase order.`, '2.4 The Exporter shall ensure that all necessary export licences and documentation are obtained for the shipment of goods.']],
    ['3. PRICE AND CURRENCY', [`3.1 Prices shall be stated in ${cur} and set out in each purchase order and proforma invoice.`, '3.2 Prices are fixed for the quantities and delivery period stated in the purchase order. Any change must be agreed in writing by both parties.', '3.3 All bank charges of the Importer\'s bank are borne by the Importer. All bank charges of the Exporter\'s bank are borne by the Exporter.']],
    ['4. PAYMENT TERMS', [`4.1 Payment shall be made as stated in the purchase order: ${d.poPay || ex.shipment?.paymentTerms || '[PAYMENT TERMS]'}.`, `4.2 Payment shall be made in ${cur} by bank transfer to the Exporter's bank account named in the invoice, or by any other method agreed in writing.`, '4.3 Title to the goods does not pass to the Importer until the Exporter has received full payment, unless otherwise agreed in writing.']],
    ['5. QUALITY, INSPECTION AND CERTIFICATION', ['5.1 The goods shall be fresh, sound, free from visible defects and fit for human consumption, and shall conform to the grade, size and packing stated in Appendix A.', '5.2 The Exporter shall provide the phytosanitary certificate and any other certificates required by the importing country, and shall arrange pre-shipment inspection where required.', '5.3 The Exporter shall use produce grown in compliance with the pesticide residue limits of the importing country and shall keep spray records for each farmer supplying the goods.']],
    ['6. PACKING AND LABELLING', ['6.1 Goods shall be packed in clean, food-grade packaging suitable for export and for the mode of transport.', '6.2 Labelling shall follow the Importer\'s written instructions and the legal requirements of the importing country. Packaging artwork requiring the Importer\'s approval must be approved in writing before packing.']],
    ['7. RISK AND TITLE', ['7.1 Risk of loss or damage passes from the Exporter to the Importer in accordance with the INCOTERMS 2020 rule specified in the purchase order.']],
    ['8. CLAIMS', [`8.1 The Importer shall notify the Exporter in writing of any quality or quantity claim within ${d.claimDays || 7} days of arrival of the goods at the port of discharge, with a surveyor's report or other reasonable evidence, photographs and the original documents.`, '8.2 Claims not made within this period are deemed waived. The Exporter\'s liability for any claim shall not exceed the invoice value of the affected goods.']],
    ['9. FORCE MAJEURE', ['9.1 Neither party is liable for delay or failure to perform caused by events beyond its reasonable control, including natural disasters, crop failure, war, strikes, port closures, government action or pandemic restrictions, provided it notifies the other party promptly.', '9.2 If such an event continues for more than 60 days, either party may terminate the affected purchase order by written notice.']],
    ['10. LIMITATION OF LIABILITY', ['10.1 Neither party is liable to the other for indirect or consequential loss, including loss of profit, arising from this Agreement.']],
    ['11. TERM AND TERMINATION', [`11.1 This Agreement takes effect on the date above and continues for ${d.termYears || 1} year(s), unless terminated earlier.`, '11.2 Either party may terminate this Agreement by 30 days\' written notice. Either party may terminate immediately if the other commits a material breach that is not remedied within 15 days of written notice.', '11.3 Termination does not affect purchase orders already accepted or any amounts due.']],
    ['12. GOVERNING LAW AND DISPUTES', [`12.1 This Agreement is governed by ${d.law || 'the laws of India'}.`, `12.2 The parties shall first try to settle any dispute by good-faith negotiation. A dispute not settled within 30 days shall be finally resolved by arbitration seated in ${d.seat || '[SEAT]'}, in English.`]],
    ['13. GENERAL', ['13.1 This Agreement and its appendices are the entire agreement between the parties on this subject and replace all earlier understandings.', '13.2 Any change must be in writing and signed by both parties.', '13.3 Notices shall be in writing and sent to the addresses stated above or by email.', '13.4 This Agreement may be signed in counterparts, including by electronic copy.']],
  ];
  for (const [h, ps] of clauses) { head(h); ps.forEach((p) => para(p, { indent: 6, gap: 2 })); }
  if (y > 200) page(); y += 8; doc.setFontSize(10); doc.setFont('helvetica', 'bold');
  doc.text('EXPORTER', X, y); doc.text('IMPORTER', X + 100, y);
  img(doc, s.images.roundSeal && d.roundSeal !== false ? s.images.roundSeal : null, X, y + 3, 24, 24);
  if (d.signature !== false) img(doc, s.images.signature, X + 28, y + 4, 36, 16);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
  doc.text(`${s.business.tradeName}\nBy: ${s.business.proprietor}, Proprietor\nDate: ${fmtDate(d.date)}`, X, y + 32);
  doc.text(`${ex.buyer?.name || ''}\nBy: ______________________\nName / Title: ______________\nDate: ____________________`, X + 100, y + 8);
  page();
  doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('APPENDIX A - PRODUCT SPECIFICATIONS', X, y); y += 6;
  tbl(doc, { startY: y, margin: { left: X, right: 20 }, head: [['No', 'Product', 'HSN', 'Specification / grade / size / packing', 'Quantity']],
    body: items.map((it, i) => [i + 1, it.product, it.hsn, it.spec || '', qtyTxt(it)]), columnStyles: { 0: { cellWidth: 10 }, 2: { cellWidth: 20 }, 4: { cellWidth: 25 } } });
  // Purchase order
  doc.addPage(); y = header(doc, s, 'PURCHASE ORDER');
  const total = totalValue(items);
  tbl(doc, { startY: y, body: [
    [{ content: `PO NO.: ${d.poNo || ''}\nPO DATE: ${fmtDate(d.poDate)}\nAGREEMENT NO.: ${n}  DT.: ${fmtDate(d.date)}\nREQUIRED SHIPMENT DATE: ${fmtDate(d.shipDate)}` }, { content: `INCOTERM: ${term.trim()}\nPORT OF LOADING: ${sh.portLoading || ''}\nPORT OF DISCHARGE: ${sh.portDischarge || ''}\nFINAL DESTINATION: ${sh.finalDestination || ''}` }],
    [{ content: ['BUYER (IMPORTER)', ...buyerLines(ex.buyer || {})].join('\n') }, { content: ['SUPPLIER (EXPORTER)', ...exporterLines(s), `GSTIN: ${s.reg.gstin}  IEC: ${blank(s.reg.iec, 10)}`].join('\n') }],
  ], columnStyles: { 0: { cellWidth: 95 }, 1: { cellWidth: 95 } } });
  tbl(doc, { startY: endY(doc), head: [['NO', 'DESCRIPTION', 'HSN', 'QUANTITY', `RATE (${cur})`, `AMOUNT (${cur})`]],
    body: [...items.map((it, i) => [i + 1, [it.product, it.spec].filter(Boolean).join('\n'), it.hsn, qtyTxt(it), `${money(it.rate)} ${it.basis || ''}`, money(itemAmount(it))]), [{ content: 'TOTAL', colSpan: 5, styles: { halign: 'right', fontStyle: 'bold' } }, { content: `${money(total)} ${cur}`, styles: { fontStyle: 'bold' } }]],
    columnStyles: { 0: { cellWidth: 10 }, 2: { cellWidth: 20 }, 3: { cellWidth: 24, halign: 'right' }, 4: { cellWidth: 32, halign: 'right' }, 5: { cellWidth: 30, halign: 'right' } } });
  tbl(doc, { startY: endY(doc), body: [[{ content: `AMOUNT IN WORDS: ${amountWords(total, cur)}`, styles: { fontStyle: 'bold' } }], [{ content: `PAYMENT TERMS: ${d.poPay || ''}${d.poRemarks ? '\nREMARKS: ' + d.poRemarks : ''}\nThis purchase order is issued under the Import Export Agreement above.` }]] });
  y = needSpace(doc, endY(doc) + 6, 40);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text('BUYER SIGNATURE & STAMP', X, y + 20); doc.line(X, y + 16, X + 70, y + 16);
  doc.setFont('helvetica', 'normal'); doc.text('Name / Date:', X, y + 26);
  signBlock(doc, s, d, y - 2, 'ACCEPTED BY SUPPLIER');
  return doc;
}

/* ---------------- SPRAY RECORD ---------------- */
function spray(c) {
  const { s, ex, d, n, docs } = c; const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const farmers = ex.farmers?.length ? ex.farmers : [{}];
  const products = (ex.items || []).map((i) => i.product).filter(Boolean).join(', ');
  farmers.forEach((f, fi) => {
    if (fi > 0) doc.addPage();
    let y = header(doc, s, 'SPRAY RECORD');
    doc.setFontSize(9); doc.setFont('helvetica', 'bold'); doc.text('PESTICIDE USAGE DECLARATION BY FARMER', 10, y + 3);
    tbl(doc, { startY: y + 6, body: [[`RECORD NO.: ${n}-${fi + 1}`, `DATE: ${fmtDate(d.date)}`, `EXPORT REF: ${c.ref || ''}`], [`PRODUCT: ${products}`, `INVOICE NO.: ${docs.commercial?.number || ''}`, `DESTINATION: ${ex.shipment?.destCountry || ''}`]] });
    tbl(doc, { startY: endY(doc), head: [[{ content: 'FARMER DETAILS', colSpan: 3, styles: { halign: 'left', fillColor: BLUE } }]], body: [[`Name: ${f.name || ''}`, `Village: ${f.village || ''}`, `Taluk: ${f.taluk || ''}`], [`District: ${f.district || ''}`, `Survey no.: ${f.survey || ''}`, `Mobile: ${f.mobile || ''}`], [`Farm area: ${f.area ? f.area + ' acres' : ''}`, '', '']] });
    const mine = (d.rows || []).filter((r) => String(r.farmer ?? 0) === String(fi));
    const rows = mine.map((r) => [r.crop, fmtDate(r.sprayDate), r.pesticide, r.ingredient, `${r.dose || ''} ${r.doseUnit || ''}`.trim(), r.purpose, fmtDate(r.harvest)]);
    while (rows.length < 8) rows.push(['', '', '', '', '', '', '']);
    tbl(doc, { startY: endY(doc) + 4, head: [['Crop / variety', 'Spray date', 'Pesticide / input', 'Active ingredient', 'Dose', 'Pest / disease treated', 'Harvest date']], body: rows, styles: { minCellHeight: 9, fontSize: 8 } });
    let yy = needSpace(doc, endY(doc) + 6, 60);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(doc.splitTextToSize(d.declaration || '', 190), 10, yy);
    yy += 22; doc.line(10, yy + 14, 80, yy + 14); doc.setFont('helvetica', 'bold'); doc.text('Farmer signature / thumb impression', 10, yy + 19); doc.text(`Name: ${f.name || ''}`, 10, yy + 24);
    signBlock(doc, s, d, yy - 14, 'COLLECTED BY');
  });
  return doc;
}

const MAKERS = { commercial, proforma, packing, contract, spray };
export function buildPdf(type, ctx) { return MAKERS[type](ctx); }
