// Shared data + localStorage helpers for the booking site.
// NOTE: localStorage is per-browser, per-device. A booking made on a client's
// phone will NOT show up in the admin view on a different computer. See README.md.

const STORAGE_KEY = 'botox_bookings';

const SERVICES = [
  { id: 'glabellar', name: 'Frown Lines (Glabellar)', duration: 30 },
  { id: 'forehead', name: 'Forehead Lines', duration: 30 },
  { id: 'crows-feet', name: "Crow's Feet", duration: 30 },
  { id: 'full-face', name: 'Full Face Combo', duration: 60 },
  { id: 'consult', name: 'Consultation Only', duration: 15 },
];

const BUSINESS_HOURS = { startHour: 9, endHour: 17, slotMinutes: 30 };

function getBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Could not read bookings from localStorage', e);
    return [];
  }
}

function saveBookings(bookings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function addBooking(booking) {
  const bookings = getBookings();
  booking.id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
  booking.createdAt = new Date().toISOString();
  bookings.push(booking);
  saveBookings(bookings);
  return booking;
}

function deleteBooking(id) {
  const bookings = getBookings().filter((b) => b.id !== id);
  saveBookings(bookings);
}

function getServiceName(id) {
  const svc = SERVICES.find((s) => s.id === id);
  return svc ? svc.name : id;
}

// Generate time slot strings ("09:00") for a given date, minus ones already booked.
function getAvailableSlots(dateStr) {
  const slots = [];
  for (let h = BUSINESS_HOURS.startHour; h < BUSINESS_HOURS.endHour; h++) {
    for (let m = 0; m < 60; m += BUSINESS_HOURS.slotMinutes) {
      slots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
  }
  const taken = new Set(
    getBookings()
      .filter((b) => b.date === dateStr)
      .map((b) => b.time)
  );
  return slots.filter((s) => !taken.has(s));
}
