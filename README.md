# Chitthi — Slow, Voice-First Family Letters

> Built for the **Sarvam Year-End Hackathon** · Track: **Call Family More**

*Missing a parent’s call during a lecture or workday shouldn’t feel like guilt.*  
**Chitthi** replaces urgent missed-call pressure with **calm, intentional, voice-first letters** designed for Indian students, working kids, parents, and elders—across languages and schedules.

---

## Status: Build in Progress (Checkpoint 2 Live)

> This is a temporary quick README for judges while we build through the week.

### What’s Working Right Now
- **One Family, One Keyword + Passwordless QR Invite**
  - Create a family box with a single shared keyword and bcrypt-hashed password.
  - Share a **scannable QR code / magic link** so parents and elders bypass keyword/password login completely.
  - 2-step signed cookie flow (`chitthi_family_ticket` → `chitthi_session`) lets existing members log back into their exact profile with zero duplicate rows.
- **Presence Modes & “Good Time to Call” Detector**
  - Switch between `Free`, `Studying`, `Working`, and `Aarti` so family knows when to call vs. drop a letter.
  - Pure overlap rule (`src/core/rules/callWindow.ts`) surfaces a subtle nudge when two members have both been `Free` for **10+ minutes**.
- **Handwritten Letter Composer (`/box/compose`)**
  - Lined stationery notepad powered by **Kalam** (supports both English and Hindi/Devanagari) with Classic Serif (`Lora`) toggle.
  - Dynamic recipient selector (`Everyone` / `Choose people` / specific member) and 8 postage stickers.
  - Delivery delay options: **Instant**, **Evening Post (9:00 PM IST)**, or **Time-Locked Milestone** (birthdays, exams, anniversaries).
- **3D Sealed Envelopes & Embossed Teal Wax Seal**
  - Locked future envelopes redact letter text server-side so recipients can’t peek via DevTools.
  - Includes a non-destructive **Beta preview** peek for demos without breaking the database seal.
  - Breaking the teal wax seal triggers a 3D flap-opening animation before revealing the handwritten letter.
- **Live Sarvam AI Read-Aloud (`bulbul:v3`)**
  - Opened letters include a **“Listen aloud (Bulbul)”** button so parents and elders can listen warmly in their letter’s language at `0.95x` pace.

---

## Sarvam AI Integration

| Product | Status | Where in Code | Purpose |
|---|---|---|---|
| **Bulbul TTS (`bulbul:v3`)** | **Live** | `src/lib/sarvam/bulbul.ts` · `src/app/api/voice/speak/route.ts` | Reads opened letters aloud in Indian languages (`0.95x` pace, `24kHz` WAV). |
| **Saaras (`saaras:v4`)** | Planned (Day 3) | `src/lib/sarvam/` | One-tap Voice-to-Letter for elders (zero typing, code-mixed speech). |
| **Sarvam 105B** | Planned (Day 3–4) | `src/lib/sarvam/` | Polishes spoken transcripts & compiles weekly *Sunday Chitthi* digest. |
| **Mayura (`mayura:v1`)** | Planned (Day 3) | `src/lib/sarvam/` | Warm colloquial cross-language envelope translation. |
| **Sarvam Voice Cloning** | Planned (Day 3) | `src/lib/sarvam/` | Consent-based custom sender voice read-aloud. |

All Sarvam API calls are strictly **server-side** (`SARVAM_API_KEY` is never exposed to the browser).

---

## Architecture (Clean & AWS-Portable)

Chitthi follows a lightweight **Ports & Adapters** layout so swapping Supabase/Vercel for **AWS (RDS Postgres, S3, Amplify/ECS)** later only changes the adapter files in `src/lib/`:

```text
src/
├── app/                # Next.js App Router pages & thin API routes
│   ├── api/            # auth/, presence/, letters/, voice/speak/
│   ├── enter/          # Create, Join/Login, & passwordless QR flow
│   └── box/            # Protected Family Box + /box/compose notepad
├── components/         # Reusable UI (PresenceBoard, LetterBox, LetterComposer, envelope/)
├── core/               # Pure TypeScript brain (ZERO cloud imports)
│   ├── constants/      # Languages & sticker definitions
│   ├── rules/          # 10-min call window & IST 9 PM delivery math
│   ├── types/          # Shared data models
│   └── validators/     # Zod request schemas
└── lib/                # Swappable external adapters
    ├── auth/           # HMAC-SHA256 signed httpOnly cookies
    ├── db/             # Supabase Postgres repos (familyRepo, letterRepo)
    └── sarvam/         # Isolated Sarvam API wrappers (bulbul.ts)

supabase/migrations/
├── 001_init.sql              # Pure portable Postgres schema (AWS RDS-ready)
└── 002_supabase_grants.sql   # Supabase-only service_role permissions
```

---

## Quick Local Setup

```bash
git clone <your-repo-url>
cd chitthi
npm install
cp .env.example .env.local
```

Fill in `.env.local` (see `.env.example` for every required key):
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_APP_URL` (`http://localhost:3000`)
- `SUPABASE_SERVICE_ROLE_KEY` *(server-only)*
- `SESSION_SECRET` *(random 32+ char string)*
- `SARVAM_API_KEY` *(server-only, required for Bulbul read-aloud)*

Run SQL migrations in Supabase (`001_init.sql`, then `002_supabase_grants.sql`), then start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

