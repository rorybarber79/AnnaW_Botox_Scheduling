# Wrinkle Free with Whittington — Botox Scheduler

A simple, static website for booking Botox appointments. Plain HTML/CSS/JS,
no build step, no framework, no server.

## Pages

- `index.html` — landing page describing the service and treatments.
- `book.html` — booking form: pick a treatment, date, and time slot, then
  enter contact details to submit a booking.
- `admin.html` — lists submitted bookings, with export (JSON) and delete.

Headings use the Fraunces font loaded from Google Fonts (CDN); body text falls
back to system fonts if offline, so the site still works without internet,
just with a plainer look.

## How bookings are stored (important limitation)

Bookings are stored in the browser's `localStorage`, under the key
`botox_bookings`. There is **no server and no shared database**. Practical
consequences:

- **Bookings are per-browser, per-device.** A booking made by a client on
  their own phone/laptop is only visible in *that* browser. It will **not**
  appear in `admin.html` unless opened in the same browser on the same
  device. For a real clinic (client books from home, staff view from the
  front desk), this will not work as-is.
- **No real-time slot locking.** Two people could both see a slot as "open"
  and both book it if they load the page at the same time — there's no
  server arbitrating conflicts. The app does a best-effort check against
  bookings already in that browser's storage, but that only prevents
  double-booking within the same browser.
- **No authentication.** `admin.html` is not protected — anyone with the
  URL and access to that browser's data can view/delete bookings. Don't
  put this on the public internet as-is if that matters to you.
- **Data can be lost.** Clearing browser data, using a different browser,
  or private/incognito mode will lose or hide the bookings.

### If you need this to actually work for a real clinic

Pick one, roughly in order of effort:

1. **Form-to-email or form-to-webhook service** (e.g. Formspree, Netlify
   Forms, a Google Form embedded, or a simple webhook into email/Slack).
   Still no real backend to write, but bookings land somewhere the clinic
   actually checks, from any device. Still no real slot locking.
2. **A tiny backend** (e.g. a single Node/Express or Python/Flask endpoint
   plus a real database like SQLite/Postgres). This is the only option that
   gives you real slot locking and a shared, durable, multi-device view.
3. **A scheduling SaaS** (Calendly, Square Appointments, Acuity, etc.) if
   you don't need a fully custom booking page.

This version (localStorage) was chosen as the simplest thing that runs with
zero setup, zero cost, and zero server, so you can see and use the full
booking flow immediately. Treat it as a prototype/demo, not production.

## Running it

No build step needed. Just open `index.html` in a browser, or serve the
folder with any static file server, e.g.:

```powershell
cd C:\botox-scheduler
python -m http.server 8000
```

Then visit `http://localhost:8000`.
