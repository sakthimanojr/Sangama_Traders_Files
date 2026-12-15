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
const PAD = 1.6, PILL_PAD_X = 0.8, LBL_GAP = 1.4;
const blank = (v, n = 18) => (v ? String(v) : '_'.repeat(n));
const endY = (doc) => doc.lastAutoTable.finalY;

function buildRichLines(doc, width, items, align = 'left') {
  const fs = G.styles.fontSize;
  const W = Math.max(10, width - PAD * 2);
  const lines = [];
  const pushText = (txt, bold = false, al = align) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(fs);
    for (const para of String(txt ?? '').split('\n')) {
      for (const line of doc.splitTextToSize(para || ' ', W)) lines.push({ kind: 'text', text: line, bold, align: al });
    }
  };
  const pushKv = (k, v) => {
    const lbl = `${k}:`, val = v !== undefined && v !== null ? String(v) : '';
    doc.setFont('helvetica', 'bold'); doc.setFontSize(fs);
    const tw = doc.getTextWidth(lbl), lblW = tw + PILL_PAD_X * 2 + LBL_GAP;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(fs);
    if (!val || (!val.includes('\n') && lblW + doc.getTextWidth(val) <= W)) {
      lines.push({ kind: 'kv', pairs: [{ lbl, tw, val }] });
    } else {
      lines.push({ kind: 'kv', pairs: [{ lbl, tw, val: '' }] });
      pushText(val, false, align);
    }
  };
  for (const item of items) {
    if (!item) continue;
    if (typeof item === 'string') { pushText(item); continue; }
    if (item.h) { lines.push({ kind: 'head', text: String(item.h), align: item.align || align }); continue; }
    if ('k' in item) { pushKv(item.k, item.v); continue; }
    if (item.row) {
      const entries = item.row.filter(Boolean);
      const measured = entries.map(([k, v]) => {
        const lbl = `${k}:`, val = v !== undefined && v !== null ? String(v) : '';
        doc.setFont('helvetica', 'bold'); doc.setFontSize(fs);
        const tw = doc.getTextWidth(lbl);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(fs);
        const valW = val ? doc.getTextWidth(val) : 0;
        return { lbl, tw, val, total: tw + PILL_PAD_X * 2 + LBL_GAP + valW, hasNl: val.includes('\n') };
      });
      const totalW = measured.reduce((a, m) => a + m.total, 0) + Math.max(0, measured.length - 1) * 4;
      if (measured.length && !measured.some((m) => m.hasNl) && totalW <= W) {
        lines.push({ kind: 'kv', pairs: measured.map(({ lbl, tw, val }) => ({ lbl, tw, val })) });
      } else {
        entries.forEach(([k, v]) => pushKv(k, v));
      }
      continue;
    }
    if ('text' in item) pushText(item.text, !!item.bold, item.align || align);
  }
  if (!lines.length) lines.push({ kind: 'text', text: '' });
  return lines;
}

function drawRichCell(doc, data) {
  const cell = data.cell, lines = cell.raw._rich;
  const fs = cell.styles.fontSize || G.styles.fontSize;
  const lh = (fs * 1.15) / doc.internal.scaleFactor;
  const x0 = cell.x + PAD, y0 = cell.y + PAD;
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i], y = y0 + i * lh;
    if (ln.kind === 'head') {
      const stripX = cell.x + 0.15, stripW = cell.width - 0.3;
      const stripY = i === 0 ? cell.y + 0.15 : y - 0.4;
      const stripBot = y + 2.7;
      doc.setFillColor(224, 236, 248);
      doc.rect(stripX, stripY, stripW, stripBot - stripY, 'F');
      doc.setDrawColor(168, 192, 220); doc.setLineWidth(0.2);
      doc.line(stripX, stripBot, stripX + stripW, stripBot);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(fs); doc.setTextColor(15, 48, 92);
      const hy = i === 0 ? y - 0.3 : y;
      if (ln.align === 'center') doc.text(ln.text, cell.x + cell.width / 2, hy, { align: 'center', baseline: 'top' });
      else doc.text(ln.text, x0, hy, { baseline: 'top' });
    } else if (ln.kind === 'kv') {
      let cx = x0;
      for (const p of ln.pairs) {
        const pillW = p.tw + PILL_PAD_X * 2;
        doc.setFillColor(235, 242, 250);
        doc.rect(cx, y - 0.1, pillW, 2.85, 'F');
        doc.setFont('helvetica', 'bold'); doc.setFontSize(fs); doc.setTextColor(18, 56, 105);
        doc.text(p.lbl, cx + PILL_PAD_X, y, { baseline: 'top' });
        cx += pillW + LBL_GAP;
        if (p.val) {
          doc.setFont('helvetica', 'normal'); doc.setFontSize(fs); doc.setTextColor(0, 0, 0);
          doc.text(p.val, cx, y, { baseline: 'top' });
          cx += doc.getTextWidth(p.val) + 4;
        } else { cx += 4; }
      }
    } else {
      doc.setFont('helvetica', ln.bold ? 'bold' : 'normal'); doc.setFontSize(fs); doc.setTextColor(0, 0, 0);
      if (ln.align === 'center') doc.text(ln.text, cell.x + cell.width / 2, y, { align: 'center', baseline: 'top' });
      else doc.text(ln.text, x0, y, { baseline: 'top' });
    }
  }
  doc.setFont('helvetica', 'normal'); doc.setTextColor(0, 0, 0); doc.setDrawColor(0, 0, 0);
}

