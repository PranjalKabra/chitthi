-- 1. Families (One Family = One Keyword + Hashed Password)
create table if not exists families (
  id uuid primary key default gen_random_uuid(),
  keyword text unique not null,           -- e.g. 'sharma-ghar' (lowercased)
  display_name text not null,             -- e.g. 'Sharma Parivaar'
  password_hash text not null,            -- bcrypt hash (never plaintext!)
  invite_token text unique not null,      -- powers QR / magic link for elders
  created_at timestamptz not null default now()
);

-- 2. Family Members (No email/OTP friction!)
create table if not exists members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  name text not null,                     -- e.g. 'Mom', 'Aarav', 'Nanaji'
  role text not null default 'member' check (role in ('member', 'elder')),
  city text,                              -- e.g. 'Pilani', 'Jaipur' (for stamps)
  preferred_lang text not null default 'en-IN', -- e.g. 'hi-IN', 'ta-IN', 'en-IN'
  -- Presence Mode
  presence_mode text not null default 'free'
    check (presence_mode in ('free', 'study', 'working', 'hostel', 'aarti')),
  presence_since timestamptz not null default now(),
  presence_until timestamptz,             -- optional timer
  -- Custom Voice Cloning (Day 3 — consent required!)
  voice_clone_consent boolean not null default false,
  sarvam_voice_id text,                   -- PRIVATE: server-only!
  created_at timestamptz not null default now()
);

-- 3. Letters (Core Envelope System)
create table if not exists letters (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  sender_id uuid not null references members(id) on delete cascade,
  subject text,
  body text not null,
  original_lang text not null default 'en-IN',
  sticker text default 'flower',          -- 'flower', 'chai', 'grandma-child', etc.
  audio_path text,                        -- original voice-note path in Storage
  -- Scheduling & Milestone Locks
  delivery_type text not null default 'instant'
    check (delivery_type in ('instant', 'evening_post', 'milestone')),
  deliver_at timestamptz not null default now(),
  milestone_label text,                   -- e.g. 'Next Birthday', 'Exam Day'
  created_at timestamptz not null default now()
);

-- 4. Letter Recipients (All / Checklist / Specific Person)
create table if not exists letter_recipients (
  letter_id uuid not null references letters(id) on delete cascade,
  recipient_id uuid not null references members(id) on delete cascade,
  opened_at timestamptz,                  -- null = still sealed envelope!
  primary key (letter_id, recipient_id)
);

-- 5. Daily Meal Snaps ("What Are You Eating?")
create table if not exists meal_snaps (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  photo_path text not null,               -- path in Storage (S3-swappable!)
  caption text,                           -- e.g. 'Mess dal vs ghar ka khana'
  created_at timestamptz not null default now()
);

-- Helpful Indexes (fast queries)
create index if not exists idx_members_family on members(family_id);
create index if not exists idx_letters_family_deliver on letters(family_id, deliver_at desc);
create index if not exists idx_recipients_member on letter_recipients(recipient_id);
create index if not exists idx_meals_family_created on meal_snaps(family_id, created_at desc);