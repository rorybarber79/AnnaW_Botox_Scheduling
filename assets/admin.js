import { auth, configured } from './firebase.js';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { addEvent, getAllEvents, deleteEvent } from './events.js';
import { getAllBookings, deleteBooking } from './bookings.js';
import { getServiceName } from './services.js';
import { buildIcsContent, downloadIcs, googleCalendarLink } from './ics.js';

const notConfiguredBanner = document.getElementById('not-configured');
const loginCard = document.getElementById('login-card');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const adminPanel = document.getElementById('admin-panel');
const signedInAs = document.getElementById('signed-in-as');
const signoutBtn = document.getElementById('signout-btn');

const eventForm = document.getElementById('event-form');
const eventsBody = document.getElementById('events-body');
const eventsTable = document.getElementById('events-table');
const noEventsAdmin = document.getElementById('no-events-admin');

const bookingsBody = document.getElementById('bookings-body');
const bookingsTable = document.getElementById('bookings-table');
const noBookings = document.getElementById('no-bookings');

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

async function renderEvents() {
  const events = await getAllEvents();
  eventsBody.innerHTML = '';
  if (events.length === 0) {
    eventsTable.style.display = 'none';
    noEventsAdmin.style.display = 'block';
    return;
  }
  eventsTable.style.display = 'table';
  noEventsAdmin.style.display = 'none';

  events.forEach((ev) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${ev.date}</td>
      <td>${escapeHtml(ev.location)}</td>
      <td>${ev.startTime}&ndash;${ev.endTime}</td>
      <td>${ev.slotMinutes} min</td>
      <td>${ev.maxPerSlot}</td>
      <td><button class="btn danger delete-event-btn" data-id="${ev.id}">Delete</button></td>
    `;
    eventsBody.appendChild(tr);
  });

  document.querySelectorAll('.delete-event-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (confirm('Delete this posted date? Existing bookings for it will remain on file.')) {
        await deleteEvent(btn.dataset.id);
        renderEvents();
      }
    });
  });
}

async function renderBookings() {
  const bookings = (await getAllBookings());
  bookingsBody.innerHTML = '';
  if (bookings.length === 0) {
    bookingsTable.style.display = 'none';
    noBookings.style.display = 'block';
    return;
  }
  bookingsTable.style.display = 'table';
  noBookings.style.display = 'none';

  bookings.forEach((b, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${b.date}</td>
      <td>${b.time}</td>
      <td>${escapeHtml(b.location)}</td>
      <td>${getServiceName(b.service)}</td>
      <td>${escapeHtml(b.name)}</td>
      <td>${escapeHtml(b.phone)}</td>
      <td>${escapeHtml(b.email)}</td>
      <td>
        <a href="#" class="btn secondary google-cal-btn" data-index="${i}" target="_blank" rel="noopener" style="padding:0.4rem 0.7rem;font-size:0.85rem;">Google</a>
        <button type="button" class="btn secondary ics-btn" data-index="${i}" style="padding:0.4rem 0.7rem;font-size:0.85rem;">.ics</button>
      </td>
      <td><button class="btn danger delete-booking-btn" data-id="${b.id}">Delete</button></td>
    `;
    bookingsBody.appendChild(tr);
  });

  function calEventInfoFor(b) {
    const serviceName = getServiceName(b.service);
    return {
      date: b.date,
      time: b.time,
      slotMinutes: b.slotMinutes,
      location: b.location,
      summary: `${serviceName} — Wrinkle Free with Whittington`,
      description: `Treatment: ${serviceName}\nClient: ${b.name}\nPhone: ${b.phone}`,
    };
  }

  document.querySelectorAll('.google-cal-btn').forEach((btn) => {
    const b = bookings[Number(btn.dataset.index)];
    btn.href = googleCalendarLink(calEventInfoFor(b));
  });

  document.querySelectorAll('.ics-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const b = bookings[Number(btn.dataset.index)];
      downloadIcs(`appointment-${b.date}-${b.time.replace(':', '')}.ics`, buildIcsContent(calEventInfoFor(b)));
    });
  });

  document.querySelectorAll('.delete-booking-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (confirm('Delete this booking?')) {
        await deleteBooking(btn.dataset.id);
        renderBookings();
      }
    });
  });
}

document.getElementById('export-btn').addEventListener('click', async () => {
  const bookings = await getAllBookings();
  const data = JSON.stringify(bookings, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bookings-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

eventForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const date = document.getElementById('ev-date').value;
  const location = document.getElementById('ev-location').value.trim();
  const startTime = document.getElementById('ev-start').value;
  const endTime = document.getElementById('ev-end').value;
  const slotMinutes = Number(document.getElementById('ev-slot').value);
  const maxPerSlot = Number(document.getElementById('ev-capacity').value);

  if (!date || !location || !startTime || !endTime) return;
  if (startTime >= endTime) {
    alert('End time must be after start time.');
    return;
  }

  await addEvent({ date, location, startTime, endTime, slotMinutes, maxPerSlot });
  eventForm.reset();
  document.getElementById('ev-slot').value = '15';
  document.getElementById('ev-capacity').value = '2';
  renderEvents();
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  loginError.style.display = 'none';
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    console.error(err);
    loginError.style.display = 'block';
  }
});

signoutBtn.addEventListener('click', () => signOut(auth));

function init() {
  if (!configured) {
    notConfiguredBanner.style.display = 'block';
    return;
  }

  onAuthStateChanged(auth, (user) => {
    if (user) {
      loginCard.style.display = 'none';
      adminPanel.style.display = 'block';
      signedInAs.textContent = `Signed in as ${user.email}`;
      renderEvents();
      renderBookings();
    } else {
      loginCard.style.display = 'block';
      adminPanel.style.display = 'none';
    }
  });
}

init();
