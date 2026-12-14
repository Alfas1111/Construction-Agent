'use client';

import React, { useEffect, useState } from 'react';
import { KeyRound, Save, User } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';

export default function ProfilePage() {
  const { authenticated, user, refreshSession, addToast } = useBuildWise();
  const [form, setForm] = useState({
    fullName: '',
    company: '',
    phone: '',
    location: '',
    licenseNumber: '',
    bio: '',
  });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    if (user) {
      setForm({
        fullName: user.fullName || '',
        company: user.company || '',
        phone: user.phone || '',
        location: user.location || '',
        licenseNumber: user.licenseNumber || '',
        bio: user.bio || '',
      });
    }
  }, [user]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      await refreshSession();
      addToast({ title: 'Profile Updated', variant: 'success' });
    } else {
      addToast({ title: 'Update Failed', variant: 'error' });
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pw),
    });
    const d = await res.json();
    if (!res.ok) {
      addToast({ title: 'Password Error', message: d.error, variant: 'error' });
      return;
    }
    setPw({ currentPassword: '', newPassword: '' });
    addToast({ title: 'Password Updated', variant: 'success' });
  }

  return (
    <AppShell title="Engineer Profile" subtitle="Manage credentials, engineering license ID, and account security">
      {!authenticated || !user ? (
        <div className="bw-card p-6 text-xs text-[#A5A5A5]">Sign in to edit your profile details.</div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 max-w-5xl">
          <form onSubmit={saveProfile} className="lg:col-span-7 bw-card p-6 space-y-4">
            <div className="flex items-center gap-3 border-b border-[#303238] pb-3">
              <div className="w-11 h-11 rounded-full bg-[#E32636]/20 border border-[#E32636] flex items-center justify-center font-bold text-white">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">{user.email}</h2>
                <p className="text-xs text-[#A5A5A5] capitalize">Role: {user.role.replace('_', ' ')}</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Full Name</label>
                <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="bw-input text-xs" />
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Company / Firm</label>
                <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="bw-input text-xs" />
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Phone</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="bw-input text-xs" />
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Location</label>
                <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="bw-input text-xs" />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1">Engineering / Contractor License ID</label>
              <input value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} className="bw-input text-xs" />
            </div>

            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1">Professional Bio</label>
              <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="bw-input text-xs" />
            </div>

            <button type="submit" className="bw-btn-primary px-5 py-2.5 text-xs flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" /> Save Profile Changes
            </button>
          </form>

          <form onSubmit={changePassword} className="lg:col-span-5 bw-card p-6 space-y-4 h-fit">
            <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-[#303238] pb-2.5">
              <KeyRound className="w-4 h-4 text-[#E32636]" /> Change Password
            </h2>
            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1">Current Password</label>
              <input
                required
                type="password"
                value={pw.currentPassword}
                onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                className="bw-input text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1">New Password (min 8 chars)</label>
              <input
                required
                type="password"
                minLength={8}
                value={pw.newPassword}
                onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                className="bw-input text-xs"
              />
            </div>
            <button type="submit" className="bw-btn-secondary w-full py-2 text-xs">
              Update Password
            </button>
          </form>
        </div>
      )}
    </AppShell>
  );
}
