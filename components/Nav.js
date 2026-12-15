'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Nav() {
  const path = usePathname();
  if (path === '/login') return null;
  const out = async () => { await fetch('/api/logout', { method: 'POST' }); window.location.href = '/login'; };
  return (
    <header className="top">
      <Link href="/"><img src="/logo.png" alt="Sangama Traders" /></Link>
      <nav>
        <Link href="/">Exports</Link><Link href="/exports/new">Start export</Link><Link href="/reports">Profit and loss</Link><Link href="/settings">Settings</Link>
      </nav>
      <button className="btn alt sm" onClick={out}>Log out</button>
    </header>
  );
}
