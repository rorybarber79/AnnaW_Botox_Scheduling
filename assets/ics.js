// Calendar helpers: a downloadable .ics file (works with Apple/Outlook/Google
// calendar apps) and a one-click "Add to Google Calendar" link. Both are pure
// client-side — no server, no account needed.

function toUtcStamp(date) {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function eventWindow({ date, time, slotMinutes }) {
  const [y, m, d] = date.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  const start = new Date(y, m - 1, d, h, min);
  const end = new Date(start.getTime() + (slotMinutes || 15) * 60000);
  return { start, end };
}

function escapeIcsText(str) {
  return (str || '').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
}

export function buildIcsContent({ date, time, slotMinutes, location, summary, description }) {
  const { start, end } = eventWindow({ date, time, slotMinutes });
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wrinkle Free with Whittington//Booking//EN',
    'BEGIN:VEVENT',
    `UID:${Date.now()}-${Math.random().toString(36).slice(2)}@wrinklefreewithwhittington`,
    `DTSTAMP:${toUtcStamp(new Date())}`,
    `DTSTART:${toUtcStamp(start)}`,
    `DTEND:${toUtcStamp(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadIcs(filename, content) {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function googleCalendarLink({ date, time, slotMinutes, location, summary, description }) {
  const { start, end } = eventWindow({ date, time, slotMinutes });
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: summary || '',
    dates: `${toUtcStamp(start)}/${toUtcStamp(end)}`,
    details: description || '',
    location: location || '',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
