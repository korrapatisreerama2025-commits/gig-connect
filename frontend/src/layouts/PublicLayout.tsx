import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Globe, Handshake, Menu, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { Button } from '../components/ui';
import { ThemeToggle } from '../components/ThemeToggle';
import { Lang } from '../utils/i18n';

export const BrandLogo: React.FC<{ light?: boolean }> = ({ light = false }) => (
  <Link to="/" className="group flex items-center gap-2.5">
    <div
      className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-sm transition-transform duration-150 group-hover:scale-105 ${
        light ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/30' : 'bg-[#14532D] text-white'
      }`}
    >
      <Handshake className="h-5 w-5" />
    </div>
    <div>
      <div className={`text-[15px] font-extrabold leading-none tracking-tight ${light ? 'text-white' : 'text-[#0F172A]'}`}>
        GIG <span className={light ? 'text-emerald-300' : 'text-[#14532D]'}>CONNECT</span>
      </div>
      <div className={`mt-0.5 text-[10px] font-medium tracking-wider uppercase ${light ? 'text-slate-400' : 'text-slate-500'}`}>
        Cooperative Platform
      </div>
    </div>
  </Link>
);

export const PublicLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const dashPath = user ? `/${user.role}` : '/login';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive ? 'bg-emerald-50 text-[#14532D]' : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#0F172A]'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F4] text-[#1C1917]">
      <header className="sticky top-0 z-40 border-b border-[#E7E5E4] bg-[#FAF8F4]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-10 lg:px-14">
          <BrandLogo />

          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/services" className={navLinkClass}>{t('nav_services')}</NavLink>
            <NavLink to="/how-it-works" className={navLinkClass}>{t('nav_how')}</NavLink>
            <NavLink to="/about" className={navLinkClass}>{t('nav_about')}</NavLink>
            <NavLink to="/contact" className={navLinkClass}>{t('nav_contact')}</NavLink>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <ThemeToggle />
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <Globe className="h-3.5 w-3.5 text-slate-500" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Lang)}
                aria-label="Language"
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
            {user ? (
              <>
                <Button size="sm" onClick={() => navigate(dashPath)}>
                  {t('dashboard')}
                </Button>
                <Button size="sm" variant="outline" onClick={logout}>
                  {t('logout')}
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button size="sm" variant="ghost">
                    {t('login')}
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">{t('register')}</Button>
                </Link>
              </>
            )}
          </div>

          <button
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg md:hidden">
            <div className="flex flex-col gap-2">
              <Link to="/services" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {t('nav_services')}
              </Link>
              <Link to="/how-it-works" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {t('nav_how')}
              </Link>
              <Link to="/about" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {t('nav_about')}
              </Link>
              <Link to="/contact" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {t('nav_contact')}
              </Link>
              <div className="mt-2 flex items-center gap-2 border-t border-slate-100 pt-3">
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value as Lang)}
                  className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు</option>
                  <option value="hi">हिन्दी</option>
                  <option value="ta">தமிழ்</option>
                  <option value="kn">ಕನ್ನಡ</option>
                  <option value="ml">മലയാളം</option>
                </select>
                <Link to={user ? dashPath : '/login'} onClick={() => setMenuOpen(false)}>
                  <Button size="sm">{user ? t('dashboard') : t('login')}</Button>
                </Link>
                {!user && (
                  <Link to="/register" onClick={() => setMenuOpen(false)}>
                    <Button size="sm" variant="outline">
                      {t('register')}
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-emerald-950/30 bg-[#0f2918] text-stone-300">
        <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-14 sm:grid-cols-2 sm:px-10 lg:grid-cols-4 lg:px-14">
          <div className="lg:col-span-1">
            <BrandLogo light />
            <p className="mt-4 text-xs leading-relaxed text-slate-400">{t('tagline')}</p>
            <p className="mt-3 text-[11px] text-slate-500">
              Built for transparent rural cooperative employment, skill growth, and worker welfare.
            </p>
          </div>
          <div>
            <h4 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white">Platform</h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li><Link to="/services" className="transition-colors hover:text-white">Explore Services</Link></li>
              <li><Link to="/how-it-works" className="transition-colors hover:text-white">How It Works</Link></li>
              <li><Link to="/register?role=worker" className="transition-colors hover:text-white">Join as a Worker</Link></li>
              <li><Link to="/about" className="transition-colors hover:text-white">Cooperative Mission</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white">Trust & Governance</h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li><Link to="/privacy" className="transition-colors hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/terms" className="transition-colors hover:text-white">Terms & Conditions</Link></li>
              <li><Link to="/contact" className="transition-colors hover:text-white">Support & Mediation</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white">Cooperative Office</h4>
            <p className="text-xs leading-relaxed text-slate-400">
              Madhapur Cooperative Hub
              <br />
              Hyderabad, Telangana
              <br />
              <span className="text-emerald-400">support@gigconnect.coop</span>
            </p>
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-5 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} GIG CONNECT — Software Engineering Project Demonstration. Sample records are labelled.
        </div>
      </footer>
    </div>
  );
};
