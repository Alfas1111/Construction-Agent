'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Star, Trash2, Truck } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';

interface SupplierRow {
  id: string;
  owner_id: string | null;
  name: string;
  city: string;
  categories: string;
  phone: string;
  email: string;
  rating: number;
  reliability_score: number;
  verified: number;
}

export default function SuppliersPage() {
  const { authenticated, addToast } = useBuildWise();
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [cityFilter, setCityFilter] = useState('ALL');
  const [form, setForm] = useState({
    name: '',
    city: 'Kochi',
    categories: 'Cement, TMT Steel',
    phone: '',
    email: '',
    rating: 4.6,
  });

  async function loadSuppliers() {
    const res = await fetch('/api/suppliers', { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      setSuppliers(d.suppliers || []);
    }
  }

  useEffect(() => {
    loadSuppliers();
  }, [authenticated]);

  async function addSupplier(e: React.FormEvent) {
    e.preventDefault();
    if (!authenticated) {
      addToast({ title: 'Sign in required', message: 'Sign in to add suppliers.', variant: 'error' });
      return;
    }
    const res = await fetch('/api/suppliers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (!res.ok) {
      addToast({ title: 'Error', message: d.error, variant: 'error' });
      return;
    }
    addToast({ title: 'Supplier Added', variant: 'success' });
    setForm({ ...form, name: '', phone: '', email: '' });
    loadSuppliers();
  }

  async function deleteSupplier(id: string) {
    const res = await fetch(`/api/suppliers?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      addToast({ title: 'Supplier Removed', variant: 'info' });
      loadSuppliers();
    }
  }

  const cities = ['ALL', ...Array.from(new Set(suppliers.map((s) => s.city)))];
  const filtered = cityFilter === 'ALL' ? suppliers : suppliers.filter((s) => s.city === cityFilter);

  return (
    <AppShell
      title="Supplier Management"
      subtitle="Compare vetted regional suppliers, material coverage, and delivery reliability"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="bw-input w-48 text-xs"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c === 'ALL' ? 'All Cities' : c}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={addSupplier} className="bw-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#E32636]" /> Register Material Supplier
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Supplier Name"
              className="bw-input text-xs"
            />
            <input
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="City"
              className="bw-input text-xs"
            />
            <input
              required
              value={form.categories}
              onChange={(e) => setForm({ ...form, categories: e.target.value })}
              placeholder="Materials Supplied"
              className="bw-input text-xs"
            />
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="Phone"
              className="bw-input text-xs"
            />
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Email"
              className="bw-input text-xs"
            />
            <button type="submit" className="bw-btn-primary py-2 text-xs">
              Add Supplier
            </button>
          </div>
        </form>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => (
            <div key={s.id} className="bw-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-[#E32636]" />
                    {s.name}
                  </h3>
                  <p className="text-xs text-[#A5A5A5]">{s.city}</p>
                </div>
                {s.verified === 1 ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                    <CheckCircle2 className="w-3 h-3" /> Verified
                  </span>
                ) : (
                  <button
                    onClick={() => deleteSupplier(s.id)}
                    className="text-[#A5A5A5] hover:text-[#E32636]"
                    aria-label="Delete supplier"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <p className="text-xs text-[#D4D4D8]">{s.categories}</p>

              <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-[#303238]">
                <div className="flex items-center gap-1 text-amber-300">
                  <Star className="w-3.5 h-3.5 fill-amber-300" />
                  <span>{s.rating} / 5.0</span>
                </div>
                <div className="text-right text-[#A5A5A5]">
                  Reliability: <strong className="text-white">{s.reliability_score}%</strong>
                </div>
              </div>

              {(s.phone || s.email) && (
                <div className="text-[11px] text-[#A5A5A5]">
                  {s.phone} {s.email ? `• ${s.email}` : ''}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
