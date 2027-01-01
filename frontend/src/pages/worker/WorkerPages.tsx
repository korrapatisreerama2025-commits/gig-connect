import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Scale,
  ShieldAlert,
  Star,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../../services/api';
import { useI18n } from '../../contexts/I18nContext';
import { Booking, ServiceCategory, Worker } from '../../types';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingState,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { BookingCalendar } from '../../components/BookingCalendar';
import { downloadBookingIcs } from '../../utils/calendar';

/* ---------------- Worker Overview ---------------- */
export const WorkerOverview: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useQuery<Worker>({
    queryKey: ['worker-profile'],
    queryFn: () => apiRequest('/workers/me/profile'),
  });
  const { data: offers = [] } = useQuery<any[]>({
    queryKey: ['worker-offers'],
    queryFn: () => apiRequest('/offers/mine'),
  });
  const { data: bookings = [] } = useQuery<Booking[]>({
    queryKey: ['bookings'],
    queryFn: () => apiRequest('/bookings'),
  });
  const { data: equity } = useQuery<any>({
    queryKey: ['worker-equity'],
    queryFn: () => apiRequest('/analytics/equity'),
  });

  if (isLoading || !profile) return <LoadingState />;
  const pendingOffers = offers.filter((o) => o.status === 'pending');
  const completedEarnings = bookings
    .filter((b) => b.status === 'COMPLETED')
    .reduce((sum, b) => sum + (b.agreed_amount || 0), 0);

  const toggleAvailability = async () => {
    await apiRequest('/workers/me/profile', {
      method: 'PUT',
      body: JSON.stringify({ is_available: !profile.is_available }),
    });
    queryClient.invalidateQueries({ queryKey: ['worker-profile'] });
  };

  return (
    <div>
      <PageHeader
        title={`Hello, ${profile.full_name.split(' ')[0]}`}
        subtitle={`${profile.headline} • ${profile.locality}`}
        actions={
          <Button variant={profile.is_available ? 'secondary' : 'outline'} onClick={toggleAvailability}>
            {profile.is_available ? 'Available for Work' : 'Marked Unavailable'}
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Pending Offers" value={pendingOffers.length} icon={<Briefcase className="h-5 w-5" />} accent="amber" />
        <StatCard label="Completed Jobs" value={profile.completed_jobs} icon={<CheckCircle2 className="h-5 w-5" />} accent="emerald" />
        <StatCard label="Earnings (Recorded)" value={`₹${completedEarnings.toFixed(0)}`} icon={<Scale className="h-5 w-5" />} />
        <StatCard label="Rating" value={`${profile.rating_avg || 'New'} ★`} icon={<Star className="h-5 w-5" />} hint={`${profile.rating_count} reviews`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F172A]">Profile Completion</h3>
            <Badge tone={profile.verification_status === 'verified' ? 'green' : 'amber'}>
              {profile.verification_status.toUpperCase()}
            </Badge>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-[#16A34A]" style={{ width: `${profile.profile_completion}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-600">{profile.profile_completion}% complete. Keep skills & availability updated for better matching.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/worker/offers"><Button size="sm">View Offers ({pendingOffers.length})</Button></Link>
            <Link to="/worker/assessments"><Button size="sm" variant="outline"><Award className="h-3.5 w-3.5" /> Take Skill Check</Button></Link>
          </div>
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-bold text-[#0F172A]">Cooperative Fair-Work Guarantee</h3>
          <AlertBanner tone="success">
            You are never charged or penalized for declining an unsuitable job offer. Lower active workloads receive a fairness boost in matching.
          </AlertBanner>
        </Card>
      </div>

      {/* Cooperative Earnings & Completed Jobs Chart */}
      {(equity?.monthly_trend || []).length > 0 && (
        <Card className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-[#1C1917]">Cooperative Earnings &amp; Job Trend</h3>
              <p className="text-xs text-[#57534E]">Monthly recorded cooperative activity (demonstration history).</p>
            </div>
            <Badge tone="green">Fairness: {equity.fairness_index_percent}%</Badge>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={equity.monthly_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="earnings" name="Earnings (₹)" fill="#14532D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  );
};

/* ---------------- Worker Job Offers ---------------- */
export const WorkerOffersPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { lang } = useI18n();
  const { data: offers = [], isLoading } = useQuery<any[]>({
    queryKey: ['worker-offers'],
    queryFn: () => apiRequest('/offers/mine'),
  });
  const [notice, setNotice] = useState('');

  const speakOffer = (o: any) => {
    if (!('speechSynthesis' in window)) {
      setNotice('Text-to-speech is not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      `${o.title}. Category: ${o.category_name}. Locality: ${o.locality}. Date: ${o.scheduled_date} at ${o.scheduled_time}. Offered pay: rupees ${o.offered_amount}.`
    );
    utter.lang =
      lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : lang === 'ta' ? 'ta-IN' : lang === 'kn' ? 'kn-IN' : lang === 'ml' ? 'ml-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  const respond = async (offerId: string, action: 'accept' | 'decline') => {
    await apiRequest(`/offers/${offerId}/respond`, {
      method: 'POST',
      body: JSON.stringify({
        action,
        reason: action === 'decline' ? 'Not suitable for my current schedule.' : '',
      }),
    });
    setNotice(action === 'accept' ? 'Offer accepted and added to your active jobs.' : 'Offer declined. Zero penalty applied.');
    queryClient.invalidateQueries({ queryKey: ['worker-offers'] });
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
  };

  return (
    <div>
      <PageHeader title="Job Offers" subtitle="Accept suitable jobs or decline freely with zero cooperative penalty." />
      {notice && <AlertBanner tone="info" className="mb-4">{notice}</AlertBanner>}
      {isLoading ? (
        <LoadingState />
      ) : offers.length === 0 ? (
        <EmptyState title="No offers yet" description="Keep your availability active and skills updated to receive nearby job offers." />
      ) : (
        <div className="space-y-4">
          {offers.map((o) => (
            <Card key={o.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-[#0F172A]">{o.title}</h3>
                    <StatusBadge status={o.status} />
                    <button
                      type="button"
                      onClick={() => speakOffer(o)}
                      title="Read job offer aloud"
                      className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-[#FAF8F4] px-2.5 py-0.5 text-[11px] font-medium text-[#14532D] transition-colors hover:bg-emerald-50"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Read aloud
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {o.reference_code} • {o.category_name} • {o.locality} • {o.scheduled_date} at {o.scheduled_time}
                  </p>
                  <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                    {o.match_explanation || 'Matched on skills and locality.'} ({o.match_score}% match)
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-[#14532D]">₹{o.offered_amount}</p>
                  {o.status === 'pending' && (
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" onClick={() => respond(o.id, 'accept')}>Accept</Button>
                      <Button size="sm" variant="outline" onClick={() => respond(o.id, 'decline')}>Decline</Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

/* ---------------- Worker Active Jobs & Proof Upload ---------------- */
export const WorkerJobsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ['bookings'],
    queryFn: () => apiRequest('/bookings'),
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const CHECKLIST_ITEMS = [
    'Tools & spare parts packed',
    'Safety gear / PPE ready',
    'Scope & rate confirmed with customer',
    'Work area cleaned after job',
    'Before & after proof photos taken',
  ];
  const [checkState, setCheckState] = useState<Record<string, Record<number, boolean>>>(() => {
    try {
      const saved = localStorage.getItem('gig_connect_worker_checklists');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const toggleCheck = (bookingId: string, idx: number) => {
    setCheckState((prev) => {
      const next = {
        ...prev,
        [bookingId]: { ...(prev[bookingId] || {}), [idx]: !prev[bookingId]?.[idx] },
      };
      localStorage.setItem('gig_connect_worker_checklists', JSON.stringify(next));
      return next;
    });
  };
  const [msg, setMsg] = useState('');

  const handleStart = async (id: string) => {
    await apiRequest(`/bookings/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: 'IN_PROGRESS', note: 'Worker started job.' }),
    });
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    const fd = new FormData();
    fd.append('booking_id', selectedId);
    fd.append('completion_notes', notes);
    if (beforeFile) fd.append('before_image', beforeFile);
    if (afterFile) fd.append('after_image', afterFile);
    await apiRequest('/proof-of-work', { method: 'POST', body: fd });
    setSelectedId(null);
    setNotes('');
    setBeforeFile(null);
    setAfterFile(null);
    setMsg('Proof of work submitted for customer confirmation.');
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
  };

  return (
    <div>
      <PageHeader
        title="My Jobs & Proof of Work"
        subtitle="Update progress, view your monthly job calendar, and upload before-and-after completion evidence."
        actions={
          <div className="flex rounded-lg bg-[#FAF8F4] p-1 ring-1 ring-[#E7E5E4]">
            <button
              type="button"
              onClick={() => setView('list')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${view === 'list' ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#57534E]'}`}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setView('calendar')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${view === 'calendar' ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#57534E]'}`}
            >
              Calendar
            </button>
          </div>
        }
      />
      {msg && <AlertBanner tone="success" className="mb-4">{msg}</AlertBanner>}
      {isLoading ? (
        <LoadingState />
      ) : bookings.length === 0 ? (
        <EmptyState title="No assigned jobs" description="Accepted offers will appear here." />
      ) : view === 'calendar' ? (
        <BookingCalendar bookings={bookings} linkPrefix="" />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <Card key={b.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-[#0F172A]">{b.title}</h3>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{b.reference_code} • {b.customer_name} • {b.locality} • {b.scheduled_date}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#14532D]">₹{b.agreed_amount}</span>
                  <Button size="sm" variant="outline" onClick={() => downloadBookingIcs(b)}>
                    .ics
                  </Button>
                  {b.status === 'ACCEPTED' && (
                    <Button size="sm" variant="secondary" onClick={() => handleStart(b.id)}>Start Job</Button>
                  )}
                  {['ACCEPTED', 'IN_PROGRESS'].includes(b.status) && (
                    <Button size="sm" onClick={() => setSelectedId(selectedId === b.id ? null : b.id)}>
                      <Upload className="h-3.5 w-3.5" /> Submit Proof
                    </Button>
                  )}
                </div>
              </div>

              {['ACCEPTED', 'IN_PROGRESS'].includes(b.status) && (
                <div className="mt-3 rounded-lg border border-stone-200 bg-[#FAF8F4] p-3">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#1C1917]">
                    <span>Pre-Visit &amp; Safety Checklist</span>
                    <span className="text-[#14532D]">
                      {CHECKLIST_ITEMS.filter((_, idx) => checkState[b.id]?.[idx]).length}/{CHECKLIST_ITEMS.length} done
                    </span>
                  </div>
                  <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                    {CHECKLIST_ITEMS.map((label, idx) => (
                      <label key={label} className="flex cursor-pointer items-center gap-2 text-xs text-stone-700">
                        <input
                          type="checkbox"
                          checked={!!checkState[b.id]?.[idx]}
                          onChange={() => toggleCheck(b.id, idx)}
                          className="rounded border-stone-300 text-[#14532D]"
                        />
                        <span className={checkState[b.id]?.[idx] ? 'line-through text-stone-400' : ''}>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {selectedId === b.id && (
                <form onSubmit={handleSubmitProof} className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <textarea required rows={2} placeholder="Describe work completed..." value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
                  <div className="grid gap-3 text-xs sm:grid-cols-2">
                    <label>Before Photo: <input type="file" accept="image/*" onChange={(e) => setBeforeFile(e.target.files?.[0] || null)} className="mt-1 block" /></label>
                    <label>After Photo: <input type="file" accept="image/*" onChange={(e) => setAfterFile(e.target.files?.[0] || null)} className="mt-1 block" /></label>
                  </div>
                  <Button type="submit" size="sm">Upload Evidence & Mark Ready for Review</Button>
                </form>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

/* ---------------- Worker Assessments ---------------- */
export const WorkerAssessmentsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: list = [] } = useQuery<any[]>({ queryKey: ['assessments'], queryFn: () => apiRequest('/assessments') });
  const { data: history = [] } = useQuery<any[]>({ queryKey: ['assessment-history'], queryFn: () => apiRequest('/assessments/history/mine') });
  const [active, setActive] = useState<any | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any | null>(null);

  const start = async (id: string) => {
    const detail = await apiRequest(`/assessments/${id}`);
    setActive(detail);
    setAnswers({});
    setResult(null);
  };

  const submit = async () => {
    const res = await apiRequest(`/assessments/${active.id}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
    setResult(res);
    setActive(null);
    queryClient.invalidateQueries({ queryKey: ['assessment-history'] });
    queryClient.invalidateQueries({ queryKey: ['learning-recs'] });
  };

  return (
    <div>
      <PageHeader title="Skill Assessments" subtitle="Complete short MCQs to earn proficiency levels and unlock personalized learning recommendations." />

      {result && (
        <AlertBanner tone={result.passed ? 'success' : 'warning'} className="mb-6">
          <strong>{result.assessment_title}:</strong> You scored <strong>{result.score_percent}%</strong> ({result.correct_count}/{result.total_questions}) — Proficiency: <strong>{result.proficiency_level}</strong>.
          {result.skill_gaps?.length > 0 && ` Recommended focus: ${result.skill_gaps.join(', ')}.`}
        </AlertBanner>
      )}

      {active ? (
        <Card>
          <h2 className="text-lg font-bold text-[#0F172A]">{active.title}</h2>
          <p className="mb-4 text-xs text-slate-500">Duration: {active.duration_minutes} min • Passing score: {active.passing_score}%</p>
          <div className="space-y-5">
            {active.questions.map((q: any, idx: number) => (
              <div key={q.id} className="rounded-lg border border-slate-200 p-4">
                <p className="text-sm font-semibold text-[#0F172A]">{idx + 1}. {q.question_text}</p>
                <div className="mt-2.5 space-y-2">
                  {q.options.map((opt: any) => (
                    <label key={opt.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50">
                      <input
                        type="radio"
                        name={q.id}
                        checked={answers[q.id] === opt.id}
                        onChange={() => setAnswers({ ...answers, [q.id]: opt.id })}
                      />
                      {opt.option_text}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex gap-2">
            <Button onClick={submit}>Submit Assessment</Button>
            <Button variant="outline" onClick={() => setActive(null)}>Cancel</Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {list.map((a) => (
            <Card key={a.id}>
              <Badge tone="blue">{a.topic}</Badge>
              <h3 className="mt-2 text-base font-semibold text-[#0F172A]">{a.title}</h3>
              <p className="mt-1 text-xs text-slate-500">{a.question_count} questions • {a.duration_minutes} mins</p>
              <Button size="sm" className="mt-4" onClick={() => start(a.id)}>Start Assessment</Button>
            </Card>
          ))}
        </div>
      )}

      {history.length > 0 && (
        <Card className="mt-6">
          <h3 className="mb-3 text-sm font-bold text-[#0F172A]">Assessment History</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {history.map((h) => (
              <div key={h.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold text-[#0F172A]">{h.assessment_title}</p>
                  <p className="text-slate-500">Proficiency: {h.proficiency_level}</p>
                </div>
                <Badge tone={h.passed ? 'green' : 'amber'}>{h.score_percent}%</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};

/* ---------------- Worker Skill-Gap & Income Growth Coach ---------------- */
export const WorkerLearningPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: growth } = useQuery<any>({ queryKey: ['learning-recs'], queryFn: () => apiRequest('/learning/recommendations') });
  const { data: resources = [] } = useQuery<any[]>({ queryKey: ['learning-resources'], queryFn: () => apiRequest('/learning/resources') });
  const { data: progress = {} } = useQuery<Record<string, any>>({ queryKey: ['learning-progress'], queryFn: () => apiRequest('/learning/progress/mine') });
  const [activeLesson, setActiveLesson] = useState<any | null>(null);
  const [langFilter, setLangFilter] = useState('');
  const [toast, setToast] = useState('');

  const markComplete = async (id: string, title?: string) => {
    await apiRequest(`/learning/resources/${id}/progress`, {
      method: 'POST',
      body: JSON.stringify({ status: 'completed', progress_percent: 100 }),
    });
    setToast(`Completed "${title || 'lesson'}"! Your Skill Readiness & earning estimate updated.`);
    setActiveLesson(null);
    queryClient.invalidateQueries({ queryKey: ['learning-progress'] });
    queryClient.invalidateQueries({ queryKey: ['learning-recs'] });
  };

  const filteredResources = langFilter ? resources.filter((r) => r.language === langFilter) : resources;

  return (
    <div>
      <PageHeader
        title="Skill-Gap Coach & Income Growth"
        subtitle="Analyze your assessment gaps, learn step-by-step in your language, earn badges, and strengthen your ratings and income."
        actions={
          <Link to="/worker/assessments">
            <Button size="sm"><Award className="h-4 w-4" /> Take Skill Assessment</Button>
          </Link>
        }
      />

      {toast && <AlertBanner tone="success" className="mb-5">{toast}</AlertBanner>}

      {growth && (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Skill Readiness"
              value={`${growth.skill_readiness_score}%`}
              icon={<Award className="h-5 w-5" />}
              hint={`${growth.assessments_passed}/${growth.assessments_taken} assessments passed`}
            />
            <StatCard
              label="Lessons Completed"
              value={`${growth.completed_modules_count} / ${growth.total_modules_count}`}
              icon={<BookOpen className="h-5 w-5" />}
              accent="emerald"
              hint={`${growth.completion_percent}% curriculum finished`}
            />
            <StatCard
              label="Est. Rating Lift*"
              value={`+${growth.estimated_rating_lift.toFixed(2)} ★`}
              icon={<Star className="h-5 w-5" />}
              accent="amber"
              hint={`Target: ${growth.projected_rating}★ avg`}
            />
            <StatCard
              label="Est. Income Upside*"
              value={`+₹${growth.estimated_monthly_income_lift}/mo`}
              icon={<Scale className="h-5 w-5" />}
              hint={`At ₹${growth.hourly_rate}/hr base rate`}
            />
          </div>

          <AlertBanner tone="info" className="mb-6">
            {growth.estimate_disclaimer}
          </AlertBanner>

          <Card className="mb-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#1C1917]">Your Skill-to-Income Roadmap</h2>
              <div className="flex flex-wrap gap-1.5">
                {(growth.badges_earned || []).map((b: string) => (
                  <Badge key={b} tone="green"><Award className="h-3 w-3" /> {b}</Badge>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(growth.growth_steps || []).map((s: any) => (
                <Link
                  key={s.step}
                  to={s.link}
                  className={`rounded-xl border p-4 transition-colors ${
                    s.done
                      ? 'border-emerald-300 bg-emerald-50/70'
                      : 'border-stone-200 bg-[#FAF8F4] hover:border-[#14532D]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">Step {s.step}</span>
                    {s.done && <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />}
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-[#1C1917]">{s.title}</p>
                  <p className="mt-1 text-xs text-[#57534E]">{s.detail}</p>
                </Link>
              ))}
            </div>
          </Card>

          {growth.identified_skill_gaps?.length > 0 && (
            <div className="mb-6">
              <h2 className="font-display mb-3 text-lg font-semibold text-[#1C1917]">
                Targeted Lessons for Your Skill Gaps ({growth.identified_skill_gaps.join(', ')})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {(growth.recommended_resources || []).map((r: any) => {
                  const done = r.completed || progress[r.id]?.status === 'completed';
                  return (
                    <Card key={r.id} className="border-amber-200 bg-amber-50/30">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Badge tone="amber">PRIORITY • {r.skill_tag}</Badge>
                          <h3 className="mt-2 text-base font-semibold text-[#1C1917]">{r.title}</h3>
                        </div>
                        <span className="text-xs text-slate-500">{r.duration_minutes} min</span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#57534E]">{r.match_reason}</p>
                      <div className="mt-4 flex items-center justify-between">
                        <Button size="sm" variant="outline" onClick={() => setActiveLesson(r)}>
                          <BookOpen className="h-3.5 w-3.5" /> Study Lesson
                        </Button>
                        {done ? (
                          <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Completed</Badge>
                        ) : (
                          <Button size="sm" onClick={() => markComplete(r.id, r.title)}>Mark Complete</Button>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-[#1C1917]">All Micro-Learning Lessons</h2>
        <select
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917]"
        >
          <option value="">All Languages</option>
          <option value="en">English</option>
          <option value="te">తెలుగు (Telugu)</option>
          <option value="hi">हिन्दी (Hindi)</option>
          <option value="ta">தமிழ் (Tamil)</option>
          <option value="kn">ಕನ್ನಡ (Kannada)</option>
          <option value="ml">മലയാളം (Malayalam)</option>
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredResources.map((r) => {
          const done = progress[r.id]?.status === 'completed';
          return (
            <Card key={r.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Badge tone="green">{r.content_type.toUpperCase()} • {r.language.toUpperCase()}</Badge>
                  <h3 className="mt-2 text-base font-semibold text-[#1C1917]">{r.title}</h3>
                </div>
                <span className="text-xs text-slate-500">{r.duration_minutes} min</span>
              </div>
              <p className="mt-1.5 text-xs text-[#57534E]">{r.description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                <Button size="sm" variant="outline" onClick={() => setActiveLesson(r)}>
                  <BookOpen className="h-3.5 w-3.5" /> Study Lesson
                </Button>
                {done ? (
                  <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Completed</Badge>
                ) : (
                  <Button size="sm" onClick={() => markComplete(r.id, r.title)}>Mark Complete</Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={!!activeLesson}
        title={activeLesson?.title || 'Lesson'}
        onClose={() => setActiveLesson(null)}
      >
        {activeLesson && (
          <div className="space-y-4 text-sm text-[#44403C]">
            <div className="flex flex-wrap gap-2">
              <Badge tone="green">{String(activeLesson.content_type || 'text').toUpperCase()}</Badge>
              <Badge tone="amber">{activeLesson.skill_tag}</Badge>
              <Badge tone="slate">{activeLesson.duration_minutes} min</Badge>
            </div>
            <p className="text-xs text-[#57534E]">{activeLesson.description}</p>
            <div className="rounded-xl bg-[#FAF8F4] p-4 leading-relaxed text-[#1C1917]">
              {activeLesson.content_body}
            </div>
            {Array.isArray(activeLesson.learning_objectives) && activeLesson.learning_objectives.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#78716C]">Key Takeaways</p>
                <ul className="list-disc space-y-1 pl-5 text-xs text-[#57534E]">
                  {activeLesson.learning_objectives.map((obj: string, i: number) => <li key={i}>{obj}</li>)}
                </ul>
              </div>
            )}
            <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
              <Button variant="outline" size="sm" onClick={() => setActiveLesson(null)}>Close</Button>
              {progress[activeLesson.id]?.status !== 'completed' && (
                <Button size="sm" onClick={() => markComplete(activeLesson.id, activeLesson.title)}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Complete & Update Growth Plan
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

/* ---------------- Worker Equity & Welfare View ---------------- */
export const WorkerWelfarePage: React.FC = () => {
  const { data: equity } = useQuery<any>({ queryKey: ['worker-equity'], queryFn: () => apiRequest('/analytics/equity') });
  const { data: welfare } = useQuery<any>({ queryKey: ['worker-welfare'], queryFn: () => apiRequest('/welfare/alerts') });
  const { data: bookings = [] } = useQuery<Booking[]>({ queryKey: ['bookings'], queryFn: () => apiRequest('/bookings') });

  const completedJobs = bookings.filter((b) => b.status === 'COMPLETED');
  const totalEarned = completedJobs.reduce((sum, b) => sum + (b.agreed_amount || 0), 0);
  const byCategory = Object.values(
    completedJobs.reduce<Record<string, { category: string; count: number; total: number }>>((acc, b) => {
      const cat = b.category_name || 'Local Service';
      if (!acc[cat]) acc[cat] = { category: cat, count: 0, total: 0 };
      acc[cat].count += 1;
      acc[cat].total += b.agreed_amount || 0;
      return acc;
    }, {})
  );

  const exportEarningsCsv = () => {
    const header = ['Reference', 'Date', 'Title', 'Category', 'Locality', 'Amount (INR)', 'Status'];
    const rows = completedJobs.map((b) => [
      b.reference_code,
      b.scheduled_date,
      `"${(b.title || '').replace(/"/g, '""')}"`,
      `"${(b.category_name || '').replace(/"/g, '""')}"`,
      `"${(b.locality || '').replace(/"/g, '""')}"`,
      String(b.agreed_amount || 0),
      b.status,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gig-connect-earnings-${new Date().toISOString().slice(0, 7)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader title="Opportunity Distribution & Welfare" subtitle="Transparent insight into cooperative fairness and operational well-being indicators." />
      {equity && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <StatCard label="Cooperative Fairness Index" value={`${equity.fairness_index_percent}%`} icon={<Scale className="h-5 w-5" />} />
          <StatCard label="My Offers Received" value={equity.my_stats?.jobs_offered ?? 0} icon={<Briefcase className="h-5 w-5" />} accent="amber" />
          <StatCard label="Avg Peer Offers" value={equity.average_offers_per_worker} icon={<CheckCircle2 className="h-5 w-5" />} accent="emerald" />
        </div>
      )}

      {/* Printable Cooperative Earnings Statement */}
      <Card className="mb-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#1C1917]">Cooperative Earnings Statement</h3>
            <p className="text-xs text-[#57534E]">
              Live summary from your completed bookings • Total Earned: <strong className="text-[#14532D]">₹{totalEarned.toLocaleString('en-IN')}</strong> ({completedJobs.length} completed)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={exportEarningsCsv} disabled={completedJobs.length === 0}>
              Export CSV
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              Print / Save PDF
            </Button>
          </div>
        </div>
        {completedJobs.length === 0 ? (
          <p className="text-xs text-slate-500">No completed jobs recorded yet. Completed jobs will appear automatically in your monthly statement.</p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {byCategory.map((c) => (
                <span key={c.category} className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-[#14532D]">
                  {c.category}: <strong>{c.count}</strong> job{c.count > 1 ? 's' : ''} · <strong>₹{c.total.toLocaleString('en-IN')}</strong>
                </span>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead className="border-b border-stone-200 text-[11px] uppercase text-stone-500">
                  <tr>
                    <th className="py-2 pr-3">Ref</th>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Job</th>
                    <th className="py-2 pr-3">Locality</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-700">
                  {completedJobs.map((b) => (
                    <tr key={b.id}>
                      <td className="py-2 pr-3 font-mono text-[11px] text-stone-500">{b.reference_code}</td>
                      <td className="py-2 pr-3 tabular-nums">{b.scheduled_date}</td>
                      <td className="py-2 pr-3 font-medium text-[#1C1917]">{b.title}</td>
                      <td className="py-2 pr-3">{b.locality}</td>
                      <td className="py-2 text-right tabular-nums font-semibold text-[#14532D]">₹{(b.agreed_amount || 0).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Card>

      <AlertBanner tone="info" className="mb-4">{welfare?.disclaimer}</AlertBanner>
      <div className="space-y-3">
        {(welfare?.items || []).length === 0 ? (
          <Card><p className="text-sm text-slate-600">No open operational welfare alerts for your account.</p></Card>
        ) : (
          welfare.items.map((a: any) => (
            <Card key={a.id}>
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#B45309]" />
                <span className="text-sm font-semibold">{a.alert_type.replace(/_/g, ' ').toUpperCase()}</span>
                <Badge tone={a.severity === 'high' ? 'red' : 'amber'}>{a.severity}</Badge>
              </div>
              <p className="mt-1.5 text-sm text-slate-700">{a.reason}</p>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

/* ---------------- Worker Skills & Availability Profile ---------------- */
export const WorkerProfilePage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: profile } = useQuery<Worker>({ queryKey: ['worker-profile'], queryFn: () => apiRequest('/workers/me/profile') });
  const { data: categories = [] } = useQuery<ServiceCategory[]>({ queryKey: ['categories'], queryFn: () => apiRequest('/services/categories') });
  const [catId, setCatId] = useState('');
  const [skillName, setSkillName] = useState('');
  const [proficiency, setProficiency] = useState('intermediate');
  const [portfolioTitle, setPortfolioTitle] = useState('');
  const [editRate, setEditRate] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editHeadline, setEditHeadline] = useState('');
  const [editing, setEditing] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [showIdCard, setShowIdCard] = useState(false);
  const [leaveDate, setLeaveDate] = useState('');
  const [leaveNote, setLeaveNote] = useState('');
  const [leaves, setLeaves] = useState<{ date: string; note: string }[]>(() => {
    try {
      const saved = localStorage.getItem('gig_connect_worker_leaves');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [shiftBusy, setShiftBusy] = useState<string | null>(null);
  const [certUploading, setCertUploading] = useState(false);

  const handleCertUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCertUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await apiRequest('/workers/me/certificates', { method: 'POST', body: formData });
      setSavedMsg(`Certificate "${file.name}" uploaded for cooperative review.`);
      await queryClient.invalidateQueries({ queryKey: ['worker-profile'] });
    } catch (err: any) {
      setSavedMsg(err?.message || 'Could not upload certificate. Allowed: PDF, PNG, JPG.');
    } finally {
      setCertUploading(false);
      e.target.value = '';
    }
  };

  const SHIFT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const SHIFT_WINDOWS = [
    { key: 'morning', label: 'Morning', range: '08:00–12:00', start: '08:00', end: '12:00' },
    { key: 'afternoon', label: 'Afternoon', range: '12:00–16:00', start: '12:00', end: '16:00' },
    { key: 'evening', label: 'Evening', range: '16:00–20:00', start: '16:00', end: '20:00' },
  ];

  const toggleShift = async (dayIdx: number, start: string, end: string) => {
    const key = `${dayIdx}-${start}-${end}`;
    setShiftBusy(key);
    try {
      const existing = (profile?.availability_slots || []).find(
        (s) => s.day_of_week === dayIdx && s.start_time === start && s.end_time === end && s.is_active
      );
      if (existing) {
        await apiRequest(`/workers/me/availability/${existing.id}`, { method: 'DELETE' });
        setSavedMsg('Shift slot removed from your weekly schedule.');
      } else {
        await apiRequest('/workers/me/availability', {
          method: 'POST',
          body: JSON.stringify({ day_of_week: dayIdx, start_time: start, end_time: end }),
        });
        setSavedMsg('Shift slot saved to your weekly schedule.');
      }
      await queryClient.invalidateQueries({ queryKey: ['worker-profile'] });
    } finally {
      setShiftBusy(null);
    }
  };

  const addLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveDate) return;
    const next = [...leaves, { date: leaveDate, note: leaveNote.trim() || 'Personal leave (no penalty)' }];
    setLeaves(next);
    localStorage.setItem('gig_connect_worker_leaves', JSON.stringify(next));
    setLeaveDate('');
    setLeaveNote('');
    setSavedMsg('Leave date blocked — zero cooperative penalty applied.');
  };

  const removeLeave = (idx: number) => {
    const next = leaves.filter((_, i) => i !== idx);
    setLeaves(next);
    localStorage.setItem('gig_connect_worker_leaves', JSON.stringify(next));
  };

  const addSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catId || !skillName) return;
    await apiRequest('/workers/me/skills', {
      method: 'POST',
      body: JSON.stringify({ category_id: catId, skill_name: skillName, proficiency_level: proficiency, years_experience: 2 }),
    });
    setSkillName('');
    setSavedMsg('Skill added to your cooperative profile.');
    queryClient.invalidateQueries({ queryKey: ['worker-profile'] });
  };

  const removeSkill = async (id: string) => {
    await apiRequest(`/workers/me/skills/${id}`, { method: 'DELETE' });
    queryClient.invalidateQueries({ queryKey: ['worker-profile'] });
  };

  const addPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !portfolioTitle.trim()) return;
    const next = [...(profile.portfolio_items || []), { title: portfolioTitle.trim(), year: new Date().getFullYear() }];
    await apiRequest('/workers/me/profile', {
      method: 'PUT',
      body: JSON.stringify({ portfolio_items: next }),
    });
    setPortfolioTitle('');
    setSavedMsg('Portfolio item added.');
    queryClient.invalidateQueries({ queryKey: ['worker-profile'] });
  };

  const saveProfileDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/workers/me/profile', {
      method: 'PUT',
      body: JSON.stringify({
        headline: editHeadline,
        bio: editBio,
        hourly_rate: Number(editRate) > 0 ? Number(editRate) : undefined,
      }),
    });
    setEditing(false);
    setSavedMsg('Profile updated successfully.');
    queryClient.invalidateQueries({ queryKey: ['worker-profile'] });
  };

  if (!profile) return <LoadingState />;
  const memberCode = `GC-${profile.locality.slice(0, 3).toUpperCase()}-${profile.id.slice(0, 4).toUpperCase()}`;

  return (
    <div>
      <PageHeader
        title="Skills & Profile Settings"
        subtitle={`Locality: ${profile.locality} • Hourly Rate: ₹${profile.hourly_rate}`}
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEditHeadline(profile.headline || '');
                setEditBio(profile.bio || '');
                setEditRate(String(profile.hourly_rate));
                setEditing((v) => !v);
              }}
            >
              {editing ? 'Cancel Edit' : 'Edit Profile'}
            </Button>
            <Button size="sm" onClick={() => setShowIdCard(true)}>
              <Award className="h-4 w-4" /> View Cooperative ID Card
            </Button>
          </>
        }
      />

      {savedMsg && <AlertBanner tone="success" className="mb-4">{savedMsg}</AlertBanner>}

      {editing && (
        <Card className="mb-6">
          <h3 className="mb-3 text-sm font-bold text-[#0F172A]">Edit Cooperative Profile</h3>
          <form onSubmit={saveProfileDetails} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <input value={editHeadline} onChange={(e) => setEditHeadline(e.target.value)} placeholder="Professional headline" className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2" />
              <input type="number" min={50} value={editRate} onChange={(e) => setEditRate(e.target.value)} placeholder="Hourly rate (₹)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <textarea rows={2} value={editBio} onChange={(e) => setEditBio(e.target.value)} placeholder="Short bio describing your experience..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <Button type="submit" size="sm">Save Changes</Button>
          </form>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h3 className="mb-3 text-sm font-bold text-[#0F172A]">My Skills</h3>
          <div className="mb-4 flex flex-wrap gap-2">
            {profile.skills.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                {s.skill_name} ({s.proficiency_level})
                <button type="button" onClick={() => removeSkill(s.id)} className="text-emerald-700 hover:text-red-600" title="Remove skill">×</button>
              </span>
            ))}
          </div>
          <form onSubmit={addSkill} className="space-y-3 border-t border-slate-100 pt-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <select required value={catId} onChange={(e) => setCatId(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">Select Category...</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={proficiency} onChange={(e) => setProficiency(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="certified">Certified</option>
              </select>
            </div>
            <input required value={skillName} onChange={(e) => setSkillName(e.target.value)} placeholder="Specific skill (e.g. Solar inverter wiring)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <Button type="submit" size="sm">Add Skill</Button>
          </form>
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-bold text-[#0F172A]">Work Portfolio & Verification</h3>
          <p className="text-sm text-slate-600">Status: <StatusBadge status={profile.verification_status} /></p>
          <p className="mt-1.5 text-sm text-slate-600">Areas: {(profile.service_areas || []).join(', ')}</p>
          <p className="mt-1.5 font-mono text-xs text-[#14532D]">Member ID: <strong>{memberCode}</strong></p>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Past Work Highlights</p>
            <ul className="mb-3 space-y-1.5 text-xs text-slate-700">
              {(profile.portfolio_items || []).map((item, i) => (
                <li key={i} className="flex justify-between rounded bg-[#FAF8F4] px-2.5 py-1.5">
                  <span>{item.title}</span>
                  <span className="text-slate-400">{item.year}</span>
                </li>
              ))}
            </ul>
            <form onSubmit={addPortfolio} className="flex gap-2">
              <input value={portfolioTitle} onChange={(e) => setPortfolioTitle(e.target.value)} placeholder="Add completed job highlight..." className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
              <Button type="submit" size="sm" variant="outline">Add</Button>
            </form>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Trade Certificates &amp; ID Proofs</p>
              <Badge tone={profile.verification_status === 'verified' ? 'green' : 'amber'}>
                {profile.verification_status === 'verified' ? 'Verified' : 'Pending Review'}
              </Badge>
            </div>
            {(profile.certificates || []).length === 0 ? (
              <p className="mb-2 text-xs text-slate-500">No documents uploaded yet. Upload a PDF, JPG, or PNG to speed up verification.</p>
            ) : (
              <ul className="mb-3 space-y-1.5 text-xs">
                {(profile.certificates || []).map((c, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-2 rounded bg-[#FAF8F4] px-2.5 py-1.5">
                    <span className="truncate font-medium text-[#1C1917]">{c.filename}</span>
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 font-semibold text-[#14532D] hover:underline"
                    >
                      Preview
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-[#14532D]/40 bg-emerald-50/40 px-3 py-1.5 text-xs font-semibold text-[#14532D] transition-colors hover:bg-emerald-50">
              <span>{certUploading ? 'Uploading...' : '+ Upload Certificate / ID'}</span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={handleCertUpload}
                disabled={certUploading}
                className="hidden"
              />
            </label>
          </div>
        </Card>
      </div>

      {/* Weekly Availability Shift Grid */}
      <Card className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-[#1C1917]">Weekly Availability Shift Grid</h3>
            <p className="text-xs text-[#57534E]">Click any shift to toggle when customers can book you. Saved directly to the database.</p>
          </div>
          <Badge tone="blue">{(profile.availability_slots || []).filter((s) => s.is_active).length} active shifts</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-separate border-spacing-1.5 text-center text-xs">
            <thead>
              <tr>
                <th className="w-28 text-left text-[11px] font-bold uppercase tracking-wider text-stone-500">Shift</th>
                {SHIFT_DAYS.map((d) => (
                  <th key={d} className="text-[11px] font-bold uppercase tracking-wider text-stone-600">{d}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SHIFT_WINDOWS.map((win) => (
                <tr key={win.key}>
                  <td className="pr-2 text-left">
                    <p className="font-semibold text-[#1C1917]">{win.label}</p>
                    <p className="text-[10px] text-stone-500">{win.range}</p>
                  </td>
                  {SHIFT_DAYS.map((_, dayIdx) => {
                    const active = (profile.availability_slots || []).some(
                      (s) => s.day_of_week === dayIdx && s.start_time === win.start && s.end_time === win.end && s.is_active
                    );
                    const cellKey = `${dayIdx}-${win.start}-${win.end}`;
                    return (
                      <td key={cellKey}>
                        <button
                          type="button"
                          disabled={shiftBusy === cellKey}
                          onClick={() => toggleShift(dayIdx, win.start, win.end)}
                          className={`w-full rounded-lg border py-2 text-[11px] font-semibold transition-all disabled:opacity-50 ${
                            active
                              ? 'border-[#14532D] bg-[#14532D] text-white shadow-sm hover:bg-[#166534]'
                              : 'border-stone-200 bg-[#FAF8F4] text-stone-500 hover:border-[#16A34A] hover:text-[#14532D]'
                          }`}
                        >
                          {shiftBusy === cellKey ? '…' : active ? 'Open' : 'Off'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Zero-Penalty Leave / Time-Off Dates */}
      <Card className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-[#1C1917]">Leave &amp; Time-Off Dates</h3>
            <p className="text-xs text-[#57534E]">Block festivals, rest days, or family events — zero penalty applied.</p>
          </div>
          <Badge tone="green">Penalty-Free</Badge>
        </div>
        {leaves.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {leaves.map((lv, idx) => (
              <span key={idx} className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-[#92400E]">
                {lv.date} · {lv.note}
                <button type="button" onClick={() => removeLeave(idx)} className="hover:text-red-600">×</button>
              </span>
            ))}
          </div>
        )}
        <form onSubmit={addLeave} className="flex flex-wrap gap-2">
          <input type="date" required value={leaveDate} onChange={(e) => setLeaveDate(e.target.value)} className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs" />
          <input value={leaveNote} onChange={(e) => setLeaveNote(e.target.value)} placeholder="Reason (optional, e.g. Festival)" className="flex-1 min-w-[180px] rounded-lg border border-stone-300 px-3 py-1.5 text-xs" />
          <Button type="submit" size="sm" variant="outline">Block Date</Button>
        </form>
      </Card>

      {/* Printable Cooperative Worker ID Card Modal */}
      <Modal open={showIdCard} title="Digital Cooperative Member ID" onClose={() => setShowIdCard(false)}>
        <div className="overflow-hidden rounded-2xl border border-[#D6D3D1] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b-2 border-[#D97706] bg-[#14532D] px-5 py-3.5 text-[#FAF8F4]">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
                GIG CONNECT Cooperative
              </p>
              <p className="font-display text-sm font-semibold">Official Member Card</p>
            </div>
            <span className="font-mono text-xs font-bold text-[#FCD34D]">{memberCode}</span>
          </div>

          <div className="p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#14532D] font-display text-xl font-semibold text-[#FAF8F4]">
                {profile.full_name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-semibold text-[#1C1917]">{profile.full_name}</p>
                <p className="text-xs text-[#57534E]">{profile.headline}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <StatusBadge status={profile.verification_status} />
                  <span className="text-[11px] font-semibold text-[#14532D]">★ {profile.rating_avg || 'New'}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 divide-x divide-stone-200 rounded-xl bg-[#FAF8F4] py-2.5 text-center text-xs">
              <div>
                <p className="font-bold text-[#1C1917]">{profile.locality}</p>
                <p className="text-[10px] text-stone-500">Locality</p>
              </div>
              <div>
                <p className="tabular-nums font-bold text-[#1C1917]">{profile.completed_jobs}</p>
                <p className="text-[10px] text-stone-500">Jobs Done</p>
              </div>
              <div>
                <p className="tabular-nums font-bold text-[#14532D]">₹{profile.hourly_rate}/hr</p>
                <p className="text-[10px] text-stone-500">Base Rate</p>
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-500">Registered Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {profile.skills.map((s) => (
                  <span key={s.id} className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#14532D]">
                    {s.skill_name}
                  </span>
                ))}
              </div>
            </div>

            <p className="mt-4 border-t border-stone-100 pt-3 text-[10px] text-stone-500">
              Show this digital ID upon arriving at a customer&apos;s home to build immediate cooperative trust.
            </p>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowIdCard(false)}>Close</Button>
          <Button size="sm" onClick={() => window.print()}>Print / Save PDF</Button>
        </div>
      </Modal>
    </div>
  );
};
