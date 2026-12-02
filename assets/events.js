// CRUD helpers for posted events (date + location + time window + slot rules).
// Any visitor can read events; only a signed-in admin can write (see firestore.rules).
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

const eventsCol = () => collection(db, 'events');

export function todayStr() {
  return new Date().toISOString().split('T')[0];
}

// Generate "HH:MM" slot start times between startTime and endTime (exclusive
// of the end), every slotMinutes.
export function generateSlotTimes(startTime, endTime, slotMinutes) {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const startTotal = sh * 60 + sm;
  const endTotal = eh * 60 + em;
  const slots = [];
  for (let t = startTotal; t < endTotal; t += slotMinutes) {
    const h = Math.floor(t / 60);
    const m = t % 60;
    slots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  }
  return slots;
}

export async function addEvent({ date, location, startTime, endTime, slotMinutes, maxPerSlot }) {
  return addDoc(eventsCol(), {
    date,
    location,
    startTime,
    endTime,
    slotMinutes,
    maxPerSlot,
    createdAt: serverTimestamp(),
  });
}

export async function getUpcomingEvents() {
  const q = query(eventsCol(), where('date', '>=', todayStr()), orderBy('date', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getAllEvents() {
  const q = query(eventsCol(), orderBy('date', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function deleteEvent(id) {
  return deleteDoc(doc(db, 'events', id));
}
