import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Droplets,
  Hammer,
  Leaf,
  LocateFixed,
  MapPin,
  Paintbrush,
  Scale,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { ServiceCategory } from '../../types';
import { useI18n } from '../../contexts/I18nContext';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui';
import { CardSlideshow } from '../../components/CardSlideshow';
import { ScrollProgressBar, ScrollReveal } from '../../components/ScrollReveal';
import { FallingPetals } from '../../components/FallingPetals';
import { DetectedLocation, detectBrowserLocation } from '../../utils/location';

const ICON_MAP: Record<string, React.ReactNode> = {
  zap: <Zap className="h-5 w-5" />,
  droplets: <Droplets className="h-5 w-5" />,
  hammer: <Hammer className="h-5 w-5" />,
  paintbrush: <Paintbrush className="h-5 w-5" />,
  sparkles: <Sparkles className="h-5 w-5" />,
  leaf: <Leaf className="h-5 w-5" />,
  wrench: <Wrench className="h-5 w-5" />,
};

const PILLARS = [
  {
    num: '01',
    icon: <Scale className="h-5 w-5 text-[#14532D]" />,
    title: 'Fair Opportunity & Comparison',
    desc: 'Compare verified local workers side-by-side on rate, rating, distance, and skills while equity audits keep work fairly shared.',
  },
  {
    num: '02',
    icon: <ShieldCheck className="h-5 w-5 text-[#B45309]" />,
    title: 'Human-Checked Welfare & Checklists',
    desc: 'Built-in safety checklists, penalty-free shift grids, and human-reviewed welfare alerts support every worker — never opaque bans.',
  },
  {
    num: '03',
    icon: <Sparkles className="h-5 w-5 text-[#14532D]" />,
    title: 'Photo-Pinned AI Estimates',
    desc: 'Upload a photo, drop numbered pins on the exact issue spot, and get an honest zero-commission draft estimate before booking.',
  },
  {
    num: '04',
    icon: <Award className="h-5 w-5 text-[#B45309]" />,
    title: 'Skill Growth in 6 Languages',
    desc: 'Assessments, income-growth lessons, and full navigation in English, Telugu, Hindi, Tamil, Kannada, and Malayalam.',
  },
  {
    num: '05',
    icon: <Check className="h-5 w-5 text-[#14532D]" />,
    title: 'Before & After Proof Slider',
    desc: 'Compare completion photos with an interactive drag slider, download printable receipts, and sync appointments via .ics calendar.',
  },
  {
    num: '06',
    icon: <MapPin className="h-5 w-5 text-[#B45309]" />,
    title: 'Live Hyderabad Location Discovery',
    desc: 'One-tap GPS reverse-geocoding shows your real area name, nearby worker distances, and locality demand forecasts.',
  },
];

const WORKER_STORIES = [
  {
    initials: 'RK',
    name: 'Ravi Kumar',
    role: 'Plumber & Electrician, Madhapur',
    quote: 'Nobody here fines me if I say no to a job that is too far. The weekly shift grid lets me plan around my family honestly.',
  },
  {
    initials: 'SB',
    name: 'Sunita Bai',
    role: 'Home Care & Gardening, Gachibowli',
    quote: 'Uploading my certificate and finishing the safety quiz earned my verified mark. Now families trust booking me directly.',
  },
  {
    initials: 'MG',
    name: 'Mahesh Goud',
    role: 'Carpenter & Mason, Kukatpally',
    quote: 'Using the before-and-after photo slider ended every misunderstanding about what repair work was actually completed.',
  },
  {
    initials: 'LN',
    name: 'Lakshmi Narayana',
    role: 'Electrical Specialist, Secunderabad',
    quote: 'Work requests come with pinned issue photos, clear landmarks, and a downloadable monthly earnings statement.',
  },
  {
    initials: 'FA',
    name: 'Farhan Ahmed',
    role: 'Vehicle & Appliance Repair, LB Nagar',
    quote: 'The pre-visit safety checklist and .ics calendar alerts helped me carry the right spare parts on the very first visit.',
  },
  {
    initials: 'RY',
    name: 'Ramesh Yadav',
    role: 'Plumbing & Masonry, Banjara Hills',
    quote: 'Switching the app to Telugu and tapping Read Aloud on job offers makes everything simple to understand on the go.',
  },
];

