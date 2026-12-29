"use client";

import { useRef, useState } from "react";
import {
  Lock,
  MailOpen,
  X,
  Clock,
  Volume2,
  Square,
  Loader2,
  Sparkles,
  Languages,
} from "lucide-react";
import type { InboxLetter } from "@/core/types";
import { STICKER_OPTIONS, SUPPORTED_LANGUAGES } from "@/core/constants/letters";

const STICKER_MAP = new Map<string, { label: string; emoji: string }>(
  STICKER_OPTIONS.map((s) => [s.id, { label: s.label, emoji: s.emoji }])
);

function formatIstLabel(iso: string): string {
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
  const [error, setError] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [targetLang, setTargetLang] = useState(
    letter.originalLang === "en-IN" ? "hi-IN" : "en-IN"
  );
  const [translatedBody, setTranslatedBody] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const [voiceSource, setVoiceSource] = useState<"sender-clone" | "bulbul" | null>(null);
  // Client-side audio cache (inspired by StudyFlow): instant 0ms replays & saves Sarvam credits!
  const audioCacheRef = useRef<
    Map<string, { audioBase64: string; voiceSource: "sender-clone" | "bulbul" | null }>
  >(new Map());

  const sticker = STICKER_MAP.get(letter.sticker) ?? {
    label: "With Love",
    emoji: "🌼",
  };
  const isSealed = !letter.openedAt;
  const isLocked = !letter.isDelivered && isSealed;
  const isMilestone = letter.deliveryType === "milestone";
  const readerBody = letter.body || "";
  const displayBody = translatedBody ?? readerBody;
  const displayLang = translatedBody ? targetLang : letter.originalLang || "en-IN";
  const senderInitial = (letter.senderName.trim()[0] ?? "C").toUpperCase();

  async function handleTranslate() {
    if (targetLang === letter.originalLang) {
      setTranslatedBody(null);
      return;
    }

    if (audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
      setIsPlaying(false);
    }

    setTranslating(true);
    setAudioError(null);
    setVoiceSource(null);
    try {
      const res = await fetch("/api/letters/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: readerBody,
          sourceLanguageCode: letter.originalLang || "auto",
          targetLanguageCode: targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAudioError(data.error ?? "Translation failed.");
        return;
      }
      setTranslatedBody(data.translatedText);
    } catch {
      setAudioError("Network error during translation.");
    } finally {
      setTranslating(false);
    }
  }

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
      const cacheKey = `${displayLang}:${letter.senderId}:${displayBody.length}:${displayBody.slice(0, 64)}`;
      let cached = audioCacheRef.current.get(cacheKey);

      if (!cached) {
        const res = await fetch("/api/voice/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: displayBody,
            targetLanguageCode: displayLang,
            pace: 0.95,
            senderId : letter.senderId,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setAudioError(data.error ?? "Could not play voice.");
          return;
        }
        cached = {
          audioBase64: data.audioBase64,
          voiceSource: data.voiceSource ?? null,
        };
        audioCacheRef.current.set(cacheKey, cached);
      }

      setVoiceSource(cached.voiceSource);

      const audio = new Audio(`data:audio/wav;base64,${cached.audioBase64}`);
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
    setVoiceSource(null);
    setShowReader(false);
  }

  async function handleOpen() {
    if (isLocked) return;
    if (letter.openedAt && letter.body) {
      setShowReader(true);
      return;
    }

    setOpening(true);
    setError(null);

    try {
      const res = await fetch(`/api/letters/${letter.id}/open`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not open envelope.");
        setOpening(false);
        return;
      }

      setStage("flap-open");
      setTimeout(() => setStage("paper-rise"), 360);
      setTimeout(() => {
        onOpened(letter.id, data.openedAt, data.body);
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
        /* ====== SEALED PHYSICAL ENVELOPE (ROYAL GOLD FOR MILESTONE / IVORY + TEAL FOR STANDARD) ====== */
        <article
          className="relative mx-auto w-full max-w-xl pt-4 pb-2"
          style={{ perspective: "1200px" }}
        >
          <div
            className={`relative rounded-2xl overflow-visible ${
              isMilestone
                ? "border-2 border-[#C59B38] bg-gradient-to-br from-[#FFF9E8] via-[#F9ECC4] to-[#F1D996] shadow-[0_18px_40px_rgba(140,101,24,0.22)] ring-1 ring-inset ring-[#FFFDF6]/80"
                : "border border-[#DFD5C5] bg-[#F5EFE4] shadow-[0_14px_34px_rgba(44,40,37,0.09)]"
            }`}
          >
            {/* Inner letter sheet that rises upward during opening */}
            <div
              className={`absolute inset-x-5 top-3 rounded-xl px-5 py-4 shadow-sm transition-all duration-500 ease-out pointer-events-none ${
                isMilestone
                  ? "border border-[#D4B06A] bg-[#FFFDF5]"
                  : "border border-line bg-card"
              } ${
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
              <div
                className={`mt-2 h-0.5 w-2/3 rounded ${
                  isMilestone ? "bg-[#E2C26F]/60" : "bg-line"
                }`}
              />
              <div
                className={`mt-2 h-0.5 w-1/2 rounded ${
                  isMilestone ? "bg-[#E2C26F]/60" : "bg-line"
                }`}
              />
            </div>

            {/* Envelope body height & bottom pocket folds */}
            <div className="relative min-h-[208px] rounded-2xl overflow-hidden flex flex-col justify-between p-5 pt-24">
              {/* Subtle left & right diagonal envelope creases */}
              <div
                aria-hidden
                className={`pointer-events-none absolute inset-0 ${
                  isMilestone ? "bg-[#F3E1AA]/65" : "bg-[#EFE7D8]/70"
                }`}
                style={{ clipPath: "polygon(0 0, 50% 58%, 0 100%)" }}
              />
              <div
                aria-hidden
                className={`pointer-events-none absolute inset-0 ${
                  isMilestone ? "bg-[#EED693]/65" : "bg-[#ECE2D0]/70"
                }`}
                style={{ clipPath: "polygon(100% 0, 50% 58%, 100% 100%)" }}
              />
              {/* Bottom triangular envelope flap */}
              <div
                aria-hidden
                className={`pointer-events-none absolute inset-0 border-t ${
                  isMilestone
                    ? "bg-gradient-to-t from-[#F4DF9F] to-[#FFF9E6] border-[#D8B665]/60"
                    : "bg-[#FAF5EC] border-line/60"
                }`}
                style={{ clipPath: "polygon(0 100%, 50% 48%, 100% 100%)" }}
              />

              {/* Top-left Milestone occasion ribbon (only if sender wrote a label) */}
              {isMilestone && letter.milestoneLabel && (
                <span className="absolute left-4 top-4 z-10 inline-flex items-center gap-1 rounded-full border border-[#FFE39A]/70 bg-gradient-to-r from-[#8E6212] via-[#B88424] to-[#8E6212] px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-[#FFF8E1] shadow-sm">
                  <Sparkles className="h-3 w-3" />
                  {letter.milestoneLabel}
                </span>
              )}

              {/* Sticker stamp top-right corner */}
              <div
                title={sticker.label}
                className={`absolute right-4 top-4 z-10 flex flex-col items-center justify-center h-12 w-11 rounded-md border border-dashed shadow-xs ${
                  isMilestone
                    ? "border-[#B88A2E] bg-[#FFFDF5]/95"
                    : "border-[#BFAEA0] bg-card/90"
                }`}
              >
                <span className="text-lg leading-none">{sticker.emoji}</span>
                <span
                  className={`text-[8px] uppercase tracking-wider mt-0.5 ${
                    isMilestone ? "text-[#8E6212] font-semibold" : "text-muted"
                  }`}
                >
                  {isMilestone ? "Gold" : "Post"}
                </span>
              </div>

              {/* Bottom envelope metadata & action */}
              <div className="relative z-10 flex items-end justify-between gap-3 pt-4">
                <div className="min-w-0">
                  <p
                    className={`text-[11px] uppercase tracking-widest ${
                      isMilestone ? "text-[#7A5410] font-medium" : "text-muted"
                    }`}
                  >
                    From {letter.senderName}
                    {letter.senderCity ? ` · ${letter.senderCity}` : ""}
                  </p>
                  <h3 className="font-serif text-xl text-ink mt-0.5 truncate">
                    {letter.subject || "A letter for you"}
                  </h3>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      isMilestone ? "text-[#8A6118]" : "text-muted"
                    }`}
                  >
                    Sent {formatIstLabel(letter.createdAt)} IST
                  </p>
                </div>

                {isLocked ? (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium shrink-0 ${
                      isMilestone
                        ? "border-[#B88424]/60 bg-[#FFFDF5]/90 text-[#7A5410]"
                        : "border-[#26696A]/30 bg-card/90 text-[#1F5556]"
                    }`}
                  >
                    {isMilestone ? (
                      <Lock className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    Locked
                  </span>
                ) : (
                  <span
                    className={`text-[11px] font-medium shrink-0 ${
                      isMilestone ? "text-[#7A5410]" : "text-[#1F5556]/90"
                    }`}
                  >
                    {opening
                      ? "Opening..."
                      : isMilestone
                      ? "Tap gold seal"
                      : "Tap teal seal"}
                  </span>
                )}
              </div>

              {isLocked && (
                <p
                  className={`relative z-10 mt-2 text-[11px] ${
                    isMilestone ? "text-[#7A5410] font-medium" : "text-muted"
                  }`}
                >
                  Unlocks {formatIstLabel(letter.deliverAt)} IST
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
                className={`w-full h-full rounded-t-2xl ${
                  isMilestone
                    ? "bg-gradient-to-b from-[#FFFBF0] via-[#F6E2A8] to-[#E2BC62]"
                    : "bg-gradient-to-b from-[#FFFDF9] to-[#EFE6D6]"
                }`}
                style={{
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  filter: isMilestone
                    ? "drop-shadow(0 6px 10px rgba(140,101,24,0.22))"
                    : "drop-shadow(0 6px 8px rgba(44,40,37,0.08))",
                }}
              />
            </div>

            {/* Circular Embossed Wax Seal Stamp (Royal Gold vs Teal) */}
            <button
              type="button"
              disabled={opening || isLocked}
              onClick={handleOpen}
              aria-label={
                isLocked
                  ? "Locked until scheduled time"
                  : isMilestone
                  ? "Break royal gold seal"
                  : "Break teal wax seal"
              }
              className={`absolute left-1/2 top-[96px] -translate-x-1/2 -translate-y-1/2 z-30 h-14 w-14 rounded-full flex items-center justify-center transition-all duration-300 focus:outline-none ${
                isLocked ? "cursor-not-allowed opacity-95" : "cursor-pointer"
              } ${
                stage === "closed"
                  ? isLocked
                    ? "scale-100 opacity-95"
                    : "scale-100 opacity-100 hover:scale-105 active:scale-95"
                  : "scale-125 opacity-0 pointer-events-none"
              }`}
              style={
                isMilestone
                  ? {
                      background:
                        "radial-gradient(circle at 30% 25%, #FFE79A 0%, #D9A438 38%, #A67316 74%, #6D4707 100%)",
                      boxShadow:
                        "0 8px 22px rgba(109,71,7,0.48), inset 0 2px 4px rgba(255,250,225,0.65), inset 0 -4px 8px rgba(74,47,4,0.55)",
                    }
                  : {
                      background:
                        "radial-gradient(circle at 32% 28%, #3B8C8E 0%, #246365 55%, #164445 100%)",
                      boxShadow:
                        "0 6px 16px rgba(22,68,69,0.38), inset 0 2px 3px rgba(255,255,255,0.28), inset 0 -3px 6px rgba(10,36,37,0.45)",
                    }
              }
            >
              <span
                className={`h-10 w-10 rounded-full border border-dashed flex items-center justify-center text-white font-serif text-base tracking-wide drop-shadow-xs ${
                  isMilestone ? "border-[#FFF5CC]/70" : "border-white/45"
                }`}
              >
                {isLocked ? (
                  <Lock className="h-4 w-4 text-white/95" />
                ) : isMilestone ? (
                  <Sparkles className="h-4 w-4 text-[#FFF9E2]" />
                ) : (
                  senderInitial
                )}
              </span>
            </button>
          </div>
        </article>
      ) : (
        /* ====== ALREADY OPENED ENVELOPE CARD ====== */
        <article
          className={`mx-auto w-full max-w-xl rounded-2xl p-5 flex items-center justify-between gap-4 transition-colors ${
            isMilestone
              ? "border-2 border-[#C59B38]/75 bg-gradient-to-r from-[#FFFDF5] via-[#FAF0D4] to-[#FFFDF5] shadow-[0_6px_18px_rgba(140,101,24,0.12)]"
              : "border border-line bg-card/80 hover:border-ink/20"
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`relative h-12 w-12 shrink-0 rounded-full border-2 border-dashed flex items-center justify-center text-lg ${
                isMilestone
                  ? "border-[#C59B38] bg-[#F5E0A2]/45"
                  : "border-[#26696A]/45 bg-[#26696A]/8"
              }`}
            >
              {sticker.emoji}
            </div>
            <div className="min-w-0">
              {isMilestone && letter.milestoneLabel && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#8E6212] to-[#B88424] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-widest text-[#FFF8E1] mb-1">
                  <Sparkles className="h-2.5 w-2.5" />
                  {letter.milestoneLabel}
                </span>
              )}
              <p className="text-[11px] uppercase tracking-widest text-muted truncate">
                From {letter.senderName}
                {letter.senderCity ? ` · ${letter.senderCity}` : ""}
              </p>
              <h3 className="font-serif text-lg text-ink truncate">
                {letter.subject || "A letter for you"}
              </h3>
              <p className="text-[11px] text-muted mt-0.5">
                Sent {formatIstLabel(letter.createdAt)} IST ·{" "}
                <span className="inline-flex items-center gap-1 align-middle">
                  <MailOpen
                    className={`h-3 w-3 ${
                      isMilestone ? "text-[#A67316]" : "text-[#26696A]"
                    }`}
                  />
                  Opened {formatIstLabel(letter.openedAt!)} IST
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowReader(true)}
            className={`rounded-full px-4 py-2 text-xs font-medium transition-colors shrink-0 ${
              isMilestone
                ? "border border-[#C59B38] bg-[#FFFDF5] text-[#7A5410] hover:bg-[#F5E0A2]/40"
                : "border border-line bg-paper text-ink hover:border-[#26696A]/50"
            }`}
          >
            Read again
          </button>
        </article>
      )}

      {/* Handwritten Letter Reader Modal */}
      {showReader && (
        <div className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6">
          <div
            className={`relative w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-3xl p-7 sm:p-10 ${
              isMilestone
                ? "border-2 border-[#C59B38] bg-gradient-to-b from-[#FFFDF5] to-[#FAF0D4] shadow-[0_24px_60px_rgba(109,71,7,0.3)] ring-4 ring-inset ring-[#E6C56F]/30"
                : "border border-line bg-card shadow-2xl"
            }`}
          >
            <button
              onClick={closeReader}
              aria-label="Close letter"
              className="absolute right-5 top-5 rounded-full p-2 text-muted hover:text-ink hover:bg-paper transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            {isMilestone && letter.milestoneLabel && (
              <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#FFE39A]/70 bg-gradient-to-r from-[#8E6212] via-[#B88424] to-[#8E6212] px-3.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-[#FFF8E1] shadow-xs">
                <Sparkles className="h-3 w-3" />
                {letter.milestoneLabel}
              </div>
            )}

            <div className="flex items-center gap-3 mb-6">
              <span
                className={`h-12 w-12 rounded-2xl border flex items-center justify-center text-2xl ${
                  isMilestone
                    ? "border-[#D4B06A] bg-[#FFF8E1]"
                    : "border-line bg-paper"
                }`}
              >
                {sticker.emoji}
              </span>
              <div>
                <p className="text-xs uppercase tracking-widest text-muted">
                  From {letter.senderName}
                  {letter.senderCity ? ` · ${letter.senderCity}` : ""}
                </p>
                <h2 className="font-serif text-2xl text-ink">
                  {letter.subject || "Dear family,"}
                </h2>
                <p className="text-[11px] text-muted mt-0.5">
                  Sent {formatIstLabel(letter.createdAt)} IST
                </p>
              </div>
            </div>

            <div
              className={`notepad-paper rounded-2xl px-6 py-4 ${
                isMilestone
                  ? "border border-[#D9BC75]/80"
                  : "border border-line/70"
              }`}
            >
              <p className="font-[family-name:var(--font-hand)] text-[22px] text-ink whitespace-pre-wrap leading-[34px]">
                {displayBody}
              </p>
            </div>

            {translatedBody && (
              <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                <span>Showing translation ({targetLang}) via Mayura</span>
                <button
                  type="button"
                  onClick={() => setTranslatedBody(null)}
                  className="underline underline-offset-2 hover:text-ink"
                >
                  Show original ({letter.originalLang})
                </button>
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={targetLang}
                  onChange={(e) => {
                    setTargetLang(e.target.value);
                    setAudioError(null);
                  }}
                  aria-label="Translate language"
                  className="rounded-full border border-line bg-paper px-3 py-2 text-xs text-ink focus:outline-none focus:border-[#246365]"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={translating}
                  onClick={handleTranslate}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-4 py-2 text-xs font-medium text-ink hover:border-[#246365] disabled:opacity-60 transition-colors"
                >
                  {translating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Translating...
                    </>
                  ) : (
                    <>
                      <Languages className="h-3.5 w-3.5 text-[#246365]" />
                      Translate (Mayura)
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                disabled={audioLoading}
                onClick={handleListen}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium text-white shadow-xs disabled:opacity-60 transition-colors ${
                  isMilestone
                    ? "bg-gradient-to-r from-[#8E6212] via-[#B88424] to-[#8E6212] hover:brightness-95"
                    : "bg-[#246365] hover:bg-[#1a4b4d]"
                }`}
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
                    Listen aloud
                  </>
                )}
              </button>
            </div>

            {voiceSource && !audioError && (
              <p className="mt-2.5 text-right text-[11px] text-muted">
                {voiceSource === "sender-clone"
                  ? `Playing in ${letter.senderName}’s voice ✨`
                  : "Playing via Bulbul v3"}
              </p>
            )}

            {audioError && (
              <p className="mt-2 text-xs text-seal">{audioError}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
