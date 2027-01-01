import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, CheckCircle2, Eye, EyeOff, Globe, Handshake, Scale, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../contexts/I18nContext';
import { Lang } from '../../utils/i18n';
import { apiRequest } from '../../services/api';
import { AlertBanner, Button } from '../../components/ui';
import { FallingPetals } from '../../components/FallingPetals';
import { WorkersAtWorkStrip } from '../../components/WorkersAtWorkStrip';

const AuthSidePanel: React.FC = () => {
  const { t } = useI18n();
  return (
  <div className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#14532D] p-10 text-[#FAF8F4] lg:flex lg:p-14 xl:p-16">
    {/* Realistic handcrafted marigold & mango-leaf toran draped across the top */}
    <svg
      viewBox="0 0 640 84"
      className="pointer-events-none absolute inset-x-0 top-0 w-full drop-shadow-[0_4px_8px_rgba(0,0,0,0.22)]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="toranMarigold" cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="82%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#9A3412" />
        </radialGradient>
        <radialGradient id="toranGold" cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="88%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
        <linearGradient id="mangoLeaf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="45%" stopColor="#16A34A" />
          <stop offset="100%" stopColor="#0F3F22" />
        </linearGradient>
      </defs>

      {/* Twisted natural jute twine */}
      <path d="M0 10 Q160 56 320 12 Q480 56 640 10" stroke="#D6D3D1" strokeWidth="2.2" opacity="0.55" />
      <path d="M0 10 Q160 56 320 12 Q480 56 640 10" stroke="#B45309" strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />

      {/* Glossy veined mango leaves with subtle natural tilt */}
      {[
        { x: 36, tilt: -14 },
        { x: 96, tilt: -6 },
        { x: 160, tilt: 2 },
        { x: 224, tilt: 8 },
        { x: 284, tilt: 14 },
        { x: 356, tilt: -14 },
        { x: 416, tilt: -8 },
        { x: 480, tilt: -2 },
        { x: 544, tilt: 6 },
        { x: 604, tilt: 14 },
      ].map(({ x, tilt }) => {
        const t = x < 320 ? x / 320 : (x - 320) / 320;
        const y = 10 + Math.sin(t * Math.PI) * 23;
        return (
          <g key={`leaf-${x}`} transform={`rotate(${tilt} ${x} ${y})`}>
            <path
              d={`M${x} ${y} C${x - 10} ${y + 12} ${x - 8} ${y + 28} ${x} ${y + 39} C${x + 8} ${y + 28} ${x + 10} ${y + 12} ${x} ${y}Z`}
              fill="url(#mangoLeaf)"
            />
            <path
              d={`M${x} ${y + 2} L${x} ${y + 36}`}
              stroke="#BBF7D0"
              strokeWidth="0.9"
              opacity="0.5"
              strokeLinecap="round"
            />
            <path d={`M${x} ${y + 14} L${x - 4.5} ${y + 19}`} stroke="#BBF7D0" strokeWidth="0.55" opacity="0.35" />
            <path d={`M${x} ${y + 18} L${x + 4.5} ${y + 23}`} stroke="#BBF7D0" strokeWidth="0.55" opacity="0.35" />
          </g>
        );
      })}

      {/* Multi-layered ruffled marigold blossoms */}
      {[
        { x: 4, y: 12, r: 12, g: 'toranMarigold' },
        { x: 68, y: 24, r: 9.5, g: 'toranGold' },
        { x: 160, y: 34, r: 13.5, g: 'toranMarigold' },
        { x: 252, y: 24, r: 9.5, g: 'toranGold' },
        { x: 320, y: 14, r: 14.5, g: 'toranMarigold' },
        { x: 388, y: 24, r: 9.5, g: 'toranGold' },
        { x: 480, y: 34, r: 13.5, g: 'toranMarigold' },
        { x: 572, y: 24, r: 9.5, g: 'toranGold' },
        { x: 636, y: 12, r: 12, g: 'toranMarigold' },
      ].map((f, i) => (
        <g key={`bloom-${i}`}>
          {/* Outer ruffled petal ring */}
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <ellipse
              key={`o-${deg}`}
              cx={f.x}
              cy={f.y - f.r * 0.58}
              rx={f.r * 0.28}
              ry={f.r * 0.52}
              fill={`url(#${f.g})`}
              transform={`rotate(${deg} ${f.x} ${f.y})`}
            />
          ))}
          {/* Mid offset petal ring */}
          {[15, 55, 95, 135, 175, 215, 255, 295, 335].map((deg) => (
            <ellipse
              key={`m-${deg}`}
              cx={f.x}
              cy={f.y - f.r * 0.36}
              rx={f.r * 0.22}
              ry={f.r * 0.36}
              fill={f.g === 'toranGold' ? '#FEF3C7' : '#FDE68A'}
              opacity="0.92"
              transform={`rotate(${deg} ${f.x} ${f.y})`}
            />
          ))}
          {/* Deep textured marigold center */}
          <circle cx={f.x} cy={f.y} r={f.r * 0.28} fill="#9A3412" />
          <circle cx={f.x - f.r * 0.08} cy={f.y - f.r * 0.08} r={f.r * 0.1} fill="#FEF3C7" opacity="0.85" />
        </g>
      ))}
    </svg>

    {/* Calm organic falling marigold & leaf petals matching the Home hero */}
    <FallingPetals count={18} />

    <div className="relative z-10 pt-5">
      <div className="flex items-center justify-between gap-4">
        <Link to="/" className="animate-fade-in-up inline-flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FAF8F4]/12 text-[#FAF8F4] ring-1 ring-[#FAF8F4]/20">
            <Handshake className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display block text-base font-semibold leading-none tracking-tight">
              GIG CONNECT
            </span>
            <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.16em] text-emerald-200/80">
              Cooperative Network
            </span>
          </div>
        </Link>

        <span className="animate-fade-in-up rounded-full border border-[#FAF8F4]/20 bg-[#FAF8F4]/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#FCD34D] backdrop-blur-sm">
          {t('member_portal')}
        </span>
      </div>

      <div className="mt-16 max-w-md">
        <p
          className="animate-fade-in-up text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FCD34D]"
          style={{ animationDelay: '80ms' }}
        >
          {t('hero_eyebrow')}
        </p>

        <h2
          className="animate-fade-in-up font-display mt-4 text-4xl font-semibold leading-[1.12] tracking-tight text-[#FAF8F4]"
          style={{ animationDelay: '150ms' }}
        >
          {t('auth_panel_heading')}{' '}
          <span className="relative inline-block">
            {t('auth_panel_hl')}
            <svg
              className="pointer-events-none absolute -bottom-1.5 left-0 w-full"
              viewBox="0 0 180 12"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 9C44 3 128 2 178 8"
                stroke="#F59E0B"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="animate-hand-draw"
              />
            </svg>
          </span>
          .
        </h2>

        <p
          className="animate-fade-in-up mt-6 text-sm leading-relaxed text-emerald-100/85"
          style={{ animationDelay: '220ms' }}
        >
          {t('auth_panel_sub')}
        </p>

        <div className="mt-10 divide-y divide-[#FAF8F4]/15 border-y border-[#FAF8F4]/15 text-sm text-[#FAF8F4]/90">
          <div className="animate-fade-in-up flex items-center gap-3 py-3.5" style={{ animationDelay: '280ms' }}>
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FCD34D]" />
            <span>{t('auth_pt_1')}</span>
          </div>
          <div className="animate-fade-in-up flex items-center gap-3 py-3.5" style={{ animationDelay: '340ms' }}>
            <Scale className="h-4 w-4 shrink-0 text-[#FCD34D]" />
            <span>{t('auth_pt_2')}</span>
          </div>
          <div className="animate-fade-in-up flex items-center gap-3 py-3.5" style={{ animationDelay: '400ms' }}>
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#FCD34D]" />
            <span>{t('auth_pt_3')}</span>
          </div>
        </div>

        <figure className="animate-fade-in-up mt-10" style={{ animationDelay: '460ms' }}>
          <blockquote className="font-display text-base leading-relaxed text-[#FAF8F4]/90">
            “I can plan my week around my family and still earn honestly.”
          </blockquote>
          <figcaption className="mt-2 text-xs text-emerald-200/80">
            — Ravi Kumar, Plumber &amp; Electrician · Madhapur, Hyderabad <span className="text-emerald-300/60">(sample)</span>
          </figcaption>
        </figure>
      </div>
    </div>

    <div className="relative z-10 flex items-center justify-between border-t border-[#FAF8F4]/15 pt-5 text-xs text-emerald-200/75">
      <span>English · తెలుగు · हिन्दी · தமிழ் · ಕನ್ನಡ · മലയാളം</span>
      <Link to="/" className="inline-flex items-center gap-1.5 font-medium text-[#FAF8F4] hover:text-[#FCD34D]">
        <ArrowLeft className="h-3.5 w-3.5" /> {t('back_home')}
      </Link>
    </div>
  </div>
  );
};

