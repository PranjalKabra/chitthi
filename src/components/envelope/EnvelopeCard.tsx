"use client";

import { useState } from "react";
import { Lock, MailOpen, X, Clock, Volume2, Square, Loader2 } from "lucide-react";
import type { InboxLetter } from "@/core/types";
import { STICKER_OPTIONS } from "@/core/constants/letters";

const STICKER_MAP = new Map<string, { label: string; emoji: string }>(
  STICKER_OPTIONS.map((s) => [s.id, { label: s.label, emoji: s.emoji }])
);

function formatDeliveryLabel(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

export default function EnvelopeCard({
  letter,
  onOpened,
}: {
  letter: InboxLetter;
  onOpened: (id: string, openedAt: string, body: string) => void;
}) {
  const [opening, setOpening] = useState(false);
  const [stage, setStage] = useState<"closed" | "flap-open" | "paper-rise">("closed");
  const [showReader, setShowReader] = useState(false);
  const [previewBody, setPreviewBody] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  async function handleListen() {
    if (isPlaying && audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
      setIsPlaying(false);
      return;
    }

    setAudioLoading(true);
    setAudioError(null);
    try {
      const res = await fetch("/api/voice/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: readerBody,
          targetLanguageCode: letter.originalLang || "en-IN",
          pace: 0.95,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAudioError(data.error ?? "Could not play voice.");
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
      setAudioError("Network error while generating voice.");
    } finally {
      setAudioLoading(false);
    }
  }

  function closeReader() {
    if (audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
    }
    setIsPlaying(false);
    setAudioError(null);
    setShowReader(false);
  }

  const sticker = STICKER_MAP.get(letter.sticker) ?? {
    label: "With Love",
    emoji: "🌼",
  };
  const isSealed = !letter.openedAt;
  const isLocked = !letter.isDelivered && isSealed;
  const readerBody = letter.body || previewBody || "";
  const senderInitial = (letter.senderName.trim()[0] ?? "C").toUpperCase();

  async function handleOpen(preview = false) {
    // Already opened & body loaded? Open reader instantly!
    if (letter.openedAt && letter.body) {
      setShowReader(true);
      return;
    }

    setOpening(true);
    setError(null);

    try {
      const res = await fetch(`/api/letters/${letter.id}/open`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preview }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not open envelope.");
        setOpening(false);
        return;
      }

      // 2-beat physical envelope opening animation:
      // 1) Teal wax seal pops & triangular flap flips open in 3D
      setStage("flap-open");
      setTimeout(() => {
        // 2) Handwritten paper slides softly out of the envelope
        setStage("paper-rise");
      }, 360);

      setTimeout(() => {
        if (preview && !letter.isDelivered) {
          // Beta/demo preview: keep envelope sealed in DB & UI!
          setPreviewBody(data.body);
        } else {
          onOpened(letter.id, data.openedAt, data.body);
        }
        setShowReader(true);
        setStage("closed");
        setOpening(false);
      }, 820);
    } catch {
      setError("Network error. Please try again.");
      setStage("closed");
      setOpening(false);
    }
  }

  return (
    <>
      {isSealed ? (
        /* ====== SEALED PHYSICAL ENVELOPE WITH 3D FLAP & TEAL WAX SEAL ====== */
        <article
          className="relative mx-auto w-full max-w-xl pt-4 pb-2"
          style={{ perspective: "1200px" }}
        >
          <div className="relative rounded-2xl border border-[#DFD5C5] bg-[#F5EFE4] shadow-[0_14px_34px_rgba(44,40,37,0.09)] overflow-visible">
            {/* Inner letter sheet that rises upward during opening */}
            <div
              className={`absolute inset-x-5 top-3 rounded-xl border border-line bg-card px-5 py-4 shadow-sm transition-all duration-500 ease-out pointer-events-none ${
                stage === "paper-rise"
                  ? "-translate-y-12 opacity-100 z-20"
                  : stage === "flap-open"
                  ? "-translate-y-3 opacity-95 z-10"
                  : "translate-y-0 opacity-0 z-0"
              }`}
            >
              <p className="font-[family-name:var(--font-hand)] text-lg text-ink/80 truncate">
                {letter.subject || `Dear family, from ${letter.senderName}...`}
              </p>
              <div className="mt-2 h-0.5 w-2/3 bg-line rounded" />
              <div className="mt-2 h-0.5 w-1/2 bg-line rounded" />
            </div>

            {/* Envelope body height & bottom pocket folds */}
            <div className="relative min-h-[196px] rounded-2xl overflow-hidden flex flex-col justify-between p-5 pt-24">
              {/* Subtle left & right diagonal envelope creases */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[#EFE7D8]/70"
                style={{ clipPath: "polygon(0 0, 50% 58%, 0 100%)" }}
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[#ECE2D0]/70"
                style={{ clipPath: "polygon(100% 0, 50% 58%, 100% 100%)" }}
              />
              {/* Bottom triangular envelope flap */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[#FAF5EC] border-t border-line/60"
                style={{ clipPath: "polygon(0 100%, 50% 48%, 100% 100%)" }}
              />

              {/* Sticker stamp top-right corner */}
              <div
                title={sticker.label}
                className="absolute right-4 top-4 z-10 flex flex-col items-center justify-center h-12 w-11 rounded-md border border-dashed border-[#BFAEA0] bg-card/90 shadow-xs"
              >
                <span className="text-lg leading-none">{sticker.emoji}</span>
                <span className="text-[8px] uppercase tracking-wider text-muted mt-0.5">
                  Post
                </span>
              </div>

              {/* Bottom envelope metadata & action */}
              <div className="relative z-10 flex items-end justify-between gap-3 pt-4">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-muted">
                    From {letter.senderName}
                    {letter.senderCity ? ` · ${letter.senderCity}` : ""}
                  </p>
                  <h3 className="font-serif text-xl text-ink mt-0.5">
                    {letter.subject || "A letter for you"}
                  </h3>
                </div>

                {isLocked ? (
                  <button
                    type="button"
                    disabled={opening}
                    onClick={() => handleOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#26696A]/35 bg-card/90 px-3.5 py-1.5 text-[11px] font-medium text-[#1F5556] hover:bg-[#26696A]/10 transition-colors shrink-0"
                  >
                    {letter.deliveryType === "milestone" ? (
                      <Lock className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {opening ? "Peeking..." : "Beta preview"}
                  </button>
                ) : (
                  <span className="text-[11px] font-medium text-[#1F5556]/90 shrink-0">
                    {opening ? "Opening..." : "Tap teal seal"}
                  </span>
                )}
              </div>

              {isLocked && (
                <p className="relative z-10 mt-2 text-[11px] text-muted">
                  {letter.milestoneLabel ? `${letter.milestoneLabel} · ` : "Evening post · "}
                  Unlocks {formatDeliveryLabel(letter.deliverAt)} IST
                </p>
              )}

              {error && (
                <p className="relative z-10 mt-2 text-xs text-seal">{error}</p>
              )}
            </div>

            {/* 3D Animated Top Triangular Flap */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-[112px] origin-top transition-transform duration-500 ease-in-out z-20"
              style={{
                transformStyle: "preserve-3d",
                transform:
                  stage === "closed" ? "rotateX(0deg)" : "rotateX(165deg)",
              }}
            >
              <div
                className="w-full h-full rounded-t-2xl bg-gradient-to-b from-[#FFFDF9] to-[#EFE6D6]"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  filter: "drop-shadow(0 6px 8px rgba(44,40,37,0.08))",
                }}
              />
            </div>

            {/* Circular Embossed TEAL Wax Seal Stamp */}
            <button
              type="button"
              disabled={opening}
              onClick={() => handleOpen(isLocked)}
              aria-label={isLocked ? "Preview locked letter" : "Break teal wax seal"}
              className={`absolute left-1/2 top-[96px] -translate-x-1/2 -translate-y-1/2 z-30 h-14 w-14 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer focus:outline-none ${
                stage === "closed"
                  ? "scale-100 opacity-100 hover:scale-105 active:scale-95"
                  : "scale-125 opacity-0 pointer-events-none"
              }`}
              style={{
                background:
                  "radial-gradient(circle at 32% 28%, #3B8C8E 0%, #246365 55%, #164445 100%)",
                boxShadow:
                  "0 6px 16px rgba(22,68,69,0.38), inset 0 2px 3px rgba(255,255,255,0.28), inset 0 -3px 6px rgba(10,36,37,0.45)",
              }}
            >
              {/* Inner embossed wax ring */}
              <span className="h-10 w-10 rounded-full border border-dashed border-white/45 flex items-center justify-center text-white font-serif text-base tracking-wide drop-shadow-xs">
                {isLocked ? (
                  <Lock className="h-4 w-4 text-white/95" />
                ) : (
                  senderInitial
                )}
              </span>
            </button>
          </div>
        </article>
      ) : (
        /* ====== ALREADY OPENED ENVELOPE CARD ====== */
        <article className="mx-auto w-full max-w-xl rounded-2xl border border-line bg-card/80 p-5 flex items-center justify-between gap-4 transition-colors hover:border-ink/20">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative h-12 w-12 shrink-0 rounded-full border-2 border-dashed border-[#26696A]/45 bg-[#26696A]/8 flex items-center justify-center text-lg">
              {sticker.emoji}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-widest text-muted truncate">
                From {letter.senderName}
                {letter.senderCity ? ` · ${letter.senderCity}` : ""}
              </p>
              <h3 className="font-serif text-lg text-ink truncate">
                {letter.subject || "A letter for you"}
              </h3>
              <p className="inline-flex items-center gap-1 text-[11px] text-muted mt-0.5">
                <MailOpen className="h-3 w-3 text-[#26696A]" />
                Opened {formatDeliveryLabel(letter.openedAt!)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowReader(true)}
            className="rounded-full border border-line bg-paper px-4 py-2 text-xs font-medium text-ink hover:border-[#26696A]/50 transition-colors shrink-0"
          >
            Read again
          </button>
        </article>
      )}

      {/* Handwritten Letter Reader Modal */}
      {showReader && (
        <div className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6">
          <div className="relative w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-3xl border border-line bg-card shadow-2xl p-7 sm:p-10">
            <button
              onClick={closeReader}
              aria-label="Close letter"
              className="absolute right-5 top-5 rounded-full p-2 text-muted hover:text-ink hover:bg-paper transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <span className="h-12 w-12 rounded-2xl border border-line bg-paper flex items-center justify-center text-2xl">
                {sticker.emoji}
              </span>
              <div>
                <p className="text-xs uppercase tracking-widest text-muted">
                  From {letter.senderName}
                  {letter.senderCity ? ` · ${letter.senderCity}` : ""}
                  {isLocked ? " · Beta preview (still sealed)" : ""}
                </p>
                <h2 className="font-serif text-2xl text-ink">
                  {letter.subject || "Dear family,"}
                </h2>
              </div>
            </div>

            <div className="notepad-paper rounded-2xl border border-line/70 px-6 py-4">
              <p className="font-[family-name:var(--font-hand)] text-[22px] text-ink whitespace-pre-wrap leading-[34px]">
                {readerBody}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-muted">
                <span>Language: {letter.originalLang}</span>
                {audioError && (
                  <p className="text-seal mt-1">{audioError}</p>
                )}
              </div>

              <button
                type="button"
                disabled={audioLoading}
                onClick={handleListen}
                className="inline-flex items-center gap-2 rounded-full bg-[#246365] px-5 py-2.5 text-xs font-medium text-white shadow-xs hover:bg-[#1a4b4d] disabled:opacity-60 transition-colors"
              >
                {audioLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Preparing voice...
                  </>
                ) : isPlaying ? (
                  <>
                    <Square className="h-3 w-3 fill-current" />
                    Stop reading
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    Listen aloud (Bulbul)
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
