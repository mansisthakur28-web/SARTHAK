import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { Upload, Play, CheckCircle2, XCircle } from 'lucide-react';

interface ApplicationWorkspaceProps {
  selectedAppId: string | null;
  onSelectApp: (id: string) => void;
  onEvaluated: () => void;
}

export const ApplicationWorkspace: React.FC<ApplicationWorkspaceProps> = ({
  selectedAppId,
  onSelectApp,
  onEvaluated,
}) => {
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [detail, setDetail] = useState<any>(null);
  const [creating, setCreating] = useState(false);

  // Form state for new application
  const [institutionId, setInstitutionId] = useState('inst_demo_01');
  const [campusId, setCampusId] = useState('camp_demo_01');
  const [buildingId, setBuildingId] = useState('bldg_a');
  const [category, setCategory] = useState('EXTENSION_OF_APPROVAL');
  const [academicYear, setAcademicYear] = useState('2026-27');
  const [programme, setProgramme] = useState('B.Tech Computer Science and Engineering');
  const [intake, setIntake] = useState(120);
  const [facultyCount, setFacultyCount] = useState(24);
  const [periodStart, setPeriodStart] = useState('2026-04-01');
  const [periodEnd, setPeriodEnd] = useState('2027-03-31');

  // Upload state
  const [docType, setDocType] = useState('FIRE_NOC');
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiFetch<any[]>('/institutions').then(setInstitutions).catch(console.error);
  }, []);

  const loadDetail = (id: string) => {
    apiFetch(`/applications/${id}`).then(setDetail).catch(console.error);
  };

  useEffect(() => {
    if (selectedAppId) loadDetail(selectedAppId);
  }, [selectedAppId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const app = await apiFetch<any>('/applications', {
        method: 'POST',
        body: JSON.stringify({
          institution_id: institutionId,
          campus_id: campusId,
          building_id: buildingId,
          category,
          academic_year: academicYear,
          requested_programme: programme,
          requested_intake: Number(intake),
          declared_faculty_count: Number(facultyCount),
          effective_period_start: periodStart,
          effective_period_end: periodEnd,
        }),
      });
      onSelectApp(app.id);
      loadDetail(app.id);
      setMsg(`Created application ${app.id}`);
    } catch (err: any) {
      setMsg(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppId || !file) return;
    const fd = new FormData();
    fd.append('document_type', docType);
    fd.append('file', file);
    try {
      const doc = await apiFetch<any>(`/applications/${selectedAppId}/documents`, {
        method: 'POST',
        body: fd,
      });
      setMsg(`Uploaded ${doc.document_type} v${doc.version_number} (${doc.original_filename})`);
      setFile(null);
      loadDetail(selectedAppId);
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleEvaluate = async () => {
    if (!selectedAppId) return;
    try {
      const findings = await apiFetch<any[]>(`/applications/${selectedAppId}/evaluate`, { method: 'POST' });
      setMsg(`Evaluation complete: ${findings.length} finding(s) generated.`);
      loadDetail(selectedAppId);
      onEvaluated();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const currentInst = institutions.find((i) => i.id === institutionId);
  const campuses = currentInst?.campuses || [];
  const buildings = campuses.find((c: any) => c.id === campusId)?.buildings || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Application Workspace</h2>
          <p className="text-xs text-slate-500">Create application, inspect baseline & checklist, upload immutable document versions, and run deterministic evaluation.</p>
        </div>
        {selectedAppId && (
          <button
            onClick={handleEvaluate}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition"
          >
            <Play className="w-4 h-4" /> Run Deterministic Evaluation
          </button>
        )}
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-xs font-medium">
          {msg}
        </div>
      )}

      {!selectedAppId ? (
        <form onSubmit={handleCreate} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-800">Create New Scrutiny Application</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Institution</label>
              <select value={institutionId} onChange={(e) => setInstitutionId(e.target.value)} className="w-full p-2 border rounded-lg">
                {institutions.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Campus / Site</label>
              <select value={campusId} onChange={(e) => setCampusId(e.target.value)} className="w-full p-2 border rounded-lg">
                {campuses.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Building / Block</label>
              <select value={buildingId} onChange={(e) => setBuildingId(e.target.value)} className="w-full p-2 border rounded-lg">
                {buildings.map((b: any) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full p-2 border rounded-lg">
                <option value="EXTENSION_OF_APPROVAL">EXTENSION_OF_APPROVAL</option>
                <option value="NEW_PROGRAMME">NEW_PROGRAMME</option>
                <option value="INCREASE_IN_INTAKE">INCREASE_IN_INTAKE</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Academic Year</label>
              <input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="w-full p-2 border rounded-lg" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Requested Programme</label>
              <input value={programme} onChange={(e) => setProgramme(e.target.value)} className="w-full p-2 border rounded-lg" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Requested Intake</label>
              <input type="number" value={intake} onChange={(e) => setIntake(Number(e.target.value))} className="w-full p-2 border rounded-lg" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Declared Faculty Count</label>
              <input type="number" value={facultyCount} onChange={(e) => setFacultyCount(Number(e.target.value))} className="w-full p-2 border rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Period Start</label>
                <input value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} className="w-full p-2 border rounded-lg" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Period End</label>
                <input value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} className="w-full p-2 border rounded-lg" />
              </div>
            </div>
          </div>
          <button
            type="submit"
            disabled={creating}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
          >
            {creating ? 'Creating...' : 'Create Application'}
          </button>
        </form>
      ) : detail ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 mb-3">Requested Scope & Case Metadata</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                <div><span className="text-slate-500">Institution:</span> <div className="font-semibold">{detail.institution_name}</div></div>
                <div><span className="text-slate-500">Campus:</span> <div className="font-semibold">{detail.campus_name || '—'}</div></div>
                <div><span className="text-slate-500">Building:</span> <div className="font-semibold">{detail.building_name || '—'}</div></div>
                <div><span className="text-slate-500">Programme:</span> <div className="font-semibold">{detail.application.requested_programme}</div></div>
                <div><span className="text-slate-500">Intake:</span> <div className="font-semibold">{detail.application.requested_intake}</div></div>
                <div><span className="text-slate-500">Declared Faculty:</span> <div className="font-semibold">{detail.application.declared_faculty_count}</div></div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 mb-3">Upload Supporting Document (Immutable Version)</h3>
              <form onSubmit={handleUpload} className="flex flex-wrap items-end gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Document Type</label>
                  <select value={docType} onChange={(e) => setDocType(e.target.value)} className="p-2 border rounded-lg">
                    <option value="FIRE_NOC">FIRE_NOC</option>
                    <option value="AFFILIATION_CERT">AFFILIATION_CERT</option>
                    <option value="FACULTY_ROSTER">FACULTY_ROSTER</option>
                    <option value="INFRA_IMAGE">INFRA_IMAGE</option>
                  </select>
                </div>
                <div className="flex-1 min-w-[200px]">
                  <label className="block font-semibold text-slate-700 mb-1">PDF or Image File</label>
                  <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="w-full p-1.5 border rounded-lg" required />
                </div>
                <button type="submit" className="flex items-center gap-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-semibold">
                  <Upload className="w-3.5 h-3.5" /> Upload Version
                </button>
              </form>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 mb-3">Category Document Checklist</h3>
              <div className="space-y-2">
                {detail.checklist.map((item: any) => (
                  <div key={item.document_type} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <div className="flex items-center gap-2">
                      {item.present ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-500" />}
                      <span className="font-semibold">{item.document_type}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {item.present ? `v${item.version_number}` : 'MISSING'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 mb-2">Available Baseline</h3>
              {detail.baseline ? (
                <div className="text-xs space-y-1">
                  <div className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                    {detail.baseline.baseline_type}
                  </div>
                  <div>Cycle: <span className="font-semibold">{detail.baseline.academic_year}</span></div>
                  <div>Intake: <span className="font-semibold">{detail.baseline.intake}</span></div>
                  <div>Faculty: <span className="font-semibold">{detail.baseline.faculty_count}</span></div>
                  <div>Building: <span className="font-semibold">{detail.baseline.building_coverage}</span></div>
                </div>
              ) : (
                <div className="text-xs text-slate-500">BASELINE UNAVAILABLE</div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