export const LoginPage: React.FC = () => {
  const { login, setSession } = useAuth();
  const { lang, setLang, t } = useI18n();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [phone, setPhone] = useState('+91-9701000201');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(`/${user.role}`);
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestOtp = async () => {
    setError('');
    setDevOtpHint('');
    setSubmitting(true);
    try {
      const res = await apiRequest<any>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });
      setOtpSent(true);
      if (res.dev_otp_preview) {
        setDevOtpHint(res.dev_otp_preview);
      }
    } catch (err: any) {
      setError(err.message || 'Could not send OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<any>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ phone, otp }),
      });
      setSession(res.access_token, res.user);
      navigate(`/${res.user.role}`);
    } catch (err: any) {
      setError(err.message || 'OTP verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPwd: string) => {
    setMode('email');
    setEmail(demoEmail);
    setPassword(demoPwd);
    setError('');
  };

  return (
    <div className="grid min-h-screen w-full bg-[#FAF8F4] lg:grid-cols-2">
      <AuthSidePanel />

      <div className="paper-bg relative flex min-h-screen flex-col justify-between overflow-hidden bg-gradient-to-b from-[#FAF8F4] via-[#F7F3EA] to-[#EDE7DA] px-6 pt-6 pb-2 sm:px-12 lg:px-14 xl:px-20">
        {/* Subtle corner botanical sprig (#1) */}
        <svg
          viewBox="0 0 180 180"
          className="pointer-events-none absolute -top-4 -right-4 h-44 w-44 opacity-[0.14]"
          fill="none"
          aria-hidden="true"
        >
          <path d="M175 5 C130 40 95 90 65 160" stroke="#14532D" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M135 45 Q105 32 95 52 Q115 62 135 45Z" fill="#16A34A" />
          <path d="M118 72 Q145 78 136 98 Q116 92 118 72Z" fill="#14532D" />
          <path d="M98 102 Q72 88 64 108 Q84 118 98 102Z" fill="#D97706" />
          <circle cx="152" cy="24" r="7" fill="#F59E0B" />
          <circle cx="144" cy="18" r="4" fill="#FDE68A" />
        </svg>

        {/* Top utility bar (#2) */}
        <div className="relative z-20 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-extrabold text-[#14532D] lg:invisible">
            <Handshake className="h-5 w-5" /> GIG CONNECT
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-full border border-[#D6D3D1] bg-white/80 px-3 py-1 backdrop-blur-sm">
              <Globe className="h-3.5 w-3.5 text-[#57534E]" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Lang)}
                aria-label="Language"
                className="cursor-pointer bg-transparent text-xs font-semibold text-[#1C1917] focus:outline-none"
              >
                <option value="en">EN</option>
                <option value="te">తెలుగు</option>
                <option value="hi">हिन्दी</option>
                <option value="ta">தமிழ்</option>
                <option value="kn">ಕನ್ನಡ</option>
                <option value="ml">മലയാളം</option>
              </select>
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-1 rounded-full border border-[#D6D3D1] bg-white/80 px-3 py-1 text-xs font-semibold text-[#44403C] backdrop-blur-sm transition-colors hover:border-[#14532D] hover:text-[#14532D]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {t('home')}
            </Link>
          </div>
        </div>

        <div className="animate-fade-in-up relative z-10 mx-auto my-auto w-full max-w-md px-2 py-4" style={{ animationDelay: '100ms' }}>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#1C1917]">{t('login_title')}</h1>
          <p className="mt-2 text-sm text-slate-600">{t('login_sub')}</p>

          {error && <AlertBanner tone="error" className="mt-5">{error}</AlertBanner>}

          {/* Mode Toggle: Email vs Phone OTP */}
          <div className="mt-6 grid grid-cols-2 rounded-xl bg-[#FAF8F4] p-1 ring-1 ring-[#E7E5E4]">
            {(['email', 'otp'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError('');
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                  mode === m ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {m === 'email' ? t('tab_email') : t('tab_otp')}
              </button>
            ))}
          </div>

          {mode === 'email' ? (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">{t('email_label')}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm transition-colors focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20"
                  placeholder="you@gigconnect.coop"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">{t('password_label')}</label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm transition-colors focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? t('signing_in') : t('login')}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">{t('phone_label')}</label>
                <div className="flex gap-2">
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91-9701000201"
                    className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={handleRequestOtp} disabled={submitting}>
                    {otpSent ? t('resend') : t('send_otp')}
                  </Button>
                </div>
              </div>

              {devOtpHint && (
                <AlertBanner tone="warning">
                  SMS not configured (dev mode). Test OTP: <strong className="font-mono">{devOtpHint}</strong>
                </AlertBanner>
              )}

              {otpSent && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">{t('otp_label')}</label>
                    <input
                      required
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="Enter OTP"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-center font-mono text-base tracking-[0.3em] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20"
                    />
                  </div>
                  <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                    {submitting ? t('signing_in') : t('verify_signin')}
                  </Button>
                </>
              )}
            </form>
          )}

          {/* Color-tinted Quick Demo Role Chips (#5) */}
          <div className="mt-7">
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#78716C]">
              {t('quick_demo')}
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo('customer@gigconnect.coop', 'Customer@123')}
                className="flex flex-col items-center gap-1 rounded-xl border border-amber-200 bg-[#FEF3C7]/70 px-2 py-2.5 text-[11px] font-semibold text-[#92400E] transition-all hover:-translate-y-0.5 hover:bg-[#FEF3C7] hover:shadow-sm"
              >
                <UserCheck className="h-4 w-4" />
                {t('role_customer')}
              </button>
              <button
                type="button"
                onClick={() => fillDemo('worker@gigconnect.coop', 'Worker@123')}
                className="flex flex-col items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50/90 px-2 py-2.5 text-[11px] font-semibold text-[#14532D] transition-all hover:-translate-y-0.5 hover:bg-emerald-100 hover:shadow-sm"
              >
                <Briefcase className="h-4 w-4" />
                {t('role_worker')}
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@gigconnect.coop', 'Admin@123')}
                className="flex flex-col items-center gap-1 rounded-xl border border-stone-300 bg-white/80 px-2 py-2.5 text-[11px] font-semibold text-[#1C1917] transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-sm"
              >
                <ShieldCheck className="h-4 w-4 text-[#14532D]" />
                {t('role_admin')}
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-sm text-[#57534E]">
            {t('no_account')}{' '}
            <Link to="/register" className="font-semibold text-[#14532D] hover:underline">
              {t('create_account')}
            </Link>
          </p>
        </div>

        {/* Soft curved meadow ground behind the mascots (#3) */}
        <div className="pointer-events-none relative -mx-6 mt-auto pt-4 sm:-mx-12 lg:-mx-14 xl:-mx-20">
          <div className="absolute inset-x-0 bottom-0 h-20 rounded-t-[100%] bg-gradient-to-t from-[#DCEFD8]/90 via-[#E7EFE2]/75 to-transparent" />
          <WorkersAtWorkStrip />
        </div>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const defaultRole = params.get('role') === 'worker' ? 'worker' : 'customer';

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: defaultRole as 'customer' | 'worker',
    locality: 'Madhapur',
    district: 'Hyderabad',
    preferred_language: 'en' as 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'ml',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register(form);
      navigate(`/${user.role}`);
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen w-full bg-[#FAF8F4] lg:grid-cols-2">
      <AuthSidePanel />

      <div className="paper-bg relative flex min-h-screen flex-col justify-center overflow-hidden px-6 py-10 sm:px-12 lg:px-16 xl:px-24">
        <div className="relative z-10 mb-8 flex items-center justify-between lg:hidden">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-extrabold text-[#14532D]">
            <Handshake className="h-5 w-5" /> GIG CONNECT
          </Link>
          <Link to="/" className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-[#1C1917]">
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
        </div>

        <div className="animate-fade-in-up relative z-10 mx-auto w-full max-w-md rounded-2xl border border-[#E7E5E4] bg-white p-8 pb-10 shadow-[0_12px_36px_rgba(28,25,23,0.06)]" style={{ animationDelay: '100ms' }}>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#1C1917]">Create Account</h1>
          <p className="mt-2 text-sm text-slate-600">Join the GIG CONNECT cooperative marketplace.</p>

          {error && <AlertBanner tone="error" className="mt-5">{error}</AlertBanner>}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {(['customer', 'worker'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setForm({ ...form, role: r })}
                  className={`rounded-xl border py-2.5 text-sm font-semibold transition-all ${
                    form.role === r
                      ? 'border-[#14532D] bg-emerald-50 text-[#14532D] ring-1 ring-[#14532D]/20'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {r === 'customer' ? 'I Need Services' : 'I Offer Skills'}
                </button>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91-98..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Locality / Village</label>
                <select
                  value={form.locality}
                  onChange={(e) => setForm({ ...form, locality: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20"
                >
                  {['Madhapur', 'Gachibowli', 'Kukatpally', 'Secunderabad', 'LB Nagar', 'Banjara Hills'].map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Preferred Language</label>
                <select
                  value={form.preferred_language}
                  onChange={(e) => setForm({ ...form, preferred_language: e.target.value as 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'ml' })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20"
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు (Telugu)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                  <option value="ta">தமிழ் (Tamil)</option>
                  <option value="kn">ಕನ್ನಡ (Kannada)</option>
                  <option value="ml">മലയാളം (Malayalam)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Password (min 6 characters)</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20"
              />
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#14532D] hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
