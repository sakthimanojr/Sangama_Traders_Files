'use client';
import { useState } from 'react';

export default function Login() {
  const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
    if (r.ok) window.location.href = '/'; else { setErr((await r.json()).error || 'Could not log in'); setBusy(false); }
  };
  return (
    <form className="login card" onSubmit={go}>
      <img src="/emblem.png" alt="" /><h1>Sangama App</h1><p className="sub">Log in to continue</p>
      {err && <div className="err">{err}</div>}
      <input type="password" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
      <p><button className="btn" disabled={busy || !pw} style={{ width: '100%' }}>{busy ? 'Logging in…' : 'Log in'}</button></p>
    </form>
  );
}
