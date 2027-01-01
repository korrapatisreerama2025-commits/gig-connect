import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarCheck,
  CheckCircle2,
  Download,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { apiRequest, downloadAuthorizedCsv } from '../../services/api';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { LocalityMap } from '../../components/LocalityMap';
import { DemoWalkthrough } from '../../components/DemoWalkthrough';
import { MatchingWeightSimulator } from '../../components/MatchingWeightSimulator';

const CHART_COLORS = ['#14532D', '#16A34A', '#F59E0B', '#0EA5E9', '#64748B', '#10B981'];

/* ---------------- Admin Overview ---------------- */
export const AdminOverview: React.FC = () => {
  const { data, isLoading } = useQuery<any>({
    queryKey: ['admin-overview'],
    queryFn: () => apiRequest('/analytics/overview'),
  });

  if (isLoading || !data) return <LoadingState />;
  const { kpis, monthly_bookings, category_distribution } = data;

  return (
    <div>
      <PageHeader
        title="Cooperative Admin Dashboard"
        subtitle="Live database-backed overview of bookings, verification queues, equity, and worker welfare."
        actions={
          <Button variant="outline" size="sm" onClick={() => downloadAuthorizedCsv('/analytics/export/bookings-csv', 'gig_connect_bookings.csv')}>
            <Download className="h-4 w-4" /> Export Bookings CSV
          </Button>
        }
      />
      <AlertBanner tone="info" className="mb-6">{data.data_notice}</AlertBanner>
      <DemoWalkthrough />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Users" value={kpis.total_users} icon={<Users className="h-5 w-5" />} hint={`${kpis.total_customers} customers • ${kpis.total_workers} workers`} />
        <StatCard label="Active Workers" value={kpis.active_workers} icon={<CheckCircle2 className="h-5 w-5" />} accent="emerald" hint={`${kpis.pending_verifications} pending verification`} />
        <StatCard label="Total Bookings" value={kpis.total_bookings} icon={<CalendarCheck className="h-5 w-5" />} hint={`${kpis.completed_jobs} completed • ${kpis.pending_requests} pending`} />
        <StatCard label="Open Disputes / Alerts" value={`${kpis.open_disputes} / ${kpis.open_welfare_alerts}`} icon={<ShieldAlert className="h-5 w-5" />} accent="amber" hint={`₹${kpis.total_transaction_volume} recorded volume`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-4 text-sm font-bold text-[#0F172A]">Monthly Bookings & Completed Jobs</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly_bookings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="bookings" name="Bookings" fill="#14532D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#16A34A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h3 className="mb-4 text-sm font-bold text-[#0F172A]">Service Category Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={category_distribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                  {category_distribution.map((_: any, idx: number) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};

/* ---------------- Admin Verifications & User Management ---------------- */
export const AdminVerificationsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: users = [], isLoading } = useQuery<any[]>({
    queryKey: ['admin-users'],
    queryFn: () => apiRequest('/admin/users'),
  });

  const verifyWorker = async (workerProfileId: string, status: 'verified' | 'rejected') => {
    await apiRequest(`/admin/workers/${workerProfileId}/verify`, {
      method: 'PUT',
      body: JSON.stringify({ verification_status: status, notes: `Marked ${status} by cooperative admin.` }),
    });
    queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
  };

  if (isLoading) return <LoadingState />;
  return (
    <div>
      <PageHeader title="Worker Verifications & User Management" subtitle="Verify skilled workers and manage cooperative accounts. Every action is logged." />
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Locality</th>
              <th className="px-4 py-3">Certificates</th>
              <th className="px-4 py-3">Verification</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-[#0F172A]">{u.full_name}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{u.email}</td>
                <td className="px-4 py-3"><Badge tone={u.role === 'admin' ? 'blue' : u.role === 'worker' ? 'green' : 'slate'}>{u.role}</Badge></td>
                <td className="px-4 py-3 text-xs text-slate-600">{u.locality}</td>
                <td className="px-4 py-3 text-xs">
                  {u.worker_profile_id ? (
                    (u.certificates || []).length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {(u.certificates || []).map((c: { filename: string; url: string }, idx: number) => (
                          <a
                            key={idx}
                            href={c.url}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#14532D] hover:underline"
                          >
                            {c.filename}
                          </a>
                        ))}
                      </div>
                    ) : (
                      <span className="text-slate-400">None</span>
                    )
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
                <td className="px-4 py-3">{u.verification_status ? <StatusBadge status={u.verification_status} /> : <span className="text-xs text-slate-400">—</span>}</td>
                <td className="px-4 py-3 text-right">
                  {u.worker_profile_id && u.verification_status === 'pending' && (
                    <div className="flex justify-end gap-2">
                      <Button size="sm" onClick={() => verifyWorker(u.worker_profile_id, 'verified')}>Verify</Button>
                      <Button size="sm" variant="outline" onClick={() => verifyWorker(u.worker_profile_id, 'rejected')}>Reject</Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

/* ---------------- Admin Bookings & Categories ---------------- */
export const AdminBookingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: bookings = [] } = useQuery<any[]>({ queryKey: ['bookings'], queryFn: () => apiRequest('/bookings') });
  const { data: categories = [] } = useQuery<any[]>({ queryKey: ['categories'], queryFn: () => apiRequest('/services/categories') });
  const [name, setName] = useState('');
  const [baseRate, setBaseRate] = useState('350');

  const addCat = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await apiRequest('/services/categories', {
      method: 'POST',
      body: JSON.stringify({ name, slug, description: `${name} cooperative services`, icon: 'wrench', base_rate: Number(baseRate) }),
    });
    setName('');
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  return (
    <div>
      <PageHeader title="Bookings & Service Categories" subtitle="Monitor all cooperative bookings and manage available trade categories." />
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 overflow-x-auto p-0">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Worker</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-2.5 font-mono">{b.reference_code}</td>
                  <td className="px-4 py-2.5 font-medium">{b.title}</td>
                  <td className="px-4 py-2.5">{b.customer_name}</td>
                  <td className="px-4 py-2.5">{b.worker_name || 'Unassigned'}</td>
                  <td className="px-4 py-2.5 font-semibold">₹{b.agreed_amount}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card>
          <h3 className="mb-3 text-sm font-bold text-[#0F172A]">Add Service Category</h3>
          <form onSubmit={addCat} className="space-y-3">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Category name" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input required type="number" value={baseRate} onChange={(e) => setBaseRate(e.target.value)} placeholder="Base rate (₹)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <Button type="submit" size="sm" className="w-full">Add Category</Button>
          </form>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {categories.map((c) => <Badge key={c.id} tone="slate">{c.name}</Badge>)}
          </div>
        </Card>
      </div>
    </div>
  );
};

/* ---------------- Admin Opportunity Equity Audit ---------------- */
export const AdminEquityPage: React.FC = () => {
  const { data, isLoading } = useQuery<any>({ queryKey: ['admin-equity'], queryFn: () => apiRequest('/analytics/equity') });
  if (isLoading || !data) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="Worker Opportunity Equity Audit"
        subtitle="Audit job distribution across workers, categories, and localities without penalizing availability choices."
        actions={
          <Button variant="outline" size="sm" onClick={() => downloadAuthorizedCsv('/analytics/export/equity-csv', 'gig_connect_equity_audit.csv')}>
            <Download className="h-4 w-4" /> Export Equity CSV
          </Button>
        }
      />
      <AlertBanner tone="warning" className="mb-6">{data.interpretation_note}</AlertBanner>

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <StatCard label="Fairness Index" value={`${data.fairness_index_percent}%`} icon={<Scale className="h-5 w-5" />} />
        <StatCard label="Offer Gini" value={data.offer_gini} icon={<Scale className="h-5 w-5" />} hint="0 = equal" accent="emerald" />
        <StatCard label="Earnings Gini" value={data.earnings_gini} icon={<Scale className="h-5 w-5" />} accent="amber" />
        <StatCard label="Potential Imbalances" value={data.potential_imbalances.length} icon={<ShieldAlert className="h-5 w-5" />} accent="red" />
      </div>

      <Card className="mb-6">
        <h3 className="mb-4 text-sm font-bold text-[#0F172A]">Worker Opportunity Comparison (Offered vs Completed)</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.workers}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={55} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="jobs_offered" name="Offers" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              <Bar dataKey="jobs_completed" name="Completed" fill="#14532D" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Worker</th>
              <th className="px-4 py-3">Locality</th>
              <th className="px-4 py-3">Offered</th>
              <th className="px-4 py-3">Completed</th>
              <th className="px-4 py-3">Earnings</th>
              <th className="px-4 py-3">Context Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.workers.map((w: any) => (
              <tr key={w.worker_id}>
                <td className="px-4 py-2.5 font-semibold">{w.name}</td>
                <td className="px-4 py-2.5">{w.locality}</td>
                <td className="px-4 py-2.5">{w.jobs_offered}</td>
                <td className="px-4 py-2.5">{w.jobs_completed}</td>
                <td className="px-4 py-2.5 font-medium">₹{w.total_earnings}</td>
                <td className="px-4 py-2.5 text-slate-600">{w.context_note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <MatchingWeightSimulator />
    </div>
  );
};

/* ---------------- Admin Welfare Early-Warning ---------------- */
export const AdminWelfarePage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<any>({ queryKey: ['admin-welfare'], queryFn: () => apiRequest('/welfare/alerts') });
  const [scanMsg, setScanMsg] = useState('');

  const runScan = async () => {
    const res = await apiRequest('/welfare/scan', { method: 'POST' });
    setScanMsg(res.message);
    queryClient.invalidateQueries({ queryKey: ['admin-welfare'] });
  };

  const reviewAlert = async (id: string, status: string) => {
    await apiRequest(`/welfare/alerts/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ review_status: status, admin_notes: `Reviewed as ${status} by cooperative admin.` }),
    });
    queryClient.invalidateQueries({ queryKey: ['admin-welfare'] });
  };

  if (isLoading || !data) return <LoadingState />;
  return (
    <div>
      <PageHeader
        title="Worker Welfare Early-Warning"
        subtitle="Operational indicators requiring human cooperative review."
        actions={<Button size="sm" onClick={runScan}><RefreshCw className="h-4 w-4" /> Run Welfare Scan</Button>}
      />
      <AlertBanner tone="warning" className="mb-4">{data.disclaimer}</AlertBanner>
      {scanMsg && <AlertBanner tone="info" className="mb-4">{scanMsg}</AlertBanner>}

      <div className="space-y-4">
        {data.items.map((a: any) => (
          <Card key={a.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <strong className="text-sm text-[#0F172A]">{a.worker_name} ({a.locality})</strong>
                  <Badge tone={a.severity === 'high' ? 'red' : a.severity === 'medium' ? 'amber' : 'blue'}>{a.severity}</Badge>
                  <StatusBadge status={a.review_status} />
                </div>
                <p className="mt-1.5 text-sm text-slate-700">{a.reason}</p>
                <p className="mt-1 text-xs text-slate-500"><strong>Recommended Action:</strong> {a.recommended_action}</p>
              </div>
              {['open', 'under_review'].includes(a.review_status) && (
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => reviewAlert(a.id, 'resolved')}>Mark Resolved</Button>
                  <Button size="sm" variant="outline" onClick={() => reviewAlert(a.id, 'dismissed')}>Dismiss</Button>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

/* ---------------- Admin Disputes ---------------- */
export const AdminDisputesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: disputes = [], isLoading } = useQuery<any[]>({ queryKey: ['admin-disputes'], queryFn: () => apiRequest('/disputes') });

  const resolve = async (id: string, outcome: 'COMPLETED' | 'CANCELLED') => {
    await apiRequest(`/disputes/${id}/actions`, {
      method: 'POST',
      body: JSON.stringify({
        status: 'resolved',
        notes: `Case resolved by cooperative administrator (${outcome}).`,
        resolution_summary: `Fair mediation completed; booking finalized as ${outcome}.`,
        booking_outcome: outcome,
      }),
    });
    queryClient.invalidateQueries({ queryKey: ['admin-disputes'] });
  };

  if (isLoading) return <LoadingState />;
  return (
    <div>
      <PageHeader title="Dispute Management & Evidence Review" subtitle="Mediate customer-worker concerns with full action history." />
      <div className="space-y-4">
        {disputes.map((d) => (
          <Card key={d.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#14532D]" />
                  <strong className="text-sm">{d.booking_ref}: {d.reason}</strong>
                  <StatusBadge status={d.status} />
                </div>
                <p className="mt-1.5 text-sm text-slate-700">{d.description}</p>
                {d.resolution_summary && <p className="mt-1 text-xs font-medium text-emerald-700">Resolution: {d.resolution_summary}</p>}
              </div>
              {['open', 'investigating', 'awaiting_info'].includes(d.status) && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => resolve(d.id, 'COMPLETED')}>Resolve (Complete)</Button>
                  <Button size="sm" variant="outline" onClick={() => resolve(d.id, 'CANCELLED')}>Resolve (Cancel)</Button>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

/* ---------------- Admin Demand Forecasting ---------------- */
export const AdminDemandPage: React.FC = () => {
  const { data, isLoading } = useQuery<any>({ queryKey: ['admin-demand'], queryFn: () => apiRequest('/demand/forecast') });
  if (isLoading || !data) return <LoadingState />;

  const points = data.localities.map((l: any) => ({
    label: l.locality,
    sublabel: `Forecast: ${l.forecast_next_month} requests • Suggested workers: ${l.suggested_worker_capacity}`,
    lat: l.latitude,
    lon: l.longitude,
    radius: Math.min(20, Math.max(8, l.forecast_next_month / 5)),
    color: l.unfulfilled_requests > 5 ? '#F59E0B' : '#16A34A',
  }));

  return (
    <div>
      <PageHeader title="Hyperlocal Demand Forecasting" subtitle="Baseline moving-average projections and suggested cooperative worker capacity." />
      <AlertBanner tone="info" className="mb-6">{data.model_note}</AlertBanner>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-4 text-sm font-bold text-[#0F172A]">Monthly Demand vs Fulfilled</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.monthly_totals}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="requests" stroke="#14532D" strokeWidth={2} />
                <Line type="monotone" dataKey="fulfilled" stroke="#16A34A" strokeWidth={2} />
                <Line type="monotone" dataKey="unfulfilled" stroke="#F59E0B" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h3 className="mb-4 text-sm font-bold text-[#0F172A]">Locality Demand Heatmap</h3>
          <LocalityMap points={points} height={256} />
        </Card>
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Locality</th>
              <th className="px-4 py-3">Historical Requests</th>
              <th className="px-4 py-3">Unfulfilled</th>
              <th className="px-4 py-3">Current Workers</th>
              <th className="px-4 py-3">Next-Month Forecast</th>
              <th className="px-4 py-3">Suggested Capacity</th>
              <th className="px-4 py-3">Confidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.localities.map((l: any) => (
              <tr key={l.locality}>
                <td className="px-4 py-2.5 font-semibold">{l.locality}</td>
                <td className="px-4 py-2.5">{l.historical_requests}</td>
                <td className="px-4 py-2.5 text-amber-700">{l.unfulfilled_requests}</td>
                <td className="px-4 py-2.5">{l.available_workers}</td>
                <td className="px-4 py-2.5 font-bold text-[#14532D]">{l.forecast_next_month}</td>
                <td className="px-4 py-2.5">{l.suggested_worker_capacity} workers</td>
                <td className="px-4 py-2.5"><Badge tone="slate">{l.confidence}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

/* ---------------- Admin Learning & Assessments ---------------- */
export const AdminLearningPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: resources = [] } = useQuery<any[]>({ queryKey: ['learning-resources'], queryFn: () => apiRequest('/learning/resources') });
  const { data: assessments = [] } = useQuery<any[]>({ queryKey: ['assessments'], queryFn: () => apiRequest('/assessments') });
  const [title, setTitle] = useState('');
  const [skillTag, setSkillTag] = useState('workplace-safety');
  const [body, setBody] = useState('');

  const createRes = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/learning/resources', {
      method: 'POST',
      body: JSON.stringify({ title, skill_tag: skillTag, content_type: 'text', language: 'en', duration_minutes: 8, description: title, content_body: body }),
    });
    setTitle('');
    setBody('');
    queryClient.invalidateQueries({ queryKey: ['learning-resources'] });
  };

  return (
    <div>
      <PageHeader title="Skill Assessments & Learning Content" subtitle="Manage cooperative micro-learning resources and monitor MCQ modules." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 text-sm font-bold text-[#0F172A]">Active Assessment Modules</h3>
          <div className="space-y-2">
            {assessments.map((a) => (
              <div key={a.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                <p className="font-semibold text-[#0F172A]">{a.title}</p>
                <p className="text-slate-500">{a.topic} • {a.question_count} questions</p>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="mb-3 text-sm font-bold text-[#0F172A]">Add Learning Resource</h3>
          <form onSubmit={createRes} className="space-y-3">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Resource title" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input required value={skillTag} onChange={(e) => setSkillTag(e.target.value)} placeholder="Skill tag (e.g. pipe-fitting)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <textarea required rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Lesson summary..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <Button type="submit" size="sm">Publish Resource</Button>
          </form>
          <p className="mt-4 text-xs text-slate-500">{resources.length} active curated resources published.</p>
        </Card>
      </div>
    </div>
  );
};

/* ---------------- Admin Audit Logs & Broadcast ---------------- */
export const AdminAuditLogsPage: React.FC = () => {
  const { data: logs = [] } = useQuery<any[]>({ queryKey: ['audit-logs'], queryFn: () => apiRequest('/admin/audit-logs?limit=80') });
  const { data: readiness } = useQuery<any>({ queryKey: ['health-ready'], queryFn: () => apiRequest('/health/ready') });
  const integrations = readiness?.integrations;
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sentInfo, setSentInfo] = useState('');

  const sendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest('/admin/notifications/broadcast', {
      method: 'POST',
      body: JSON.stringify({ title, message, target_role: 'all' }),
    });
    setSentInfo(`Broadcast sent to ${res.sent_count} user(s).`);
    setTitle('');
    setMessage('');
  };

  return (
    <div>
      <PageHeader title="Audit Logs, Reports & Integrations" subtitle="Full traceability of cooperative governance actions and external adapter status." />
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 text-sm font-bold text-[#0F172A]">Broadcast Cooperative Notification</h3>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {[
              {
                label: 'Monsoon Safety',
                title: 'Monsoon Electrical & Travel Safety Advisory',
                message: 'Please carry insulated gloves, avoid exposed outdoor wiring during heavy rain, and confirm arrival times with customers.',
              },
              {
                label: 'Skill Workshop',
                title: 'Free Weekend Skill-Upgrade Workshop',
                message: 'Join this Saturday’s hands-on cooperative session on safe appliance diagnostics and customer communication. Zero fees.',
              },
              {
                label: 'Co-op Meeting',
                title: 'Monthly Cooperative General Body Meeting',
                message: 'All workers and members are invited to review fairness audits, rate guides, and locality demand plans this Sunday at 10 AM.',
              },
              {
                label: 'New Trade',
                title: 'Onboarding New Local Skilled Trades',
                message: 'We are welcoming solar technicians, RO filter specialists, and painters in Madhapur, Gachibowli, and Secunderabad.',
              },
            ].map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => {
                  setTitle(tpl.title);
                  setMessage(tpl.message);
                }}
                className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-[#14532D] transition-colors hover:bg-emerald-100"
              >
                + {tpl.label}
              </button>
            ))}
          </div>
          {sentInfo && <AlertBanner tone="success" className="mb-3">{sentInfo}</AlertBanner>}
          <form onSubmit={sendBroadcast} className="space-y-3">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Announcement title" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <textarea required rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Message to customers and workers..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <Button type="submit" size="sm">Send In-App Broadcast</Button>
          </form>
        </Card>
        <Card>
          <h3 className="mb-3 text-sm font-bold text-[#0F172A]">External Service Adapter Status</h3>
          {integrations && (
            <div className="space-y-2 text-xs">
              {Object.entries(integrations).map(([k, v]: [string, any]) => (
                <div key={k} className="flex items-center justify-between rounded border border-slate-200 p-2.5">
                  <span className="font-semibold uppercase">{k.replace('_', ' ')}</span>
                  <Badge tone={v.configured ? 'green' : 'amber'}>{v.mode}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-2 font-mono text-slate-500">{l.created_at?.slice(0, 19).replace('T', ' ')}</td>
                <td className="px-4 py-2 font-medium">{l.actor_name}</td>
                <td className="px-4 py-2">{l.actor_role}</td>
                <td className="px-4 py-2 font-mono text-[#14532D]">{l.action}</td>
                <td className="px-4 py-2">{l.entity_type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};
