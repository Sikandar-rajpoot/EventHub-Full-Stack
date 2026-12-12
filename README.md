# EventHub — Bookme-inspired Event Ticketing Project

An **original** full-stack semester-project starter, inspired by event-ticketing workflows such as Bookme.pk — not a copy of Bookme's code, content, logo, or branding.

**Contents:** customer discovery, filters, event detail pages, ticket types and quantity selection, simulated checkout, QR e-tickets, booking history and cancellation, favorites, account profiles, an organizer panel, event creation/edit/delete, attendee lists, revenue summaries, ticket check-in and an admin user list. Dark navy / coral / teal styling with a floating 3D VIP ticket and mobile responsive layout.

> **Read this first:** Demo checkout does not accept or process real payments, and demo QR tickets are **not** valid for real entry. No verified venue partnerships are implied. Do not call this a production booking service. Local demo authentication/data is browser-side simulation; the optional MongoDB backend uses hashed passwords and server-side roles, but needs further security/reliability work before production use.

## A) Fastest way to run the UI prototype (NO database required)

1. Extract this ZIP into a **new folder**. Do **not** paste it over your existing EventHub project; this is a separate upgraded version.
2. Open the extracted `EventHub_Bookme_Complete` folder in VS Code.
3. Open Terminal (Ctrl + Backtick).
4. Run:

```powershell
cd client
npm install
npm run dev
```

5. Open `http://localhost:5173` in Chrome.

This starts the **frontend demo mode**: events, booking, favorites, check-in, organizers, and users are simulated and stored separately in **your browser localStorage**. Different users/devices do **not** share changes in this mode. Refresh preserves demo data; clearing local site data resets it.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Customer | `customer@eventhub.demo` | `Demo1234!` |
| Organizer | `organizer@eventhub.demo` | `Demo1234!` |
| Admin | `admin@eventhub.demo` | `Demo1234!` |

Use a customer account to book a ticket. Switch to organizer/admin to inspect bookings and test check-in with the ticket code (printed under the QR). You can register new demo customer accounts. All these accounts are dummy data for academic use.

## B) Full stack mode (Express + MongoDB)

You need MongoDB Community Server running locally at `mongodb://127.0.0.1:27017` **or** a valid MongoDB Atlas connection string.

### 1. Server setup

Open a new VS Code terminal from the project root:

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Open `server/.env` and replace `JWT_SECRET` with a new, long random string (32+ characters). If using Atlas, replace `MONGODB_URI`. In this academic demo, `SEED_DEMO_DATA=true` populates organizer/admin/customer sample accounts and 12 events the first time the database is empty. **Set it to false and change all demo credentials before any internet-facing deployment.**

Then run:

```powershell
npm run dev
```

API runs at `http://localhost:5000`. Visit `http://localhost:5000/api/health`.

### 2. Point frontend to the API

Open another terminal:

```powershell
cd client
Copy-Item .env.example .env
```

In `client/.env` set:

```env
VITE_API_URL=http://localhost:5000
```

Restart the Vite dev server (`Ctrl + C` then `npm run dev`). All events, logins and bookings now use MongoDB through the API, rather than local browser demo storage.

## C) Deploy frontend UI/UX on Vercel

For a **working public frontend demo**, keep `VITE_API_URL` unset (or blank) in Vercel. This uses browser-local demo data.

1. Upload this folder to your own GitHub repository (never commit `.env` files).
2. On Vercel, select **Add New Project → Import Git Repository**.
3. Set **Root Directory** = `client`.
4. Framework preset = **Vite**; Build Command = `npm run build`; Output Directory = `dist`.
5. Deploy. Vercel will provide a generated `*.vercel.app` URL.
6. Test all pages and demo accounts in an incognito browser before sharing with your instructor.

Because navigation uses hash URLs (e.g., `/#/events`), no custom Vercel SPA rewrite is required.

> **If deploying the MongoDB backend too:** host the `server` separately on a Node.js host that supports long-running processes. Set its `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN` (exact Vercel URL), and disable demo seeding. Set `VITE_API_URL` on Vercel to that public backend origin and redeploy the frontend. Vercel deployment of the static frontend alone does **not** deploy the Express server.

## D) Features you can show to the teacher

- Search events by title, venue, category, city; sort by price or date
- Featured events; browse by category and city
- Event image, description, schedule, venue link, organizer and General/VIP tiers
- Book 1 to 10 tickets with **simulated** payment method
- QR demo ticket with Print / Save as PDF option
- My Tickets: active, cancelled, checked-in
- Add/remove favorite events; edit profile
- Organizer: create/edit/delete events and ticket stock counts
- View attendees, booking status, demo revenue, and check-in by ticket code
- Admin: view registered demo users
- Responsive layout with hover, floating ticket, and reduced-motion support

## E) What's NOT production-ready

- No real payment gateway; JazzCash/Easypaisa/card choices are simulated and intentionally do not collect payment details.
- No real partner/venue inventory synchronization; events are sample data until a real organizer creates them.
- QR check-in is appropriate as a demo, but needs signed/redeemable per-admission codes, scan hardware and stronger audit controls for real events.
- No password reset, email verification, rate limiting, fraud checks, webhooks or transactional email.
- Booking inventory updates are demonstrated with basic conditional MongoDB updates; hardening, transactions and concurrency testing are needed for production.
- Browser demo mode is **not secure real authentication**; run the backend for server-side auth.

## F) Your existing EventHub project

`legacy-reference/` contains the older **App.jsx and App.css** from the previously shared partial ZIP, only as a reference. It is **not** a copy of the latest Windows project with your subsequent changes. This new package is intentionally separate: existing desktop files remain untouched. To merge everything into your exact latest project, share a fresh ZIP of your *current full* `EventHub` folder excluding `node_modules` and `.env`.

## Project structure

```
EventHub_Bookme_Complete/
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── styles.css
│       ├── data/events.json
│       └── lib/api.js
├── server/
│   ├── index.js
│   ├── package.json
│   ├── .env.example
│   └── seed/events.json
├── legacy-reference/
└── README.md
```
