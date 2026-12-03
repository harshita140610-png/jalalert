# JalAlert – Jabalpur

**Stay Safe. Stay Informed. Stay Connected.**

JalAlert is a community-powered waterlogging reporting, urban & rural flood alert, safe-route advisory, and civic assistance tracking platform built specifically for residents of **Jabalpur District, Madhya Pradesh, India** (covering all 79 Jabalpur Municipal Corporation wards and 7 rural development blocks).

---

## Key Capabilities

- **Bilingual Experience (English & हिन्दी)**: First-visit language modal, instant switching without page reload, persistent language preference, and Devanagari support across all public, resident, responder, and admin interfaces.
- **Interactive Jabalpur Live Map**: Powered by Leaflet, OpenStreetMap, and marker clustering with severity-coded pins (`#20A779` Resolved, `#E7B93E` Moderate, `#F08A35` Heavy, `#E5484D` Critical, `#35C6D9` Minor), ward/village/locality/date filters, and non-owner community accuracy confirmation.
- **Waterlogging Reporting & Duplicate Detection**: GPS/map coordinate picking, JPG/PNG/WebP photo uploads (max 5 MB) to Supabase Storage, 200 m / 48 h nearby duplicate detection, and private reporter phone isolation.
- **Live Help Requests & Zomato-Style Realtime Tracker**: 8-stage progress timeline (`submitted` → `resolved`) backed by Supabase Realtime, responder-supplied ETA (never fabricated), and live responder GPS sharing only while an approved responder actively shares location.
- **Safe Route Assistance**: Cross-references OpenStreetMap/OSRM driving routes against recorded active waterlogging incidents with clear safety advisory disclaimers.
- **My Neighbourhood & Live Weather**: Hyperlocal monitoring for saved urban wards or rural villages, paired with live Open-Meteo Jabalpur rainfall & weather data.
- **Verified Jabalpur Emergency Contacts**: One-tap `tel:` call links for ERSS (`112`), Police (`100`), Ambulance (`108`), Fire (`101`), JMC (`0761-2611111`), Smart City (`1800-233-0104`), MPPKVVCL (`1912`), CM Helpline (`181`), and Child Helpline (`1098`), with permanent emergency disclaimers.
- **Role-Based Access Control (RBAC)**: Strict backend PostgreSQL RLS & Security Definer RPC enforcement for `user`, `responder`, `municipal_staff`, and `admin` roles, plus separate `/admin-login` with no public admin sign-up.

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Vite, React Router
- **Maps & Routing**: Leaflet, OpenStreetMap, `leaflet.markercluster`, OSRM (`router.project-osrm.org`), Nominatim
- **Weather**: Open-Meteo API (real meteorological data, no API key required)
- **Backend & Database**: Supabase (PostgreSQL, Auth, Realtime, Storage, Row Level Security)
- **Testing**: Vitest

---

## Local Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your Supabase project credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key

# Optional custom OSRM server (defaults to https://router.project-osrm.org)
# VITE_OSRM_BASE_URL=https://router.project-osrm.org
```

> **Security Warning:** Never put `SUPABASE_SERVICE_ROLE_KEY` or any secret key in `VITE_*` variables or frontend code.

### 3. Supabase Database Schema & Seed Data

1. Open your Supabase project → **SQL Editor**.
2. Execute [`supabase/schema.sql`](supabase/schema.sql) to create all 17 tables, triggers, Security Definer RPCs, RLS policies, Storage buckets (`incident-photos`, `avatars`), and Realtime publications.
3. Execute [`supabase/seed.sql`](supabase/seed.sql) to populate the 79 JMC wards, 7 rural blocks / example villages, Jabalpur localities, and verified emergency helplines. *(Zero synthetic flood reports are seeded.)*

### 4. Supabase Authentication Configuration

- **Email/Password**: Enabled by default in Supabase Auth.
- **Mobile OTP Login**: Configure an SMS provider (e.g., Twilio or MessageBird) in **Supabase Dashboard → Authentication → Providers → Phone** to enable SMS OTP sign-in.
- **Password Recovery**: Add `http://localhost:5173/profile` and your production `/profile` URL to **Authentication → URL Configuration → Redirect URLs**.

### 5. Provisioning Admin, Municipal Staff, and Responder Accounts

Public registration (`/register`) always forces `role = 'user'` at the database trigger level (`handle_new_user`), and there is **no public admin sign-up** and **no hardcoded credentials**.

To provision an authorised staff member:
1. Create the user in **Supabase Dashboard → Authentication → Users** (or have them register via `/register`).
2. Run the appropriate SQL block from [`supabase/admin-provision.sql`](supabase/admin-provision.sql) in the **Supabase SQL Editor** using their verified email address.
3. Sign in at `/admin-login`.

---

## Running & Testing

```bash
# Start development server
npm run dev

# Type-check & production build
npm run build

# Run unit & structural tests
npm test
```

---

## Deployment

1. Build the static bundle using `npm run build` (outputs to `dist/`).
2. Deploy `dist/` to Vercel, Netlify, Cloudflare Pages, or any static host with SPA fallback routing (`/* -> /index.html`).
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting provider's environment settings.
4. Update Supabase **Site URL** and **Redirect URLs** to match your production domain.

---

## Known External Integration Notes

- **OSRM Demo Routing Server**: `https://router.project-osrm.org` is a public community server subject to rate limits; for high-traffic production deployments, set `VITE_OSRM_BASE_URL` to a dedicated OSRM instance.
- **OpenStreetMap Nominatim**: Subject to Nominatim usage policies; handles unavailability gracefully without blocking core reporting.
- **Open-Meteo Weather**: Requires internet connectivity; if unreachable, the UI displays an honest unavailability notice and never generates fabricated rainfall alerts.
