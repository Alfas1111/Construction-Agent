'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Bell,
  Bot,
  Boxes,
  Building2,
  Calculator,
  Camera,
  ChevronLeft,
  ChevronRight,
  Coins,
  FileBarChart2,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Palette,
  Plus,
  Search,
  Settings,
  Truck,
  User,
  X,
} from 'lucide-react';
import { BuildWiseLogo } from '@/components/brand/BuildWiseLogo';
import { THEME_OPTIONS, ThemeId, useBuildWise } from '@/components/providers/BuildWiseProvider';

export const NAV_ITEMS = [
  { href: '/dashboard', label: 'Command Dashboard', icon: LayoutDashboard, group: 'Core' },
  { href: '/assistant', label: 'AI Assistant', icon: Bot, group: 'Core' },
  { href: '/concrete-mix', label: 'Concrete Mix Designer', icon: Boxes, group: 'Engineering' },
  { href: '/calculators', label: 'Quantity Calculators', icon: Calculator, group: 'Engineering' },
  { href: '/cost-estimator', label: 'Cost Estimator', icon: Coins, group: 'Intelligence' },
  { href: '/material-prices', label: 'Material Prices', icon: Activity, group: 'Intelligence' },
  { href: '/site-inspection', label: 'AI Site Inspector', icon: Camera, group: 'Intelligence' },
  { href: '/projects', label: 'Project Management', icon: FolderKanban, group: 'Operations' },
  { href: '/suppliers', label: 'Suppliers', icon: Truck, group: 'Operations' },
  { href: '/reports', label: 'Reports & PDF', icon: FileBarChart2, group: 'Operations' },
  { href: '/notifications', label: 'Notifications', icon: Bell, group: 'Account' },
  { href: '/profile', label: 'Profile', icon: User, group: 'Account' },
  { href: '/settings', label: 'Settings', icon: Settings, group: 'Account' },
];

interface AppShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  backgroundClass?: string;
}

