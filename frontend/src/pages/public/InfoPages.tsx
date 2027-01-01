import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Mail, MapPin, Phone, ShieldCheck, Wrench } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { ServiceCategory } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { AlertBanner, Button, LoadingState } from '../../components/ui';
import { ScrollReveal } from '../../components/ScrollReveal';

export const PublicServicesPage: React.FC = () => {
  const { user } = useAuth();
  const { data: categories = [], isLoading } = useQuery<ServiceCategory[]>({
    queryKey: ['public-categories'],
    queryFn: () => apiRequest('/services/categories'),
  });
  const [calcCatId, setCalcCatId] = useState('');
  const [calcHours, setCalcHours] = useState(2);
  const [calcUrgency, setCalcUrgency] = useState<'normal' | 'urgent'>('normal');
  const activeCat = categories.find((c) => c.id === calcCatId) || categories[0];
  const labourBase = activeCat ? Math.round(activeCat.base_rate * (calcHours / 2)) : 0;
  const urgencyFee = calcUrgency === 'urgent' ? Math.round(labourBase * 0.2) : 0;
  const estimatedTotal = labourBase + urgencyFee;
  return (
    <div className="mx-auto max-w-[1440px] px-6 py-14 sm:px-10 lg:px-14">
      <ScrollReveal className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-[#E7E5E4] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B45309]">Directory</p>
          <h1 className="font-display mt-1.5 text-3xl font-semibold text-[#1C1917] sm:text-4xl">
            Cooperative Service Catalog
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#57534E]">
            Explore verified skilled trades available across Hyderabad and nearby areas.
          </p>
        </div>
        <Link to="/register"><Button>Book a Service</Button></Link>
      </ScrollReveal>

      {isLoading ? (
        <LoadingState />
      ) : (
        <>
          {activeCat && (
            <ScrollReveal className="mb-8 rounded-2xl border border-[#14532D]/15 bg-white p-6 shadow-[0_6px_22px_rgba(28,25,23,0.04)]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B45309]">
                    Transparent Rate Estimator
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[#1C1917]">
                    Zero-Commission Cost Breakdown
                  </h2>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#14532D]">
                  ₹0 platform cut · 100% goes to worker
                </span>
              </div>
              <div className="grid gap-4 md:grid-cols-12 md:items-end">
                <div className="md:col-span-4">
                  <label className="mb-1 block text-xs font-medium text-stone-600">Select Trade</label>
                  <select
                    value={activeCat.id}
                    onChange={(e) => setCalcCatId(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-[#FAF8F4] px-3 py-2 text-sm text-[#1C1917]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} (Base ₹{c.base_rate})</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 flex justify-between text-xs font-medium text-stone-600">
                    <span>Estimated Hours</span>
                    <strong className="tabular-nums text-[#14532D]">{calcHours} hr{calcHours > 1 ? 's' : ''}</strong>
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    value={calcHours}
                    onChange={(e) => setCalcHours(Number(e.target.value))}
                    className="w-full accent-[#14532D]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-stone-600">Priority</label>
                  <select
                    value={calcUrgency}
                    onChange={(e) => setCalcUrgency(e.target.value as 'normal' | 'urgent')}
                    className="w-full rounded-lg border border-stone-300 bg-[#FAF8F4] px-3 py-2 text-sm text-[#1C1917]"
                  >
                    <option value="normal">Standard</option>
                    <option value="urgent">Same-day (+20%)</option>
                  </select>
                </div>
                <div className="rounded-xl bg-[#FAF8F4] px-4 py-3 text-right md:col-span-3">
                  <p className="text-[11px] font-medium text-stone-500">
                    Labour ₹{labourBase} {urgencyFee > 0 ? `+ Urgency ₹${urgencyFee}` : ''} · Fee ₹0
                  </p>
                  <p className="tabular-nums font-display text-2xl font-semibold text-[#14532D]">
                    ₹{estimatedTotal}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-stone-500">
                Illustrative local cooperative estimate only. Materials and final scope are always confirmed by your worker before work begins.
              </p>
            </ScrollReveal>
          )}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat, idx) => (
            <ScrollReveal key={cat.id} delayMs={idx * 45}>
              <div className="flex h-full flex-col justify-between rounded-2xl bg-white p-6 shadow-[0_6px_22px_rgba(28,25,23,0.04)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(20,83,45,0.08)]">
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#14532D] text-[#FAF8F4]">
                      <Wrench className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#1C1917]">{cat.name}</h3>
                      <p className="tabular-nums text-xs font-semibold text-[#B45309]">Base rate: ₹{cat.base_rate}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#57534E]">{cat.description}</p>
                  {/* Visual Cooperative Fair Rate Guide */}
                  <div className="mt-4 rounded-xl bg-[#FAF8F4] p-3">
                    <div className="mb-1.5 flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#57534E]">Typical Local Rate</span>
                      <span className="tabular-nums font-bold text-[#14532D]">
                        ₹{Math.round(cat.base_rate * 0.85)} – ₹{Math.round(cat.base_rate * 1.45)}
                      </span>
                    </div>
                    <div className="relative h-2 w-full overflow-hidden rounded-full bg-stone-200">
                      <div className="h-full w-3/5 rounded-full bg-gradient-to-r from-[#16A34A] via-[#14532D] to-[#D97706]" style={{ marginLeft: '15%' }} />
                    </div>
                    <div className="mt-1 flex justify-between text-[10px] text-stone-500">
                      <span>Simple fix</span>
                      <span>Standard</span>
                      <span>Complex</span>
                    </div>
                  </div>
                </div>
                <Link
                  to={user ? `/customer/services?category=${cat.id}` : '/login'}
                  className="mt-5 inline-flex items-center gap-1.5 border-t border-stone-100 pt-3.5 text-xs font-semibold text-[#14532D] hover:underline"
                >
                  Find available workers <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </ScrollReveal>
          ))}
        </div>
        </>
      )}
    </div>
  );
};

export const AboutPage: React.FC = () => (
  <div className="mx-auto max-w-4xl px-6 py-16">
    <ScrollReveal>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B45309]">Our Mission</p>
      <h1 className="font-display mt-2 text-4xl font-semibold text-[#1C1917]">About GIG CONNECT</h1>
      <p className="mt-3 text-base text-[#57534E]">Connecting Skills. Creating Opportunities. Strengthening Communities.</p>
    </ScrollReveal>

    <ScrollReveal delayMs={100} className="mt-10 space-y-5 rounded-2xl bg-white p-8 text-sm leading-relaxed text-[#44403C] shadow-[0_6px_22px_rgba(28,25,23,0.04)]">
      <p>
        GIG CONNECT is a cooperative-oriented digital marketplace built to bridge local demand with trusted skilled professionals in rural and semi-urban communities.
      </p>
      <p>
        Unlike conventional gig platforms driven solely by opaque algorithms, GIG CONNECT integrates explainable matching, opportunity equity audits, human-reviewed worker welfare early-warnings, skill assessments, and multilingual accessibility.
      </p>
      <div className="grid gap-4 pt-3 sm:grid-cols-2">
        <div className="flex items-start gap-2.5 rounded-xl bg-[#FAF8F4] p-4 text-xs text-[#14532D]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Zero penalties when workers decline unsuitable job offers.</span>
        </div>
        <div className="flex items-start gap-2.5 rounded-xl bg-[#FAF8F4] p-4 text-xs text-[#14532D]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Transparent audit trail for every dispute and administrative action.</span>
        </div>
      </div>
    </ScrollReveal>
  </div>
);

export const HowItWorksPage: React.FC = () => (
  <div className="mx-auto max-w-[1440px] px-6 py-16 sm:px-10 lg:px-14">
    <ScrollReveal className="mb-12 max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B45309]">Booking Lifecycle</p>
      <h1 className="font-display mt-2 text-4xl font-semibold text-[#1C1917]">How GIG CONNECT Works</h1>
      <p className="mt-2 text-sm text-[#57534E]">Every job follows a clear, auditable lifecycle from request to verified completion.</p>
    </ScrollReveal>
    <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
      {[
        ['01', 'REQUESTED', 'Customer submits a service request with locality, date, and optional photo.'],
        ['02', 'MATCHING', 'Weighted recommendation engine scores available workers fairly with plain-language explanations.'],
        ['03', 'OFFERED', 'Selected worker receives an offer and can accept or decline with zero penalty.'],
        ['04', 'ACCEPTED & IN PROGRESS', 'Both parties coordinate through in-booking messaging while work proceeds.'],
        ['05', 'COMPLETION REVIEW', 'Worker submits before-and-after proof of work photos and completion notes.'],
        ['06', 'COMPLETED', 'Customer confirms completion, downloads receipt, and submits a rating.'],
      ].map(([num, stage, desc], idx) => (
        <ScrollReveal key={stage} delayMs={idx * 65} className="border-t-2 border-[#14532D] bg-white p-6 shadow-[0_6px_22px_rgba(28,25,23,0.04)]">
          <span className="font-display text-lg font-semibold text-[#B45309]">{num}</span>
          <p className="mt-1 text-xs font-bold tracking-wider text-[#14532D]">{stage}</p>
          <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">{desc}</p>
        </ScrollReveal>
      ))}
    </div>
  </div>
);

export const ContactPage: React.FC = () => {
  const [sent, setSent] = useState(false);
  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <ScrollReveal className="mb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B45309]">Support</p>
        <h1 className="font-display mt-2 text-4xl font-semibold text-[#1C1917]">Contact Cooperative Support</h1>
        <p className="mt-2 text-sm text-[#57534E]">Reach our demonstration team for onboarding or dispute mediation.</p>
      </ScrollReveal>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-5 rounded-2xl bg-white p-7 text-sm text-[#57534E] shadow-[0_6px_22px_rgba(28,25,23,0.04)]">
          <div className="flex items-center gap-3"><MapPin className="h-4 w-4 text-[#14532D]" /> Madhapur Cooperative Hub, Hyderabad</div>
          <div className="flex items-center gap-3"><Mail className="h-4 w-4 text-[#14532D]" /> support@gigconnect.coop</div>
          <div className="flex items-center gap-3"><Phone className="h-4 w-4 text-[#14532D]" /> +91-90000-00001 (Demo Helpline)</div>
        </div>
        <div className="rounded-2xl bg-white p-7 shadow-[0_6px_22px_rgba(28,25,23,0.04)]">
          {sent ? (
            <AlertBanner tone="success">Thank you! Your message has been recorded for demonstration.</AlertBanner>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="space-y-3.5">
              <input required placeholder="Your Name" className="w-full rounded-lg border border-stone-300 bg-[#FAF8F4] px-3.5 py-2.5 text-sm" />
              <input type="email" required placeholder="Your Email" className="w-full rounded-lg border border-stone-300 bg-[#FAF8F4] px-3.5 py-2.5 text-sm" />
              <textarea required rows={3} placeholder="How can we help?" className="w-full rounded-lg border border-stone-300 bg-[#FAF8F4] px-3.5 py-2.5 text-sm" />
              <Button type="submit" className="w-full">Send Message</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC = () => (
  <div className="mx-auto max-w-4xl px-6 py-16">
    <h1 className="font-display mb-6 text-4xl font-semibold text-[#1C1917]">Privacy Policy</h1>
    <div className="space-y-4 rounded-2xl bg-white p-8 text-sm leading-relaxed text-[#44403C] shadow-[0_6px_22px_rgba(28,25,23,0.04)]">
      <p>GIG CONNECT collects only the minimum operational information necessary to match local service requests, maintain cooperative verification records, and resolve disputes.</p>
      <p>Passwords are stored securely using bcrypt hashing. Proof-of-work images and certificates are accessible only to authorized participants and administrators. No sensitive personal characteristics are used in matching algorithms.</p>
    </div>
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="mx-auto max-w-4xl px-6 py-16">
    <h1 className="font-display mb-6 text-4xl font-semibold text-[#1C1917]">Terms and Conditions</h1>
    <div className="space-y-4 rounded-2xl bg-white p-8 text-sm leading-relaxed text-[#44403C] shadow-[0_6px_22px_rgba(28,25,23,0.04)]">
      <p>This platform is deployed as a Software Engineering demonstration project. Sample statistics, worker stories, and seeded records are clearly labelled for evaluation purposes.</p>
      <p>AI-assisted quotations are preliminary draft estimates and never replace human inspection or approval. Welfare alerts are operational indicators and never constitute medical diagnoses or automated employment decisions.</p>
    </div>
  </div>
);
