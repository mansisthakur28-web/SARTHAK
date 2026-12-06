import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { apiFetch, clearToken, getToken } from './api/client';
import { User } from './types';
import { Layout, ScreenId } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ApplicationWorkspace } from './pages/ApplicationWorkspace';
import { EvidenceViewerPage } from './pages/EvidenceViewerPage';
import { ScopeMatrixPage } from './pages/ScopeMatrixPage';
import { FindingsPanelPage } from './pages/FindingsPanelPage';
import { BaselineDeltaPage } from './pages/BaselineDeltaPage';
import { CorrectionReviewPage } from './pages/CorrectionReviewPage';
import { RuleManagementPage } from './pages/RuleManagementPage';
import { ReportExportPage } from './pages/ReportExportPage';
import { AdminPage } from './pages/AdminPage';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [activeScreen, setActiveScreen] = useState<ScreenId>('dashboard');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    apiFetch<User>('/auth/me')
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setCheckingAuth(false));
  }, []);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#fafaf9] flex items-center justify-center font-mono text-xs text-zinc-500">
        INITIALIZING SARTHAK...
      </div>
    );
  }

  if (!user) {
    if (!showLogin) {
      return <LandingPage onEnterApp={() => setShowLogin(true)} />;
    }
    return <LoginPage onLogin={(u) => setUser(u)} />;
  }

  const handleLogout = () => {
    clearToken();
    setUser(null);
    setShowLogin(false);
    setSelectedAppId(null);
    setActiveScreen('dashboard');
  };

  return (
    <Layout
      user={user}
      activeScreen={activeScreen}
      onSelectScreen={setActiveScreen}
      selectedAppId={selectedAppId}
      onLogout={handleLogout}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={activeScreen + (selectedAppId || '')}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          {activeScreen === 'dashboard' && (
            <DashboardPage
              onSelectApp={(id) => {
                setSelectedAppId(id);
                setActiveScreen('workspace');
              }}
              onGoToWorkspace={() => {
                setSelectedAppId(null);
                setActiveScreen('workspace');
              }}
            />
          )}
          {activeScreen === 'workspace' && (
            <ApplicationWorkspace
              selectedAppId={selectedAppId}
              onSelectApp={setSelectedAppId}
              onEvaluated={() => setActiveScreen('findings')}
            />
          )}
          {activeScreen === 'evidence' && selectedAppId && <EvidenceViewerPage appId={selectedAppId} />}
          {activeScreen === 'scope' && selectedAppId && <ScopeMatrixPage appId={selectedAppId} />}
          {activeScreen === 'findings' && selectedAppId && <FindingsPanelPage appId={selectedAppId} user={user} />}
          {activeScreen === 'baseline' && selectedAppId && <BaselineDeltaPage appId={selectedAppId} />}
          {activeScreen === 'correction' && selectedAppId && <CorrectionReviewPage appId={selectedAppId} user={user} />}
          {activeScreen === 'rules' && <RuleManagementPage />}
          {activeScreen === 'export' && selectedAppId && <ReportExportPage appId={selectedAppId} />}
          {activeScreen === 'admin' && <AdminPage />}
        </motion.div>
      </AnimatePresence>
    </Layout>
  );
}

export default App;