export function AppShell({ title, subtitle, children, backgroundClass }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authenticated, theme, setTheme, signOut, refreshSession, addToast } = useBuildWise();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    if (!authenticated) {
      setUnreadCount(0);
      return;
    }
    fetch('/api/notifications')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.notifications) {
          setUnreadCount(d.notifications.filter((n: { is_read: number }) => n.is_read === 0).length);
        }
      })
      .catch(() => {});
  }, [authenticated, pathname]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return NAV_ITEMS.slice(0, 6);
    return NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q));
  }, [searchQuery]);

  async function handleDemoLogin() {
    setDemoLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'demo@buildwise.ai', password: 'BuildWise@2026' }),
      });
      if (res.ok) {
        await refreshSession();
        addToast({ title: 'Demo Engineer Session Active', message: 'Signed in as Arjun Menon, PE', variant: 'success' });
      }
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className={`min-h-screen flex ${backgroundClass || 'bw-ambient-graphite bw-grid-pattern'}`}>
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen flex flex-col border-r border-[var(--bw-border)] bg-[#0C0D10]/95 backdrop-blur-xl transition-all duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        style={{ width: collapsed ? '76px' : 'var(--bw-sidebar-width)' }}
        aria-label="Primary Sidebar Navigation"
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--bw-border)] shrink-0">
          <Link href="/" className="overflow-hidden">
            <BuildWiseLogo size={32} showWordmark={!collapsed} />
          </Link>
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="hidden lg:inline-flex p-1.5 rounded-md text-[#A5A5A5] hover:text-white hover:bg-white/5"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-[#A5A5A5] hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2 text-xs font-medium text-[#A5A5A5] hover:text-white rounded-md hover:bg-white/5 mb-2"
          >
            <Home className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Landing Home</span>}
          </Link>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--bw-accent)] text-white shadow-sm'
                    : 'text-[#A5A5A5] hover:text-white hover:bg-white/5'
                }`}
                style={{ borderRadius: 'var(--bw-radius-sm)' }}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.href === '/notifications' && unreadCount > 0 && (
                  <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-white/15 text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--bw-border)] shrink-0">
          {authenticated && user ? (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[var(--bw-accent-soft)] border border-[var(--bw-accent)] flex items-center justify-center text-xs font-bold text-white shrink-0">
                {user.fullName.slice(0, 2).toUpperCase()}
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-white truncate">{user.fullName}</p>
                  <p className="text-[11px] text-[#A5A5A5] capitalize truncate">{user.role.replace('_', ' ')}</p>
                </div>
              )}
              {!collapsed && (
                <button
                  onClick={signOut}
                  className="p-1.5 text-[#A5A5A5] hover:text-[#E32636]"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : (
            <Link
              href="/auth"
              className="bw-btn-primary w-full py-2 px-3 text-xs flex items-center justify-center gap-2"
            >
              <LogIn className="w-3.5 h-3.5" />
              {!collapsed && <span>Sign In / Register</span>}
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-[var(--bw-border)] bg-[#08090B]/85 backdrop-blur-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-md border border-[var(--bw-border)] text-white hover:border-[var(--bw-accent)]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-white truncate">{title}</h1>
              {subtitle && <p className="text-xs text-[#A5A5A5] truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Global Search */}
            <div className="relative">
              <button
                onClick={() => setSearchOpen((v) => !v)}
                className="flex items-center gap-2 px-3 py-1.5 text-xs text-[#A5A5A5] hover:text-white border border-[var(--bw-border)] bg-[#14161B]/80"
                style={{ borderRadius: 'var(--bw-radius-sm)' }}
                aria-label="Global search"
              >
                <Search className="w-3.5 h-3.5 text-[#E32636]" />
                <span className="hidden md:inline">Search modules...</span>
              </button>

              {searchOpen && (
                <div className="absolute right-0 mt-2 w-72 bw-card p-2.5 z-50">
                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Jump to calculator, page, tool..."
                    className="bw-input text-xs mb-2"
                  />
                  <div className="max-h-60 overflow-y-auto space-y-1">
                    {searchResults.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.href}
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery('');
                            router.push(item.href);
                          }}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 text-left text-xs text-[#D4D4D8] hover:bg-white/5 hover:text-white rounded-md"
                        >
                          <Icon className="w-3.5 h-3.5 text-[#E32636]" />
                          <span className="flex-1">{item.label}</span>
                          <span className="text-[10px] text-[#A5A5A5]">{item.group}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Action Menu */}
            <div className="relative">
              <button
                onClick={() => setQuickOpen((v) => !v)}
                className="bw-btn-primary px-2.5 sm:px-3 py-1.5 text-xs flex items-center gap-1.5"
                aria-label="Quick actions"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quick Action</span>
              </button>
              {quickOpen && (
                <div className="absolute right-0 mt-2 w-56 bw-card p-1.5 z-50 space-y-0.5">
                  <Link
                    href="/concrete-mix"
                    onClick={() => setQuickOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-white hover:bg-white/5 rounded"
                  >
                    <Boxes className="w-3.5 h-3.5 text-[#E32636]" /> New Concrete Mix
                  </Link>
                  <Link
                    href="/cost-estimator"
                    onClick={() => setQuickOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-white hover:bg-white/5 rounded"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#E32636]" /> Estimate Project Cost
                  </Link>
                  <Link
                    href="/site-inspection"
                    onClick={() => setQuickOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-white hover:bg-white/5 rounded"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#E32636]" /> Upload Site Inspection
                  </Link>
                  <Link
                    href="/projects"
                    onClick={() => setQuickOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-white hover:bg-white/5 rounded"
                  >
                    <Building2 className="w-3.5 h-3.5 text-[#E32636]" /> Manage Projects
                  </Link>
                </div>
              )}
            </div>

            {/* Theme Switcher */}
            <div className="relative">
              <button
                onClick={() => setThemeMenuOpen((v) => !v)}
                className="p-2 border border-[var(--bw-border)] text-[#A5A5A5] hover:text-white hover:border-[var(--bw-accent)]"
                style={{ borderRadius: 'var(--bw-radius-sm)' }}
                title="Switch UI Theme"
                aria-label="Switch UI theme"
              >
                <Palette className="w-4 h-4" />
              </button>
              {themeMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bw-card p-2 z-50 space-y-1">
                  <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#A5A5A5]">
                    Visual Theme System
                  </p>
                  {THEME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        setTheme(opt.id as ThemeId);
                        setThemeMenuOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 text-xs rounded transition-colors flex items-center justify-between ${
                        theme === opt.id
                          ? 'bg-[var(--bw-accent)] text-white font-semibold'
                          : 'text-[#D4D4D8] hover:bg-white/5'
                      }`}
                    >
                      <span>{opt.name}</span>
                      <span className="text-[10px] opacity-80">{opt.badge}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications Link */}
            <Link
              href="/notifications"
              className="relative p-2 border border-[var(--bw-border)] text-[#A5A5A5] hover:text-white hover:border-[var(--bw-accent)]"
              style={{ borderRadius: 'var(--bw-radius-sm)' }}
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E32636] text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        {/* Optional Guest Banner for protected persistence */}
        {!authenticated && (
          <div className="px-4 sm:px-6 py-2.5 bg-[#191A1E]/90 border-b border-[var(--bw-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-[#D4D4D8]">
              <span className="text-[#E32636] font-semibold">Guest Preview:</span> Sign in to save projects, calculations, supplier quotes, and site inspections to your private workspace.
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={handleDemoLogin}
                disabled={demoLoading}
                className="bw-btn-primary px-3 py-1 text-xs"
              >
                {demoLoading ? 'Signing in...' : 'One-Click Demo Engineer Login'}
              </button>
              <Link href="/auth" className="bw-btn-secondary px-3 py-1 text-xs">
                Sign In / Register
              </Link>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
