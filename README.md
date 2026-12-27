# Chitthi — Slow, Voice-First Family Letters

> Built for the **Sarvam Year-End Hackathon** · Track: **Call Family More**

*Missing a parent’s call during a lecture or workday shouldn’t feel like guilt.*  
**Chitthi** replaces urgent missed-call pressure with **calm, intentional, voice-first letters** built for Indian students, working kids, parents, and elders—across languages, dialects, and schedules.

---

## Key Features (Live)

### 1. One Family, One Keyword + Passwordless QR Invite
- Create a family box with one shared keyword and `bcryptjs`-hashed password.
- Generate a **scannable QR code / magic invite link** so parents and elders bypass keyword/password login completely.
- **2-step HMAC-SHA256 cookie flow** (`chitthi_family_ticket` → `chitthi_session`) separates family verification from member selection—letting everyone log back into their exact profile with zero duplicate rows.

### 2. Presence Modes & “Good Time to Call” Detector
- Switch between `Free`, `Studying`, `Working`, and `Aarti` so family knows when to call vs. drop a letter.
- Pure overlap rule (`src/core/rules/callWindow.ts`) surfaces a subtle nudge only when two members have both been `Free` for **10+ minutes**.

### 3. Handwritten Letter Composer & Custom IST Scheduling (`/box/compose`)
- Ruled stationery notepad styled with **Kalam** (supports **both English and Hindi/Devanagari** handwriting) + Classic Serif (`Lora`) toggle.
- Dynamic recipient selector (`Everyone` / `Choose people` checklist / specific member) and 8 postage stickers.
- **Delivery options:** **Instant**, **Custom Date & Time (IST)**, or **Milestone Keepsake** (birthdays, anniversaries, exam mornings)—past date/time selection is blocked on both client and server.
- Fresh blank composer reset after every send.

### 4. 3D Sealed Envelopes & Royal Gold Milestones
- Everyday letters arrive as classic **ivory envelopes with an embossed teal wax seal**.
- Milestone keepsake letters arrive in **double-bordered champagne-gold parchment with a burnished antique-gold wax seal** and optional occasion ribbon.
- **True server-side sealing:** Locked future letters redact `body` text in Postgres responses and reject early opens with HTTP `403`.
- Displays exact **Sent** and per-recipient **Opened** timestamps in **IST** (`Asia/Kolkata`).

### 5. End-to-End Voice & Language Flow (5 Sarvam AI Capabilities)
- **Speak a letter** with one tap — no typing required for elders.
- **Polish warmly** to clean filler words and punctuation without losing personal tone.
- **Translate warmly** into any of 10 Indian languages inside the opened letter.
- **Listen aloud in the sender’s real voice** (with consent-based cloning) or gracefully fall back to **Bulbul v3**.

---

## Sarvam AI Integration (5 Capabilities — All Server-Side)

| Sarvam Product | Model / Endpoint | Code Location | Role in Chitthi |
|---|---|---|---|
| **Saaras (STT)** | `saaras:v4` · `POST /speech-to-text` | `src/lib/sarvam/saaras.ts`<br/>`src/app/api/voice/transcribe/route.ts` | Transcribes spoken voice notes in Indian languages & code-mixed speech directly onto the notepad. |
| **Sarvam 105B** | `sarvam-105b-conversations` · `POST /v2/chat/completions` | `src/lib/sarvam/llm.ts`<br/>`src/app/api/voice/polish/route.ts` | Gently polishes rough spoken/typed drafts into warm, readable family letters without changing language or tone. *(Switched from `sarvam-105b` to avoid reasoning-token exhaustion on short notes.)* |
| **Mayura (Translate)** | `mayura:v1` (`modern-colloquial`) · `POST /translate` | `src/lib/sarvam/mayura.ts`<br/>`src/app/api/letters/translate/route.ts` | Translates opened letters across 10 Indian languages while preserving natural, warm family tone. |
| **Bulbul (TTS)** | `bulbul:v3` · `POST /text-to-speech` | `src/lib/sarvam/bulbul.ts`<br/>`src/app/api/voice/speak/route.ts` | Reads original or translated letters aloud at a calm `0.95x` pace (`24kHz` WAV); automatic fallback when a sender hasn’t cloned their voice. |
| **Instant Voice Cloning** | `POST /voices/create` & `POST /voices/clone` | `src/lib/sarvam/voiceClone.ts`<br/>`src/app/api/voice/clone/route.ts`<br/>`src/components/MyVoiceModal.tsx` | Optional 10–15s recording with **explicit server-enforced consent** so recipients hear the sender’s *actual voice*—even cross-lingually after translation. `sarvam_voice_id` never leaves the server. |

