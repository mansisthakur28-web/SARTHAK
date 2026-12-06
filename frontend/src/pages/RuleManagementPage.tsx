import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { Rule } from '../types';

export const RuleManagementPage: React.FC = () => {
  const [rules, setRules] = useState<Rule[]>([]);
  const [replayResult, setReplayResult] = useState<any>(null);
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch<Rule[]>('/rules').then(setRules).catch(console.error);
  };

  useEffect(() => {
    load();
  }, []);

  const runReplay = async (ruleId: string, verId: string) => {
    try {
      const res = await apiFetch(`/rules/${ruleId}/replay`, {
        method: 'POST',
        body: JSON.stringify({ candidate_version_id: verId }),
      });
      setReplayResult(res);
      setMsg(`Replay completed for rule ${ruleId}`);
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const transition = async (ruleId: string, verId: string, target: string) => {
    try {
      await apiFetch(`/rules/${ruleId}/versions/${verId}/transition?target_state=${target}`, {
        method: 'POST',
      });
      setMsg(`Transitioned version ${verId} to ${target}`);
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Rule Registry & Impact Replay</h2>
        <p className="text-xs text-slate-500">Manage deterministic rules, source clauses, lifecycle states, and replay candidate versions without overwriting historical outcomes.</p>
      </div>

      {msg && <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-xs">{msg}</div>}

      <div className="space-y-4">
        {rules.map((r) => (
          <div key={r.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-xs font-bold text-sky-700">{r.rule_code}</span>
                <h3 className="text-sm font-bold text-slate-900">{r.title}</h3>
                <p className="text-xs text-slate-500">{r.description}</p>
              </div>
              <div className="text-xs text-right text-slate-500">
                <div>Category: <span className="font-semibold">{r.application_category}</span></div>
                <div>Year: <span className="font-semibold">{r.academic_year}</span></div>
              </div>
            </div>

            <div className="space-y-2">
              {r.versions.map((v) => (
                <div key={v.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold">v{v.version_number}</span> •{' '}
                    <span className="font-semibold">{v.exact_clause}</span> ({v.clause_page}) •{' '}
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                      {v.verification_status}
                    </span>{' '}
                    <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px]">
                      {v.lifecycle_state}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => runReplay(r.id, v.id)}
                      className="px-3 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded font-semibold"
                    >
                      Run Replay
                    </button>
                    {v.lifecycle_state !== 'PUBLISHED' && (
                      <button
                        onClick={() => transition(r.id, v.id, 'PUBLISHED')}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-semibold"
                      >
                        Approve & Publish
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {replayResult && (
        <div className="bg-white p-5 rounded-xl border border-sky-200 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            Replay Diff — {replayResult.rule_code} (v{replayResult.candidate_version_number})
          </h3>
          <div className="grid grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded bg-slate-50 border">Total Cases: <strong>{replayResult.total_cases}</strong></div>
            <div className="p-3 rounded bg-emerald-50 border border-emerald-200">Unchanged: <strong>{replayResult.unchanged_count}</strong></div>
            <div className="p-3 rounded bg-amber-50 border border-amber-200">Changed: <strong>{replayResult.changed_count}</strong></div>
            <div className="p-3 rounded bg-rose-50 border border-rose-200">Newly Unresolved: <strong>{replayResult.newly_unresolved_count}</strong></div>
          </div>
        </div>
      )}
    </div>
  );
};
