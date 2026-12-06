import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { Application } from '../types';

interface DashboardPageProps {
  onSelectApp: (appId: string) => void;
  onGoToWorkspace: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onSelectApp, onGoToWorkspace }) => {
  const [summary, setSummary] = useState<any>(null);
  const [apps, setApps] = useState<Application[]>([]);

  useEffect(() => {
    apiFetch('/dashboard/summary').then(setSummary).catch(console.error);
    apiFetch<Application[]>('/applications').then(setApps).catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Scrutiny Dashboard & Queue</h2>
          <p className="text-xs text-slate-500">Overview of applications by stage, open deficiencies, human-review queue, and source-status warnings.</p>
        </div>
        <button
          onClick={onGoToWorkspace}
          className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg transition"
        >
          + New / Open Application Workspace
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="text-xs text-slate-500 font-medium">Total Applications</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{summary.total_applications}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-rose-200 shadow-sm">
            <div className="text-xs text-rose-600 font-medium">Open Deficiencies</div>
            <div className="text-2xl font-bold text-rose-700 mt-1">{summary.open_deficiencies_count}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-indigo-200 shadow-sm">
            <div className="text-xs text-indigo-600 font-medium">Human-Review Queue</div>
            <div className="text-2xl font-bold text-indigo-700 mt-1">{summary.human_review_queue_count}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-sm">
            <div className="text-xs text-amber-700 font-medium">Source-Status Warnings</div>
            <div className="text-2xl font-bold text-amber-800 mt-1">{summary.source_status_warnings_count}</div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">Application Queue</h3>
          <span className="text-xs text-slate-500">{apps.length} case(s)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Case ID</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Academic Year</th>
                <th className="px-4 py-3 font-semibold">Programme / Intake</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Data Mode</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {apps.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No applications yet. Click "+ New / Open Application Workspace" to create one.
                  </td>
                </tr>
              ) : (
                apps.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-semibold text-sky-700">{a.id}</td>
                    <td className="px-4 py-3">{a.category}</td>
                    <td className="px-4 py-3">{a.academic_year}</td>
                    <td className="px-4 py-3">{a.requested_programme} ({a.requested_intake})</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">{a.status}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-amber-700">{a.data_mode}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => onSelectApp(a.id)}
                        className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-medium"
                      >
                        Open Case
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {summary?.recent_activity && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 className="text-sm font-bold text-slate-800 mb-3">Recent Audit Activity</h3>
          <div className="space-y-2">
            {summary.recent_activity.map((ev: any) => (
              <div key={ev.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
                <div>
                  <span className="font-semibold text-slate-800">{ev.actor}</span>{' '}
                  <span className="text-slate-400">({ev.actor_role})</span> —{' '}
                  <span className="font-mono text-sky-700">{ev.action}</span>: {ev.details}
                </div>
                <div className="text-slate-400 font-mono text-[11px]">{new Date(ev.created_at).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
