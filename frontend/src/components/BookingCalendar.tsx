import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { Booking } from '../types';
import { StatusBadge } from './ui';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function dotClass(status: string): string {
  switch (status.toUpperCase()) {
    case 'COMPLETED':
      return 'bg-[#16A34A]';
    case 'ACCEPTED':
    case 'IN_PROGRESS':
      return 'bg-sky-500';
    case 'OFFERED':
    case 'COMPLETION_REVIEW':
      return 'bg-[#F59E0B]';
    case 'DISPUTED':
    case 'CANCELLED':
      return 'bg-red-500';
    default:
      return 'bg-slate-400';
  }
}

export const BookingCalendar: React.FC<{
  bookings: Booking[];
  linkPrefix?: string;
}> = ({ bookings, linkPrefix = '/customer/bookings' }) => {
  const today = new Date();
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selectedIso, setSelectedIso] = useState<string>(today.toISOString().slice(0, 10));

  const bookingsByDate = useMemo(() => {
    const map: Record<string, Booking[]> = {};
    bookings.forEach((b) => {
      if (!b.scheduled_date) return;
      const key = b.scheduled_date.slice(0, 10);
      if (!map[key]) map[key] = [];
      map[key].push(b);
    });
    return map;
  }, [bookings]);

  const firstDay = new Date(cursor.year, cursor.month, 1).getDay();
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const pad = (n: number) => String(n).padStart(2, '0');
  const toIso = (day: number) => `${cursor.year}-${pad(cursor.month + 1)}-${pad(day)}`;
  const todayIso = today.toISOString().slice(0, 10);
  const selectedBookings = bookingsByDate[selectedIso] || [];

  const prevMonth = () => {
    setCursor((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }));
  };
  const nextMonth = () => {
    setCursor((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E7E5E4] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        {/* Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-[#1C1917]">
            {MONTH_NAMES[cursor.month]} {cursor.year}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCursor({ year: today.getFullYear(), month: today.getMonth() });
                setSelectedIso(todayIso);
              }}
              className="rounded-lg border border-stone-200 bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-emerald-50"
            >
              Today
            </button>
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Weekday headers */}
        <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-semibold uppercase tracking-wider text-stone-400">
          {WEEKDAYS.map((d) => <div key={d} className="py-1">{d}</div>)}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((day, idx) => {
            if (day === null) return <div key={`e-${idx}`} className="h-16 rounded-lg bg-stone-50/40" />;
            const iso = toIso(day);
            const dayItems = bookingsByDate[iso] || [];
            const isSelected = iso === selectedIso;
            const isToday = iso === todayIso;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedIso(iso)}
                className={`flex h-16 flex-col items-start justify-between rounded-xl border p-2 text-left transition-all ${
                  isSelected
                    ? 'border-[#14532D] bg-emerald-50/70 ring-1 ring-[#14532D]/20'
                    : isToday
                      ? 'border-amber-300 bg-amber-50/40'
                      : 'border-stone-200/80 bg-white hover:border-stone-300 hover:bg-stone-50'
                }`}
              >
                <span className={`tabular-nums text-xs font-semibold ${isToday ? 'text-[#B45309]' : 'text-[#1C1917]'}`}>
                  {day}
                </span>
                {dayItems.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    {dayItems.slice(0, 3).map((b) => (
                      <span key={b.id} className={`h-2 w-2 rounded-full ${dotClass(b.status)}`} title={b.title} />
                    ))}
                    {dayItems.length > 3 && (
                      <span className="text-[10px] font-bold text-[#14532D]">+{dayItems.length - 3}</span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap gap-4 border-t border-stone-100 pt-3 text-[11px] text-stone-500">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#16A34A]" /> Completed</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sky-500" /> Accepted / Active</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> Offered / Review</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-red-500" /> Disputed / Cancelled</span>
        </div>
      </div>

      {/* Selected Day Agenda */}
      <div className="rounded-2xl border border-[#E7E5E4] bg-[#FAF8F4] p-5">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#B45309]">
          Schedule for {selectedIso} ({selectedBookings.length} booking{selectedBookings.length === 1 ? '' : 's'})
        </p>
        {selectedBookings.length === 0 ? (
          <p className="text-xs text-[#57534E]">No bookings scheduled on this date.</p>
        ) : (
          <div className="space-y-2.5">
            {selectedBookings.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-3.5 shadow-sm ring-1 ring-stone-200/70">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#1C1917]">{b.title}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#57534E]">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {b.scheduled_time}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {b.locality}</span>
                    <span>{b.worker_name || b.customer_name}</span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular-nums text-sm font-bold text-[#14532D]">₹{b.agreed_amount}</span>
                  {linkPrefix && (
                    <Link to={`${linkPrefix}/${b.id}`} className="text-xs font-semibold text-[#14532D] hover:underline">
                      Open →
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
