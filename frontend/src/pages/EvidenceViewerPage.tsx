import React, { useEffect, useState } from 'react';
import { apiFetch, getToken } from '../api/client';
import { DocumentVersion } from '../types';

export const EvidenceViewerPage: React.FC<{ appId: string }> = ({ appId }) => {
  const [docs, setDocs] = useState<DocumentVersion[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocumentVersion | null>(null);
  const [pageNum, setPageNum] = useState(1);

  useEffect(() => {
    apiFetch<any>(`/applications/${appId}`).then((d) => {
      setDocs(d.documents || []);
      if (d.documents?.length) setSelectedDoc(d.documents[0]);
    });
  }, [appId]);

  const token = getToken();
  const imgUrl = selectedDoc
    ? `/api/applications/${appId}/documents/${selectedDoc.id}/page/${pageNum}`
    : '';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Evidence Viewer & Provenance</h2>
        <p className="text-xs text-slate-500">Inspect uploaded documents, page previews, raw vs. normalized extracted values, confidence, and source provenance.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-800">Document Versions</h3>
          {docs.map((d) => (
            <button
              key={d.id}
              onClick={() => { setSelectedDoc(d); setPageNum(1); }}
              className={`w-full text-left p-3 rounded-lg border text-xs transition ${
                selectedDoc?.id === d.id ? 'border-sky-500 bg-sky-50' : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between font-semibold">
                <span>{d.document_type} (v{d.version_number})</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${d.is_current ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                  {d.is_current ? 'CURRENT' : 'SUPERSEDED'}
                </span>
              </div>
              <div className="text-slate-600 truncate mt-0.5">{d.original_filename}</div>
              <div className="text-[10px] font-mono text-slate-400 mt-1">SHA-256: {d.sha256_hash.slice(0, 16)}...</div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2 space-y-4">
          {selectedDoc ? (
            <>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-xs mb-3">
                  <div>
                    <span className="font-bold">{selectedDoc.original_filename}</span> •{' '}
                    <span className="font-mono">{selectedDoc.extraction_method}</span> •{' '}
                    Confidence: <span className="font-bold">{((selectedDoc.extraction_confidence || 0) * 100).toFixed(1)}%</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold text-[10px]">
                    Source Mode: {selectedDoc.source_mode}
                  </span>
                </div>
                <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-100 flex justify-center p-2">
                  <img
                    src={`${imgUrl}?token=${token}`}
                    alt="Document Page Preview"
                    className="max-h-[420px] object-contain bg-white shadow"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="text-sm font-bold text-slate-800 mb-3">Extracted Fields (Raw vs. Normalized)</h3>
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="p-2 font-semibold">Field</th>
                      <th className="p-2 font-semibold">Raw Value</th>
                      <th className="p-2 font-semibold">Normalized Value</th>
                      <th className="p-2 font-semibold">Page / BBox</th>
                      <th className="p-2 font-semibold">Confidence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedDoc.extracted_fields.map((f) => (
                      <tr key={f.id}>
                        <td className="p-2 font-mono font-semibold">{f.field_name}</td>
                        <td className="p-2 text-slate-600">{f.raw_value}</td>
                        <td className="p-2 font-semibold text-slate-900">{f.normalized_value}</td>
                        <td className="p-2 font-mono text-[11px]">p.{f.page_number}</td>
                        <td className="p-2 font-mono">{(f.confidence * 100).toFixed(0)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-xs text-slate-400">
              No documents uploaded for this application yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
