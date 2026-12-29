# Chitthi

Slow, voice-first letters for Indian families.  
Built for the **Sarvam Year-End Hackathon** — Track: **Call Family More**.

| Link | URL |
| :--- | :--- |
| **GitHub Repo** | [Chitthi](https://github.com/PranjalKabra/chitthi) |
| **Live App** | [Try Chitthi](https://chitthi-delta.vercel.app/) |
| **Demo Video** | `<YOUR_DEMO_VIDEO_URL>` |

---

## 1. The Problem

Moving away from home—for college, work, or a new city—turns staying close into a quiet kind of guilt.

Mom calls during a lecture. You call back during her evening aarti. Nobody is upset, yet every missed call leaves a small heaviness. Group chats fill the gap with forwarded noise, not warmth. And for grandparents who prefer speaking **Regional Language** over typing on small keyboards, most apps simply weren't built for them.

Indian families **don't need another fast chat app**. They need a **calm place** that respects everyone's clock, speaks everyone's language, and feels worth opening.

---

## 2. Our Approach — Chitthi

Chitthi replaces instant-messaging pressure with the pace of an old-fashioned letterbox.

- **One family, one keyword** — no emails, OTPs, or passwords for elders to remember - share the invite QR for hassle-free join.
- **Presence before calling** — see who is free before you dial; write a note instead when they aren't.
- **Voice-first, multi-language by default** — speak in your mother tongue, read in yours, listen in their actual voice.
- **Sealed delivery** — send instantly, schedule for an exact IST date and time, or time-lock milestone envelopes until the moment arrives, say "Read after your first day of job".
- **Sunday ritual** — turn the week's letters and meal photos into one printable vintage family newspaper with a spoken radio bulletin.

---

## 3. Features & User Guide


### 3.1 Enter Your Family Box
1. Open the app and pick **Create** (new family keyword + password) or **Join** (existing family).
2. Share the **Invite QR** from inside the family box so parents and grandparents can join without typing a password.
3. Choose your name (or add yourself), city, preferred language, and view style (**Standard** or **Elder's View**).

![Landing page and family entry](docs/images/landing.png)

### 3.2 Presence Modes & "Good Time to Call"
- At the top of `/box`, tap your current mode: **Free**, **Studying**, **Working**, or **Aarti**.
- When two family members are both **Free** for **10+ minutes**, Chitthi surfaces a quiet **Good time to call** prompt.

![Family presence board and call window](docs/images/modes.png)

### 3.3 Write, Speak & Seal a Letter (`/box/compose`)
1. Pick recipients: **Everyone** or specific family members.
2. Type on the lined notepad, **or** tap **Speak** to dictate in your language (`saaras:v4`).
3. Tap **Polish warmly** to clean up fillers and punctuation without changing the language (`sarvam-105b-conversations`).
4. Pick a postage sticker and a delivery mode:
   - **Instant** — delivered immediately in a teal wax-sealed envelope.
   - **Scheduled** — choose an exact future IST date and time.
   - **Milestone** — optional custom label (e.g. *Board exam morning*, *80th birthday*), sealed in **royal gold** and blocked server-side until `deliver_at`.

![Letter composer with voice dictation and delivery options](docs/images/send.png)

### 3.4 Break Seals, Translate & Listen (`/box`)
- Delivered envelopes open with a 3D flap animation when you tap the wax seal. Future envelopes stay locked on the server (body redacted until `deliver_at`).
- Inside an opened letter, pick a language and press **Translate** (`mayura:v1`, up to 10 languages).
- Tap **Listen aloud** to hear the letter (or its translated version):
  - Plays in the **sender's cloned voice** if they opted in under **My voice**.
  - Falls back to **Bulbul v3** otherwise.
  - Caches generated audio in-memory per letter so replays are instant.

![Opened envelope with translation and audio controls](docs/images/read-aloud.png)

### 3.5 Opt-In Voice Cloning ("My voice")
1. Tap **My voice** in the top bar.
2. Tick the explicit consent checkbox.
3. Record a short voice sample and save — the server stores the private `sarvam_voice_id` (never exposed to the browser).

![My voice consent and recording modal](docs/images/my-voice.png)

### 3.6 Meal Snaps — "What Are You Eating?"
- Tap **Share meal** in the middle strip to upload a JPG, PNG, or WebP photo (max 4 MB) with an optional short caption (max 120 chars).
- Photos are stored in a private storage bucket and served via short-lived signed URLs (1 hour).

![Meal snaps strip](docs/images/meal-snaps.png)

### 3.7 Elder's View
- Enabled when a member joins with role **Elder** (`role = "elder"`).
- Scales typography up, enforces `44px` minimum tap targets, and adds large shortcut buttons at the top for **Speak / Write a Letter** and **Read Sunday Chitthi**.

![Elder's View layout](docs/images/elder.png)

### 3.8 The Sunday Chitthi (`/box/sunday`)
- Tap **Sunday Chitthi → Print this week's Sunday Chitthi** to compile the last 7 days of letters and meals into a vintage newspaper broadsheet:
  - **Mood badge** & privacy check (`sarvam-prism`)
  - **Front-page story**, **Line of the Week**, and **60s radio script** (`sarvam-105b-conversations`)
  - **Kitchen highlights** (sepia meal clippings) & **Post Office Ledger** (letters, seals broken, plates, cities, waiting gold seals)
  - **Translate edition** across **22 scheduled Indian languages + English** (`sarvam-translate:v1`)
  - **Play bulletin** (`bulbul:v3`) and **Print / PDF**

![The Sunday Chitthi broadsheet](docs/images/sunday.png)

---

## 4. Sarvam AI Products Used

| Feature | Sarvam Product / Model |
| :--- | :--- |
| Dictate a letter by voice | **Saaras v4** (`saaras:v4`) |
| Warm letter polishing | **Sarvam 105B** (`sarvam-105b-conversations`) |
| Translate opened letters (10 langs, colloquial) | **Mayura v1** (`mayura:v1`) |
| Read letters & Sunday radio aloud | **Bulbul v3** (`bulbul:v3`) |
| Save sender voice sample (opt-in) | **Voice Cloning** |
| Speak letter in sender's voice | **Voice Cloning** |
| Weekly edition mood & sensitivity check | **Sarvam Prism** (`sarvam-prism`) |
| Generate Sunday Chitthi copy & radio script | **Sarvam 105B** (`sarvam-105b-conversations`) |
| Translate Sunday Chitthi (22 langs + en-IN) | **Sarvam Translate v1** (`sarvam-translate:v1`) |

### Feature-to-Sarvam Map

![SARVAM](docs/images/sarvam_use.png)
---
## 5. High-Level Architecture & Request Flow

Chitthi keeps business rules (`src/core/`) free of cloud SDKs so storage and database adapters (`src/lib/`) stay swappable.

![HLD](docs/images/api_diagram.png)

### Database Tables (`supabase/migrations/001_init.sql`)
- `families` — keyword, display name, bcrypt `password_hash`, QR `invite_token`
- `members` — role (`member` / `elder`), city, `preferred_lang`, presence mode, `voice_clone_consent`, private `sarvam_voice_id`
- `letters` — sender, body, `original_lang`, sticker, `delivery_type`, `deliver_at`, `milestone_label`
- `letter_recipients` — `(letter_id, recipient_id)` with nullable `opened_at`
- `meal_snaps` — relative `photo_path` and optional caption

`supabase/migrations/002_supabase_grants.sql` grants access exclusively to `service_role` (nothing granted to `anon`).

---

## 6. Project Structure

```text
chitthi/
├── next.config.ts
├── package.json
├── vercel.json                         # Pinned to bom1 (Mumbai)
├── .env.example
├── supabase/
│   └── migrations/
│       ├── 001_init.sql                # Core Postgres schema (5 tables + indexes)
│       └── 002_supabase_grants.sql     # service_role grants for Supabase
└── src/
    ├── core/                           # Zero cloud imports
    │   ├── constants/
    │   │   ├── languages.ts            # 22 scheduled languages + en-IN
    │   │   └── letters.ts              # 10 letter languages + 8 stickers
    │   ├── rules/
    │   │   ├── callWindow.ts           # 10+ min mutual "free" overlap check
    │   │   └── delivery.ts             # IST (+05:30) scheduling & lock rules
    │   ├── types/index.ts
    │   └── validators/
    │       ├── auth.ts                 # Zod schemas
    │       └── letters.ts
    ├── lib/                            # Swappable service adapters
    │   ├── auth/session.ts             # Signed session + 15-min family ticket
    │   ├── db/
    │   │   ├── supabaseClient.ts
    │   │   ├── familyRepo.ts
    │   │   ├── letterRepo.ts
    │   │   └── mealRepo.ts
    │   ├── storage/
    │   │   └── mealStorage.ts          # Private bucket upload + signed URLs
    │   └── sarvam/
    │       ├── bulbul.ts
    │       ├── digest.ts
    │       ├── llm.ts
    │       ├── mayura.ts
    │       ├── prism.ts
    │       ├── saaras.ts
    │       ├── sarvamTranslate.ts
    │       └── voiceClone.ts
    ├── components/
    │   ├── envelope/EnvelopeCard.tsx
    │   ├── LetterBox.tsx
    │   ├── LetterComposer.tsx
    │   ├── MealBoard.tsx
    │   ├── MyVoiceModel.tsx
    │   ├── PresenceBoard.tsx
    │   └── SundayChitthi.tsx
    └── app/
        ├── globals.css
        ├── layout.tsx
        ├── page.tsx
        ├── enter/page.tsx
        ├── box/
        │   ├── page.tsx
        │   ├── loading.tsx
        │   ├── compose/
        │   │   ├── page.tsx
        │   │   └── loading.tsx
        │   └── sunday/
        │       ├── page.tsx
        │       └── loading.tsx
        └── api/
            ├── auth/
            │   ├── create/route.ts
            │   ├── join/route.ts       # Legacy v1 route
            │   ├── logout/route.ts
            │   ├── select-member/route.ts
            │   └── verify/route.ts
            ├── digest/
            │   ├── route.ts
            │   └── translate/route.ts
            ├── letters/
            │   ├── route.ts
            │   ├── translate/route.ts
            │   └── [id]/open/route.ts
            ├── meals/route.ts
            ├── presence/route.ts
            └── voice/
                ├── clone/route.ts
                ├── polish/route.ts
                ├── speak/route.ts
                └── transcribe/route.ts
```

---

## 7. Requirements

- **Node.js:** `>= 20` (matching `@types/node: ^20`)
- **Package manager:** `npm`
- **Accounts / Keys:**
  - [Supabase](https://supabase.com/) project (Postgres + Storage)
  - [Sarvam AI](https://www.sarvam.ai/) API key (`SARVAM_API_KEY`)
  - Optional: [Vercel](https://vercel.com/) for hosting (`vercel.json` targets `bom1`)
- **Stack versions (from `package.json`):** Next.js `16.5.3`, React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3`, `@supabase/supabase-js` `2.121.0`, `bcryptjs` `3.0.3`, `zod` `4.6.7`, `qrcode.react` `4.2.0`, `lucide-react` `1.96.0`.

---

## 8. Local Setup

### 1. Clone and install
```bash
git clone https://github.com/PranjalKabra/chitthi
cd chitthi
npm install
```

### 2. Set up Supabase
1. Create a new Supabase project.
2. In the **SQL Editor**, run:
   - `supabase/migrations/001_init.sql`
   - `supabase/migrations/002_supabase_grants.sql`
3. Under **Storage**, create a **private** bucket named `meal-snaps`.

### 3. Configure environment variables
Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

```env
# Public (safe for browser)
NEXT_PUBLIC_SUPABASE_URL=<YOUR_SUPABASE_PROJECT_URL>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY>
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Private (SERVER ONLY — never commit or prefix with NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=<YOUR_SUPABASE_SERVICE_ROLE_KEY>
SARVAM_API_KEY=<YOUR_SARVAM_API_KEY>
SESSION_SECRET=<RANDOM_LONG_SECRET_STRING>
```

> Generate `SESSION_SECRET` with:
> ```bash
> node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
> ```

### 4. Run locally
```bash
npm run dev
```

Open `http://localhost:3000`.

### 5. Build & lint check
```bash
npm run lint
npm run build
npm run start
```


---
## 9. Limitations, Scaling & Future Plan

### Current Limitations
- **Text-length caps (no chunking):** Letters truncate at `950` chars for `mayura:v1` and voice cloning, `1,950` chars for `sarvam-translate:v1`, and `2,400` chars for `bulbul:v3`.
- **No per-member authentication:** Anyone with the family keyword + password (or invite QR) can switch into any member's inbox. No PIN or password reset flow yet.
- **No rate limiting or server-side AI caching:** Audio is cached only in browser memory; refreshing or calling `translate` / `digest` repeatedly hits Sarvam APIs again.
- **No delivery notifications:** Scheduled and milestone letters unlock only when `/box` is opened—no push, email, or WhatsApp alert yet.
- **Ephemeral Sunday Chitthi:** Editions are generated on demand and not stored as archived weekly issues.
- **Unbounded list queries:** Inbox, sent, and meal lists load without pagination.

### Scaling Path
- **Adapter swap to cloud:** `src/core/` has zero cloud imports; Postgres (`src/lib/db/`) and storage (`src/lib/storage/mealStorage.ts`) can move from Supabase to AWS RDS + S3 without rewriting business rules.
- **Cache AI outputs:** Store generated audio and Sunday Chitthi JSON in DB/object storage so repeated opens/replays cost zero API calls.
- **Guard API spend:** Add per-family/IP rate limiting (e.g. Redis) and usage logging around all `/api/voice/*`, `/api/digest*`, and translate routes.
- **DB & media scale:** Add pagination, connection pooling for serverless concurrency, and storage lifecycle rules for old meal photos.

### Future Plan
- **Chunking for long letters:** Seamlessly translate and narrate multi-paragraph letters beyond single-request API limits.
- **Original voice note storage:** Preserve the sender's raw audio recording inside the envelope (`letters.audio_path` is already in the schema).
- **Per-member PIN & delete flows:** Optional PIN protection per member plus clean delete/archive controls for letters and meal snaps.
- **Yearly keepsake export:** Compile a family's year of letters and meal photos into a single printable book.

---

## 10. Credits & Notes

- Built for the **Sarvam Year-End Hackathon**.
- Author: [Pranjal Kabra](https://www.linkedin.com/in/pranjalkabra26/)