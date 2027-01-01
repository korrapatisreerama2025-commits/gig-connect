import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  Briefcase,
  CalendarCheck,
  CheckCheck,
  ChevronRight,
  FileSpreadsheet,
  Globe,
  Handshake,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest } from '../services/api';
import { ThemeToggle } from '../components/ThemeToggle';
import { CommandItem, CommandPalette } from '../components/CommandPalette';
import { NotificationItem } from '../types';
import { Lang } from '../utils/i18n';

interface NavEntry {
  to: string;
  labelKey: string;
  icon: React.ReactNode;
  end?: boolean;
}

const ROLE_NAV: Record<string, NavEntry[]> = {
  customer: [
    { to: '/customer', labelKey: 'nav_overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: '/customer/services', labelKey: 'nav_find_services', icon: <Search className="h-4 w-4" /> },
    { to: '/customer/request', labelKey: 'nav_new_request', icon: <Sparkles className="h-4 w-4" /> },
    { to: '/customer/bookings', labelKey: 'nav_my_bookings', icon: <CalendarCheck className="h-4 w-4" /> },
    { to: '/customer/profile', labelKey: 'nav_profile_favs', icon: <UserCheck className="h-4 w-4" /> },
  ],
  worker: [
    { to: '/worker', labelKey: 'nav_overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: '/worker/offers', labelKey: 'nav_job_offers', icon: <Briefcase className="h-4 w-4" /> },
    { to: '/worker/jobs', labelKey: 'nav_my_jobs', icon: <CalendarCheck className="h-4 w-4" /> },
    { to: '/worker/assessments', labelKey: 'nav_assessments', icon: <Award className="h-4 w-4" /> },
    { to: '/worker/learning', labelKey: 'nav_learning', icon: <BookOpen className="h-4 w-4" /> },
    { to: '/worker/welfare', labelKey: 'nav_equity_welfare', icon: <Scale className="h-4 w-4" /> },
    { to: '/worker/profile', labelKey: 'nav_skills_avail', icon: <Wrench className="h-4 w-4" /> },
  ],
  admin: [
    { to: '/admin', labelKey: 'nav_overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: '/admin/verifications', labelKey: 'nav_verifications', icon: <Users className="h-4 w-4" /> },
    { to: '/admin/bookings', labelKey: 'nav_admin_bookings', icon: <CalendarCheck className="h-4 w-4" /> },
    { to: '/admin/equity', labelKey: 'nav_equity_audit', icon: <Scale className="h-4 w-4" /> },
    { to: '/admin/welfare', labelKey: 'nav_welfare_warn', icon: <ShieldAlert className="h-4 w-4" /> },
    { to: '/admin/disputes', labelKey: 'nav_disputes', icon: <ShieldCheck className="h-4 w-4" /> },
    { to: '/admin/demand', labelKey: 'nav_demand', icon: <MapPin className="h-4 w-4" /> },
    { to: '/admin/learning', labelKey: 'nav_admin_learning', icon: <BookOpen className="h-4 w-4" /> },
    { to: '/admin/audit-logs', labelKey: 'nav_audit_logs', icon: <FileSpreadsheet className="h-4 w-4" /> },
  ],
};

export const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [dismissedBannerId, setDismissedBannerId] = useState<string | null>(null);
  const [desktopNotifs, setDesktopNotifs] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gig_connect_desktop_notifs') === '1';
    } catch {
      return false;
    }
  });
  const lastUnreadRef = useRef<number>(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const commandItems = useMemo<CommandItem[]>(() => {
    if (!user) return [];
    const roleNav = (ROLE_NAV[user.role] || []).map((n) => ({
      id: n.to,
      label: t(n.labelKey),
      group: user.role === 'admin' ? t('portal_admin') : user.role === 'worker' ? t('portal_worker') : t('portal_customer'),
      to: n.to,
      icon: n.icon,
    }));
    const quick: CommandItem[] = [
      { id: 'pub-home', label: t('home'), hint: '/', group: 'Public', to: '/', icon: <Handshake className="h-4 w-4" /> },
      { id: 'pub-services', label: t('nav_services'), hint: '/services', group: 'Public', to: '/services', icon: <Wrench className="h-4 w-4" /> },
    ];
    return [...roleNav, ...quick];
  }, [user, t]);

  const { data: notifData } = useQuery<{ unread_count: number; items: NotificationItem[] }>({
    queryKey: ['notifications'],
    queryFn: () => apiRequest('/notifications'),
    refetchInterval: 20000,
    enabled: !!user,
  });

  useEffect(() => {
    const unread = notifData?.unread_count || 0;
    if (
      desktopNotifs &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted' &&
      unread > lastUnreadRef.current &&
      lastUnreadRef.current > 0
    ) {
      const latest = notifData?.items?.find((n) => !n.is_read);
      if (latest) {
        new Notification(latest.title, { body: latest.message, icon: '/icon.svg' });
      }
    }
    lastUnreadRef.current = unread;
  }, [notifData, desktopNotifs]);

  const toggleDesktopNotifs = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (desktopNotifs) {
      setDesktopNotifs(false);
      localStorage.setItem('gig_connect_desktop_notifs', '0');
      return;
    }
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm === 'granted') {
      setDesktopNotifs(true);
      localStorage.setItem('gig_connect_desktop_notifs', '1');
      new Notification('GIG CONNECT', { body: 'Desktop alerts enabled for offers and booking updates.', icon: '/icon.svg' });
    }
  };

  if (!user) return null;
  const navItems = ROLE_NAV[user.role] || [];
  const roleLabel =
    user.role === 'admin' ? t('portal_admin') : user.role === 'worker' ? t('portal_worker') : t('portal_customer');

  const currentNav = navItems.find((n) =>
    n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)
  );

  const handleMarkAllRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'POST' });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#0f3f22] text-emerald-50">
      <div className="flex h-16 items-center gap-2.5 border-b border-emerald-900/80 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/25">
          <Handshake className="h-5 w-5" />
        </div>
        <div>
          <Link to="/" className="font-display text-sm font-semibold tracking-tight text-white">
            GIG CONNECT
          </Link>
          <p className="text-[10px] font-medium uppercase tracking-wider text-emerald-300/80">{roleLabel}</p>
        </div>
      </div>

      <div className="px-4 pt-5 pb-2 text-[10px] font-semibold uppercase tracking-widest text-emerald-300/60">
        {t('workspace')}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-white text-[#14532D] shadow-sm'
                  : 'text-emerald-100/85 hover:bg-emerald-800/50 hover:text-white'
              }`
            }
          >
            {item.icon}
            <span className="truncate">{t(item.labelKey)}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-emerald-900/80 bg-[#0b311a] p-4">
        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600/30 text-xs font-bold text-emerald-100 ring-1 ring-emerald-400/30">
            {user.full_name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user.full_name}</p>
            <p className="truncate text-[11px] text-emerald-200/70">{user.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-700/70 py-2 text-xs font-medium text-emerald-100 transition-colors hover:bg-emerald-800/70 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          {t('sign_out')}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF8F4]">
      <aside className="hidden w-64 shrink-0 lg:block">{SidebarContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-slate-900/50 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E7E5E4] bg-[#FAF8F4]/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Open navigation"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Activity className="h-4 w-4 text-[#16A34A]" />
              <span className="hidden sm:inline">{roleLabel}</span>
              {currentNav && (
                <>
                  <ChevronRight className="hidden h-3.5 w-3.5 text-slate-400 sm:inline" />
                  <span className="font-semibold text-[#0F172A]">{t(currentNav.labelKey)}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:border-[#14532D]/40 hover:text-[#14532D] sm:inline-flex"
              title="Open Quick Jump (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span>{t('quick_jump')}</span>
              <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500">
                Ctrl+K
              </kbd>
            </button>
            <ThemeToggle />
            <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 sm:inline-flex">
              {t('demo_data')}
            </span>

            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <Globe className="h-3.5 w-3.5 text-slate-500" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Lang)}
                className="cursor-pointer bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="en">EN</option>
                <option value="te">తెలుగు</option>
                <option value="hi">हिन्दी</option>
                <option value="ta">தமிழ்</option>
                <option value="kn">ಕನ್ನಡ</option>
                <option value="ml">മലയാളം</option>
              </select>
            </div>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#0F172A]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {(notifData?.unread_count || 0) > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F59E0B] px-1 text-[10px] font-bold text-white shadow-sm">
                    {notifData?.unread_count}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <span className="text-sm font-semibold text-[#0F172A]">{t('notifications')}</span>
                    <div className="flex items-center gap-2.5">
                      {typeof window !== 'undefined' && 'Notification' in window && (
                        <button
                          type="button"
                          onClick={toggleDesktopNotifs}
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                            desktopNotifs
                              ? 'border-emerald-300 bg-emerald-50 text-[#14532D]'
                              : 'border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-800'
                          }`}
                          title="Toggle native browser desktop notifications"
                        >
                          {desktopNotifs ? 'Alerts ON' : 'Alerts OFF'}
                        </button>
                      )}
                      <button
                        onClick={handleMarkAllRead}
                        className="flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        {t('mark_all_read')}
                      </button>
                    </div>
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {(notifData?.items || []).length === 0 ? (
                      <p className="p-6 text-center text-xs text-slate-500">{t('all_caught_up')}</p>
                    ) : (
                      (notifData?.items || []).slice(0, 10).map((n) => (
                        <button
                          key={n.id}
                          onClick={async () => {
                            await apiRequest(`/notifications/${n.id}/read`, { method: 'POST' });
                            queryClient.invalidateQueries({ queryKey: ['notifications'] });
                            setNotifOpen(false);
                            if (n.link) navigate(n.link);
                          }}
                          className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                            n.is_read ? '' : 'bg-emerald-50/40'
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              n.is_read ? 'bg-transparent' : 'bg-[#16A34A]'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0F172A]">{n.title}</p>
                            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{n.message}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {(() => {
            const latestAnn = (notifData?.items || []).find(
              (n) => n.notification_type === 'announcement' && n.id !== dismissedBannerId
            );
            if (!latestAnn) return null;
            return (
              <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-[#FEF3C7]/75 px-4 py-3 text-sm text-[#78350F]">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">{t('announcement_label')}</p>
                  <p className="mt-0.5 font-semibold text-[#1C1917]">{latestAnn.title}</p>
                  <p className="text-xs text-[#57534E]">{latestAnn.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedBannerId(latestAnn.id)}
                  className="rounded-lg p-1 text-[#92400E] hover:bg-amber-200/50"
                  aria-label="Dismiss announcement"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            );
          })()}
          <Outlet />
        </main>
      </div>
      <CommandPalette items={commandItems} open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
