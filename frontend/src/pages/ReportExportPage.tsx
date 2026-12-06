import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { Download } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';

export const ReportExportPage: React.FC<{ appId: string }> = ({ appId }) => {
  const [report, setReport] = useState<any>(null);

  useEffect(() => {
    apiFetch(`/applications/${appId}/export`).then(setReport).catch(console.error);
  }, [appId]);

  const downloadJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sarthak_report_${appId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!report) return <div className="text-xs text-slate-500">Generating report...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Case Report & Audit Export</h2>
          <p className="text-xs text-slate-500">{report.disclaimer}</p>
        </div>
        <button
          onClick={downloadJson}
          className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
        >
          <Download className="w-4 h-4" /> Download JSON Report
        </button>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm text-xs grid grid-cols-2 md:grid-cols-4 gap-4">
        <div><span className="text-slate-500">Case ID:</span> <div className="font-mono font-bold">{report.application.id}</div></div>
        <div><span className="text-slate-500">Institution:</span> <div className="font-semibold">{report.institution}</div></div>
        <div><span className="text-slate-500">Data Mode:</span> <div className="font-bold text-amber-700">{report.data_mode}</div></div>
        <div><span className="text-slate-500">Software Version:</span> <div className="font-mono">{report.software_version}</div></div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-3">Finding Register ({report.finding_register.length})</h3>
        <div className="space-y-2">
          {report.finding_register.map((f: any) => (
            <div key={f.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
              <div>
                <div className="font-bold">{f.title}</div>
                <div className="text-slate-600">{f.reason}</div>
              </div>
              <StatusBadge status={f.status} />
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-3">Audit History ({report.audit_history.length})</h3>
        <div className="space-y-1.5 text-xs">
          {report.audit_history.map((a: any) => (
            <div key={a.id} className="py-1.5 border-b border-slate-100 last:border-0 flex justify-between">
              <span><strong>{a.actor}</strong> ({a.action}) — {a.details}</span>
              <span className="font-mono text-slate-400 text-[11px]">{new Date(a.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
