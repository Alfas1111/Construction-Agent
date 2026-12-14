'use client';

import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';

interface NotificationRow {
  id: string;
  category: string;
  title: string;
  message: string;
  severity: string;
  is_read: number;
  created_at: string;
}

export default function NotificationsPage() {
  const { authenticated, addToast } = useBuildWise();
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');

  async function load() {
    if (!authenticated) return;
    const res = await fetch('/api/notifications');
    if (res.ok) {
      const d = await res.json();
      setItems(d.notifications || []);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated]);

  async function markRead(id?: string) {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(id ? { id } : { markAllRead: true }),
    });
    if (!id) addToast({ title: 'All notifications marked read', variant: 'success' });
    load();
  }

  const visible = filter === 'UNREAD' ? items.filter((i) => i.is_read === 0) : items;

  return (
    <AppShell title="Notifications Center" subtitle="Material price alerts, milestone deadlines, and system advisories">
      <div className="space-y-5 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('ALL')}
              className={`px-3 py-1.5 text-xs rounded border ${
                filter === 'ALL' ? 'bg-[#E32636] border-[#E32636] text-white' : 'bg-[#191A1E] border-[#303238] text-[#A5A5A5]'
              }`}
            >
              All ({items.length})
            </button>
            <button
              onClick={() => setFilter('UNREAD')}
              className={`px-3 py-1.5 text-xs rounded border ${
                filter === 'UNREAD' ? 'bg-[#E32636] border-[#E32636] text-white' : 'bg-[#191A1E] border-[#303238] text-[#A5A5A5]'
              }`}
            >
              Unread ({items.filter((i) => i.is_read === 0).length})
            </button>
          </div>
          {authenticated && (
            <button onClick={() => markRead()} className="bw-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5">
              <CheckCheck className="w-3.5 h-3.5 text-[#E32636]" /> Mark All Read
            </button>
          )}
        </div>

        {!authenticated ? (
          <div className="bw-card p-6 text-xs text-[#A5A5A5]">Sign in to view your workspace notifications.</div>
        ) : visible.length === 0 ? (
          <div className="bw-card p-8 text-center text-xs text-[#A5A5A5]">
            <Bell className="w-6 h-6 text-[#E32636] mx-auto mb-2" />
            No notifications matching this filter.
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((n) => (
              <div
                key={n.id}
                className={`bw-card p-4 flex items-start justify-between gap-4 ${
                  n.is_read === 0 ? 'border-l-4 border-l-[#E32636]' : 'opacity-75'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/5 text-[#A5A5A5]">
                      {n.category}
                    </span>
                    <span className="text-xs font-bold text-white">{n.title}</span>
                  </div>
                  <p className="text-xs text-[#D4D4D8]">{n.message}</p>
                  <p className="text-[10px] text-[#A5A5A5]">{n.created_at}</p>
                </div>
                {n.is_read === 0 && (
                  <button
                    onClick={() => markRead(n.id)}
                    className="text-[11px] text-[#E32636] hover:underline shrink-0"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
