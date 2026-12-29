import Link from "next/link";
import {
  Clock,
  Mic,
  Send,
  CalendarClock,
  Sparkles,
  AudioLines,
  UtensilsCrossed,
  Glasses,
  Newspaper,
  Radio,
  Languages,
} from "lucide-react";

const DELIVERY_OPTIONS = [
  {
    icon: Send,
    badge: "Teal Seal",
    badgeClass: "bg-[#246365]/10 text-[#246365] border-[#246365]/25",
    cardClass: "border-line bg-card",
    iconClass: "text-[#246365]",
    title: "Instant Delivery",
    desc: "For the quiet “reached safely” or quick evening note that should arrive the moment you seal the envelope—no ping-storm, just one calm card.",
  },
  {
    icon: CalendarClock,
    badge: "Exact Date & Time",
    badgeClass: "bg-seal/10 text-seal border-seal/25",
    cardClass: "border-line bg-card",
    iconClass: "text-seal",
    title: "Scheduled Post",
    desc: "Write when you have a free minute between lectures or chores, and pick the exact IST date and time it should land—like waiting for the postman on Sunday morning.",
  },
  {
    icon: Sparkles,
    badge: "Golden Wax Seal",
    badgeClass: "bg-[#B07D2B]/15 text-[#8A5F1A] border-[#B07D2B]/35",
    cardClass: "border-[#C99B45]/45 bg-gradient-to-b from-[#FFFDF5] to-[#FBF3DC]",
    iconClass: "text-[#B07D2B]",
    title: "Milestone Keepsakes",
    desc: "Time-lock a letter for board exam morning, Dadu’s 80th birthday, or the first day of college. Server-sealed in royal gold so it cannot be peeked at early—not even by a second.",
  },
];

