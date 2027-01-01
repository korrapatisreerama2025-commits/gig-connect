import React, { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarCheck,
  CheckCircle2,
  Columns3,
  Download,
  Heart,
  LocateFixed,
  MapPin,
  MessageSquare,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Booking, MatchRecommendation, Quotation, ServiceCategory, Worker } from '../../types';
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
import { LocalityMap } from '../../components/LocalityMap';
import { VoiceSearchButton } from '../../components/VoiceSearchButton';
import { BookingCalendar } from '../../components/BookingCalendar';
import { DetectedLocation, detectBrowserLocation } from '../../utils/location';
import { BeforeAfterSlider } from '../../components/BeforeAfterSlider';
import { PhotoAnnotator } from '../../components/PhotoAnnotator';
import { downloadBookingIcs } from '../../utils/calendar';

/* ---------------- Customer Overview ---------------- */
export const CustomerOverview: React.FC = () => {
  const { user } = useAuth();
  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ['bookings'],
    queryFn: () => apiRequest('/bookings'),
  });
  const { data: categories = [] } = useQuery<ServiceCategory[]>({
    queryKey: ['categories'],
    queryFn: () => apiRequest('/services/categories'),
  });

  const active = bookings.filter((b) => !['COMPLETED', 'CANCELLED'].includes(b.status));
  const completed = bookings.filter((b) => b.status === 'COMPLETED');

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.full_name.split(' ')[0]}`}
        subtitle="Search verified local workers, track active bookings, or generate an AI-assisted draft quote."
        actions={
          <>
            <Link to="/customer/services?available=1">
              <Button className="bg-[#B45309] text-white hover:bg-[#92400E]">
                Need Help Now?
              </Button>
            </Link>
            <Link to="/customer/request"><Button variant="secondary"><Sparkles className="h-4 w-4" /> AI Estimate & Request</Button></Link>
            <Link to="/customer/services"><Button><Search className="h-4 w-4" /> Find Services</Button></Link>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Bookings" value={bookings.length} icon={<CalendarCheck className="h-5 w-5" />} />
        <StatCard label="Active Requests" value={active.length} icon={<MapPin className="h-5 w-5" />} accent="amber" />
        <StatCard label="Completed Jobs" value={completed.length} icon={<CheckCircle2 className="h-5 w-5" />} accent="emerald" />
        <StatCard label="Service Categories" value={categories.length} icon={<Search className="h-5 w-5" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#0F172A]">Active & Recent Bookings</h2>
            <Link to="/customer/bookings" className="text-xs font-semibold text-[#14532D] hover:underline">View all</Link>
          </div>
          {isLoading ? (
            <LoadingState />
          ) : bookings.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No bookings yet. Start by finding a service!</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {bookings.slice(0, 5).map((b) => (
                <Link key={b.id} to={`/customer/bookings/${b.id}`} className="flex items-center justify-between py-3 hover:bg-slate-50">
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">{b.title}</p>
                    <p className="text-xs text-slate-500">{b.reference_code} • {b.locality} • {b.scheduled_date}</p>
                  </div>
                  <StatusBadge status={b.status} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-base font-semibold text-[#0F172A]">Popular Local Categories</h2>
          <div className="grid grid-cols-2 gap-3">
            {categories.slice(0, 6).map((c) => (
              <Link
                key={c.id}
                to={`/customer/services?category=${c.id}`}
                className="rounded-lg border border-slate-200 p-3 transition-colors hover:border-[#16A34A] hover:bg-emerald-50/40"
              >
                <p className="text-sm font-semibold text-[#0F172A]">{c.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">From ₹{c.base_rate}</p>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

/* ---------------- Customer Service Discovery ---------------- */
export const CustomerServicesPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState(params.get('category') || '');
  const [locality, setLocality] = useState('');
  const [availableOnly, setAvailableOnly] = useState(params.get('available') === '1');
  const [userCoords, setUserCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [detectedLoc, setDetectedLoc] = useState<DetectedLocation | null>(null);
  const [radiusKm, setRadiusKm] = useState('');
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState('');
  const [profileWorker, setProfileWorker] = useState<Worker | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const toggleCompare = (workerId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(workerId)) return prev.filter((id) => id !== workerId);
      if (prev.length >= 3) return prev;
      return [...prev, workerId];
    });
  };

  const openWorkerProfile = async (workerId: string) => {
    const detail = await apiRequest<Worker>(`/workers/${workerId}`);
    setProfileWorker(detail);
  };

  const { data: categories = [] } = useQuery<ServiceCategory[]>({
    queryKey: ['categories'],
    queryFn: () => apiRequest('/services/categories'),
  });

  const handleDetectLocation = async () => {
    setLocError('');
    setLocLoading(true);
    try {
      const loc = await detectBrowserLocation();
      setDetectedLoc(loc);
      setUserCoords({ lat: loc.lat, lon: loc.lon });
      setLocality('');
    } catch (err: any) {
      setLocError(err?.message || 'Unable to detect your location right now.');
    } finally {
      setLocLoading(false);
    }
  };

  const queryStr = new URLSearchParams({
    ...(search ? { search } : {}),
    ...(categoryId ? { category_id: categoryId } : {}),
    ...(locality ? { locality } : {}),
    ...(availableOnly ? { available_only: 'true' } : {}),
    ...(userCoords ? { lat: String(userCoords.lat), lon: String(userCoords.lon) } : {}),
    ...(userCoords && radiusKm ? { radius_km: radiusKm } : {}),
  }).toString();

  const { data, isLoading } = useQuery<{ total: number; items: Worker[] }>({
    queryKey: ['workers', queryStr],
    queryFn: () => apiRequest(`/workers?${queryStr}`),
  });

  const workers = data?.items || [];
  const compareWorkers = workers.filter((w) => compareIds.includes(w.id));
  const lowestRate = compareWorkers.length > 0 ? Math.min(...compareWorkers.map((w) => w.hourly_rate)) : null;
  const highestRating = compareWorkers.length > 0 ? Math.max(...compareWorkers.map((w) => w.rating_avg || 0)) : null;
  const mapPoints = [
    ...(userCoords
      ? [
          {
            label: detectedLoc ? `You are in ${detectedLoc.area}` : 'You are here',
            sublabel: detectedLoc ? detectedLoc.displayLabel : `${userCoords.lat.toFixed(4)}, ${userCoords.lon.toFixed(4)}`,
            lat: userCoords.lat,
            lon: userCoords.lon,
            color: '#0284C7',
            radius: 10,
          },
        ]
      : []),
    ...workers
      .filter((w) => w.latitude && w.longitude)
      .map((w) => ({
        label: w.full_name,
        sublabel: `${w.locality} • ₹${w.hourly_rate}/hr${w.distance_km != null ? ` • ${w.distance_km} km away` : ''}`,
        lat: w.latitude as number,
        lon: w.longitude as number,
        color: w.is_available ? '#16A34A' : '#64748b',
      })),
  ];

  const handleToggleFav = async (workerId: string) => {
    await apiRequest(`/customers/me/favorites/${workerId}`, { method: 'POST' });
    queryClient.invalidateQueries({ queryKey: ['customer-profile'] });
  };

  return (
    <div>
      <PageHeader
        title="Find Local Cooperative Workers"
        subtitle="Filter by skill, locality, or availability — or use voice search for hands-free discovery."
      />

      <Card className="mb-6">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="flex gap-2 md:col-span-4">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search worker name or skill..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <VoiceSearchButton onResult={(text) => setSearch(text)} />
          </div>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-3"
          >
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select
            value={locality}
            onChange={(e) => {
              setLocality(e.target.value);
              if (e.target.value) setUserCoords(null);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-3"
          >
            <option value="">All Localities</option>
            {['Madhapur', 'Gachibowli', 'Kukatpally', 'Secunderabad', 'LB Nagar', 'Banjara Hills'].map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 md:col-span-2">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="rounded border-slate-300 text-[#14532D]"
            />
            Available only
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3">
          <Button
            type="button"
            size="sm"
            variant={userCoords ? 'secondary' : 'outline'}
            onClick={handleDetectLocation}
            disabled={locLoading}
          >
            <LocateFixed className={`h-3.5 w-3.5 ${locLoading ? 'animate-spin' : ''}`} />
            {locLoading ? 'Detecting location...' : userCoords ? 'Location Detected' : 'Detect My Location'}
          </Button>

          {userCoords && (
            <>
              <select
                value={radiusKm}
                onChange={(e) => setRadiusKm(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="">Any distance</option>
                <option value="5">Within 5 km</option>
                <option value="10">Within 10 km</option>
                <option value="25">Within 25 km</option>
                <option value="100">Within 100 km</option>
              </select>
              <Badge tone="blue">
                {detectedLoc ? `${detectedLoc.displayLabel}` : `${userCoords.lat.toFixed(3)}, ${userCoords.lon.toFixed(3)}`} (sorted nearest first)
              </Badge>
              <button
                type="button"
                onClick={() => {
                  setUserCoords(null);
                  setDetectedLoc(null);
                  setRadiusKm('');
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline"
              >
                Clear
              </button>
            </>
          )}
          {locError && <span className="text-xs font-medium text-red-600">{locError}</span>}
        </div>

        {detectedLoc && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-900">
            <div>
              <p className="font-semibold">
                <MapPin className="mr-1 inline h-3.5 w-3.5 text-sky-700" />
                Showing results relevant to <span className="underline">{detectedLoc.displayLabel}</span>
                {detectedLoc.matchedSeedLocality && ` (matched Hyderabad zone: ${detectedLoc.matchedSeedLocality})`}
              </p>
              <p className="mt-0.5 text-[11px] text-sky-800">
                {(() => {
                  const within25 = workers.filter((w) => w.distance_km != null && w.distance_km <= 25).length;
                  const within5 = workers.filter((w) => w.distance_km != null && w.distance_km <= 5).length;
                  if (within25 > 0) {
                    return `${within5} workers within 5 km · ${within25} within 25 km · sorted nearest first.`;
                  }
                  return `Demo worker records are currently seeded in Hyderabad. Workers below are sorted nearest to ${detectedLoc.area}.`;
                })()}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => navigate(`/customer/request?locality=${encodeURIComponent(detectedLoc.area)}`)}
            >
              Request Service in {detectedLoc.area}
            </Button>
          </div>
        )}
      </Card>

      {mapPoints.length > 0 && (
        <div className="mb-6">
          <LocalityMap points={mapPoints} height={240} />
        </div>
      )}

      {isLoading ? (
        <LoadingState />
      ) : workers.length === 0 ? (
        <EmptyState title="No workers match your filters" description="Try broadening your locality or category selection." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {workers.map((w) => (
            <Card key={w.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openWorkerProfile(w.id)}
                    className="text-left hover:underline"
                  >
                    <h3 className="text-base font-semibold text-[#0F172A]">{w.full_name}</h3>
                    <p className="text-xs text-slate-500">{w.headline}</p>
                  </button>
                  <button onClick={() => handleToggleFav(w.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500" title="Save favorite">
                    <Heart className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <StatusBadge status={w.verification_status} />
                  {w.is_available && <Badge tone="green">Available</Badge>}
                  {w.distance_km != null && <Badge tone="blue">{w.distance_km} km away</Badge>}
                  <Badge tone="amber"><Star className="h-3 w-3" /> {w.rating_avg || 'New'} ({w.rating_count})</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {w.skills.map((s) => (
                    <span key={s.id} className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {s.skill_name}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-xs text-slate-600">
                  <MapPin className="mr-1 inline h-3.5 w-3.5 text-[#16A34A]" />
                  {w.locality} • {w.experience_years} yrs exp • {w.completed_jobs} jobs done
                </p>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="text-sm font-bold text-[#14532D]">₹{w.hourly_rate}/hr</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleCompare(w.id)}
                    disabled={!compareIds.includes(w.id) && compareIds.length >= 3}
                    title={compareIds.includes(w.id) ? 'Remove from comparison' : compareIds.length >= 3 ? 'Compare up to 3 workers' : 'Add to side-by-side comparison'}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      compareIds.includes(w.id)
                        ? 'border-[#14532D] bg-[#14532D] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-[#14532D] hover:text-[#14532D]'
                    }`}
                  >
                    <Columns3 className="h-3 w-3" />
                    {compareIds.includes(w.id) ? 'Added' : 'Compare'}
                  </button>
                  <Button size="sm" variant="outline" onClick={() => openWorkerProfile(w.id)}>
                    Profile
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => navigate(`/customer/request?worker=${w.id}&category=${w.skills[0]?.category_id || ''}`)}
                  >
                    Book
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Detailed Worker Profile & Reviews Modal */}
      <Modal
        open={!!profileWorker}
        title={profileWorker?.full_name || 'Worker Profile'}
        onClose={() => setProfileWorker(null)}
      >
        {profileWorker && (
          <div className="space-y-4 text-sm text-[#44403C]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">{profileWorker.headline}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <StatusBadge status={profileWorker.verification_status} />
                  {profileWorker.is_available && <Badge tone="green">Available</Badge>}
                  <Badge tone="amber"><Star className="h-3 w-3" /> {profileWorker.rating_avg || 'New'} ({profileWorker.rating_count})</Badge>
                </div>
              </div>
              <div className="text-right">
                <p className="tabular-nums text-lg font-extrabold text-[#14532D]">₹{profileWorker.hourly_rate}/hr</p>
                <p className="text-[11px] text-slate-500">{profileWorker.experience_years} yrs exp</p>
              </div>
            </div>

            <p className="rounded-xl bg-[#FAF8F4] p-3.5 text-xs leading-relaxed text-[#1C1917]">
              {profileWorker.bio || 'Verified cooperative member serving local households with fair rates.'}
            </p>

            <div>
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">Skills & Service Areas</p>
              <div className="flex flex-wrap gap-1.5">
                {profileWorker.skills.map((s) => (
                  <Badge key={s.id} tone="slate">{s.skill_name} ({s.proficiency_level})</Badge>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Areas: {(profileWorker.service_areas || [profileWorker.locality]).join(', ')} • {profileWorker.completed_jobs} jobs completed
              </p>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Customer Reviews ({profileWorker.reviews?.length || 0})
              </p>
              {(profileWorker.reviews || []).length === 0 ? (
                <p className="text-xs text-slate-500">No written reviews yet.</p>
              ) : (
                <div className="max-h-40 space-y-2 overflow-y-auto">
                  {profileWorker.reviews!.map((rev) => (
                    <div key={rev.id} className="rounded-lg border border-stone-200 bg-white p-2.5 text-xs">
                      <p className="font-semibold text-amber-600">{'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}</p>
                      <p className="mt-1 text-slate-700">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
              <Button size="sm" variant="outline" onClick={() => setProfileWorker(null)}>Close</Button>
              <Button
                size="sm"
                onClick={() => {
                  const target = profileWorker;
                  setProfileWorker(null);
                  navigate(`/customer/request?worker=${target.id}&category=${target.skills[0]?.category_id || ''}`);
                }}
              >
                Book {profileWorker.full_name.split(' ')[0]}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Sticky Bottom Worker Comparison Tray */}
      {compareWorkers.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#14532D]/25 bg-[#14532D] px-4 py-3 text-white shadow-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Columns3 className="h-4 w-4 text-amber-300" />
              Compare ({compareWorkers.length}/3):
            </span>
            {compareWorkers.map((cw) => (
              <span
                key={cw.id}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium"
              >
                {cw.full_name.split(' ')[0]}
                <button
                  type="button"
                  onClick={() => toggleCompare(cw.id)}
                  className="rounded-full p-0.5 hover:bg-white/20"
                  aria-label={`Remove ${cw.full_name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-medium text-emerald-100 hover:text-white hover:underline"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#14532D] transition-colors hover:bg-amber-300"
            >
              Compare Side-by-Side
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side Worker Comparison Modal */}
      <Modal
        open={compareOpen && compareWorkers.length > 0}
        title={`Compare Workers (${compareWorkers.length})`}
        onClose={() => setCompareOpen(false)}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200">
                <th className="w-28 py-2.5 pr-3 text-[11px] font-bold uppercase tracking-wider text-stone-500">Attribute</th>
                {compareWorkers.map((cw) => (
                  <th key={cw.id} className="px-2 py-2.5 align-top">
                    <div className="flex items-start justify-between gap-1">
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">{cw.full_name}</p>
                        <p className="text-[11px] font-normal text-slate-500">{cw.headline}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCompare(cw.id)}
                        className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        aria-label={`Remove ${cw.full_name}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-[#44403C]">
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-stone-600">Hourly Rate</td>
                {compareWorkers.map((cw) => (
                  <td key={cw.id} className="px-2 py-2.5">
                    <span className={`tabular-nums text-sm font-bold ${cw.hourly_rate === lowestRate && compareWorkers.length > 1 ? 'text-[#16A34A]' : 'text-[#14532D]'}`}>
                      ₹{cw.hourly_rate}/hr
                    </span>
                    {cw.hourly_rate === lowestRate && compareWorkers.length > 1 && (
                      <span className="ml-1.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">Lowest</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-stone-600">Rating</td>
                {compareWorkers.map((cw) => (
                  <td key={cw.id} className="px-2 py-2.5">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                      {cw.rating_avg || 'New'} ({cw.rating_count})
                    </span>
                    {(cw.rating_avg || 0) === highestRating && (highestRating || 0) > 0 && compareWorkers.length > 1 && (
                      <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">Top</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-stone-600">Verification</td>
                {compareWorkers.map((cw) => (
                  <td key={cw.id} className="px-2 py-2.5"><StatusBadge status={cw.verification_status} /></td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-stone-600">Availability</td>
                {compareWorkers.map((cw) => (
                  <td key={cw.id} className="px-2 py-2.5">
                    {cw.is_available ? <Badge tone="green">Available</Badge> : <Badge tone="slate">Busy / Offline</Badge>}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-stone-600">Locality</td>
                {compareWorkers.map((cw) => (
                  <td key={cw.id} className="px-2 py-2.5">
                    {cw.locality}
                    {cw.distance_km != null && <span className="block text-[10px] text-sky-700">{cw.distance_km} km away</span>}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-stone-600">Experience</td>
                {compareWorkers.map((cw) => (
                  <td key={cw.id} className="px-2 py-2.5 tabular-nums">{cw.experience_years} yrs • {cw.completed_jobs} jobs</td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-stone-600">Skills</td>
                {compareWorkers.map((cw) => (
                  <td key={cw.id} className="px-2 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {cw.skills.map((s) => (
                        <span key={s.id} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                          {s.skill_name}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="pt-3 pr-3" />
                {compareWorkers.map((cw) => (
                  <td key={cw.id} className="px-2 pt-3">
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        setCompareOpen(false);
                        navigate(`/customer/request?worker=${cw.id}&category=${cw.skills[0]?.category_id || ''}`);
                      }}
                    >
                      Book {cw.full_name.split(' ')[0]}
                    </Button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
};

/* ---------------- New Service Request + Explainable Match + AI Quote ---------------- */
export const CustomerNewRequestPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: categories = [] } = useQuery<ServiceCategory[]>({
    queryKey: ['categories'],
    queryFn: () => apiRequest('/services/categories'),
  });

  const [categoryId, setCategoryId] = useState(params.get('category') || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [locality, setLocality] = useState(params.get('locality') || 'Madhapur');
  const [address, setAddress] = useState('');
  const [scheduledDate, setScheduledDate] = useState(
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [scheduledTime, setScheduledTime] = useState('10:00');
  const [urgency, setUrgency] = useState<'low' | 'normal' | 'urgent'>('normal');
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [quote, setQuote] = useState<Quotation | null>(null);
  const [matches, setMatches] = useState<MatchRecommendation[]>([]);
  const [selectedWorkerId, setSelectedWorkerId] = useState(params.get('worker') || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [reqCoords, setReqCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [photoPins, setPhotoPins] = useState<{ xPct: number; yPct: number }[]>([]);
  const DRAFT_KEY = 'gig_connect_request_draft';
  const [savedDraft, setSavedDraft] = useState<any>(() => {
    try {
      const raw = localStorage.getItem('gig_connect_request_draft');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  React.useEffect(() => {
    if (!title && !description && !address) return;
    const payload = { categoryId, title, description, locality, address, scheduledDate, scheduledTime, urgency };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [categoryId, title, description, locality, address, scheduledDate, scheduledTime, urgency]);

  const restoreDraft = () => {
    if (!savedDraft) return;
    if (savedDraft.categoryId) setCategoryId(savedDraft.categoryId);
    if (savedDraft.title) setTitle(savedDraft.title);
    if (savedDraft.description) setDescription(savedDraft.description);
    if (savedDraft.locality) setLocality(savedDraft.locality);
    if (savedDraft.address) setAddress(savedDraft.address);
    if (savedDraft.scheduledDate) setScheduledDate(savedDraft.scheduledDate);
    if (savedDraft.scheduledTime) setScheduledTime(savedDraft.scheduledTime);
    if (savedDraft.urgency) setUrgency(savedDraft.urgency);
    setSavedDraft(null);
    setMsg('Saved request draft restored.');
  };

  const discardDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setSavedDraft(null);
  };

  const handleDetectReqLocation = async () => {
    setErr('');
    setDetecting(true);
    try {
      const loc = await detectBrowserLocation();
      setReqCoords({ lat: loc.lat, lon: loc.lon });
      setLocality(loc.matchedSeedLocality || loc.area);
      setMsg(`Location detected: ${loc.displayLabel}. Matching will prioritize nearby workers.`);
    } catch (e: any) {
      setErr(e?.message || 'Could not detect your location. Please allow permission or select your locality manually.');
    } finally {
      setDetecting(false);
    }
  };

  const handleGenerateQuote = async () => {
    setErr('');
    if (!categoryId || description.trim().length < 5) {
      setErr('Please select a service category and describe the issue first.');
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('category_id', categoryId);
      fd.append('description', description);
      fd.append('urgency', urgency);
      if (imageFile) fd.append('image', imageFile);
      const q = await apiRequest<Quotation>('/quotations/estimate', { method: 'POST', body: fd });
      setQuote(q);
      setMsg('Preliminary AI-assisted estimate generated (pending human review).');
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleFindMatches = async () => {
    setErr('');
    if (!categoryId) {
      setErr('Select a service category to run worker matching.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{ recommendations: MatchRecommendation[] }>('/matching/recommend', {
        method: 'POST',
        body: JSON.stringify({
          category_id: categoryId,
          locality,
          preferred_date: scheduledDate,
          preferred_time: scheduledTime,
          ...(reqCoords ? { customer_lat: reqCoords.lat, customer_lon: reqCoords.lon } : {}),
          limit: 6,
        }),
      });
      setMatches(res.recommendations);
      if (res.recommendations[0] && !selectedWorkerId) {
        setSelectedWorkerId(res.recommendations[0].worker_id);
      }
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const chosen = matches.find((m) => m.worker_id === selectedWorkerId);
      const pinNote =
        photoPins.length > 0
          ? `\n\n[Photo markers: ${photoPins.map((p, i) => `#${i + 1} (${p.xPct}%, ${p.yPct}%)`).join(', ')}]`
          : '';
      const b = await apiRequest<Booking>('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          category_id: categoryId,
          worker_id: selectedWorkerId || null,
          title: title || 'Service Request',
          description: `${description}${pinNote}`,
          locality,
          address,
          scheduled_date: scheduledDate,
          scheduled_time: scheduledTime,
          estimated_hours: 2,
          agreed_amount: quote ? quote.total_estimated : 0,
          matching_explanation: chosen?.explanation || '',
        }),
      });
      localStorage.removeItem(DRAFT_KEY);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      navigate(`/customer/bookings/${b.id}`);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="New Service Request & AI Visual Estimate"
        subtitle="Upload an optional problem photo for a draft estimate, inspect explainable worker recommendations, and book securely."
      />
      {err && <AlertBanner tone="error" className="mb-4">{err}</AlertBanner>}
      {msg && <AlertBanner tone="info" className="mb-4">{msg}</AlertBanner>}
      {savedDraft && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs text-[#78350F]">
          <span>
            <strong>Saved draft found:</strong> {savedDraft.title || 'Untitled request'}
            {savedDraft.locality ? ` · ${savedDraft.locality}` : ''}
          </span>
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" variant="outline" onClick={discardDraft}>Discard</Button>
            <Button type="button" size="sm" onClick={restoreDraft}>Restore Draft</Button>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <form onSubmit={handleBook} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Service Category *</label>
                <select required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  <option value="">Choose service...</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700">Locality *</label>
                  <button
                    type="button"
                    onClick={handleDetectReqLocation}
                    disabled={detecting}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#14532D] hover:underline disabled:opacity-50"
                  >
                    <LocateFixed className={`h-3 w-3 ${detecting ? 'animate-spin' : ''}`} />
                    {detecting ? 'Detecting...' : reqCoords ? 'GPS Active' : 'Detect Location'}
                  </button>
                </div>
                <select value={locality} onChange={(e) => setLocality(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  {['Madhapur', 'Gachibowli', 'Kukatpally', 'Secunderabad', 'LB Nagar', 'Banjara Hills'].map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Request Title *</label>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Kitchen sink PVC pipe leak" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Problem Description *</label>
              <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue clearly..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Preferred Date</label>
                <input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Time Slot</label>
                <select value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  {['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Urgency</label>
                <select value={urgency} onChange={(e) => setUrgency(e.target.value as any)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Address / Landmark</label>
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House no, street, landmark" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700">
                <Upload className="h-3.5 w-3.5" /> Reference Photo (Optional, JPEG/PNG/WebP ≤ 5MB)
              </label>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="text-xs text-slate-600" />
              {imageFile && <PhotoAnnotator file={imageFile} onPinsChange={setPhotoPins} />}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button type="button" variant="outline" onClick={handleGenerateQuote} disabled={busy}>
                <Sparkles className="h-4 w-4 text-[#F59E0B]" /> Generate AI Draft Quote
              </Button>
              <Button type="button" variant="secondary" onClick={handleFindMatches} disabled={busy}>
                <Search className="h-4 w-4" /> Find Recommended Workers
              </Button>
              <Button type="submit" disabled={busy}>
                Confirm Booking
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          {quote && (
            <Card className="border-amber-200 bg-amber-50/40">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F172A]">Preliminary AI Estimate</h3>
                <Badge tone="amber">Pending Human Review</Badge>
              </div>
              <div className="space-y-1.5 text-xs text-slate-700">
                {quote.items.map((it, i) => (
                  <div key={i} className="flex justify-between">
                    <span>{it.label}</span>
                    <span className="font-semibold">₹{it.line_total}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-amber-200 pt-2 text-sm font-bold text-[#14532D]">
                  <span>Estimated Total</span>
                  <span>₹{quote.total_estimated}</span>
                </div>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-amber-900">{quote.uncertainty_note}</p>
              <div className="mt-3">
                <p className="text-[11px] font-semibold text-slate-700">Follow-up questions to refine estimate:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-slate-600">
                  {quote.missing_info_questions.map((q, i) => <li key={i}>{q}</li>)}
                </ul>
              </div>
            </Card>
          )}

          {matches.length > 0 && (
            <Card>
              <h3 className="mb-3 text-sm font-bold text-[#0F172A]">Recommended Workers (Explainable)</h3>
              <div className="space-y-2.5">
                {matches.map((m) => (
                  <button
                    type="button"
                    key={m.worker_id}
                    onClick={() => setSelectedWorkerId(m.worker_id)}
                    className={`w-full rounded-lg border p-3 text-left transition-colors ${
                      selectedWorkerId === m.worker_id
                        ? 'border-[#14532D] bg-emerald-50/70'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#0F172A]">{m.full_name}</span>
                      <Badge tone="green">{m.match_score}% match</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{m.explanation}</p>
                    {m.score_breakdown && (
                      <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-slate-100 pt-2">
                        {Object.entries(m.score_breakdown).map(([label, val]) => (
                          <div key={label} className="text-[10px]">
                            <div className="flex justify-between text-slate-500">
                              <span className="capitalize">{label.replace(/_/g, ' ')}</span>
                              <span className="tabular-nums font-semibold text-[#14532D]">{val}%</span>
                            </div>
                            <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-[#16A34A] transition-all duration-500"
                                style={{ width: `${Math.min(100, Math.max(0, Number(val)))}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="mt-2 text-[11px] font-medium text-slate-500">
                      ₹{m.hourly_rate}/hr • {m.locality} • {m.active_jobs} active job(s)
                    </p>
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- Customer Bookings List ---------------- */
export const CustomerBookingsPage: React.FC = () => {
  const [view, setView] = useState<'table' | 'calendar'>('table');
  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ['bookings'],
    queryFn: () => apiRequest('/bookings'),
  });
  return (
    <div>
      <PageHeader
        title="My Bookings"
        subtitle="Track service progress, view your monthly schedule, download receipts, and rate completed jobs."
        actions={
          <>
            <div className="flex rounded-lg bg-[#FAF8F4] p-1 ring-1 ring-[#E7E5E4]">
              <button
                type="button"
                onClick={() => setView('table')}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${view === 'table' ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#57534E]'}`}
              >
                Table
              </button>
              <button
                type="button"
                onClick={() => setView('calendar')}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${view === 'calendar' ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#57534E]'}`}
              >
                Calendar
              </button>
            </div>
            <Link to="/customer/request"><Button><Sparkles className="h-4 w-4" /> New Request</Button></Link>
          </>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : bookings.length === 0 ? (
        <EmptyState title="No bookings yet" description="Submit your first service request to get started." />
      ) : view === 'calendar' ? (
        <BookingCalendar bookings={bookings} linkPrefix="/customer/bookings" />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Worker</th>
                <th className="px-4 py-3">Date / Slot</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs">{b.reference_code}</td>
                  <td className="px-4 py-3 font-medium">{b.title}</td>
                  <td className="px-4 py-3 text-slate-600">{b.worker_name || 'Matching...'}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{b.scheduled_date} • {b.scheduled_time}</td>
                  <td className="px-4 py-3 font-semibold">₹{b.agreed_amount}</td>
                  <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-3">
                      {b.status === 'COMPLETED' && (
                        <Link
                          to={`/customer/request?category=${b.category_id}${b.worker_id ? `&worker=${b.worker_id}` : ''}`}
                          className="text-xs font-semibold text-[#B45309] hover:underline"
                        >
                          Book Again
                        </Link>
                      )}
                      <Link to={`/customer/bookings/${b.id}`} className="text-xs font-semibold text-[#14532D] hover:underline">Manage →</Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
};

/* ---------------- Customer Booking Detail ---------------- */
export const CustomerBookingDetailPage: React.FC = () => {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [msgText, setMsgText] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeDesc, setDisputeDesc] = useState('');
  const [showDispute, setShowDispute] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('Schedule changed');
  const [cancelNote, setCancelNote] = useState('');
  const [feedback, setFeedback] = useState('');
  const [receiptData, setReceiptData] = useState<any | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<any | null>(null);

  const { data: booking, isLoading } = useQuery<Booking>({
    queryKey: ['booking', id],
    queryFn: () => apiRequest(`/bookings/${id}`),
  });
  const { data: messages = [] } = useQuery<any[]>({
    queryKey: ['messages', id],
    queryFn: () => apiRequest(`/messages/${id}`),
    enabled: !!id,
  });

  if (isLoading || !booking) return <LoadingState />;

  const handleConfirmComplete = async () => {
    await apiRequest(`/bookings/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: 'COMPLETED', note: 'Customer confirmed completion.' }),
    });
    setFeedback('Completion confirmed! You can now submit a review.');
    queryClient.invalidateQueries({ queryKey: ['booking', id] });
  };

  const handleCancelBooking = async () => {
    await apiRequest(`/bookings/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({
        status: 'CANCELLED',
        note: `Reason: ${cancelReason}${cancelNote.trim() ? ` — ${cancelNote.trim()}` : ''}`,
      }),
    });
    setShowCancelModal(false);
    setCancelNote('');
    setFeedback(`Booking cancelled (${cancelReason}). No cooperative penalty applied.`);
    queryClient.invalidateQueries({ queryKey: ['booking', id] });
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    await apiRequest('/messages', { method: 'POST', body: JSON.stringify({ booking_id: id, content: msgText }) });
    setMsgText('');
    queryClient.invalidateQueries({ queryKey: ['messages', id] });
  };

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/reviews', { method: 'POST', body: JSON.stringify({ booking_id: id, rating, comment }) });
    setFeedback('Thank you! Your review has been published.');
    queryClient.invalidateQueries({ queryKey: ['booking', id] });
  };

  const handleDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/disputes', {
      method: 'POST',
      body: JSON.stringify({ booking_id: id, reason: disputeReason, description: disputeDesc }),
    });
    setShowDispute(false);
    setFeedback('Dispute raised. A cooperative administrator will review the evidence.');
    queryClient.invalidateQueries({ queryKey: ['booking', id] });
  };

  const handleDownloadReceipt = async () => {
    const r = await apiRequest(`/bookings/${id}/receipt`);
    setReceiptData(r);
  };

  const handlePayOrder = async () => {
    const order = await apiRequest('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({ booking_id: id }),
    });
    setPaymentOrder(order);
  };

  const LIFECYCLE_STEPS = [
    ['REQUESTED', 'Requested'],
    ['MATCHING', 'Matching'],
    ['OFFERED', 'Offered'],
    ['ACCEPTED', 'Accepted'],
    ['IN_PROGRESS', 'In Progress'],
    ['COMPLETION_REVIEW', 'Review'],
    ['COMPLETED', 'Completed'],
  ];
  const currentStepIdx = LIFECYCLE_STEPS.findIndex(([k]) => k === booking.status);

  return (
    <div>
      <PageHeader
        title={booking.title}
        subtitle={`${booking.reference_code} • ${booking.category_name} • ${booking.locality}`}
        actions={
          <>
            <StatusBadge status={booking.status} />
            <Button size="sm" variant="outline" onClick={handleDownloadReceipt}>
              <Download className="h-3.5 w-3.5" /> Receipt
            </Button>
          </>
        }
      />
      {feedback && <AlertBanner tone="success" className="mb-4">{feedback}</AlertBanner>}

      {/* Interactive Booking Status Stepper */}
      <Card className="mb-6 overflow-x-auto">
        <div className="flex min-w-[600px] items-center justify-between gap-2">
          {LIFECYCLE_STEPS.map(([key, label], idx) => {
            const done = currentStepIdx > idx || booking.status === 'COMPLETED';
            const active = currentStepIdx === idx && booking.status !== 'COMPLETED';
            return (
              <React.Fragment key={key}>
                <div className="flex flex-col items-center gap-1.5 text-center">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                      done
                        ? 'bg-[#14532D] text-white'
                        : active
                          ? 'bg-[#F59E0B] text-white ring-4 ring-amber-100'
                          : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {done ? '✓' : idx + 1}
                  </div>
                  <span className={`text-[11px] font-medium ${done || active ? 'text-[#0F172A]' : 'text-slate-400'}`}>
                    {label}
                  </span>
                </div>
                {idx < LIFECYCLE_STEPS.length - 1 && (
                  <div className={`h-0.5 flex-1 rounded-full ${done ? 'bg-[#16A34A]' : 'bg-slate-200'}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>
        {(booking.status === 'CANCELLED' || booking.status === 'DISPUTED') && (
          <p className="mt-3 text-center text-xs font-semibold text-red-600">
            Current booking state: {booking.status.replace('_', ' ')}
          </p>
        )}
      </Card>

      <Modal open={!!receiptData} title="Cooperative Service Receipt" onClose={() => setReceiptData(null)}>
        {receiptData && (
          <div className="space-y-4 text-sm text-slate-700">
            <div className="rounded-xl bg-[#FAF8F4] p-4">
              <div className="flex items-start justify-between border-b border-stone-200 pb-3">
                <div>
                  <p className="font-display text-lg font-semibold text-[#14532D]">GIG CONNECT</p>
                  <p className="text-[11px] text-slate-500">{receiptData.platform}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-xs font-bold text-[#0F172A]">{receiptData.receipt_number}</p>
                  <p className="text-[11px] text-slate-500">{receiptData.status}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                <div><span className="text-slate-500">Service:</span> <strong>{receiptData.title}</strong></div>
                <div><span className="text-slate-500">Category:</span> <strong>{receiptData.service_category}</strong></div>
                <div><span className="text-slate-500">Customer:</span> {receiptData.customer_name}</div>
                <div><span className="text-slate-500">Worker:</span> {receiptData.worker_name}</div>
                <div><span className="text-slate-500">Locality:</span> {receiptData.locality}</div>
                <div><span className="text-slate-500">Schedule:</span> {receiptData.scheduled_date} {receiptData.scheduled_time}</div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-stone-200 pt-3">
                <span className="font-semibold text-[#0F172A]">Total Agreed Amount</span>
                <span className="tabular-nums text-lg font-extrabold text-[#14532D]">
                  ₹{receiptData.amount_total} {receiptData.currency}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                Print / Save PDF
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  const blob = new Blob([JSON.stringify(receiptData, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${receiptData.receipt_number}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="h-3.5 w-3.5" /> Download JSON
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <h3 className="text-sm font-bold text-[#0F172A]">Booking Summary</h3>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div><span className="text-slate-500">Worker:</span> <strong>{booking.worker_name || 'Pending assignment'}</strong></div>
              <div><span className="text-slate-500">Schedule:</span> <strong>{booking.scheduled_date} at {booking.scheduled_time}</strong></div>
              <div><span className="text-slate-500">Amount:</span> <strong className="text-[#14532D]">₹{booking.agreed_amount}</strong></div>
              <div><span className="text-slate-500">Address:</span> {booking.address || booking.locality}</div>
            </div>
            {booking.matching_explanation && (
              <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">{booking.matching_explanation}</p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {booking.status === 'COMPLETION_REVIEW' && (
                <Button onClick={handleConfirmComplete}><CheckCircle2 className="h-4 w-4" /> Confirm Completion</Button>
              )}
              {['ACCEPTED', 'IN_PROGRESS', 'COMPLETION_REVIEW', 'COMPLETED'].includes(booking.status) && booking.agreed_amount > 0 && (
                <Button variant="secondary" onClick={handlePayOrder}>
                  Pay ₹{booking.agreed_amount} (UPI / Razorpay)
                </Button>
              )}
              <Button variant="outline" onClick={() => downloadBookingIcs(booking)}>
                <CalendarCheck className="h-4 w-4" /> Add to Calendar (.ics)
              </Button>
              {['REQUESTED', 'MATCHING', 'OFFERED', 'ACCEPTED'].includes(booking.status) && (
                <Button variant="outline" onClick={() => setShowCancelModal(true)}>
                  Cancel Booking
                </Button>
              )}
              {['ACCEPTED', 'IN_PROGRESS', 'COMPLETION_REVIEW'].includes(booking.status) && (
                <Button variant="outline" onClick={() => setShowDispute((v) => !v)}>
                  <ShieldAlert className="h-4 w-4 text-red-500" /> Raise Dispute
                </Button>
              )}
            </div>

            <Modal open={showCancelModal} title="Cancel Booking" onClose={() => setShowCancelModal(false)}>
              <div className="space-y-4 text-sm text-[#44403C]">
                <p className="text-xs text-slate-600">Select an optional reason to help improve cooperative scheduling and demand planning:</p>
                <div className="flex flex-wrap gap-2">
                  {['Schedule changed', 'Issue resolved', 'Need different date', 'Booked by mistake', 'Price mismatch'].map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setCancelReason(reason)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        cancelReason === reason
                          ? 'border-[#14532D] bg-[#14532D] text-white'
                          : 'border-stone-200 bg-[#FAF8F4] text-stone-700 hover:border-[#14532D]/40'
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={cancelNote}
                  onChange={(e) => setCancelNote(e.target.value)}
                  placeholder="Optional extra note..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
                  <Button size="sm" variant="outline" onClick={() => setShowCancelModal(false)}>Keep Booking</Button>
                  <Button size="sm" variant="danger" onClick={handleCancelBooking}>Confirm Cancellation</Button>
                </div>
              </div>
            </Modal>

            {paymentOrder && (
              <AlertBanner tone={paymentOrder.configured ? 'success' : 'warning'} className="mt-4">
                <strong>Order {paymentOrder.order_id}</strong> ({paymentOrder.currency} {(paymentOrder.amount_paise / 100).toFixed(2)}) —{' '}
                {paymentOrder.configured
                  ? 'Ready for live Razorpay Checkout.'
                  : paymentOrder.note}
              </AlertBanner>
            )}

            {showDispute && (
              <form onSubmit={handleDispute} className="mt-4 space-y-2 rounded-lg border border-red-200 bg-red-50/40 p-4">
                <input required placeholder="Short reason for dispute" value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
                <textarea required minLength={10} rows={2} placeholder="Describe the issue clearly for admin mediation..." value={disputeDesc} onChange={(e) => setDisputeDesc(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
                <Button type="submit" variant="danger" size="sm">Submit Dispute</Button>
              </form>
            )}
          </Card>

          {(booking.proofs || []).length > 0 && (
            <Card>
              <h3 className="mb-3 text-sm font-bold text-[#0F172A]">Proof of Completed Work</h3>
              {booking.proofs!.map((p) => (
                <div key={p.id} className="space-y-3 text-sm">
                  <p className="text-slate-700">{p.completion_notes || 'No notes provided.'}</p>
                  {p.before_image_urls.length > 0 && p.after_image_urls.length > 0 ? (
                    <BeforeAfterSlider
                      beforeUrl={p.before_image_urls[0]}
                      afterUrl={p.after_image_urls[0]}
                      height={220}
                    />
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {[...p.before_image_urls, ...p.after_image_urls].map((u) => (
                        <img key={u} src={u} alt="Proof" className="h-24 w-24 rounded-lg border object-cover" />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </Card>
          )}

          {booking.status === 'COMPLETED' && !booking.has_review && (
            <Card>
              <h3 className="mb-3 text-sm font-bold text-[#0F172A]">Rate This Service</h3>
              <form onSubmit={handleReview} className="space-y-3">
                <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>)}
                </select>
                <textarea rows={2} placeholder="Share your experience..." value={comment} onChange={(e) => setComment(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                <Button type="submit" size="sm">Submit Review</Button>
              </form>
            </Card>
          )}
        </div>

        <Card className="flex flex-col">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            <MessageSquare className="h-4 w-4 text-[#14532D]" /> Booking Messages
          </h3>
          <div className="mb-3 max-h-64 flex-1 space-y-2 overflow-y-auto">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500">No messages yet.</p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`rounded-lg p-2.5 text-xs ${m.is_mine ? 'ml-4 bg-emerald-50 text-emerald-950' : 'mr-4 bg-slate-100 text-slate-800'}`}>
                  <p className="font-semibold">{m.sender_name}</p>
                  <p className="mt-0.5">{m.content}</p>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input value={msgText} onChange={(e) => setMsgText(e.target.value)} placeholder="Type a message..." className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
            <Button type="submit" size="sm">Send</Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

/* ---------------- Customer Profile & Favorites ---------------- */
export const CustomerProfilePage: React.FC = () => {
  const { data: profile } = useQuery<any>({
    queryKey: ['customer-profile'],
    queryFn: () => apiRequest('/customers/me/profile'),
  });
  const { data: favorites = [] } = useQuery<Worker[]>({
    queryKey: ['customer-favorites'],
    queryFn: () => apiRequest('/customers/me/favorites'),
  });

  const [addresses, setAddresses] = useState<{ label: string; locality: string; landmark: string }[]>(() => {
    try {
      const saved = localStorage.getItem('gig_connect_saved_addresses');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { label: 'Home', locality: 'Madhapur', landmark: 'Near Image Hospitals Road' },
      { label: 'Office', locality: 'Gachibowli', landmark: 'DLF Cyber City Gate 2' },
    ];
  });
  const [addrLabel, setAddrLabel] = useState('');
  const [addrLoc, setAddrLoc] = useState('Madhapur');
  const [addrMark, setAddrMark] = useState('');

  const addAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLabel.trim() || !addrMark.trim()) return;
    const next = [...addresses, { label: addrLabel.trim(), locality: addrLoc, landmark: addrMark.trim() }];
    setAddresses(next);
    localStorage.setItem('gig_connect_saved_addresses', JSON.stringify(next));
    setAddrLabel('');
    setAddrMark('');
  };

  const removeAddress = (idx: number) => {
    const next = addresses.filter((_, i) => i !== idx);
    setAddresses(next);
    localStorage.setItem('gig_connect_saved_addresses', JSON.stringify(next));
  };

  return (
    <div>
      <PageHeader title="My Profile & Saved Workers" subtitle="Manage your locality details, saved addresses, and favorite workers." />
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h3 className="mb-3 text-base font-semibold text-[#0F172A]">Account Details</h3>
          {profile ? (
            <div className="space-y-2 text-sm text-slate-700">
              <p><span className="text-slate-500">Name:</span> <strong>{profile.full_name}</strong></p>
              <p><span className="text-slate-500">Email:</span> {profile.email}</p>
              <p><span className="text-slate-500">Phone:</span> {profile.phone || 'Not set'}</p>
              <p><span className="text-slate-500">Locality:</span> {profile.locality}, {profile.district}</p>
            </div>
          ) : (
            <LoadingState />
          )}
        </Card>
        <Card>
          <h3 className="mb-3 text-base font-semibold text-[#0F172A]">Saved Favourite Workers</h3>
          {favorites.length === 0 ? (
            <p className="text-sm text-slate-500">You have not saved any favorite workers yet.</p>
          ) : (
            <div className="space-y-2">
              {favorites.map((w) => (
                <div key={w.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm">
                  <div>
                    <p className="font-semibold">{w.full_name}</p>
                    <p className="text-xs text-slate-500">{w.locality} • ₹{w.hourly_rate}/hr</p>
                  </div>
                  <Badge tone="amber"><Star className="h-3 w-3" /> {w.rating_avg}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Saved Addresses Book */}
      <Card className="mt-6">
        <h3 className="font-display mb-3 text-lg font-semibold text-[#1C1917]">Saved Addresses (Hyderabad)</h3>
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {addresses.map((a, idx) => (
            <div key={idx} className="flex items-start justify-between rounded-xl border border-stone-200 bg-[#FAF8F4] p-3.5 text-xs">
              <div>
                <p className="font-bold text-[#14532D]">{a.label}</p>
                <p className="mt-0.5 font-medium text-[#1C1917]">{a.locality}</p>
                <p className="text-stone-500">{a.landmark}</p>
              </div>
              <button
                type="button"
                onClick={() => removeAddress(idx)}
                className="text-stone-400 hover:text-red-600"
                title="Delete address"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={addAddress} className="grid gap-2.5 border-t border-stone-100 pt-4 sm:grid-cols-4">
          <input required value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} placeholder="Label (e.g. Parents' Home)" className="rounded-lg border border-stone-300 px-3 py-2 text-xs" />
          <select value={addrLoc} onChange={(e) => setAddrLoc(e.target.value)} className="rounded-lg border border-stone-300 px-3 py-2 text-xs">
            {['Madhapur', 'Gachibowli', 'Kukatpally', 'Secunderabad', 'LB Nagar', 'Banjara Hills'].map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <input required value={addrMark} onChange={(e) => setAddrMark(e.target.value)} placeholder="Street / landmark" className="rounded-lg border border-stone-300 px-3 py-2 text-xs" />
          <Button type="submit" size="sm">Save Address</Button>
        </form>
      </Card>
    </div>
  );
};
