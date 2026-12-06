import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { Finding } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export const ScopeMatrixPage: React.FC<{ appId: string }> = ({ appId }) => {
  const [findings, setFindings] = useState<Finding[]>([]);

  useEffect(() => {
    apiFetch<Finding[]>(`/applications/${appId}/findings`).then(setFindings).catch(console.error);
  }, [appId]);

  const scopedFindings = findings.filter((f) => f.scope_comparison?.matrix);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Evidence Scope Matrix</h2>
        <p className="text-xs text-slate-500">Exact comparison of Requested Scope vs. Extracted Evidence Scope. Unknown fields remain UNKNOWN.</p>
      </div>

      {scopedFindings.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-xs text-slate-400">
          No scope comparisons available. Run evaluation in the Application Workspace first.
        </div>
      ) : (
        scopedFindings.map((f) => (
          <div key={f.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800">{f.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{f.scope_comparison?.explanation}</p>
              </div>
              <StatusBadge status={f.status} />
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Scope Field</th>
                  <th className="px-4 py-2.5 font-semibold">Requested</th>
                  <th className="px-4 py-2.5 font-semibold">Evidence</th>
                  <th className="px-4 py-2.5 font-semibold">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {f.scope_comparison!.matrix.map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">{row.field}</td>
                    <td className="px-4 py-2.5 text-slate-800">{row.requested}</td>
                    <td className="px-4 py-2.5 text-slate-800">{row.evidence}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          row.result === 'MATCH'
                            ? 'bg-emerald-100 text-emerald-800'
                            : row.result.startsWith('MISMATCH')
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {row.result}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
    </div>
  );
};
