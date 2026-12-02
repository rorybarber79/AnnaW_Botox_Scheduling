import { configured } from './firebase.js';
import { SERVICES } from './services.js';
import { getUpcomingEvents } from './events.js';

const SERVICE_ICONS = {
  glabellar: '<path d="M12 2a7 7 0 0 0-7 7c0 3 2 5 2 8h10c0-3 2-5 2-8a7 7 0 0 0-7-7z"/><line x1="9" y1="21" x2="15" y2="21"/>',
  forehead: '<circle cx="12" cy="12" r="9"/><path d="M8 10c1.5-1.5 2.5-1.5 4 0s2.5 1.5 4 0"/>',
  'crows-feet': '<path d="M3 12h4M17 12h4M12 3v4M12 17v4"/><circle cx="12" cy="12" r="3"/>',
  'full-face': '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1"/><circle cx="15" cy="10" r="1"/><path d="M8 15c1.5 1 2.5 1 4 1s2.5 0 4-1"/>',
  consult: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
};

const grid = document.getElementById('services-grid');
SERVICES.forEach((svc) => {
  const el = document.createElement('div');
  el.className = 'card service-card';
  el.innerHTML = `
    <div class="icon">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SERVICE_ICONS[svc.id] || ''}</svg>
    </div>
    <h3>${svc.name}</h3>
  `;
  grid.appendChild(el);
});

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

async function showNextEvent() {
  if (!configured) return;
  try {
    const events = await getUpcomingEvents();
    if (events.length === 0) return;
    const next = events[0];
    document.getElementById('next-event-details').textContent =
      `${formatDate(next.date)} — ${next.location}, ${next.startTime}–${next.endTime}`;
    document.getElementById('next-event').style.display = 'block';
  } catch (err) {
    console.error('Failed to load next event', err);
  }
}

showNextEvent();
