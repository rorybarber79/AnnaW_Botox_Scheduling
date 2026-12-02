import { configured } from './firebase.js';
import { SERVICES, getServiceName } from './services.js';
import { generateSlotTimes, getUpcomingEvents } from './events.js';
import { getBookingsForEvent, addBooking, countBySlot } from './bookings.js';
import { buildIcsContent, downloadIcs, googleCalendarLink } from './ics.js';
import { notifyNewBooking } from './notify.js';

const notConfiguredBanner = document.getElementById('not-configured');
const eventPickerWrapper = document.getElementById('event-picker-wrapper');
const eventList = document.getElementById('event-list');
const noEvents = document.getElementById('no-events');
const formWrapper = document.getElementById('booking-form-wrapper');
const eventSummary = document.getElementById('selected-event-summary');
const changeEventBtn = document.getElementById('change-event-btn');
const serviceSelect = document.getElementById('service');
const slotsGrid = document.getElementById('slots-grid');
const slotsEmpty = document.getElementById('slots-empty');
const form = document.getElementById('booking-form');
const submitBtn = document.getElementById('submit-btn');
const confirmation = document.getElementById('confirmation');
const confirmationDetails = document.getElementById('confirmation-details');
const googleCalLink = document.getElementById('google-cal-link');
const icsDownloadBtn = document.getElementById('ics-download-btn');

SERVICES.forEach((svc) => {
  const opt = document.createElement('option');
  opt.value = svc.id;
  opt.textContent = svc.name;
  serviceSelect.appendChild(opt);
});

let selectedEvent = null;
let selectedSlot = null;

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

function renderEventList(eventsList) {
  eventList.innerHTML = '';
  if (eventsList.length === 0) {
    noEvents.style.display = 'block';
    return;
  }
  noEvents.style.display = 'none';

  eventsList.forEach((ev) => {
    const el = document.createElement('div');
    el.className = 'card service-card';
    el.style.cursor = 'pointer';
    el.innerHTML = `
      <h3>${formatDate(ev.date)}</h3>
      <p>${ev.location}</p>
      <p>${ev.startTime}&ndash;${ev.endTime}</p>
    `;
    el.addEventListener('click', () => selectEvent(ev));
    eventList.appendChild(el);
  });
}

async function selectEvent(ev) {
  selectedEvent = ev;
  eventPickerWrapper.style.display = 'none';
  formWrapper.style.display = 'block';
  eventSummary.textContent = `${formatDate(ev.date)} — ${ev.location} (${ev.startTime}–${ev.endTime})`;
  await renderSlots();
}

changeEventBtn.addEventListener('click', () => {
  selectedEvent = null;
  selectedSlot = null;
  formWrapper.style.display = 'none';
  eventPickerWrapper.style.display = 'block';
});

async function renderSlots() {
  selectedSlot = null;
  slotsGrid.innerHTML = '';

  const allSlots = generateSlotTimes(
    selectedEvent.startTime,
    selectedEvent.endTime,
    selectedEvent.slotMinutes
  );
  const existing = await getBookingsForEvent(selectedEvent.id);
  const counts = countBySlot(existing);
  const maxPerSlot = selectedEvent.maxPerSlot || 1;

  const openSlots = allSlots.filter((s) => (counts[s] || 0) < maxPerSlot);

  if (openSlots.length === 0) {
    slotsEmpty.style.display = 'block';
    return;
  }
  slotsEmpty.style.display = 'none';

  openSlots.forEach((slot) => {
    const spotsLeft = maxPerSlot - (counts[slot] || 0);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'slot-btn';
    btn.textContent = maxPerSlot > 1 ? `${slot} (${spotsLeft} left)` : slot;
    btn.addEventListener('click', () => {
      document.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedSlot = slot;
      document.getElementById('slot-error').style.display = 'none';
    });
    slotsGrid.appendChild(btn);
  });
}

function showError(id, show) {
  document.getElementById(id).style.display = show ? 'block' : 'none';
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidPhone(value) {
  return value.replace(/\D/g, '').length >= 7;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const service = serviceSelect.value;
  const name = document.getElementById('name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const email = document.getElementById('email').value.trim();
  const notes = document.getElementById('notes').value.trim();

  let valid = true;

  if (!selectedSlot) {
    showError('slot-error', true);
    valid = false;
  } else {
    showError('slot-error', false);
  }
  if (!name) {
    showError('name-error', true);
    valid = false;
  } else {
    showError('name-error', false);
  }
  if (!isValidPhone(phone)) {
    showError('phone-error', true);
    valid = false;
  } else {
    showError('phone-error', false);
  }
  if (!isValidEmail(email)) {
    showError('email-error', true);
    valid = false;
  } else {
    showError('email-error', false);
  }
  if (!service) valid = false;
  if (!valid) return;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Booking…';

  try {
    // Re-check capacity right before writing, to reduce (not eliminate) the
    // chance of a double-sold slot when two people submit at once.
    const existing = await getBookingsForEvent(selectedEvent.id);
    const counts = countBySlot(existing);
    const maxPerSlot = selectedEvent.maxPerSlot || 1;

    if ((counts[selectedSlot] || 0) >= maxPerSlot) {
      await renderSlots();
      showError('slot-error', true);
      document.getElementById('slot-error').textContent =
        'That slot just filled up. Please pick another time.';
      submitBtn.disabled = false;
      submitBtn.textContent = 'Confirm Booking';
      return;
    }

    const booking = {
      eventId: selectedEvent.id,
      date: selectedEvent.date,
      location: selectedEvent.location,
      time: selectedSlot,
      slotMinutes: selectedEvent.slotMinutes,
      service,
      name,
      phone,
      email,
      notes,
    };
    await addBooking(booking);

    formWrapper.style.display = 'none';
    confirmation.style.display = 'block';
    const serviceName = getServiceName(service);
    const formattedDate = formatDate(selectedEvent.date);
    confirmationDetails.textContent =
      `${serviceName} on ${formattedDate} at ${selectedSlot}, ` +
      `${selectedEvent.location}, for ${name}. A confirmation has been recorded.`;

    const calEventInfo = {
      date: booking.date,
      time: booking.time,
      slotMinutes: booking.slotMinutes,
      location: booking.location,
      summary: `${serviceName} — Wrinkle Free with Whittington`,
      description: `Treatment: ${serviceName}\nClient: ${name}\nPhone: ${phone}`,
    };
    const googleUrl = googleCalendarLink(calEventInfo);
    googleCalLink.href = googleUrl;
    googleCalLink.style.display = 'inline-flex';
    icsDownloadBtn.style.display = 'inline-flex';
    icsDownloadBtn.onclick = () => {
      downloadIcs(`appointment-${booking.date}-${booking.time.replace(':', '')}.ics`, buildIcsContent(calEventInfo));
    };

    notifyNewBooking({ booking, serviceName, formattedDate, googleCalendarUrl: googleUrl });
  } catch (err) {
    console.error('Failed to save booking', err);
    alert('Something went wrong saving your booking. Please try again.');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Confirm Booking';
  }
});

async function init() {
  if (!configured) {
    notConfiguredBanner.style.display = 'block';
    noEvents.style.display = 'block';
    return;
  }
  try {
    const events = await getUpcomingEvents();
    renderEventList(events);
  } catch (err) {
    console.error('Failed to load events', err);
    notConfiguredBanner.style.display = 'block';
    notConfiguredBanner.textContent =
      'Could not load upcoming dates. Check your Firebase setup and Firestore rules.';
    noEvents.style.display = 'block';
  }
}

init();
