import React from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  FileSearch,
  Grid2x2Check,
  AlertTriangle,
  GitCompare,
  History,
  Scale,
  FileDown,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { User } from '../types';

export type ScreenId =
  | 'dashboard'
  | 'workspace'
  | 'evidence'
  | 'scope'
  | 'findings'
  | 'baseline'
  | 'correction'
  | 'rules'
  | 'export'
  | 'admin';

interface LayoutProps {
  user: User;
  activeScreen: ScreenId;
  onSelectScreen: (s: ScreenId) => void;
  selectedAppId: string | null;
  onLogout: () => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  user,
  activeScreen,
  onSelectScreen,
  selectedAppId,
  onLogout,
  children,
}) => {
  const navItems: { id: ScreenId; label: string; icon: React.ReactNode; roles?: string[]; needsApp?: boolean }[] = [
    { id: 'dashboard', label: '1. Dashboard / Queue', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'workspace', label: '2. Application Workspace', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'evidence', label: '3. Evidence Viewer', icon: <FileSearch className="w-4 h-4" />, needsApp: true },
    { id: 'scope', label: '4. Scope Matrix', icon: <Grid2x2Check className="w-4 h-4" />, needsApp: true },
    { id: 'findings', label: '5. Findings Panel', icon: <AlertTriangle className="w-4 h-4" />, needsApp: true },
    { id: 'baseline', label: '6. Baseline Delta', icon: <GitCompare className="w-4 h-4" />, needsApp: true },
    { id: 'correction', label: '7. Correction / Review', icon: <History className="w-4 h-4" />, needsApp: true },
    { id: 'rules', label: '8. Rule Management / Replay', icon: <Scale className="w-4 h-4" />, roles: ['RULE_ADMIN', 'SYS_ADMIN', 'REVIEWER'] },
    { id: 'export', label: '9. Report / Export', icon: <FileDown className="w-4 h-4" />, needsApp: true },
    { id: 'admin', label: 'System Admin', icon: <ShieldCheck className="w-4 h-4" />, roles: ['SYS_ADMIN'] },
  ];

  return (
    <div className="min-h-screen flex bg-[#fafaf9] text-zinc-900">
      <aside className="w-64 bg-white border-r border-zinc-200 text-zinc-800 flex flex-col shrink-0">
        <div className="p-5 border-b border-zinc-200">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-600" />
            <div className="font-display text-lg font-bold tracking-tight text-zinc-900">SARTHAK</div>
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">From evidence to explainable findings.</div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            if (item.roles && !item.roles.includes(user.role)) return null;
            const disabled = item.needsApp && !selectedAppId;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                disabled={disabled}
                onClick={() => onSelectScreen(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200/70'
                    : disabled
                    ? 'text-zinc-300 cursor-not-allowed'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-200 text-xs">
          <div className="font-semibold text-zinc-900 truncate">{user.full_name}</div>
          <div className="text-indigo-600 font-mono text-[11px] mt-0.5">{user.role}</div>
          <button
            onClick={onLogout}
            className="mt-3 w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition font-medium"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-amber-50 border-b border-amber-200 px-6 py-2 flex items-center justify-between text-xs text-amber-900">
          <div>
            <span className="font-bold uppercase tracking-wider mr-2">Data Mode: SYNTHETIC / SIMULATED DEMO</span>
            <span>Preliminary scrutiny support only. Authorized officials retain all statutory and final approval decisions.</span>
          </div>
          {selectedAppId && (
            <div className="font-mono bg-white px-2.5 py-0.5 rounded border border-amber-300 text-amber-950">
              Active Case: {selectedAppId}
            </div>
          )}
        </header>

        <main className="flex-1 p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
