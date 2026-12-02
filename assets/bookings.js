// CRUD helpers for bookings. Anyone can create a booking (the public form);
// only a signed-in admin can read the list or delete one (see firestore.rules).
import { db } from './firebase.js';
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const bookingsCol = () => collection(db, 'bookings');

export async function getBookingsForEvent(eventId) {
  const q = query(bookingsCol(), where('eventId', '==', eventId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function addBooking(booking) {
  return addDoc(bookingsCol(), { ...booking, createdAt: serverTimestamp() });
}

export async function getAllBookings() {
  const q = query(bookingsCol(), orderBy('date', 'asc'), orderBy('time', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function deleteBooking(id) {
  return deleteDoc(doc(db, 'bookings', id));
}

// Counts bookings per slot time for an event, e.g. { "09:00": 2, "09:15": 1 }
export function countBySlot(bookings) {
  const counts = {};
  bookings.forEach((b) => {
    counts[b.time] = (counts[b.time] || 0) + 1;
  });
  return counts;
}
