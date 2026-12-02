// Sends Anna an email when a new booking comes in, via EmailJS (a free
// client-side email service — no backend needed). Does nothing, silently, if
// emailjs-config.js hasn't been filled in yet or the EmailJS script failed to
// load, so a booking still succeeds either way: email is a nice-to-have, not
// something that should ever block a booking from saving.
import { emailjsConfig } from './emailjs-config.js';

export const emailConfigured = emailjsConfig.publicKey !== 'YOUR_PUBLIC_KEY';

let initialized = false;
function ensureInit() {
  if (!initialized && window.emailjs) {
    window.emailjs.init(emailjsConfig.publicKey);
    initialized = true;
  }
}

export async function notifyNewBooking({ booking, serviceName, formattedDate, googleCalendarUrl }) {
  if (!emailConfigured || !window.emailjs) return;
  ensureInit();
  try {
    await window.emailjs.send(emailjsConfig.serviceId, emailjsConfig.templateId, {
      to_email: emailjsConfig.notifyEmail,
      client_name: booking.name,
      client_phone: booking.phone,
      client_email: booking.email,
      service: serviceName,
      date: formattedDate,
      time: booking.time,
      location: booking.location,
      notes: booking.notes || '(none)',
      google_calendar_link: googleCalendarUrl,
    });
  } catch (err) {
    console.error('Email notification failed (the booking itself was still saved):', err);
  }
}
