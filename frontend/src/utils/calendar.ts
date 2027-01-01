import { Booking } from '../types';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIcsDate(date: Date): string {
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcs(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export function downloadBookingIcs(booking: Booking): void {
  const [y, m, d] = (booking.scheduled_date || '').split('-').map(Number);
  const [hh, mm] = (booking.scheduled_time || '10:00').split(':').map(Number);
  const start =
    y && m && d
      ? new Date(y, m - 1, d, Number.isFinite(hh) ? hh : 10, Number.isFinite(mm) ? mm : 0)
      : new Date();
  const hours = Math.max(1, booking.estimated_hours || 2);
  const end = new Date(start.getTime() + hours * 3600 * 1000);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GIG CONNECT//Cooperative Booking//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${booking.id}@gigconnect.coop`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcs(`GIG CONNECT: ${booking.title}`)}`,
    `LOCATION:${escapeIcs(`${booking.address ? booking.address + ', ' : ''}${booking.locality}`)}`,
    `DESCRIPTION:${escapeIcs(`Ref: ${booking.reference_code}\nCategory: ${booking.category_name}\nWorker: ${booking.worker_name || 'Pending assignment'}\nAmount: INR ${booking.agreed_amount || 0}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gig-connect-${booking.reference_code}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
