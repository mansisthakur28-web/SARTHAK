import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { Finding, User } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export const FindingsPanelPage: React.FC<{ appId: string; user: User }> = ({ appId, user }) => {
  const [findings, setFindings] = useState<Finding[]>([]);
  const [decisionMap, setDecisionMap] = useState<Record<string, { decision: string; rationale: string }>>({});
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch<Finding[]>(`/applications/${appId}/findings`).then(setFindings).catch(console.error);
  };

  useEffect(() => {
    load();
  }, [appId]);

  const submitDecision = async (findingId: string) => {
    const entry = decisionMap[findingId];
    if (!entry?.decision || !entry?.rationale) return;
    try {
      await apiFetch(`/findings/${findingId}/decision`, {
        method: 'POST',
        body: JSON.stringify(entry),
      });
      setMsg(`Recorded ${entry.decision} on finding ${findingId}`);
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const canReview = user.role === 'REVIEWER' || user.role === 'SYS_ADMIN';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Findings Panel & Reviewer Decisions</h2>
        <p className="text-xs text-slate-500">Every finding retains its rule version, source links, uncertainty, and recommended next action.</p>
      </div>

      {msg && <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-xs">{msg}</div>}

      <div className="space-y-4">
        {findings.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-xs text-slate-400">
            No findings yet. Run evaluation in the Application Workspace.
          </div>
        ) : (
          findings.map((f) => (
            <div key={f.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={f.status} />
                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      Severity: {f.severity}
                    </span>
                    {f.rule_version_id && (
                      <span className="text-[11px] font-mono text-slate-500">RuleVer: {f.rule_version_id}</span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-2">{f.title}</h3>
                  <p className="text-xs text-slate-700 mt-1">{f.reason}</p>
                </div>
                <div className="text-[11px] font-mono text-slate-400 text-right shrink-0">
                  <div>{f.id}</div>
                  <div>{f.data_mode}</div>
                </div>
              </div>

              {f.uncertainty && (
                <div className="text-xs bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2 rounded-lg">
                  <span className="font-semibold">Uncertainty:</span> {f.uncertainty}
                </div>
              )}

              <div className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Recommended Next Action:</span> {f.recommended_action}
              </div>

              {f.decisions?.length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-1">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Recorded Decisions</div>
                  {f.decisions.map((d) => (
                    <div key={d.id} className="text-xs bg-slate-50 p-2 rounded border border-slate-200">
                      <span className="font-bold text-slate-800">{d.decision}</span> by {d.actor} ({d.actor_role}) — "{d.rationale}"
                    </div>
                  ))}
                </div>
              )}

              {canReview && (
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={decisionMap[f.id]?.decision || ''}
                    onChange={(e) =>
                      setDecisionMap({
                        ...decisionMap,
                        [f.id]: { decision: e.target.value, rationale: decisionMap[f.id]?.rationale || '' },
                      })
                    }
                    className="p-1.5 border rounded-lg"
                  >
                    <option value="">Select Disposition...</option>
                    <option value="ACCEPT">ACCEPT</option>
                    <option value="REJECT">REJECT</option>
                    <option value="REQUEST_CORRECTION">REQUEST_CORRECTION</option>
                    <option value="ESCALATE">ESCALATE</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Enter decision rationale..."
                    value={decisionMap[f.id]?.rationale || ''}
                    onChange={(e) =>
                      setDecisionMap({
                        ...decisionMap,
                        [f.id]: { decision: decisionMap[f.id]?.decision || '', rationale: e.target.value },
                      })
                    }
                    className="flex-1 min-w-[220px] p-1.5 border rounded-lg"
                  />
                  <button
                    onClick={() => submitDecision(f.id)}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold"
                  >
                    Record Decision
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