const richCell = (doc, width, items, opts = {}) => {
  const lines = buildRichLines(doc, width, items, opts.align || 'left');
  return { content: lines.map(() => ' ').join('\n'), _rich: lines, ...(opts.cell || {}) };
};

const tbl = (doc, o) => autoTable(doc, {
  ...G, ...o, styles: { ...G.styles, ...(o.styles || {}) },
  willDrawCell: (data) => { if (data.cell.raw?._rich) data.cell.text = []; o.willDrawCell?.(data); },
  didDrawCell: (data) => { if (data.cell.raw?._rich) drawRichCell(doc, data); o.didDrawCell?.(data); },
});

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
const exporterItems = (s) => {
  const b = s.business;
  return [
    { text: b.tradeName.toUpperCase(), bold: true },
    b.address1,
    b.address2,
    `${b.city}, ${b.district}, ${b.state} - ${b.pin}`,
    b.country,
    { row: [['Phone', phone(s)], ['Email', email(s)]] },
  ].filter(Boolean);
};
const buyerItems = (p) => [
  p.name && { text: p.name, bold: true },
  p.address,
  p.state ? `${p.state}, ${p.country || ''}` : p.country,
  p.email && { k: 'Email', v: p.email },
  p.phone && { k: 'Phone', v: p.phone },
  p.contact && { k: 'Attn', v: p.contact },
].filter(Boolean);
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
function bankItems(s) {
  const b = s.bank;
  return [
    { k: 'Account name', v: b.accountName },
    { k: 'Bank', v: `${b.bank}, ${b.branch} branch` },
    b.address && { k: 'Bank address', v: b.address },
    { k: 'Account no.', v: `${b.account} (${b.accountType})` },
    { k: 'IFSC', v: b.ifsc },
    { k: 'SWIFT code', v: blank(b.swift, 14) },
  ].filter(Boolean);
}
const itemDesc = (it) => [it.product, it.spec, `HSN: ${it.hsn}`].filter(Boolean).join('\n');
const rateTxt = (it, cur) => `${money(it.rate)} ${cur}\n${it.basis || ''}`;
const qtyTxt = (it) => `${money(it.qty, num(it.qty) % 1 ? 2 : 0)} ${it.unit}`;
const kvOpt = (k, v) => (v ? { k, v } : null);