const SARVAM_STACK = [
  "Saaras v4",
  "Sarvam 105B",
  "Mayura v1",
  "Bulbul v3",
  "Instant Voice Clone",
  "Sarvam Prism",
  "Sarvam Translate v1",
];

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col justify-between px-6 py-10 sm:py-12 max-w-5xl mx-auto">
      {/* Top minimal wordmark */}
      <header className="flex items-center justify-between">
        <span className="font-serif text-2xl tracking-tight text-ink">
          Chitthi
        </span>
        <Link
          href="/box"
          className="text-sm font-medium text-muted hover:text-ink transition-colors"
        >
          Open family box →
        </Link>
      </header>

      {/* Calm editorial hero */}
      <section className="py-16 sm:py-20 text-center flex flex-col items-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-1.5 text-xs font-medium text-muted mb-7">
          <span className="h-2 w-2 rounded-full bg-seal" />
          Slow, voice-first letters for Indian families
        </span>

        <h1 className="font-serif text-4xl sm:text-6xl leading-[1.12] tracking-tight text-ink max-w-3xl">
          Miss home a little less,
          <br />
          <span className="italic text-seal">one letter at a time.</span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-muted max-w-2xl leading-relaxed">
          Indian families stay close across cities—not through endless group-chat
          noise, but through small rituals: knowing when someone is free, hearing
          a familiar voice, sharing tonight’s plate, and opening sealed letters
          when the moment matters.
        </p>

        <div className="mt-9 flex flex-col sm:flex-row gap-3">
          <Link
            href="/enter?tab=create"
            className="rounded-full bg-seal px-7 py-3.5 text-sm font-medium text-white shadow-sm hover:bg-seal-hover transition-colors"
          >
            Create your family box
          </Link>
          <Link
            href="/enter?tab=join"
            className="rounded-full border border-line bg-card px-7 py-3.5 text-sm font-medium text-ink hover:border-ink/30 transition-colors"
          >
            Join with family keyword
          </Link>
        </div>
      </section>

      {/* Section 1: 2 quiet foundations (Presence + Voice) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5 pb-12">
        <div className="rounded-2xl border border-line bg-card p-6 sm:p-7">
          <Clock className="h-5 w-5 text-focus mb-3" strokeWidth={1.6} />
          <h2 className="font-serif text-xl mb-1.5">Presence, not pressure</h2>
          <p className="text-sm text-muted leading-relaxed">
            Set your moment to <strong>Free</strong>, <strong>Studying</strong>,{" "}
            <strong>Working</strong>, or <strong>Aarti</strong>. When two of you
            are both free for 10+ minutes, Chitthi gently whispers a{" "}
            <em>“Good time to call”</em> nudge—replacing missed-call guilt with
            warmth and patience.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-card p-6 sm:p-7">
          <Mic className="h-5 w-5 text-seal mb-3" strokeWidth={1.6} />
          <h2 className="font-serif text-xl mb-1.5">
            Speak in your mother tongue
          </h2>
          <p className="text-sm text-muted leading-relaxed">
            No typing required. Parents tap one button and speak naturally in
            Hindi, Gujarati, Tamil, or English. <strong>Saaras</strong> transcribes
            it, <strong>Sarvam 105B</strong> polishes it warmly, and{" "}
            <strong>Mayura</strong> translates letters across 10 languages so
            every generation reads effortlessly.
          </p>
        </div>
      </section>

      {/* Section 2: 3 Ways to Deliver a Letter */}
      <section className="pb-14">
        <div className="text-center mb-7">
          <p className="text-[11px] uppercase tracking-[0.22em] text-seal font-medium mb-2">
            Sealed with intention
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-ink">
            Three ways an envelope can travel
          </h2>
          <p className="text-sm text-muted mt-2 max-w-xl mx-auto">
            Not every message belongs at the same speed. Pick the seal that fits
            the memory you’re sending.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {DELIVERY_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            return (
              <div
                key={opt.title}
                className={`rounded-2xl border p-6 flex flex-col ${opt.cardClass}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <Icon className={`h-5 w-5 ${opt.iconClass}`} strokeWidth={1.6} />
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${opt.badgeClass}`}
                  >
                    {opt.badge}
                  </span>
                </div>
                <h3 className="font-serif text-lg text-ink mb-1.5">
                  {opt.title}
                </h3>
                <p className="text-sm text-muted leading-relaxed">{opt.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Signature Features built for Indian families */}
      <section className="space-y-5 pb-14">
        <div className="text-center mb-7">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#246365] font-medium mb-2">
            Small rituals, built with care
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-ink">
            Made for every generation around the table
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Voice Cloning */}
          <div className="rounded-2xl border border-line bg-card p-6">
            <div className="h-9 w-9 rounded-full bg-seal/10 flex items-center justify-center mb-4">
              <AudioLines className="h-4.5 w-4.5 text-seal" strokeWidth={1.7} />
            </div>
            <h3 className="font-serif text-lg text-ink mb-1.5">
              Voice Cloning — hear home as it sounds
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              Record one short, opt-in 10–15 second sample once—with explicit
              consent. After that, every letter you send can be read aloud in{" "}
              <strong>your own voice</strong>, even across languages. If someone
              hasn’t opted in, <strong>Bulbul v3</strong> reads it warmly instead.
            </p>
          </div>

          {/* Meal Snaps */}
          <div className="rounded-2xl border border-line bg-card p-6">
            <div className="h-9 w-9 rounded-full bg-[#B07D2B]/12 flex items-center justify-center mb-4">
              <UtensilsCrossed
                className="h-4.5 w-4.5 text-[#9A6D20]"
                strokeWidth={1.7}
              />
            </div>
            <h3 className="font-serif text-lg text-ink mb-1.5">
              Meal Snaps — “What are you eating?”
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              The #1 real Indian parent check-in, without the chaos of a social
              feed. Drop one quick photo of Indore poha, Ahmedabad khichdi, or
              evening chai with a single line. No likes, no algorithms—just a
              quiet peek at each other’s dining tables across cities.
            </p>
          </div>

          {/* Elder's View */}
          <div className="rounded-2xl border border-line bg-card p-6">
            <div className="h-9 w-9 rounded-full bg-[#246365]/10 flex items-center justify-center mb-4">
              <Glasses className="h-4.5 w-4.5 text-[#246365]" strokeWidth={1.7} />
            </div>
            <h3 className="font-serif text-lg text-ink mb-1.5">
              Elder’s View — made for Dadu &amp; Nani
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              Join once with a passwordless QR code—no logins to remember. Turning
              on Elder’s View enlarges every word, gives every button a generous
              tap target, and puts giant <strong>Speak a Letter</strong> &amp;{" "}
              <strong>Read Sunday Chitthi</strong> shortcuts right at the top.
            </p>
          </div>
        </div>

        {/* Full-width vintage newspaper spotlight: Sunday Chitthi */}
        <article className="newsprint rounded-sm border-2 border-[#211D18] p-6 sm:p-9 shadow-[0_14px_34px_rgba(33,29,24,0.08)]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.22em] text-[#5B5043] border-b border-[#211D18]/40 pb-2 mb-5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#211D18]">
              <Newspaper className="h-3.5 w-3.5" />
              Weekly Family Broadsheet
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#246365]">
              <Sparkles className="h-3 w-3" />
              Edition mood by Sarvam Prism
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-3">
              <h3 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1D1915] leading-tight">
                The Sunday Chitthi
              </h3>
              <p className="font-serif italic text-sm sm:text-base text-[#544A3E]">
                “Every week’s warmth, tea &amp; small stories—typeset like a
                vintage Indian newspaper fit for the fridge door.”
              </p>
              <p className="font-serif text-sm leading-relaxed text-[#2F2821]">
                With one tap, Chitthi turns the last 7 days of letters and meal
                photos into a keepsake broadsheet: a playful front-page story
                written by <strong>Sarvam 105B</strong>, a scissor-cutout{" "}
                <em>Line of the Week</em>, sepia kitchen clippings, a Post Office
                ledger linking every city in your family, and a print-ready PDF.
              </p>
            </div>

            <div className="md:col-span-5 space-y-3 md:border-l md:border-[#211D18]/25 md:pl-6">
              <div className="rounded-sm border border-[#246365]/40 bg-[#EDF3F2] p-4 flex items-start gap-3">
                <Radio className="h-4.5 w-4.5 text-[#246365] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#246365]">
                    Sunday Morning Radio
                  </p>
                  <p className="text-xs text-[#223030] leading-relaxed mt-1">
                    A 60-second spoken bulletin voiced by{" "}
                    <strong>Bulbul v3</strong>—so elders can listen to the whole
                    family’s week over morning chai.
                  </p>
                </div>
              </div>

              <div className="rounded-sm border border-[#211D18]/25 bg-[#FFFDF8] p-4 flex items-start gap-3">
                <Languages className="h-4.5 w-4.5 text-[#B85D43] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#211D18]">
                    22 Indian Languages
                  </p>
                  <p className="text-xs text-[#544A3E] leading-relaxed mt-1">
                    Translate the entire newspaper—headline, story, quote &amp;
                    radio script—into Gujarati, Hindi, Tamil, Bengali, and more
                    with <strong>Sarvam Translate v1</strong>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* Powered by Sarvam strip + footer */}
      <footer className="pt-6 border-t border-line space-y-4 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {SARVAM_STACK.map((product) => (
            <span
              key={product}
              className="rounded-full border border-line bg-card px-3 py-1 text-[11px] text-muted"
            >
              {product}
            </span>
          ))}
        </div>
        <p className="text-xs text-muted">
          Built with care &amp; Sarvam AI · One family, one keyword
        </p>
      </footer>
    </main>
  );
}