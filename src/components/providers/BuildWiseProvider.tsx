'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type ThemeId =
  | 'architectural-premium'
  | 'industrial-command'
  | 'neo-brutalist'
  | 'minimal-enterprise';

export const THEME_OPTIONS: Array<{
  id: ThemeId;
  name: string;
  badge: string;
  description: string;
}> = [
  {
    id: 'architectural-premium',
    name: 'Architectural Premium',
    badge: 'Default',
    description: 'Editorial typography, realistic architectural layers, and command-center clarity.',
  },
  {
    id: 'industrial-command',
    name: 'Industrial Command Center',
    badge: 'Theme 1',
    description: 'Compact telemetry sidebar, dense engineering grids, and high-contrast red accents.',
  },
  {
    id: 'neo-brutalist',
    name: 'Neo-Brutalist Technology',
    badge: 'Theme 3',
    description: 'Sharp geometric cards, bold 2px frames, and hard crimson offset blocks.',
  },
  {
    id: 'minimal-enterprise',
    name: 'Minimal Enterprise',
    badge: 'Theme 4',
    description: 'Refined muted charcoal surfaces, restrained crimson highlights, calm enterprise hierarchy.',
  },
];

export interface UserSessionInfo {
  id: string;
  email: string;
  role: string;
  fullName: string;
  company?: string;
  phone?: string;
  location?: string;
  licenseNumber?: string;
  bio?: string;
  preferredTheme?: ThemeId;
  preferredUnitSystem?: 'metric' | 'imperial';
  preferredCurrency?: 'INR' | 'USD';
  dashboardWidgets?: string[];
}

export interface AiStatusInfo {
  llmConfigured: boolean;
  visionConfigured: boolean;
  provider: string;
  model: string;
  visionModel: string;
}

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  variant: 'success' | 'error' | 'info';
}

interface BuildWiseContextValue {
  user: UserSessionInfo | null;
  authenticated: boolean;
  loadingAuth: boolean;
  aiStatus: AiStatusInfo;
  theme: ThemeId;
  setTheme: (next: ThemeId) => void;
  unitSystem: 'metric' | 'imperial';
  setUnitSystem: (u: 'metric' | 'imperial') => void;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const BuildWiseContext = createContext<BuildWiseContextValue | null>(null);

export function BuildWiseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSessionInfo | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [aiStatus, setAiStatus] = useState<AiStatusInfo>({
    llmConfigured: false,
    visionConfigured: false,
    provider: 'openai',
    model: 'gpt-4o-mini',
    visionModel: 'gpt-4o-mini',
  });
  const [theme, setThemeState] = useState<ThemeId>('architectural-premium');
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const applyThemeDom = useCallback((t: ThemeId) => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', t);
    }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('buildwise_theme', t);
    }
  }, []);

  const addToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setAuthenticated(Boolean(data.authenticated));
        setUser(data.user || null);
        if (data.aiStatus) setAiStatus(data.aiStatus);
        if (data.user?.preferredTheme) {
          setThemeState(data.user.preferredTheme as ThemeId);
          applyThemeDom(data.user.preferredTheme as ThemeId);
        }
        if (data.user?.preferredUnitSystem) {
          setUnitSystem(data.user.preferredUnitSystem);
        }
      }
    } catch {
      // ignore initial network error
    } finally {
      setLoadingAuth(false);
    }
  }, [applyThemeDom]);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? (window.localStorage.getItem('buildwise_theme') as ThemeId | null) : null;
    if (saved && THEME_OPTIONS.some((t) => t.id === saved)) {
      setThemeState(saved);
      applyThemeDom(saved);
    }
    refreshSession();
  }, [applyThemeDom, refreshSession]);

  const setTheme = useCallback(
    (next: ThemeId) => {
      setThemeState(next);
      applyThemeDom(next);
      if (authenticated) {
        fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ preferredTheme: next }),
        }).catch(() => {});
      }
    },
    [applyThemeDom, authenticated]
  );

  const signOut = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthenticated(false);
    setUser(null);
    addToast({ title: 'Signed out', message: 'Your session has been closed.', variant: 'info' });
  }, [addToast]);

  return (
    <BuildWiseContext.Provider
      value={{
        user,
        authenticated,
        loadingAuth,
        aiStatus,
        theme,
        setTheme,
        unitSystem,
        setUnitSystem,
        refreshSession,
        signOut,
        toasts,
        addToast,
        dismissToast,
      }}
    >
      {children}
      {/* Global Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto bw-card p-3.5 flex items-start justify-between gap-3 border-l-4"
            style={{
              borderLeftColor:
                t.variant === 'error' ? '#E32636' : t.variant === 'success' ? '#10B981' : '#3B82F6',
            }}
          >
            <div>
              <p className="text-sm font-semibold text-white">{t.title}</p>
              {t.message && <p className="text-xs text-[#A5A5A5] mt-0.5">{t.message}</p>}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-xs text-[#A5A5A5] hover:text-white px-1"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </BuildWiseContext.Provider>
  );
}

export function useBuildWise() {
  const ctx = useContext(BuildWiseContext);
  if (!ctx) {
    throw new Error('useBuildWise must be used within BuildWiseProvider');
  }
  return ctx;
}
