'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import { BuildWiseLogo } from '@/components/brand/BuildWiseLogo';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';

export default function AuthPage() {
  const router = useRouter();
  const { refreshSession, addToast } = useBuildWise();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('engineer');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('Kochi, Kerala');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { email, password, fullName, role, company, location };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        return;
      }

      await refreshSession();
      addToast({
        title: mode === 'login' ? 'Welcome back' : 'Account created',
        message: 'Redirecting to your BuildWise AI Command Dashboard.',
        variant: 'success',
      });
      router.push('/dashboard');
    } catch {
      setError('Network error while authenticating.');
    } finally {
      setLoading(false);
    }
  }

  async function loginDemo() {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'demo@buildwise.ai', password: 'BuildWise@2026' }),
      });
      if (res.ok) {
        await refreshSession();
        addToast({ title: 'Demo Engineer Signed In', variant: 'success' });
        router.push('/dashboard');
      } else {
        setError('Demo account unavailable.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#08090B]">
      {/* Architectural Visual Left Column */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden border-r border-[#303238] flex-col justify-between p-10">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/skyline-architecture.jpg')" }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(160deg, rgba(8,9,11,0.92) 0%, rgba(16,17,20,0.75) 55%, rgba(148,24,36,0.35) 100%)',
          }}
          aria-hidden="true"
        />
        <div className="relative z-10">
          <Link href="/">
            <BuildWiseLogo size={38} subtitle="Engineering Smarter Construction" />
          </Link>
        </div>

        <div className="relative z-10 space-y-5 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E32636]/15 border border-[#E32636]/40 text-xs text-[#FF8C94]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Role-Based Construction Intelligence</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white leading-tight">
            Precision structural math, cost intelligence, and site control in one workspace.
          </h1>
          <p className="text-sm text-[#C7C9D1]">
            Access private project portfolios, supplier quotation histories, IS 10262 concrete mix logs, and AI inspection reports.
          </p>
        </div>
      </div>

      {/* Form Column */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10 bw-ambient-graphite bw-grid-pattern">
        <div className="w-full max-w-md bw-card p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="lg:hidden">
              <BuildWiseLogo size={30} />
            </Link>
            <div className="flex rounded-lg bg-[#101114] p-1 border border-[#303238] ml-auto">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'login' ? 'bg-[#E32636] text-white' : 'text-[#A5A5A5] hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'register' ? 'bg-[#E32636] text-white' : 'text-[#A5A5A5] hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-white">
              {mode === 'login' ? 'Sign in to BUILDWISE AI' : 'Register Engineering Account'}
            </h2>
            <p className="text-xs text-[#A5A5A5] mt-1">
              {mode === 'login'
                ? 'Authenticate to unlock your projects, calculations, and PDF reports.'
                : 'Built for civil engineers, contractors, architects, project managers, and homeowners.'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-md bg-[#E32636]/15 border border-[#E32636]/50 text-xs text-[#FFB3B9]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Full Name</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="bw-input"
                    placeholder="Er. Arjun Menon"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#A5A5A5] mb-1">Role</label>
                    <select value={role} onChange={(e) => setRole(e.target.value)} className="bw-input">
                      <option value="engineer">Civil / Structural Engineer</option>
                      <option value="contractor">Contractor</option>
                      <option value="project_manager">Project Manager</option>
                      <option value="architect">Architect</option>
                      <option value="homeowner">Homeowner</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#A5A5A5] mb-1">Primary City</label>
                    <input
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="bw-input"
                      placeholder="Kochi, Kerala"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1">Company / Practice (Optional)</label>
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="bw-input"
                    placeholder="BuildWise Structural Consultants"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1">Email Address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bw-input"
                placeholder="engineer@company.com"
              />
            </div>

            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1">Password</label>
              <input
                required
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bw-input"
                placeholder="Minimum 8 characters"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="bw-btn-primary w-full py-2.5 text-sm flex items-center justify-center gap-2"
            >
              {mode === 'login' ? <KeyRound className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>{loading ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Workspace'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-[#303238] space-y-2.5">
            <button
              type="button"
              onClick={loginDemo}
              disabled={loading}
              className="bw-btn-secondary w-full py-2.5 text-xs flex items-center justify-center gap-2"
            >
              <span>Sign In with Demo Engineer Account (demo@buildwise.ai)</span>
            </button>
            <p className="text-[11px] text-center text-[#A5A5A5]">
              Demo credentials: <code className="text-white">demo@buildwise.ai</code> /{' '}
              <code className="text-white">BuildWise@2026</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
