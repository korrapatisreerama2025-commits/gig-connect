import React, { useState } from 'react';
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
import { NotificationItem } from '../types';
import { Lang } from '../utils/i18n';

interface NavEntry {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

const ROLE_NAV: Record<string, NavEntry[]> = {
  customer: [
    { to: '/customer', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: '/customer/services', label: 'Find Services', icon: <Search className="h-4 w-4" /> },
    { to: '/customer/request', label: 'New Request & AI Quote', icon: <Sparkles className="h-4 w-4" /> },
    { to: '/customer/bookings', label: 'My Bookings', icon: <CalendarCheck className="h-4 w-4" /> },
    { to: '/customer/profile', label: 'Profile & Favorites', icon: <UserCheck className="h-4 w-4" /> },
  ],
  worker: [
    { to: '/worker', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: '/worker/offers', label: 'Job Offers', icon: <Briefcase className="h-4 w-4" /> },
    { to: '/worker/jobs', label: 'My Jobs & Proof', icon: <CalendarCheck className="h-4 w-4" /> },
    { to: '/worker/assessments', label: 'Skill Assessments', icon: <Award className="h-4 w-4" /> },
    { to: '/worker/learning', label: 'Skill-Gap & Learning', icon: <BookOpen className="h-4 w-4" /> },
    { to: '/worker/welfare', label: 'Equity & Welfare', icon: <Scale className="h-4 w-4" /> },
    { to: '/worker/profile', label: 'Skills & Availability', icon: <Wrench className="h-4 w-4" /> },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: '/admin/verifications', label: 'Verifications & Users', icon: <Users className="h-4 w-4" /> },
    { to: '/admin/bookings', label: 'Bookings & Categories', icon: <CalendarCheck className="h-4 w-4" /> },
    { to: '/admin/equity', label: 'Equity Audit', icon: <Scale className="h-4 w-4" /> },
    { to: '/admin/welfare', label: 'Welfare Early-Warning', icon: <ShieldAlert className="h-4 w-4" /> },
    { to: '/admin/disputes', label: 'Disputes & Evidence', icon: <ShieldCheck className="h-4 w-4" /> },
    { to: '/admin/demand', label: 'Locality Demand', icon: <MapPin className="h-4 w-4" /> },
    { to: '/admin/learning', label: 'Assessments & Learning', icon: <BookOpen className="h-4 w-4" /> },
    { to: '/admin/audit-logs', label: 'Audit Logs & Reports', icon: <FileSpreadsheet className="h-4 w-4" /> },
  ],
};

export const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { lang, setLang } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [dismissedBannerId, setDismissedBannerId] = useState<string | null>(null);

  const { data: notifData } = useQuery<{ unread_count: number; items: NotificationItem[] }>({
    queryKey: ['notifications'],
    queryFn: () => apiRequest('/notifications'),
    refetchInterval: 20000,
    enabled: !!user,
  });

  if (!user) return null;
  const navItems = ROLE_NAV[user.role] || [];
  const roleLabel =
    user.role === 'admin' ? 'Cooperative Admin' : user.role === 'worker' ? 'Worker Portal' : 'Customer Portal';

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
        Workspace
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
            <span className="truncate">{item.label}</span>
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
          Sign Out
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
                  <span className="font-semibold text-[#0F172A]">{currentNav.label}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 sm:inline-flex">
              Demo Data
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
                    <span className="text-sm font-semibold text-[#0F172A]">Notifications</span>
                    <button
                      onClick={handleMarkAllRead}
                      className="flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {(notifData?.items || []).length === 0 ? (
                      <p className="p-6 text-center text-xs text-slate-500">All caught up! No notifications.</p>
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
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">Cooperative Announcement</p>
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
    </div>
  );
};
