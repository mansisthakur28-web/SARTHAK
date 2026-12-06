import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { User } from '../types';

export const AdminPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [settings, setSettings] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);

  useEffect(() => {
    apiFetch<User[]>('/admin/users').then(setUsers).catch(console.error);
    apiFetch<any[]>('/admin/settings').then(setSettings).catch(console.error);
    apiFetch<any[]>('/admin/audit-logs?limit=25').then(setAudits).catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">System Administration</h2>
        <p className="text-xs text-slate-500">Manage users, retention/backup settings, and audit logs.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 mb-3">Registered Users & Roles</h3>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="p-2">Username</th>
                <th className="p-2">Full Name</th>
                <th className="p-2">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-2 font-mono">{u.username}</td>
                  <td className="p-2">{u.full_name}</td>
                  <td className="p-2 font-bold text-sky-700">{u.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 mb-3">Retention & Operational Configuration</h3>
          <div className="space-y-2 text-xs">
            {settings.map((s) => (
              <div key={s.key} className="p-2.5 rounded bg-slate-50 border flex justify-between">
                <div>
                  <div className="font-mono font-bold">{s.key}</div>
                  <div className="text-slate-500 text-[11px]">{s.description}</div>
                </div>
                <div className="font-mono font-semibold text-slate-800">{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-3">System Audit Logs</h3>
        <div className="space-y-1.5 text-xs">
          {audits.map((a) => (
            <div key={a.id} className="py-1.5 border-b border-slate-100 last:border-0 flex justify-between">
              <span><strong>{a.actor}</strong> [{a.actor_role}] — <span className="font-mono">{a.action}</span>: {a.details}</span>
              <span className="font-mono text-slate-400 text-[11px]">{new Date(a.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
