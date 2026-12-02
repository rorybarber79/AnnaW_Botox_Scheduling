# Wrinkle Free with Whittington — Botox Scheduler

A static website (plain HTML/CSS/JS, no build step, no framework) for posting
pop-up Botox event dates and letting clients book a first-come-first-served
time slot, with double-booking support (multiple clients per slot).

## Pages

- `index.html` — landing page, shows the next posted event if there is one.
- `book.html` — pick an upcoming posted date, then a time slot, then enter
  contact details to submit a booking.
- `admin.html` — sign in, post new dates/locations, and view/export/delete
  bookings.

Headings use the Fraunces font loaded from Google Fonts (CDN); body text
falls back to system fonts if offline.

## How data is stored

Events and bookings live in a **Firebase Firestore** database (free Spark
plan), and the admin page is protected by **Firebase Authentication**
(email/password). This is still "no server to run" — everything is static
files calling Firebase directly from the browser — but it does need a one-time
setup so dates/bookings are visible to every visitor instead of being stuck
in one browser's `localStorage` (which is what v1 of this site used, and
which cannot support "Anna posts a date, a stranger books it on their own
phone").

### One-time setup

1. Go to [console.firebase.google.com](https://console.firebase.google.com),
   sign in, and click **Add project**. Free Spark plan is enough; no credit
   card required.
2. In the project, go to **Build → Firestore Database → Create database**.
   Start in **production mode** (we'll paste in our own rules next) and pick
   any region.
3. Go to **Firestore Database → Rules**, delete the default contents, and
   paste in the contents of [`firestore.rules`](firestore.rules) from this
   repo. Click **Publish**.
4. Go to **Build → Authentication → Get started**, enable the
   **Email/Password** sign-in provider, then go to the **Users** tab and add
   one user — Anna's email and a password she picks. That's her admin login.
5. Go to **Project settings** (gear icon) → scroll to **Your apps** → click
   the **</>** (web) icon → register an app (any nickname) → **do not**
   check "Firebase Hosting". Copy the `firebaseConfig` object it shows you.
6. Paste those values into [`assets/firebase-config.js`](assets/firebase-config.js)
   in this repo, replacing the placeholders. These values are **not secret**
   — they just say which project to talk to. The security rules from step 3
   are what actually protect the data.
7. Commit and push. Once deployed, `admin.html` lets Anna sign in with the
   user from step 4, post dates, and see bookings. `book.html` and
   `index.html` will show whatever's posted, to anyone, immediately.

### What this does and doesn't solve

- **Fixed:** dates/locations Anna posts are visible to every visitor right
  away, from any device. Bookings are visible to Anna from any device too
  (not just the browser they were made in).
- **Fixed:** booking list (names/phone/email) can only be read by the signed-in
  admin, not by the general public, per `firestore.rules`.
- **Still a soft spot:** slot-capacity is checked right before a booking is
  saved, which makes double-booking past the posted limit unlikely but not
  impossible if two people submit in the same instant — there's no database
  transaction locking a slot. For a free pop-up Botox schedule this is a
  reasonable tradeoff; a payment-grade booking system would need more.
- **Still missing:** nothing stops someone from hitting "Confirm Booking"
  with fake info (no SMS/email verification). Low stakes for a free-form
  FCFS sign-up, but worth knowing.

## Calendar invites & email notifications

**Already working, no setup needed:** every booking confirmation screen
shows an **"Add to Google Calendar"** link and a **"Download Calendar
File"** (.ics) button — the .ics one works with Apple Calendar, Outlook,
and anything else that reads the standard calendar file format. The same
two buttons appear next to every row in the admin **Bookings** table, so
Anna can add any booking to her own calendar with one click, any time.

**Optional: automatic email to Anna on every new booking.** Right now
bookings don't email anyone — Anna has to check `admin.html`. To get an
email the moment someone books (with the calendar link included):

1. Go to [emailjs.com](https://www.emailjs.com) and create a free account
   (200 emails/month free, no credit card).
2. **Email Services** → **Add New Service** → connect Anna's Gmail (or any
   email account) → note the **Service ID**.
3. **Email Templates** → **Create New Template**. Use template variables
   like `{{client_name}}`, `{{service}}`, `{{date}}`, `{{time}}`,
   `{{location}}`, `{{client_phone}}`, `{{notes}}`, and
   `{{google_calendar_link}}` in the subject/body — EmailJS fills these in
   per booking. Set the "To email" field to `{{to_email}}`. Note the
   **Template ID**.
4. **Account → General** → copy the **Public Key**.
5. Paste all three (plus Anna's notify email, already filled in) into
   [`assets/emailjs-config.js`](assets/emailjs-config.js), replacing the
   placeholders.
6. Commit and push. From then on, every successful booking also sends
   Anna an email. If it's not configured, or the email fails for any
   reason, the booking itself still saves normally — email is a bonus
   notification, never a dependency for booking to work.

## Running it locally

No build step needed — just serve the folder (opening `index.html` directly
via `file://` will NOT work, since the Firebase SDK is loaded as an ES
module, which browsers block from `file://` origins for security reasons):

```powershell
cd C:\botox-scheduler
python -m http.server 8000
```

Then visit `http://localhost:8000`. Until `assets/firebase-config.js` has
real values (step 6 above), the site runs fine but shows a small notice that
booking/admin isn't connected to a database yet.
