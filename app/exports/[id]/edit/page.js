'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ExportForm from '@/components/ExportForm';
import { api } from '@/lib/api';

export default function EditExport() {
  const { id } = useParams(); const r = useRouter(); const [d, setD] = useState(null);
  useEffect(() => { api(`/exports/${id}`).then((x) => setD(x.export.data)); }, [id]);
  if (!d) return <main className="wrap"><p className="sub">Loading…</p></main>;
  return (<main className="wrap"><h1>Edit export</h1><p className="sub">Documents you already created keep their saved details. Open a document and save it again to pick up changes.</p>
    <ExportForm initial={d} label="Save changes" onSave={async (data) => { await api(`/exports/${id}`, 'PUT', { data }); r.push(`/exports/${id}`); }} /></main>);
}
