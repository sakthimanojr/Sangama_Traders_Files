'use client';
export function F({ label, children, wide }) { return <label style={wide ? { gridColumn: '1/-1' } : null}>{label}{children}</label>; }
export function Txt({ label, value, onChange, type = 'text', list, wide, ph }) {
  return <F label={label} wide={wide}><input type={type} value={value ?? ''} list={list} placeholder={ph} onChange={(e) => onChange(e.target.value)} /></F>;
}
export function Sel({ label, value, onChange, opts, wide }) {
  return <F label={label} wide={wide}><select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
    {opts.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}</select></F>;
}
export function Area({ label, value, onChange, wide }) { return <F label={label} wide={wide}><textarea value={value ?? ''} onChange={(e) => onChange(e.target.value)} /></F>; }
export function Chk({ label, value, onChange }) { return <label className="chk"><input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />{label}</label>; }
