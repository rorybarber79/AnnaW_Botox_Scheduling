// Treatment types offered. Not tied to appointment length anymore — slot
// length and double-booking capacity are set per posted event (see events.js).
export const SERVICES = [
  { id: 'glabellar', name: 'Frown Lines (Glabellar)' },
  { id: 'forehead', name: 'Forehead Lines' },
  { id: 'crows-feet', name: "Crow's Feet" },
  { id: 'full-face', name: 'Full Face Combo' },
  { id: 'consult', name: 'Consultation Only' },
];

export function getServiceName(id) {
  const svc = SERVICES.find((s) => s.id === id);
  return svc ? svc.name : id;
}
