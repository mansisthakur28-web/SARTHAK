import React, { useState } from 'react';
import { apiFetch, setToken } from '../api/client';
import { User } from '../types';
import { Shield } from 'lucide-react';

interface LoginPageProps {
  onLogin: (user: User) => void;
}

const DEMO_ACCOUNTS = [
  { label: 'Applicant / Operator', username: 'applicant', pass: 'applicant123' },
  { label: 'Scrutiny Officer / Reviewer', username: 'reviewer', pass: 'reviewer123' },
  { label: 'Rule Administrator', username: 'ruleadmin', pass: 'ruleadmin123' },
  { label: 'System Administrator', username: 'sysadmin', pass: 'sysadmin123' },
];

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('reviewer');
  const [password, setPassword] = useState('reviewer123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ access_token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setToken(res.access_token);
      onLogin(res.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafaf9] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-zinc-200 p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-lg bg-indigo-600 text-white">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">SARTHAK</h1>
            <p className="text-xs text-slate-500">From evidence to explainable findings.</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Quick Demo Role Selection
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.username}
                type="button"
                onClick={() => {
                  setUsername(acc.username);
                  setPassword(acc.pass);
                }}
                className="text-left p-2 rounded border border-slate-200 hover:border-sky-400 hover:bg-sky-50 transition text-xs"
              >
                <div className="font-semibold text-slate-800">{acc.label}</div>
                <div className="text-slate-500 font-mono text-[10px]">{acc.username}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