> **Security & API Key Safety:** All Sarvam endpoints are strictly server-side behind authenticated `httpOnly` sessions (`SARVAM_API_KEY` is never exposed to browser code). A public live URL is intentionally omitted for now to prevent unauthenticated traffic/bots from exhausting API credits before rate limiting is added.

---

## Architecture (Clean, Modular & AWS-Portable)

Chitthi follows a lightweight **Ports & Adapters** architecture so migrating from Vercel + Supabase to **AWS (RDS Postgres, S3, Amplify/ECS)** later only changes the adapter layer in `src/lib/db/`:

```text
src/
├── app/
│   ├── api/
│   │   ├── auth/                # create, verify, select-member, logout
│   │   ├── presence/            # GET members + call windows, PATCH mode
│   │   ├── letters/             # GET/POST letters, translate/, [id]/open/
│   │   └── voice/               # transcribe/, polish/, speak/, clone/
│   ├── enter/                   # Create, Join/Login, & passwordless QR flow
│   └── box/                     # Protected Family Box + /box/compose notepad
├── components/
│   ├── PresenceBoard.tsx        # Presence pills, call-window nudge, QR & My Voice modals
│   ├── MyVoiceModal.tsx         # Consent checkbox + 10–15s voice sample recorder
│   ├── LetterBox.tsx            # Inbox/Sent tabs with exact IST sent/opened timestamps
│   ├── LetterComposer.tsx       # Lined notepad, Saaras mic, 105B polish, stickers, scheduler
│   └── envelope/EnvelopeCard.tsx # 3D flap, teal/royal-gold seals, Mayura translate, audio playback
├── core/                        # Pure TypeScript business logic (ZERO cloud imports)
│   ├── constants/               # Shared SUPPORTED_LANGUAGES & STICKER_OPTIONS
│   ├── rules/                   # 10-min call window & IST scheduling math
│   ├── types/                   # Shared data contracts
│   └── validators/              # Zod request schemas (incl. cross-field superRefine)
└── lib/                         # Swappable external adapters (all secrets live here)
    ├── auth/session.ts          # HMAC-SHA256 httpOnly cookies + timingSafeEqual
    ├── db/                      # supabaseClient.ts, familyRepo.ts, letterRepo.ts
    └── sarvam/                  # bulbul.ts, saaras.ts, mayura.ts, llm.ts, voiceClone.ts

supabase/migrations/
├── 001_init.sql                 # Pure portable Postgres schema (AWS RDS-ready)
└── 002_supabase_grants.sql      # Supabase-only service_role permissions
```

---

## Roadmap (Remaining Polish)
- [x] **Day 1:** Portable Postgres schema, family auth, passwordless QR invite, duplicate-free login, Presence Modes & “Good Time to Call”
- [x] **Day 2:** Handwritten lined notepad (`Kalam`), stickers, recipient selector, custom IST scheduling, royal gold milestones, 3D sealed envelopes
- [x] **Day 3:** Full Sarvam AI suite — **Saaras v4**, **Sarvam 105B Conversations**, **Mayura v1**, **Bulbul v3**, & **Instant Voice Cloning**
- [ ] **Next:** Rate limiting before sharing a public live link, *“What Are You Eating?”* meal snap board, & *Sunday Chitthi* weekly audio digest
