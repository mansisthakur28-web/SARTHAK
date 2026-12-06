import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

export const BaselineDeltaPage: React.FC<{ appId: string }> = ({ appId }) => {
  const [delta, setDelta] = useState<any>(null);

  useEffect(() => {
    apiFetch(`/applications/${appId}/baseline-delta`).then(setDelta).catch(console.error);
  }, [appId]);

  if (!delta) return <div className="text-xs text-slate-500">Loading baseline delta...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Baseline / Change Comparison</h2>
          <p className="text-xs text-slate-500">Current application compared against prior available snapshot.</p>
        </div>
        <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
          Baseline Mode: {delta.baseline_type} {delta.academic_year ? `(${delta.academic_year})` : ''}
        </span>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-sm text-slate-800">
          Changed Fields
        </div>
        {delta.changes.length === 0 ? (
          <div className="p-6 text-xs text-slate-500">No changes detected against baseline.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Field</th>
                <th className="px-4 py-2.5 font-semibold">Previous Value</th>
                <th className="px-4 py-2.5 font-semibold">Current Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {delta.changes.map((c: any, i: number) => (
                <tr key={i}>
                  <td className="px-4 py-2.5 font-semibold">{c.field}</td>
                  <td className="px-4 py-2.5 text-slate-500">{c.previous}</td>
                  <td className="px-4 py-2.5 font-bold text-sky-700">{c.current}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-2">Checks Requiring Re-evaluation</h3>
        <div className="flex flex-wrap gap-2">
          {delta.affected_checks.length === 0 ? (
            <span className="text-xs text-slate-500">None</span>
          ) : (
            delta.affected_checks.map((chk: string) => (
              <span key={chk} className="px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-mono font-semibold">
                {chk}
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
