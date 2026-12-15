'use client';
import { useEffect, useRef } from 'react';

export default function PdfPreviewModal({ preview, onClose }) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!preview?.url) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      URL.revokeObjectURL(preview.url);
    };
  }, [preview?.url]);

  if (!preview) return null;

  return (
    <div className="modal-bg" role="dialog" aria-modal="true" aria-label={preview.title} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div className="modal-head">
          <b className="sp">{preview.title}</b>
          <a className="btn alt sm" href={preview.url} target="_blank" rel="noreferrer">Open in new tab</a>
          <button className="btn sm" onClick={preview.onDownload}>{preview.downloadLabel || 'Download PDF'}</button>
          <button className="btn alt sm" onClick={onClose}>Close</button>
        </div>
        {preview.miss?.length > 0 && (
          <div className="note" style={{ margin: '10px 16px', marginBottom: 10 }}>
            Missing in Settings: {preview.miss.join(', ')}. These will print as blank lines.
          </div>
        )}
        <div className="modal-body">
          <iframe className="pdf-frame" src={preview.url} title={preview.title} />
        </div>
      </div>
    </div>
  );
}
