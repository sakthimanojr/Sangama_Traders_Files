const WKG = { Kg: 1, Tonne: 1000 };
const BASIS = { 'Per Kg': 'Kg', 'Per Tonne': 'Tonne', 'Per Carton': 'Carton', 'Per Box': 'Box' };
export const num = (v) => (v === '' || v == null || isNaN(Number(v)) ? 0 : Number(v));

export function itemAmount(it) {
  const qty = num(it.qty), rate = num(it.rate);
  const bu = BASIS[it.basis] || it.unit;
  if (WKG[it.unit] && WKG[bu]) return (qty * WKG[it.unit] / WKG[bu]) * rate;
  return qty * rate;
}
export const unitMismatch = (it) => { const bu = BASIS[it.basis] || it.unit; return bu !== it.unit && !(WKG[it.unit] && WKG[bu]); };
export const totalValue = (items = []) => items.reduce((s, i) => s + itemAmount(i), 0);
export const money = (n, d = 2) => num(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
export const inr = (n) => 'INR ' + num(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const today = () => new Date().toISOString().slice(0, 10);
export const fmtDate = (d) => { if (!d) return ''; const [y, m, dd] = String(d).slice(0, 10).split('-'); return dd && m ? `${dd}/${m}/${y}` : d; };
export function fyOf(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  const y = d.getFullYear(), start = d.getMonth() >= 3 ? y : y - 1;
  return `${String(start).slice(2)}-${String(start + 1).slice(2)}`;
}
const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function words(n) {
  if (n === 0) return 'Zero';
  const parts = []; const scale = [[1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand'], [1, '']];
  for (const [v, name] of scale) {
    const c = Math.floor(n / v); n %= v;
    if (!c) continue;
    let s = '';
    const h = Math.floor(c / 100), r = c % 100;
    if (h) s += ones[h] + ' Hundred' + (r ? ' ' : '');
    if (r) s += r < 20 ? ones[r] : tens[Math.floor(r / 10)] + (r % 10 ? ' ' + ones[r % 10] : '');
    parts.push(s + (name ? ' ' + name : ''));
  }
  return parts.join(' ');
}
export function amountWords(amount, cur) {
  const v = Math.round(num(amount) * 100); const i = Math.floor(v / 100), c = v % 100;
  return `${cur} ${words(i)}${c ? ' and ' + words(c) + ' Cents' : ''} Only`.toUpperCase();
}
