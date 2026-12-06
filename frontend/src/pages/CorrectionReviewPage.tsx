import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { DocumentVersion, RectificationRequest, User } from '../types';

export const CorrectionReviewPage: React.FC<{ appId: string; user: User }> = ({ appId, user }) => {
  const [docs, setDocs] = useState<DocumentVersion[]>([]);
  const [rects, setRects] = useState<RectificationRequest[]>([]);
  const [docType, setDocType] = useState('FIRE_NOC');
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch<any>(`/applications/${appId}`).then((d) => {
      setDocs(d.documents || []);
      setRects(d.rectifications || []);
    });
  };

  useEffect(() => {
    load();
  }, [appId]);

  const requestRect = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/applications/${appId}/rectifications`, {
        method: 'POST',
        body: JSON.stringify({ document_type: docType, reason }),
      });
      setReason('');
      setMsg(`Correction requested for ${docType}`);
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const canRequest = user.role === 'REVIEWER' || user.role === 'SYS_ADMIN';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Correction, Resubmission & Version History</h2>
        <p className="text-xs text-slate-500">Historical documents and decisions are never overwritten. Every resubmission creates a new immutable version.</p>
      </div>

      {msg && <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-xs">{msg}</div>}

      {canRequest && (
        <form onSubmit={requestRect} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-800">Request Correction / Rectification</h3>
          <div className="flex flex-wrap gap-3">
            <select value={docType} onChange={(e) => setDocType(e.target.value)} className="p-2 border rounded-lg">
              <option value="FIRE_NOC">FIRE_NOC</option>
              <option value="AFFILIATION_CERT">AFFILIATION_CERT</option>
              <option value="FACULTY_ROSTER">FACULTY_ROSTER</option>
              <option value="INFRA_IMAGE">INFRA_IMAGE</option>
            </select>
            <input
              type="text"
              placeholder="Reason for correction request..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="flex-1 min-w-[240px] p-2 border rounded-lg"
              required
            />
            <button type="submit" className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold">
              Send Request
            </button>
          </div>
        </form>
      )}

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-3">Rectification Requests</h3>
        {rects.length === 0 ? (
          <div className="text-xs text-slate-400">No rectification requests recorded.</div>
        ) : (
          <div className="space-y-2">
            {rects.map((r) => (
              <div key={r.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs flex items-center justify-between">
                <div>
                  <span className="font-bold">{r.document_type}</span> — {r.reason}
                  <div className="text-[11px] text-slate-500 mt-0.5">Requested by {r.requested_by}</div>
                </div>
                <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${r.status === 'OPEN' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-3">Immutable Document Version History</h3>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="p-2 font-semibold">Type</th>
              <th className="p-2 font-semibold">Version</th>
              <th className="p-2 font-semibold">Filename</th>
              <th className="p-2 font-semibold">SHA-256</th>
              <th className="p-2 font-semibold">Uploader</th>
              <th className="p-2 font-semibold">State</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {docs.map((d) => (
              <tr key={d.id}>
                <td className="p-2 font-semibold">{d.document_type}</td>
                <td className="p-2 font-mono">v{d.version_number}</td>
                <td className="p-2">{d.original_filename}</td>
                <td className="p-2 font-mono text-[11px]">{d.sha256_hash.slice(0, 14)}...</td>
                <td className="p-2">{d.uploader}</td>
                <td className="p-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${d.is_current ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                    {d.is_current ? 'CURRENT' : 'HISTORICAL'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