/* ---------------- COMMERCIAL INVOICE ---------------- */
function commercial(c) {
  const { s, ex, d, n } = c; const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const sh = ex.shipment || {}, cur = sh.currency, items = ex.items || [];
  let y = header(doc, s, 'COMMERCIAL INVOICE');
  const cs = consignee(ex), np = notify(ex);
  tbl(doc, { startY: y, body: [
    [
      richCell(doc, 95, [{ h: 'EXPORTER' }, ...exporterItems(s)]),
      richCell(doc, 95, [
        { k: 'INVOICE NO.', v: n },
        { k: 'DATE', v: fmtDate(d.date) },
        { k: 'IEC', v: blank(s.reg.iec, 12) },
        { k: 'GSTIN', v: s.reg.gstin },
        { k: 'UDYAM', v: s.reg.udyam },
        kvOpt('REX NO.', d.rex || ''),
        kvOpt('SHIPPING BILL NO.', d.shipBill && `${d.shipBill} dt ${fmtDate(d.shipBillDate)}`),
        kvOpt('PORT CODE', d.portCode),
      ]),
    ],
    [richCell(doc, 95, [{ h: 'CONSIGNEE' }, ...buyerItems(cs)]), richCell(doc, 95, [{ h: 'NOTIFY PARTY' }, ...buyerItems(np)])],
    [
      richCell(doc, 95, [{ k: 'COUNTRY OF ORIGIN OF GOODS', v: sh.countryOrigin || 'INDIA' }, { k: 'DESTINATION COUNTRY', v: sh.destCountry || '' }]),
      richCell(doc, 95, [{ k: 'PAYMENT TERMS', v: d.payTerms || '' }]),
    ],
  ], columnStyles: { 0: { cellWidth: 95 }, 1: { cellWidth: 95 } } });
  tbl(doc, { startY: endY(doc), body: [
    [richCell(doc, 63.3, [{ k: 'MEANS OF CONVEYANCE', v: (sh.transport || 'Sea').toUpperCase() }]), richCell(doc, 63.3, [{ k: 'FINAL DESTINATION', v: sh.finalDestination || '' }]), richCell(doc, 63.3, [{ k: 'TERMS OF DELIVERY', v: `${sh.incoterm || ''} ${sh.incoterm?.match(/^(EXW|FCA|FOB|FAS)$/) ? sh.portLoading || '' : sh.portDischarge || ''}`.trim() }])],
    [richCell(doc, 63.3, [{ k: 'PORT OF LOADING', v: sh.portLoading || '' }]), richCell(doc, 63.3, [{ k: 'PORT OF DISCHARGE', v: sh.portDischarge || '' }]), richCell(doc, 63.3, [{ k: 'VESSEL', v: d.vessel || '' }])],
    [richCell(doc, 63.3, [{ k: 'ETD', v: fmtDate(d.etd) }]), richCell(doc, 63.3, [{ k: 'ETA', v: fmtDate(d.eta) }]), ''],
  ] });
  const sideItems = [
    { k: 'CONTAINER NO.', v: blank(d.containerNo, 14) },
    kvOpt('LINE SEAL', d.sealNo),
    kvOpt('AGENT SEAL', d.agentSeal),
    kvOpt('E-SEAL', d.eSeal),
    kvOpt('TRAILER NO.', d.trailer),
    kvOpt('LOGGER ID', d.logger),
    kvOpt('MARKS', d.marks),
  ];
  const sub = totalValue(items);
  const body = items.map((it, i) => [i === 0 ? richCell(doc, 42, sideItems, { cell: { rowSpan: items.length } }) : null, itemDesc(it), qtyTxt(it), rateTxt(it, cur), money(itemAmount(it))].filter((v) => v !== null));
  body.push([richCell(doc, 190, [
    kvOpt('PACKING', d.packDesc),
    kvOpt('TOTAL PACKAGES', d.packages),
    kvOpt('TOTAL NET WT', d.netWt && `${money(d.netWt)} KGS`),
    kvOpt('TOTAL GROSS WT', d.grossWt && `${money(d.grossWt)} KGS`),
  ], { cell: { colSpan: 5 } })]);
  let total = sub;
  if (d.tax === 'igst') { const t = (sub * num(d.igstRate)) / 100; body.push([{ content: `IGST @ ${d.igstRate}%`, colSpan: 4, styles: { halign: 'right' } }, money(t)]); total += t; }
  body.push([{ content: `TOTAL ${sh.incoterm} ${cur}`, colSpan: 4, styles: { halign: 'right', fontStyle: 'bold' } }, { content: money(total), styles: { fontStyle: 'bold' } }]);
  tbl(doc, { startY: endY(doc), head: [['Marks & Nos / Container', 'Description of Goods', 'Quantity', `Rate (${cur})`, `Amount (${cur})`]], body,
    columnStyles: { 0: { cellWidth: 42 }, 2: { halign: 'right', cellWidth: 25 }, 3: { halign: 'right', cellWidth: 28 }, 4: { halign: 'right', cellWidth: 30 } } });
  tbl(doc, { startY: endY(doc), body: [[richCell(doc, 190, [{ k: 'IN WORDS', v: amountWords(total, cur) }])]] });
  const taxTxt = { lut: `SUPPLY MEANT FOR EXPORT UNDER LETTER OF UNDERTAKING (LUT) WITHOUT PAYMENT OF IGST.  LUT ARN: ${blank(s.reg.lutArn, 14)}  DATED: ${s.reg.lutDate ? fmtDate(s.reg.lutDate) : '__________'}`, igst: 'SUPPLY MEANT FOR EXPORT ON PAYMENT OF IGST.', exempt: 'EXPORT OF EXEMPT / NIL-RATED GOODS. NO GST CHARGED.' }[d.tax || 'lut'];
  const decl = [taxTxt];
  if (d.rex) decl.push(`${s.business.tradeName.toUpperCase()}, REX No. ${d.rex}, declares that, except where otherwise clearly indicated, these products are of Indian preferential origin.`);
  if (d.rodtep) decl.push('We intend to claim RoDTEP on the export items covered by this invoice.');
  if (d.drawback) decl.push('We intend to claim duty drawback on this shipment.');
  decl.push('We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.');
  tbl(doc, { startY: endY(doc), body: [[richCell(doc, 190, [{ h: 'PAYMENT DETAILS' }, ...bankItems(s)])], [richCell(doc, 190, [{ h: 'DECLARATION' }, ...decl])]] });
  signBlock(doc, s, d, endY(doc) + 3);
  return doc;
}

