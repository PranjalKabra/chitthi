import Link from "next/link";
import { Mail, Mic, Clock } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col justify-between px-6 py-12 max-w-4xl mx-auto">
      {/* Top minimal wordmark */}
      <header className="flex items-center justify-between">
        <span className="font-serif text-2xl tracking-tight text-ink">
          Chitthi
        </span>
        <Link
          href="/enter"
          className="text-sm font-medium text-muted hover:text-ink transition-colors"
        >
          Open family box →
        </Link>
      </header>

      {/* Calm editorial hero */}
      <section className="py-20 text-center flex flex-col items-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-1.5 text-xs font-medium text-muted mb-8">
          <span className="h-2 w-2 rounded-full bg-seal" />
          Slow, voice-first letters for Indian families
        </span>

        <h1 className="font-serif text-4xl sm:text-6xl leading-tight tracking-tight text-ink max-w-2xl">
          Miss home a little less,
          <br />
          <span className="italic text-seal">one letter at a time.</span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-muted max-w-xl leading-relaxed">
          No missed-call guilt. Share when you’re studying or resting, let
          parents speak a letter in their own language, and open sealed envelopes
          when the evening slows down.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row gap-3">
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

      {/* 3 quiet pillars */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5 pb-8">
        <div className="rounded-2xl border border-line bg-card p-6">
          <Clock className="h-5 w-5 text-focus mb-3" strokeWidth={1.6} />
          <h2 className="font-serif text-lg mb-1">Presence, not pressure</h2>
          <p className="text-sm text-muted leading-relaxed">
            Study, hostel, or aarti mode—so family knows when to leave a note
            instead of calling twice.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-card p-6">
          <Mic className="h-5 w-5 text-seal mb-3" strokeWidth={1.6} />
          <h2 className="font-serif text-lg mb-1">Speak in any language</h2>
          <p className="text-sm text-muted leading-relaxed">
            Parents tap one button and talk. Chitthi turns it into a warm
            letter—and reads replies aloud.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-card p-6">
          <Mail className="h-5 w-5 text-free mb-3" strokeWidth={1.6} />
          <h2 className="font-serif text-lg mb-1">Sealed for the right moment</h2>
          <p className="text-sm text-muted leading-relaxed">
            Send now, tonight at 9 PM, or time-lock an envelope for a birthday
            or exam morning.
          </p>
        </div>
      </section>

      <footer className="text-center text-xs text-muted pt-4 border-t border-line">
        Built with care & Sarvam AI · One family, one keyword
      </footer>
    </main>
  );
}