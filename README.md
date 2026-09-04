# Amble — AI Trip Planner

**Amble** turns a rough travel idea ("two weeks in Japan, no idea where to start")
into a day-by-day itinerary — flights, stays, meals and activities — that you can
refine with AI, share, export to PDF, or hand to a real human expert.

This is an **original implementation** of the "AI travel planner" product concept.
All branding, copy, sample itineraries, testimonials and expert profiles are
original/sample content created for this project.

![stack](https://img.shields.io/badge/React%2018%20%2B%20TS-Vite-646cff)
![stack](https://img.shields.io/badge/Express%20%2B%20Prisma-000000)
![stack](https://img.shields.io/badge/Tailwind%20CSS-38bdf8)
![stack](https://img.shields.io/badge/LLM-OpenAI--compatible-10a37f)

---

## ✨ What's inside

| Flow | What happens |
| --- | --- |
| **Landing** | Hero with a chat-style input ("Where do you want to go?"), sample itinerary grid, "How it works", testimonials, filterable destination browser, FAQ, footer |
| **Plan** | Conversational wizard (destination → length → travellers → budget → interests → pace → occasion), then a live "AI is building…" stream |
| **Itinerary** | Expandable day-by-day timeline (morning/afternoon/evening), cost summary, placeholder map, docked **Edit with AI**, expert CTA, **Share link** & **PDF export** |
| **Experts** | "Meet the experts" grid + a mocked request → confirmation flow |
| **Account** | Sign up / in (email+password, Google OAuth stub), saved trips dashboard, profile settings |

### Tech stack

- **Frontend:** React 18 + TypeScript, Vite, Tailwind CSS, React Router, lucide icons, jsPDF
- **Backend:** Node.js + Express (TypeScript), session-cookie auth (bcrypt)
- **Database:** Prisma ORM — **SQLite by default** for zero-setup local dev (PostgreSQL-ready)
- **AI:** Modular LLM layer (OpenAI-compatible `/chat/completions`) with a **built-in deterministic fallback** so the whole flow works with no API key
- **Streaming:** Server-Sent Events (`POST /api/plan`, `/api/refine`) feed the "building/editing" progress UI

### Monorepo layout

```
vida/
├── backend/                  # Express API + Prisma
│   ├── prisma/
│   │   ├── schema.prisma        # data model (SQLite, local dev)
│   │   ├── schema.vercel.prisma # data model (PostgreSQL, Vercel)
│   │   ├── generate-client.cjs  # picks schema from DATABASE_URL
│   │   └── seed.ts              # 8 sample trips
│   └── src/
│       ├── routes/           # auth, trips, plan+refine, expert
│       ├── services/         # planner (system prompt + guardrails), serializers
│       ├── lib/              # llm.ts (providers), mockPlanner, schema validation, sessions…
│       └── index.ts          # server entry
├── frontend/                 # Vite React SPA (Tailwind)
│   └── src/
│       ├── pages/            # Landing, Planner, Itinerary, Expert, Dashboard, AuthPage, InfoPage
│       ├── components/       # shared UI
│       └── lib/              # api client, content/copy, pdf, categories
├── package.json              # npm workspaces + dev scripts
├── scripts/build.mjs         # build orchestrator (emits Vercel Build Output API)
├── .env.example
├── Dockerfile                # single container: API + built frontend
├── docker-compose.yml        # optional PostgreSQL + API
└── vercel.json               # Vercel settings
```

---

## 🚀 Quick start (local dev)

**Prereqs:** Node 18.17+ and npm.

```bash
# 1. Install everything + create the SQLite DB + seed 8 sample trips
npm install
cp .env.example .env            # defaults work out of the box (no API key needed)
npm run db:migrate              # or: npm run db:push  (creates backend/prisma/dev.db)
npm run db:seed                 # sample trips for the landing grid

# 2. Run backend (:4000) + frontend (:5173) together
npm run dev
```

- Frontend → **http://localhost:5173** (Vite proxies `/api` → :4000)
- Backend  → **http://localhost:4000** (`/api/health`)

> **No API key?** The app runs in **demo mode** and uses a deterministic mock
> planner so every flow works offline. Plans are sample-quality and the UI tells
> you so. Set `OPENAI_API_KEY` (or `LLM_API_KEY`) and restart for live AI plans.

---

## 🤖 Enabling real AI

`.env`:

```bash
OPENAI_API_KEY=sk-...            # or LLM_API_KEY
LLM_MODEL=gpt-4o-mini
# LLM_BASE_URL=https://api.openai.com/v1   # point at any OpenAI-compatible endpoint
LLM_PROVIDER=auto                # auto | openai | mock
```

The AI layer is deliberately modular (`backend/src/lib/llm.ts`). Providers expose
a single `complete()` method returning itinerary JSON, so swapping vendors (or
adding a provider) never touches routes or the planner service.

### How the AI is wired

1. `services/planner.ts` builds a **system prompt** instructing the model to act
   as a travel assistant and output **strict JSON** matching the `ItineraryDay` /
   `ItineraryItem` schema (see `lib/schema.ts`).
2. `lib/schema.ts` **sanitizes + validates** the response (zod) — string numbers,
   lowercase enums and alias categories (`meal → food`, `hotel → stay`) are
   normalised before anything touches the DB.
3. On **malformed output** the request is **retried once** with the validation
   error fed back to the model, then it fails gracefully.
4. Valid plans are persisted atomically (old days wiped, new days inserted).

---

## 🔌 API overview

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness |
| `POST` | `/api/auth/register` · `/login` · `/logout` | Email/password auth (httpOnly cookie session) |
| `GET` | `/api/auth/me` · `/providers` | Current user, available providers |
| `GET` / `PUT` | `/api/auth/profile` | Update display name |
| `GET` | `/api/auth/google` · `/google/callback` | Google OAuth (stub until keys set) |
| `GET` | `/api/trips/samples` | Sample trips for the landing page |
| `GET` | `/api/trips` | Current user's trips |
| `GET` | `/api/trips/:id` | Trip detail (public for samples & shared links) |
| `POST` | `/api/trips` · `/api/trips/:id/claim` · `/:id/share` | Create / save-to-account / share token |
| `PUT` / `DELETE` | `/api/trips/:id` | Update / delete (owner) |
| `POST` | `/api/plan` | **Build itinerary** from inputs + conversation (SSE stream) |
| `POST` | `/api/refine` | **Edit itinerary** with a natural-language request (SSE stream) |
| `GET` | `/api/expert/team` | Meet-the-experts |
| `POST` | `/api/expert/request` | Mocked expert request |

Example — build a plan (non-streaming):

```bash
curl -X POST localhost:4000/api/plan \
  -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"inputs":{"destinations":["Kyoto","Osaka"],"tripLengthDays":7,
       "travelers":2,"budget":"Comfortable ($175–$275/day)",
       "interests":["culture","food"],"pace":"Balanced"}}'
```

Send `Accept: text/event-stream` to receive `stage` events followed by `complete`.

---

## 🧠 Data model

`User`, `Session`, `Trip`, `ItineraryDay`, `ItineraryItem`, `ChatMessage`,
`ExpertRequest` — see `backend/prisma/schema.prisma`. Highlights:

- Trips store destinations/interests as JSON string arrays (SQLite-safe).
- `estimatedCost` is **per traveler**; totals in the UI multiply by party size.
- `ChatMessage` persists planning + refine conversations per trip.
- `shareToken` enables public read-only links (`/trip/:id?token=…`).

---

## 🗄️ Using PostgreSQL (production)

The repo ships **two Prisma schemas** and a tiny generator that picks the right
one automatically from `DATABASE_URL` (`backend/prisma/generate-client.cjs`):

- `file:` / sqlite → `schema.prisma` (SQLite, local dev)
- `postgresql://` / `postgres://` → `schema.vercel.prisma` (PostgreSQL + the
  binary targets Lambda needs)

So you can point any command at Postgres without editing files:

```bash
export DATABASE_URL="postgresql://user:pass@host:5432/db"

# generate the matching client, push the schema, then seed sample trips
npm run db:generate -w backend
npx prisma db push --schema backend/prisma/schema.vercel.prisma
DATABASE_URL="$DATABASE_URL" npx tsx backend/prisma/seed.ts
```

(`docker-compose.yml` spins up a Postgres service ready for this.)

---

## 🐳 Docker

A single container serves the built frontend **and** the API.

```bash
docker compose up --build          # http://localhost:4000
```

`Dockerfile` is multi-stage (builds frontend + backend, then runs them together).
The SQLite file lives in the `dbdata/` volume; swap `DATABASE_URL` + provider to
Postgres for anything serious. See `docker-compose.yml` for the env wiring.

---

## ▲ Deploy to Vercel (single project, recommended)

The repo is wired for a **one-click import** — the root `build` script compiles
backend + frontend and, when Vercel sets `VERCEL=1`, emits the **Vercel Build
Output API** bundle (`.vercel/output`: static SPA + one Express Node function).
Everything runs on a single origin, so session cookies and streaming work
normally.

```bash
# 1. Make a GitHub repo and push this project (see "Publish to GitHub" below)
# 2. In Vercel → New Project → Import the repo
# 3. Framework preset: "Other"   (Build Command stays `npm run build`)
# 4. Add the environment variables (below) and Deploy
```

**Required env vars on Vercel**

| Variable | Example | Notes |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://…@neon.tech/…` | Postgres — the build auto-switches to the Postgres schema. Free tiers: Neon / Supabase |
| `SESSION_SECRET` | long random string | signs nothing literally but hardens cookies |

**Optional env vars**

| Variable | Notes |
| --- | --- |
| `OPENAI_API_KEY` / `LLM_API_KEY` | live AI plans (unset → built-in demo planner) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google sign-in; set `GOOGLE_REDIRECT_URI` to `https://<your-app>.vercel.app/api/auth/google/callback` |

**After first deploy** — create the schema and seed the 8 sample trips into the
Vercel Postgres (run locally against the same URL, or a `prisma db push` one-off):

```bash
export DATABASE_URL="postgresql://…"   # your Neon/Supabase URL
npm run db:generate -w backend
npx prisma db push --schema backend/prisma/schema.vercel.prisma
npx tsx backend/prisma/seed.ts
```

> Vercel function timeouts: demo plans (mock AI) finish instantly. For long live-LLM
> responses keep them under the function duration limit (default 10s on Hobby,
> 60s on Pro) — the mock planner is unaffected.

### How the build works

```
npm run build            scripts/build.mjs
  ├─ backend (tsc)  ──►  frontend (vite)
  └─ if VERCEL=1  ──►  .vercel/output
        ├─ static/                  served from the edge
        └─ functions/api.func/      Express app (API + SPA fallback, same origin)
```

---

## ☁️ Other deployment notes

**Docker / VPS:** `docker compose up --build -d` (single container, SQLite volume or
attached Postgres) — see the Docker section.

**Alternative Vercel split:** if you prefer separate projects, deploy `frontend/`
as a static site (Vite) with `VITE_API_BASE` pointing at the API, and host the
API elsewhere. Note this puts auth on a different origin, so cookies must be
`SameSite=None; Secure` — the single-project setup above avoids that entirely.

Whatever you do: set a strong `SESSION_SECRET`, configure
`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` for Google sign-in, and never commit `.env`.

---

## 🧪 Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Backend (tsx watch) + frontend (Vite) |
| `npm run build` | Compile backend + frontend (adds the Vercel bundle when `VERCEL=1`) |
| `npm run vercel:build` | Local build + assemble `.vercel/output` (what Vercel runs) |
| `npm run build:local` | Just compile backend + frontend |
| `npm start` | Run the compiled backend (serves `frontend/dist` if present) |
| `npm run db:push` | Sync Prisma schema to the DB |
| `npm run db:seed` | Seed 8 sample trips (idempotent) |
| `npm run db:reset` | Wipe + recreate DB and reseed |
| `npm run typecheck` *(per package)* | TS type checks |

---

## 🐙 Publish to GitHub

```bash
git init
git add .
git commit -m "Amble — AI trip planner (React + Express + Prisma)"
gh repo create amble-ai-trip-planner --private --source=. --push
```

Then import the repository in Vercel as described above.

---

## ⚠️ Notes & limitations

- **Sample content:** testimonials, expert bios and sample photos (picsum.photos)
  are placeholders clearly labelled as such.
- **Mock human experts:** the "talk to an expert" flow simulates confirmation —
  nothing is booked or charged.
- **Map:** the itinerary uses a stylised placeholder map. Drop in Leaflet/Mapbox
  behind `frontend/src/components/MiniMap.tsx` when you have a key.
- **Costs** are planning estimates, per traveller, and always flagged as such.
- `npm audit` may report advisories in dev tooling (Vite ecosystem); update before
  a serious production deploy.