/* ---------------- PROFORMA INVOICE ---------------- */
function proforma(c) {
  const { s, ex, d, n } = c; const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const sh = ex.shipment || {}, cur = sh.currency, items = ex.items || [];
  let y = header(doc, s, 'PROFORMA INVOICE');
  tbl(doc, { startY: y, body: [[richCell(doc, 95, [{ k: 'DATE', v: fmtDate(d.date) }]), richCell(doc, 95, [{ k: 'INVOICE NO.', v: n }])]] });
  tbl(doc, { startY: endY(doc), head: [['SUPPLIER', 'CONSIGNEE']], headStyles: { ...G.headStyles, fillColor: BLUE },
    body: [[richCell(doc, 95, [...exporterItems(s), { row: [['GSTIN', s.reg.gstin], ['IEC', blank(s.reg.iec, 10)]] }]), richCell(doc, 95, buyerItems(consignee(ex)))]], columnStyles: { 0: { cellWidth: 95 }, 1: { cellWidth: 95 } } });
  const deliv = `${sh.incoterm || ''} ${sh.incoterm?.match(/^(EXW|FCA|FOB|FAS)$/) ? sh.portLoading || '' : sh.portDischarge || ''}${sh.destCountry ? ', ' + sh.destCountry : ''}`.trim();
  tbl(doc, { startY: endY(doc), body: [[richCell(doc, 190, [{ k: 'DELIVERY', v: deliv }])]] });
  tbl(doc, { startY: endY(doc), body: [[richCell(doc, 63.3, [{ k: 'MODE OF TRANSPORT', v: (sh.transport || 'Sea').toUpperCase() }]), richCell(doc, 63.3, [{ k: 'TOTAL NO. OF PACKAGES', v: d.packages || '' }]), richCell(doc, 63.3, [{ k: 'TOTAL GROSS WEIGHT', v: d.grossWt ? money(d.grossWt) + ' KG' : '' }])]] });
  const total = totalValue(items);
  const body = items.map((it, i) => [i + 1, itemDesc(it), qtyTxt(it), `${money(it.rate)}\n${it.basis || ''}`, money(itemAmount(it))]);
  body.push(['', '', { content: 'TAX', styles: { halign: 'right' } }, '', d.tax === 'igst' ? '' : 'NA']);
  body.push(['', '', { content: 'TOTAL', styles: { halign: 'right', fontStyle: 'bold' } }, '', { content: `${money(total)} ${cur}`, styles: { fontStyle: 'bold' } }]);
  tbl(doc, { startY: endY(doc), head: [['NO', 'DESCRIPTION', 'QUANTITY', `UNIT PRICE (${cur})`, `TOTAL (${cur})`]],
    columnStyles: { 0: { cellWidth: 10 }, 2: { cellWidth: 28, halign: 'right' }, 3: { cellWidth: 32, halign: 'right' }, 4: { cellWidth: 32, halign: 'right' } }, body });
  tbl(doc, { startY: endY(doc), body: [[richCell(doc, 190, [{ k: 'AMOUNT IN WORDS', v: amountWords(total, cur) }])]] });
  const terms = String(d.terms || '').split('\n').filter(Boolean).map((t, i) => `${i + 1}. ${t}`);
  tbl(doc, { startY: endY(doc), body: [[richCell(doc, 120, [{ h: 'TERMS AND CONDITIONS' }, ...terms]), richCell(doc, 70, [{ h: 'AUTHORISED SIGNATORY FOR' }, { text: s.business.tradeName.toUpperCase(), bold: true }])]], columnStyles: { 0: { cellWidth: 120 } } });
  if (d.showBank) tbl(doc, { startY: endY(doc), body: [[richCell(doc, 190, [{ h: 'BANK DETAILS FOR PAYMENT' }, ...bankItems(s)])]] });
  tbl(doc, { startY: endY(doc), body: [[richCell(doc, 190, [{ h: 'DECLARATION' }, 'We declare that the actual price of the goods is as stated and that all particulars are true.', 'This proforma invoice is not valid for customs clearance or as a tax invoice.'])]] });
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
    [
      richCell(doc, 95, [{ h: 'EXPORTER' }, ...exporterItems(s)]),
      richCell(doc, 95, [
        { row: [['PACKING LIST NO.', n], ['DT.', fmtDate(d.date)]] },
        { row: [['INVOICE NO.', inv?.number || ''], ['DT.', fmtDate(inv?.data?.date)]] },
        { row: [['PI NO.', pi?.number || ''], ['DT.', fmtDate(pi?.data?.date)]] },
        { row: [['IEC NO.', blank(s.reg.iec, 12)], ['GSTIN', s.reg.gstin]] },
        { row: [['CONTRACT NO.', ct?.number || ''], ['DT.', fmtDate(ct?.data?.date)]] },
      ]),
    ],
    [richCell(doc, 95, [{ h: 'CONSIGNEE' }, ...buyerItems(consignee(ex))]), richCell(doc, 95, [{ h: 'NOTIFY PARTY' }, ...buyerItems(notify(ex))])],
  ], columnStyles: { 0: { cellWidth: 95 }, 1: { cellWidth: 95 } } });
  const grid = [
    [richCell(doc, 95, [{ k: 'COUNTRY OF ORIGIN', v: sh.countryOrigin || 'INDIA' }]), richCell(doc, 95, [{ k: 'COUNTRY OF FINAL DESTINATION', v: sh.destCountry || '' }])],
    [richCell(doc, 95, [{ k: 'PORT OF LOADING', v: sh.portLoading || '' }]), richCell(doc, 95, [{ k: 'PORT OF DISCHARGE', v: sh.portDischarge || '' }])],
    [richCell(doc, 95, [{ k: 'VESSEL / FLIGHT NO.', v: d.vessel || '' }]), richCell(doc, 95, [{ k: 'FINAL DESTINATION', v: sh.finalDestination || '' }])],
  ];
  if (d.preCarriage || d.placeOfReceipt) grid.unshift([richCell(doc, 95, [{ k: 'PRE-CARRIAGE BY', v: d.preCarriage || '' }]), richCell(doc, 95, [{ k: 'PLACE OF RECEIPT BY PRE-CARRIER', v: d.placeOfReceipt || '' }])]);
  tbl(doc, { startY: endY(doc), body: grid });
  let tq = 0, tn = 0, tg = 0, tp = 0;
  const body = items.map((it, i) => { const l = lines[i] || {}; tq += num(it.qty); tn += num(l.net); tg += num(l.gross); tp += num(l.packages);
    return [i + 1, `${l.packages || ''} ${d.packType || ''}`.trim(), `${it.product}${it.spec ? '\n' + it.spec : ''}`, it.hsn, qtyTxt(it), l.net ? `${money(l.net)} KG` : '', l.gross ? `${money(l.gross)} KG` : '']; });
  body.push([{ content: 'TOTAL', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold' } }, { content: '', styles: {} }, { content: money(tn) + ' KG', styles: { fontStyle: 'bold' } }, { content: money(tg) + ' KG', styles: { fontStyle: 'bold' } }]);
  tbl(doc, { startY: endY(doc), head: [['SR.', 'NO. OF PACKAGES', 'DESCRIPTION OF GOODS', 'HSN CODE', 'QTY.', 'NET WT.', 'GROSS WT.']], body,
    columnStyles: { 0: { cellWidth: 10 }, 1: { cellWidth: 26 }, 3: { cellWidth: 18 }, 4: { cellWidth: 24 }, 5: { cellWidth: 26 }, 6: { cellWidth: 26 } }, styles: { minCellHeight: 8 } });
  const detailItems = [
    { h: 'PACKING DETAIL', align: 'center' },
    { row: [['TOTAL PACKAGES', `${tp} ${d.packType || ''}`.trim()], ['TOTAL NET WEIGHT', `${money(tn)} KG`], ['TOTAL GROSS WEIGHT', `${money(tg)} KG`]] },
    kvOpt('CONTAINER TYPE', d.containerType),
    kvOpt('CARTON SIZE', d.cartonSize),
    kvOpt('PALLETS', d.pallets),
    kvOpt('REEFER TEMPERATURE', d.reeferTemp),
  ];
  tbl(doc, { startY: endY(doc), body: [[richCell(doc, 190, detailItems)]] });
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
    [
      richCell(doc, 95, [
        { k: 'PO NO.', v: d.poNo || '' },
        { k: 'PO DATE', v: fmtDate(d.poDate) },
        { row: [['AGREEMENT NO.', n], ['DT.', fmtDate(d.date)]] },
        { k: 'REQUIRED SHIPMENT DATE', v: fmtDate(d.shipDate) },
      ]),
      richCell(doc, 95, [
        { k: 'INCOTERM', v: term.trim() },
        { k: 'PORT OF LOADING', v: sh.portLoading || '' },
        { k: 'PORT OF DISCHARGE', v: sh.portDischarge || '' },
        { k: 'FINAL DESTINATION', v: sh.finalDestination || '' },
      ]),
    ],
    [
      richCell(doc, 95, [{ h: 'BUYER (IMPORTER)' }, ...buyerItems(ex.buyer || {})]),
      richCell(doc, 95, [{ h: 'SUPPLIER (EXPORTER)' }, ...exporterItems(s), { row: [['GSTIN', s.reg.gstin], ['IEC', blank(s.reg.iec, 10)]] }]),
    ],
  ], columnStyles: { 0: { cellWidth: 95 }, 1: { cellWidth: 95 } } });
  tbl(doc, { startY: endY(doc), head: [['NO', 'DESCRIPTION', 'HSN', 'QUANTITY', `RATE (${cur})`, `AMOUNT (${cur})`]],
    body: [...items.map((it, i) => [i + 1, [it.product, it.spec].filter(Boolean).join('\n'), it.hsn, qtyTxt(it), `${money(it.rate)} ${it.basis || ''}`, money(itemAmount(it))]), [{ content: 'TOTAL', colSpan: 5, styles: { halign: 'right', fontStyle: 'bold' } }, { content: `${money(total)} ${cur}`, styles: { fontStyle: 'bold' } }]],
    columnStyles: { 0: { cellWidth: 10 }, 2: { cellWidth: 20 }, 3: { cellWidth: 24, halign: 'right' }, 4: { cellWidth: 32, halign: 'right' }, 5: { cellWidth: 30, halign: 'right' } } });
  tbl(doc, { startY: endY(doc), body: [
    [richCell(doc, 190, [{ k: 'AMOUNT IN WORDS', v: amountWords(total, cur) }])],
    [richCell(doc, 190, [{ k: 'PAYMENT TERMS', v: d.poPay || '' }, kvOpt('REMARKS', d.poRemarks), 'This purchase order is issued under the Import Export Agreement above.'])],
  ] });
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
    tbl(doc, { startY: y + 6, body: [
      [richCell(doc, 63.3, [{ k: 'RECORD NO.', v: `${n}-${fi + 1}` }]), richCell(doc, 63.3, [{ k: 'DATE', v: fmtDate(d.date) }]), richCell(doc, 63.3, [{ k: 'EXPORT REF', v: c.ref || '' }])],
      [richCell(doc, 63.3, [{ k: 'PRODUCT', v: products }]), richCell(doc, 63.3, [{ k: 'INVOICE NO.', v: docs.commercial?.number || '' }]), richCell(doc, 63.3, [{ k: 'DESTINATION', v: ex.shipment?.destCountry || '' }])],
    ] });
    tbl(doc, { startY: endY(doc), head: [[{ content: 'FARMER DETAILS', colSpan: 3, styles: { halign: 'left', fillColor: BLUE } }]], body: [
      [richCell(doc, 63.3, [{ k: 'Name', v: f.name || '' }]), richCell(doc, 63.3, [{ k: 'Village', v: f.village || '' }]), richCell(doc, 63.3, [{ k: 'Taluk', v: f.taluk || '' }])],
      [richCell(doc, 63.3, [{ k: 'District', v: f.district || '' }]), richCell(doc, 63.3, [{ k: 'Survey no.', v: f.survey || '' }]), richCell(doc, 63.3, [{ k: 'Mobile', v: f.mobile || '' }])],
      [richCell(doc, 63.3, [{ k: 'Farm area', v: f.area ? f.area + ' acres' : '' }]), '', ''],
    ] });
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