const FAQS = [
  [
    'Do workers get penalized for declining a job or taking leave?',
    'Never. There are no fines, shadow-bans, or rating drops for declining an unsuitable offer or blocking rest days in the weekly shift grid.',
  ],
  [
    'Is the AI photo estimate or rate calculator the final bill?',
    'No — both are transparent starting guides with zero platform cut. A skilled worker or cooperative admin must confirm any official quote.',
  ],
  [
    'How do you verify completed work and resolve disagreements?',
    'Workers complete a pre-visit safety checklist and upload before/after photos viewable with a drag comparison slider. A human cooperative admin reviews everything if a dispute arises.',
  ],
  [
    'Which languages and smart tools are included?',
    'Switch anytime between English, Telugu, Hindi, Tamil, Kannada, and Malayalam — plus live GPS area detection, side-by-side worker comparison, auto-saved drafts, Ctrl+K quick jump, and desktop alerts.',
  ],
];

export const LandingPage: React.FC = () => {
  const { t } = useI18n();
  const { user } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [detectedLoc, setDetectedLoc] = useState<DetectedLocation | null>(null);
  const [locBusy, setLocBusy] = useState(false);

  const handleDetectHomeLoc = async () => {
    setLocBusy(true);
    try {
      const loc = await detectBrowserLocation();
      setDetectedLoc(loc);
    } catch {
      // Keep default copy if permission denied
    } finally {
      setLocBusy(false);
    }
  };
  const { data: categories = [] } = useQuery<ServiceCategory[]>({
    queryKey: ['public-categories'],
    queryFn: () => apiRequest('/services/categories'),
  });

  return (
    <div className="w-full overflow-x-clip bg-[#FAF8F4] text-[#1C1917]">
      <ScrollProgressBar />

      {/* Warm Editorial Hero */}
      <section className="paper-bg relative overflow-hidden border-b border-[#E7E5E4]">
        <FallingPetals count={32} />
        <div className="relative z-10 mx-auto grid max-w-[1440px] items-center gap-12 px-6 py-16 sm:px-10 lg:grid-cols-12 lg:px-14 lg:py-24">
          <div className="lg:col-span-7">
            <p className="animate-fade-in-up text-xs font-semibold uppercase tracking-[0.18em] text-[#B45309]">
              {t('hero_eyebrow')}
            </p>
            <h1
              className="animate-fade-in-up font-display mt-4 text-4xl font-semibold leading-[1.08] text-[#1C1917] sm:text-5xl lg:text-[62px]"
              style={{ animationDelay: '80ms' }}
            >
              {t('hero_title_1')}{' '}
              <span className="relative inline-block text-[#14532D]">
                {t('hero_title_hl')}
                <svg
                  className="pointer-events-none absolute -bottom-2 left-0 w-full"
                  viewBox="0 0 260 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 12C58 4 176 2 257 9"
                    stroke="#D97706"
                    strokeWidth="4"
                    strokeLinecap="round"
                    className="animate-hand-draw"
                  />
                </svg>
              </span>
              , {t('hero_title_2')}
            </h1>

            <p
              className="animate-fade-in-up mt-7 max-w-xl text-base leading-relaxed text-[#57534E] sm:text-lg"
              style={{ animationDelay: '160ms' }}
            >
              {t('hero_sub')}
            </p>

            <div className="animate-fade-in-up mt-9 flex flex-wrap items-center gap-3.5" style={{ animationDelay: '240ms' }}>
              <Link to="/services">
                <Button size="lg">
                  {t('find_services')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/register?role=worker">
                <Button size="lg" variant="outline" className="border-[#1C1917]/20 bg-transparent hover:bg-stone-200/60">
                  {t('join_worker')}
                </Button>
              </Link>
            </div>

            <div className="animate-fade-in-up mt-10 flex flex-wrap gap-x-8 gap-y-2 border-t border-[#E7E5E4] pt-6 text-xs font-medium text-[#57534E]" style={{ animationDelay: '320ms' }}>
              <span>6 Hyderabad Localities</span>
              <span>10 Skilled Trades</span>
              <span>6 Languages Supported</span>
              <span>Zero Commission · .ics Sync</span>
            </div>
          </div>

          {/* Calm Editorial Match Card — aligned with hero UI */}
          <div className="animate-fade-in-up lg:col-span-5" style={{ animationDelay: '200ms' }}>
            <div className="animate-float-slow mx-auto max-w-md rounded-2xl border border-[#E7E5E4] bg-white p-7 shadow-[0_14px_38px_rgba(28,25,23,0.06)] lg:ml-auto lg:mr-0">
              {/* Header: Identity & Rate */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#14532D] font-display text-lg font-semibold text-[#FAF8F4]">
                    RK
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-display text-lg font-semibold leading-none text-[#1C1917]">
                        Ravi Kumar
                      </p>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#16A34A]">
                        <Check className="h-3.5 w-3.5" /> Verified
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#57534E]">
                      Plumbing & Electrical · Madhapur (2.4 km)
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tabular-nums text-base font-bold text-[#14532D]">₹420/hr</p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#78716C]">★ 4.8 · 18 jobs</p>
                </div>
              </div>

              {/* Clean Match Breakdown */}
              <div className="mt-6 space-y-3 border-t border-[#E7E5E4] pt-5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
                    Cooperative Match Breakdown
                  </span>
                  <span className="tabular-nums text-xs font-bold text-[#14532D]">92% overall</span>
                </div>

                {[
                  { label: 'Skill & trade fit', pct: 100, color: 'bg-[#14532D]' },
                  { label: 'Nearby distance', pct: 96, color: 'bg-[#16A34A]' },
                  { label: 'Workload fairness', pct: 82, color: 'bg-[#D97706]' },
                ].map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#44403C]">{row.label}</span>
                      <span className="tabular-nums font-semibold text-[#1C1917]">{row.pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F3EFE6]">
                      <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Availability & Sample Note */}
              <div className="mt-6 flex items-center justify-between rounded-xl bg-[#FAF8F4] px-4 py-3 text-xs">
                <span className="text-[#44403C]">
                  Next open: <strong className="text-[#1C1917]">Today, 4:00 PM</strong>
                </span>
                <span className="text-[11px] font-medium text-[#B45309]">Sample</span>
              </div>

              {/* Calm Footer Link */}
              <div className="mt-5 flex items-center justify-between text-xs">
                <span className="text-[#78716C]">Zero penalty for declining jobs</span>
                <Link
                  to={user ? '/customer/services' : '/login'}
                  className="inline-flex items-center gap-1 font-semibold text-[#14532D] hover:underline"
                >
                  Browse workers <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Calm Marquee Ribbon */}
      <div className="overflow-hidden border-b border-emerald-950/20 bg-[#14532D] py-3 text-[#ECFDF5]">
        <div className="animate-marquee items-center gap-10 whitespace-nowrap text-xs font-medium tracking-[0.14em] uppercase">
          {[
            'Electrical', 'Plumbing', 'Carpentry', 'Painting', 'Cleaning', 'Gardening',
            'Appliance Repair', 'Masonry', 'Vehicle Repair', 'Madhapur', 'Gachibowli', 'Kukatpally',
            'Secunderabad', 'LB Nagar', 'Banjara Hills',
            'Electrical', 'Plumbing', 'Carpentry', 'Painting', 'Cleaning', 'Gardening',
            'Appliance Repair', 'Masonry', 'Vehicle Repair', 'Madhapur', 'Gachibowli', 'Kukatpally',
            'Secunderabad', 'LB Nagar', 'Banjara Hills',
          ].map((item, i) => (
            <span key={i} className="inline-flex items-center gap-4 px-3">
              <span className="h-1 w-1 rounded-full bg-[#F59E0B]" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Why GIG CONNECT — Clean Slideshow */}
      <section className="py-20">
        <ScrollReveal className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-14">
          <CardSlideshow
            eyebrow={t('pillars_eyebrow')}
            title={t('pillars_title')}
            subtitle={t('pillars_sub')}
            items={PILLARS}
            itemsPerSlide={3}
            autoPlayMs={5500}
            keyExtractor={(item) => item.num}
            renderItem={(p) => (
              <div className="flex h-full flex-col justify-between border-t-2 border-[#14532D] bg-white p-7 shadow-[0_6px_22px_rgba(28,25,23,0.04)] transition-transform duration-300 hover:-translate-y-1">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-2xl font-semibold text-[#D6D3D1]">{p.num}</span>
                    {p.icon}
                  </div>
                  <h3 className="font-display mt-5 text-xl font-semibold text-[#1C1917]">{p.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">{p.desc}</p>
                </div>
              </div>
            )}
          />
        </ScrollReveal>
      </section>

      {/* Popular Local Services — Borderless Slideshow */}
      <section className="border-y border-[#E7E5E4] bg-white py-20">
        <ScrollReveal className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-14">
          <CardSlideshow
            eyebrow={t('services_eyebrow')}
            title={t('services_title')}
            subtitle={t('services_sub')}
            items={categories}
            itemsPerSlide={4}
            autoPlayMs={4800}
            keyExtractor={(cat) => cat.id}
            action={
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleDetectHomeLoc}
                  disabled={locBusy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#14532D] transition-colors hover:border-[#14532D]/40 hover:bg-emerald-50 disabled:opacity-60"
                >
                  <LocateFixed className={`h-3.5 w-3.5 ${locBusy ? 'animate-spin' : ''}`} />
                  {locBusy
                    ? 'Detecting...'
                    : detectedLoc
                    ? `Near ${detectedLoc.displayLabel}`
                    : 'Detect My Location'}
                </button>
                <Link to="/services" className="hidden items-center gap-1 text-sm font-semibold text-[#14532D] hover:underline sm:inline-flex">
                  All services <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            }
            renderItem={(cat) => (
              <Link to={user ? `/customer/services?category=${cat.id}` : '/login'} className="block h-full">
                <div className="flex h-full flex-col justify-between rounded-xl bg-[#FAF8F4] p-6 transition-all duration-250 hover:-translate-y-1 hover:bg-[#F3EFE6]">
                  <div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#14532D] text-[#FAF8F4]">
                      {ICON_MAP[cat.icon] || <Wrench className="h-5 w-5" />}
                    </div>
                    <h3 className="font-display mt-5 text-lg font-semibold text-[#1C1917]">{cat.name}</h3>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#57534E]">{cat.description}</p>
                  </div>
                  <div className="mt-6 flex items-center justify-between border-t border-[#E7E5E4] pt-3">
                    <span className="tabular-nums text-sm font-bold text-[#14532D]">From ₹{cat.base_rate}</span>
                    <ArrowRight className="h-4 w-4 text-[#78716C]" />
                  </div>
                </div>
              </Link>
            )}
          />
        </ScrollReveal>
      </section>

      {/* Editorial 4-Step Flow */}
      <section className="paper-bg py-20">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-14">
          <ScrollReveal className="mb-12 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B45309]">{t('how_eyebrow')}</p>
            <h2 className="font-display mt-2 text-3xl font-semibold text-[#1C1917] sm:text-4xl">
              {t('how_title')}
            </h2>
          </ScrollReveal>
          <div className="grid gap-10 md:grid-cols-4">
            {[
              ['01', 'Tell us what needs fixing', 'Pick a trade, your village, and a time slot — or attach a quick photo for a rough estimate.'],
              ['02', 'See who fits fairly', 'Review local workers matched on skill, distance, availability, and open workload.'],
              ['03', 'Stay on the same page', 'Message directly inside the booking and verify completion with before-and-after photos.'],
              ['04', 'Build community trust', 'Confirm completion, download your receipt, and leave an honest review.'],
            ].map(([num, title, desc], idx) => (
              <ScrollReveal key={num} delayMs={idx * 90} className="border-t border-[#1C1917]/15 pt-5">
                <span className="font-display text-lg font-semibold text-[#B45309]">{num}</span>
                <h3 className="mt-2 text-base font-bold text-[#1C1917]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#57534E]">{desc}</p>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Worker Voices Slideshow */}
      <section className="border-t border-[#E7E5E4] bg-white py-20">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-14">
          <ScrollReveal>
            <CardSlideshow
              eyebrow={t('voices_eyebrow')}
              title={t('voices_title')}
              subtitle="Illustrative stories from our demonstration cooperative dataset."
              items={WORKER_STORIES}
              itemsPerSlide={3}
              autoPlayMs={6000}
              keyExtractor={(s) => s.name}
              renderItem={(story) => (
                <figure className="flex h-full flex-col justify-between rounded-xl bg-[#FAF8F4] p-7">
                  <blockquote className="font-display text-lg leading-snug text-[#1C1917]">
                    “{story.quote}”
                  </blockquote>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-[#E7E5E4] pt-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#14532D] font-display text-xs font-semibold text-[#FAF8F4]">
                      {story.initials}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#1C1917]">{story.name}</p>
                      <p className="text-xs text-[#78716C]">{story.role}</p>
                    </div>
                  </figcaption>
                </figure>
              )}
            />
          </ScrollReveal>
        </div>
      </section>

      {/* Simple Open FAQ */}
      <section className="mx-auto max-w-3xl px-6 py-20">
        <ScrollReveal>
          <h2 className="font-display mb-8 text-center text-3xl font-semibold text-[#1C1917]">
            {t('faq_title')}
          </h2>
        </ScrollReveal>
        <div className="divide-y divide-[#D6D3D1]">
          {FAQS.map(([q, a], idx) => {
            const isOpen = openFaq === idx;
            return (
              <ScrollReveal key={q} delayMs={idx * 60}>
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between py-5 text-left text-base font-semibold text-[#1C1917] transition-colors hover:text-[#14532D]"
                >
                  <span>{q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#78716C] transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#14532D]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-5 text-sm leading-relaxed text-[#57534E]">{a}</p>
                )}
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* Grounded Footer CTA */}
      <section className="bg-[#14532D] py-16 text-[#FAF8F4]">
        <ScrollReveal className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-6 px-6 sm:flex-row sm:items-center sm:px-10 lg:px-14">
          <div>
            <h2 className="font-display text-3xl font-semibold">{t('cta_title')}</h2>
            <p className="mt-2 text-sm text-emerald-100/90">{t('cta_sub')}</p>
          </div>
          <Link to="/login">
            <Button size="lg" className="bg-[#FAF8F4] text-[#14532D] hover:bg-[#FEF3C7]">
              {t('cta_btn')} <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </ScrollReveal>
      </section>
    </div>
  );
};
