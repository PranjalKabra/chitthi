"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Newspaper,
  Printer,
  Radio,
  Square,
  Languages,
  Scissors,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { SCHEDULED_LANGUAGES } from "@/core/constants/languages";

interface NewspaperCopy {
  headline: string;
  subheadline: string;
  storyParagraph1: string;
  storyParagraph2: string;
  lineOfTheWeek: string;
  lineAuthor: string;
  radioScript: string;
}

interface Edition {
  familyName: string;
  familyKeyword: string;
  issueDate: string;
  weekRange: string;
  cities: string[];
  mood: {
    key: string;
    label: string;
    confidencePct: number;
    isPrivateWarning: boolean;
    source: string;
  };
  copy: NewspaperCopy;
  meals: {
    id: string;
    memberName: string;
    memberCity: string | null;
    photoUrl: string;
    caption: string | null;
  }[];
  stats: {
    lettersSent: number;
    envelopesOpened: number;
    mealsShared: number;
    citiesConnected: number;
    upcomingMilestones: number;
  };
}

export default function SundayChitthi({
  familyName,
  preferredLang,
}: {
  familyName: string;
  preferredLang: string;
}) {
  const [edition, setEdition] = useState<Edition | null>(null);
  const [displayCopy, setDisplayCopy] = useState<NewspaperCopy | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Translation state (sarvam-translate:v1 across 22 scheduled Indian languages!)
  const [targetLang, setTargetLang] = useState(preferredLang || "en-IN");
  const [activeLang, setActiveLang] = useState("en-IN");
  const [translating, setTranslating] = useState(false);

  // Radio bulletin audio state (Bulbul v3)
  const [audioLoading, setAudioLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  async function handleGenerate() {
    stopAudio();
    setLoading(true);
    setError(null);
    setAudioError(null);
    try {
      const res = await fetch("/api/digest", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not compile Sunday Chitthi.");
        return;
      }
      setEdition(data.edition);
      setDisplayCopy(data.edition.copy);
      setActiveLang("en-IN");
    } catch {
      setError("Network error while printing your newspaper.");
    } finally {
      setLoading(false);
    }
  }

  async function handleTranslate() {
    if (!edition) return;
    stopAudio();
    if (targetLang === "en-IN") {
      setDisplayCopy(edition.copy);
      setActiveLang("en-IN");
      return;
    }
    setTranslating(true);
    setAudioError(null);
    try {
      const res = await fetch("/api/digest/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetLanguageCode: targetLang,
          copy: edition.copy,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAudioError(data.error ?? "Translation failed.");
        return;
      }
      setDisplayCopy(data.copy);
      setActiveLang(targetLang);
    } catch {
      setAudioError("Network error during translation.");
    } finally {
      setTranslating(false);
    }
  }

  function stopAudio() {
    if (audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
    }
    setIsPlaying(false);
  }

  async function handlePlayBulletin() {
    if (!displayCopy) return;
    if (isPlaying) {
      stopAudio();
      return;
    }
    setAudioLoading(true);
    setAudioError(null);
    try {
      const res = await fetch("/api/voice/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: displayCopy.radioScript,
          targetLanguageCode: activeLang,
          pace: 0.94,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAudioError(data.error ?? "Could not play radio bulletin.");
        return;
      }
      const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => {
        setIsPlaying(false);
        setAudioError("Audio playback failed.");
      };
      setAudioEl(audio);
      setIsPlaying(true);
      await audio.play();
    } catch {
      setAudioError("Network error while preparing broadcast.");
    } finally {
      setAudioLoading(false);
    }
  }

  const cityDateline =
    edition && edition.cities.length > 0
      ? edition.cities.map((c) => c.toUpperCase()).join(" · ")
      : "HOME EDITION";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top toolbar (hidden when printing!) */}
      <header className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/box"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to family box
        </Link>

        {edition && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              aria-label="Newspaper language"
              className="rounded-full border border-line bg-card px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-[#246365]"
            >
              {SCHEDULED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={translating}
              onClick={handleTranslate}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-medium text-ink hover:border-[#246365] disabled:opacity-60"
            >
              {translating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Languages className="h-3.5 w-3.5 text-[#246365]" />
              )}
              {translating ? "Translating..." : "Translate edition"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-medium text-ink hover:border-ink/40"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerate}
              className="inline-flex items-center gap-1.5 rounded-full bg-seal px-3.5 py-1.5 text-xs font-medium text-white hover:bg-seal-hover disabled:opacity-60"
            >
              Reprint
            </button>
          </div>
        )}
      </header>

      {/* Pre-print cover state */}
      {!edition && (
        <section className="newsprint rounded-sm border-2 border-[#211D18] p-8 sm:p-14 text-center shadow-[0_18px_45px_rgba(33,29,24,0.12)]">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#5B5043] border-y border-[#211D18]/40 py-1.5 inline-block px-6">
            Weekly Family Broadsheet · Est. 2026
          </p>
          <h1 className="font-serif text-4xl sm:text-6xl tracking-tight text-[#211D18] mt-6 leading-none">
            The Sunday Chitthi
          </h1>
          <p className="font-serif italic text-base text-[#5B5043] mt-3 max-w-lg mx-auto">
            Your last 7 days of letters, kitchen snapshots, and quiet moments—typeset like a vintage Indian newspaper and read aloud like Sunday morning radio.
          </p>

          <p className="text-xs text-[#6E6152] mt-5">
            Edition for <strong>{familyName}</strong> · Compiled on demand using{" "}
            <strong>Sarvam Prism</strong>, <strong>105B</strong>,{" "}
            <strong>Sarvam Translate</strong> &amp; <strong>Bulbul v3</strong>
          </p>

          {error && (
            <p className="mt-4 inline-block rounded-md bg-seal/10 px-4 py-2 text-xs text-seal">
              {error}
            </p>
          )}

          <div className="mt-8">
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerate}
              className="inline-flex items-center gap-2 rounded-sm border-2 border-[#211D18] bg-[#211D18] px-8 py-3.5 text-sm font-medium tracking-wide text-[#F4ECE0] hover:bg-[#3A3229] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Printing today’s edition...
                </>
              ) : (
                <>
                  <Newspaper className="h-4 w-4" />
                  Print this week’s Sunday Chitthi
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* ====== ACTUAL VINTAGE BROADSHEET NEWSPAPER ====== */}
      {edition && displayCopy && (
        <article className="newsprint rounded-sm border-2 border-[#211D18] p-5 sm:p-9 shadow-[0_20px_50px_rgba(33,29,24,0.16)] space-y-6">
          {/* 1. VINTAGE MASTHEAD & DATELINE */}
          <header className="text-center">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.2em] text-[#4E4438] border-b border-[#211D18] pb-1.5">
              <span>Vol. I · Weekly Issue</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#246365]">
                <Sparkles className="h-3 w-3" />
                {edition.mood.label}
                {edition.mood.source === "sarvam-prism"
                  ? ` · ${edition.mood.confidencePct}% Prism`
                  : ""}
              </span>
              <span>Price: Free · With Love</span>
            </div>

            <div className="py-4 border-b-4 border-double border-[#211D18]">
              <p className="text-[10px] uppercase tracking-[0.35em] text-[#6A5E50] mb-1">
                {edition.familyName}
              </p>
              <h1 className="font-serif text-4xl sm:text-6xl font-semibold tracking-tight text-[#1D1915] leading-none">
                The Sunday Chitthi
              </h1>
              <p className="font-serif italic text-xs sm:text-sm text-[#5B5043] mt-2">
                “All the warmth, tea &amp; small stories fit to keep on the fridge”
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] text-[#4E4438] border-b border-[#211D18] py-1.5">
              <span>{cityDateline}</span>
              <span className="font-semibold text-[#211D18]">
                {edition.issueDate}
              </span>
              <span>Week of {edition.weekRange}</span>
            </div>
          </header>

          {edition.mood.isPrivateWarning && (
            <div className="rounded-sm border border-[#B85D43]/50 bg-[#FCF4F1] px-4 py-2 text-[11px] text-[#8E3F2A]">
              Editor’s note (Sarvam Prism): One or more notes looked personal — review before printing for the whole fridge.
            </div>
          )}

          {/* MAIN BROADSHEET GRID */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* LEFT 8 COLS: 2. PLAYFUL LEAD STORY + 3. LINE OF THE WEEK */}
            <div className="md:col-span-8 md:pr-6 md:border-r md:border-[#211D18]/25 space-y-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#B85D43] mb-1.5">
                  ★ Front Page Dispatch
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold leading-tight text-[#1D1915]">
                  {displayCopy.headline}
                </h2>
                <p className="font-serif italic text-sm sm:text-base text-[#544A3E] mt-2 border-b border-[#211D18]/20 pb-3">
                  {displayCopy.subheadline}
                </p>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 font-serif text-[13.5px] leading-[1.68] text-[#2A241E] text-justify">
                  <p className="newsprint-dropcap">
                    {displayCopy.storyParagraph1}
                  </p>
                  <p>{displayCopy.storyParagraph2}</p>
                </div>
              </div>

              {/* 3. LINE OF THE WEEK (SCISSOR CUTOUT BOX) */}
              <div className="relative rounded-sm border-2 border-dashed border-[#5B5043]/65 bg-[#FFFBF2]/75 px-6 py-5">
                <Scissors className="absolute -top-2.5 left-4 h-4 w-4 text-[#5B5043] bg-[#F4ECE0] px-0.5" />
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#6A5E50] mb-2">
                  Line of the Week · Clip &amp; Save
                </p>
                <blockquote className="font-[family-name:var(--font-hand)] text-2xl sm:text-[26px] leading-snug text-[#211D18]">
                  “{displayCopy.lineOfTheWeek}”
                </blockquote>
                <p className="text-right font-serif italic text-xs text-[#5B5043] mt-2">
                  — {displayCopy.lineAuthor}
                </p>
              </div>
            </div>

            {/* RIGHT 4 COLS: 5. POST OFFICE STATS + QUICK EDITION STAMP */}
            <aside className="md:col-span-4 space-y-5">
              {/* 5. POST OFFICE STATS */}
              <div className="border-2 border-[#211D18] bg-[#FAF4E8] p-4 space-y-3">
                <div className="border-b-2 border-[#211D18] pb-1.5 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#211D18]">
                    Post Office Ledger
                  </p>
                  <p className="font-serif italic text-[11px] text-[#5B5043]">
                    7-Day Family Dispatch Count
                  </p>
                </div>

                <dl className="divide-y divide-[#211D18]/20 text-xs">
                  <div className="flex items-center justify-between py-2">
                    <dt className="uppercase tracking-wider text-[#5B5043]">
                      Letters Posted
                    </dt>
                    <dd className="font-serif text-xl font-semibold text-[#1D1915]">
                      {edition.stats.lettersSent}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="uppercase tracking-wider text-[#5B5043]">
                      Seals Broken
                    </dt>
                    <dd className="font-serif text-xl font-semibold text-[#246365]">
                      {edition.stats.envelopesOpened}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="uppercase tracking-wider text-[#5B5043]">
                      Plates Shared
                    </dt>
                    <dd className="font-serif text-xl font-semibold text-[#B85D43]">
                      {edition.stats.mealsShared}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="uppercase tracking-wider text-[#5B5043]">
                      Cities Linked
                    </dt>
                    <dd className="font-serif text-xl font-semibold text-[#1D1915]">
                      {edition.stats.citiesConnected}
                    </dd>
                  </div>
                  {edition.stats.upcomingMilestones > 0 && (
                    <div className="flex items-center justify-between py-2">
                      <dt className="uppercase tracking-wider text-[#8E6212]">
                        Gold Seals Waiting
                      </dt>
                      <dd className="font-serif text-xl font-semibold text-[#B07D2B]">
                        {edition.stats.upcomingMilestones}
                      </dd>
                    </div>
                  )}
                </dl>

                {/* Vintage circular postal cancellation stamp */}
                <div className="pt-2 flex justify-center">
                  <div className="h-20 w-20 rounded-full border-2 border-dashed border-[#246365]/60 flex flex-col items-center justify-center text-center rotate-[-8deg] opacity-85">
                    <span className="text-[7px] uppercase tracking-[0.2em] text-[#246365] font-bold">
                      Chitthi Post
                    </span>
                    <span className="font-serif text-[10px] font-semibold text-[#246365] border-y border-[#246365]/40 px-1 my-0.5">
                      {edition.weekRange}
                    </span>
                    <span className="text-[7px] uppercase tracking-wider text-[#246365]">
                      Approved
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>

          {/* 4. FOOD HIGHLIGHTS (VINTAGE PHOTO CLIPPINGS) */}
          <section className="border-t-2 border-[#211D18] pt-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-xl font-semibold text-[#1D1915] inline-flex items-center gap-2">
                <UtensilsCrossed className="h-4 w-4 text-[#B85D43]" />
                From the Family Kitchen
              </h3>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#6A5E50]">
                Food Highlights
              </span>
            </div>

            {edition.meals.length === 0 ? (
              <p className="font-serif italic text-sm text-[#5B5043] border border-dashed border-[#211D18]/30 bg-[#FAF4E8] p-5 text-center">
                No kitchen clippings submitted this week. Snap a plate on your Family Box to appear in next Sunday’s edition!
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {edition.meals.map((meal) => (
                  <figure
                    key={meal.id}
                    className="border border-[#211D18]/40 bg-[#FFFDF8] p-2 shadow-xs"
                  >
                    <div className="h-28 w-full overflow-hidden bg-[#EAE1D2]">
                      <img
                        src={meal.photoUrl}
                        alt={meal.caption || `${meal.memberName}'s meal`}
                        className="h-full w-full object-cover sepia-[0.28] contrast-[1.04]"
                      />
                    </div>
                    <figcaption className="pt-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#211D18] truncate">
                        {meal.memberName}
                        {meal.memberCity ? ` · ${meal.memberCity}` : ""}
                      </p>
                      <p className="font-serif italic text-[11px] text-[#5B5043] truncate mt-0.5">
                        {meal.caption || "Warm from the table"}
                      </p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </section>

          {/* 6. SUNDAY MORNING RADIO BULLETIN (BULBUL V3) */}
          <section className="border-t-4 border-double border-[#211D18] pt-5">
            <div className="rounded-sm border-2 border-[#246365] bg-[#EDF3F2] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#246365]">
                  <Radio className="h-3.5 w-3.5" />
                  Sunday Morning Radio Bulletin · 60s Broadcast
                </p>
                <p className="font-serif text-sm leading-relaxed text-[#223030]">
                  “{displayCopy.radioScript}”
                </p>
                {audioError && (
                  <p className="text-xs text-seal pt-1">{audioError}</p>
                )}
              </div>

              <button
                type="button"
                disabled={audioLoading}
                onClick={handlePlayBulletin}
                className="no-print shrink-0 inline-flex items-center justify-center gap-2 rounded-sm border-2 border-[#164445] bg-[#246365] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#1A4E50] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {audioLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Tuning radio...
                  </>
                ) : isPlaying ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" />
                    Stop bulletin
                  </>
                ) : (
                  <>
                    <Radio className="h-4 w-4" />
                    Play bulletin
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Footer Colophon */}
          <footer className="border-t border-[#211D18]/40 pt-3 flex flex-wrap items-center justify-between gap-2 text-[9.5px] uppercase tracking-[0.18em] text-[#6A5E50]">
            <span>Printed by Chitthi Press · {edition.familyKeyword}</span>
            <span>
              Edited by Sarvam Prism · Written by 105B · Translated by Sarvam Translate · Voiced by Bulbul v3
            </span>
          </footer>
        </article>
      )}
    </div>
  );
}
