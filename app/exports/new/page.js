'use client';
import { useRouter } from 'next/navigation';
import ExportForm from '@/components/ExportForm';
import { api } from '@/lib/api';

export default function NewExport() {
  const r = useRouter();
  return (<main className="wrap"><h1>Start export</h1><p className="sub">Enter the buyer, shipment, products and farmers once. Every document is created from this.</p>
    <ExportForm label="Save and continue" onSave={async (data) => { const x = await api('/exports', 'POST', { data }); r.push(`/exports/${x.id}`); }} /></main>);
}
