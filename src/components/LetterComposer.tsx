"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Send,
  Clock,
  Lock,
  Check,
  Sparkles,
  Mic,
  Square,
  Loader2,
  Wand2,
} from "lucide-react";
import type { DeliveryType, Member } from "@/core/types";
import {
  STICKER_OPTIONS,
  SUPPORTED_LANGUAGES,
  type StickerId,
} from "@/core/constants/letters";

type RecipientMode = "all" | "selected";

export default function LetterComposer({
  me,
  familyMembers,
}: {
  me: Member;
  familyMembers: Member[];
}) {
  const router = useRouter();
  const others = familyMembers.filter((m) => m.id !== me.id);

  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // If you're the only member so far (testing solo), allow sending to yourself too!
  const selectable = others.length > 0 ? others : [me];

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [originalLang, setOriginalLang] = useState(me.preferredLang || "en-IN");
  const [fontStyle, setFontStyle] = useState<"hand" | "classic">("hand");
  const [sticker, setSticker] = useState<StickerId>("flower");

  // Dynamic recipient selector: All / Checklist / Specific person
  const [recipientMode, setRecipientMode] = useState<RecipientMode>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>(
    selectable.map((m) => m.id)
  );

  // Delivery delay toggle
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("instant");
  const [scheduledAt, setScheduledAt] = useState("");
  const [milestoneLabel, setMilestoneLabel] = useState("");

  // Current IST time formatted as "YYYY-MM-DDTHH:mm" for `min` attribute
  const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000 + 60_000);
  const minIstDateTime = istNow.toISOString().slice(0, 16);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleRecipient(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function handleSelectMode(mode: RecipientMode) {
    setRecipientMode(mode);
    if (mode === "all") {
      setSelectedIds(selectable.map((m) => m.id));
    } else if (selectedIds.length === 0 && selectable[0]) {
      setSelectedIds([selectable[0].id]);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const recipientIds =
      recipientMode === "all" ? selectable.map((m) => m.id) : selectedIds;

    if (recipientIds.length === 0) {
      setError("Pick at least one family member to receive this letter.");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subject.trim() || undefined,
          body,
          originalLang,
          sticker,
          recipientIds,
          deliveryType,
          scheduledAt: deliveryType === "instant" ? null : scheduledAt,
          milestoneLabel: deliveryType === "milestone" ? milestoneLabel : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not seal and send letter.");
        return;
      }
      // Reset composer state cleanly so next visit to /box/compose starts blank
      // (Next.js Router Cache can preserve mounted Client Component state otherwise!)
      setSubject("");
      setBody("");
      setSticker("flower");
      setRecipientMode("all");
      setSelectedIds(selectable.map((m) => m.id));
      setDeliveryType("instant");
      setScheduledAt("");
      setMilestoneLabel("");
      router.push("/box");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function toggleRecording() {
  setError(null);
  if (recording && mediaRecorderRef.current) {
    mediaRecorderRef.current.stop();
    setRecording(false);
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    chunksRef.current = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop()); // turns off mic indicator!
      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      setTranscribing(true);
      try {
        const form = new FormData();
        form.append("file", blob, "letter-voice.webm");
        form.append("languageCode", originalLang);
        const res = await fetch("/api/voice/transcribe", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Voice transcription failed.");
          return;
        }
        if (data.transcript) {
          setBody((prev) => (prev ? `${prev}\n${data.transcript}` : data.transcript));
        }
      } catch {
        setError("Could not reach transcription server.");
      } finally {
        setTranscribing(false);
      }
    };

    mediaRecorderRef.current = recorder;
    recorder.start();
    setRecording(true);
  } catch {
    setError("Microphone permission denied.");
  }
}

async function handlePolish() {
  if (body.trim().length < 5) {
    setError("Write or speak a few words before polishing.");
    return;
  }
  setError(null);
  setPolishing(true);
  try {
    const res = await fetch("/api/voice/polish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft: body, languageCode: originalLang }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not polish letter.");
      return;
    }
    setBody(data.polished);
  } catch {
    setError("Network error while polishing.");
  } finally {
    setPolishing(false);
  }
}

  const activeSticker =
    STICKER_OPTIONS.find((s) => s.id === sticker) ?? STICKER_OPTIONS[0];

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-3xl mx-auto px-6 py-10 space-y-6"
    >
      {/* Top nav */}
      <header className="flex items-center justify-between">
        <Link
          href="/box"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to family box
        </Link>
        <span className="text-xs uppercase tracking-widest text-muted">
          Write a Chitthi
        </span>
      </header>

      {/* 1. Recipients (All / Checklist / Specific person) */}
      <section className="rounded-3xl border border-line bg-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-lg text-ink">Who is this for?</h2>
          <div className="inline-flex rounded-full border border-line bg-paper p-1 text-xs">
            <button
              type="button"
              onClick={() => handleSelectMode("all")}
              className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
                recipientMode === "all" ? "bg-card text-ink shadow-xs" : "text-muted"
              }`}
            >
              Everyone ({selectable.length})
            </button>
            <button
              type="button"
              onClick={() => handleSelectMode("selected")}
              className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
                recipientMode === "selected" ? "bg-card text-ink shadow-xs" : "text-muted"
              }`}
            >
              Choose people
            </button>
          </div>
        </div>

        {others.length === 0 && (
          <p className="text-xs text-warm bg-warm/10 border border-warm/20 rounded-xl px-3 py-2">
            You’re the only member so far — sending to yourself so you can test the sealed envelope! Invite family via QR anytime.
          </p>
        )}

        {recipientMode === "selected" && (
          <div className="flex flex-wrap gap-2">
            {selectable.map((m) => {
              const checked = selectedIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleRecipient(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm border transition-colors ${
                    checked
                      ? "border-seal bg-seal/10 text-seal font-medium"
                      : "border-line bg-paper text-ink hover:border-ink/30"
                  }`}
                >
                  {checked && <Check className="h-3.5 w-3.5" />}
                  {m.name}
                  {m.city ? (
                    <span className="text-xs opacity-70">· {m.city}</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Lined Handwritten Notepad */}
      <section
        className={`rounded-3xl p-6 sm:p-8 space-y-5 transition-all ${
          deliveryType === "milestone"
            ? "border-2 border-[#C59B38] bg-gradient-to-b from-[#FFFDF5] via-[#FBF3DC] to-[#F6E6BA] shadow-[0_14px_36px_rgba(140,101,24,0.16)] ring-2 ring-inset ring-[#FFFDF7]/80"
            : "border border-line bg-card shadow-[0_8px_30px_rgba(44,40,37,0.04)]"
        }`}
      >
        {deliveryType === "milestone" && milestoneLabel.trim() && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FFE39A]/70 bg-gradient-to-r from-[#8E6212] via-[#B88424] to-[#8E6212] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#FFF8E1] shadow-xs">
            <Sparkles className="h-3 w-3" />
            {milestoneLabel.trim()}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
          <input
            type="text"
            placeholder="Title or greeting (e.g. Miss you, Maa)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={80}
            className="flex-1 min-w-[200px] bg-transparent font-serif text-xl text-ink placeholder:text-muted/60 focus:outline-none"
          />

          <div className="flex items-center gap-2">
            <select
              value={originalLang}
              onChange={(e) => setOriginalLang(e.target.value)}
              className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-seal"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                setFontStyle((f) => (f === "hand" ? "classic" : "hand"))
              }
              className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs text-muted hover:text-ink transition-colors"
            >
              {fontStyle === "hand" ? "✍️ Handwritten" : "Classic serif"}
            </button>
          </div>
        </div>

        <textarea
          required
          rows={9}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Take your time. Pour your heart out to people away from you..."
          className={`notepad-paper w-full resize-y rounded-2xl border border-line/60 px-5 py-3 text-ink placeholder:text-muted/50 focus:outline-none focus:border-seal/50 ${
            fontStyle === "hand"
              ? "font-[family-name:var(--font-hand)] text-[22px]"
              : "font-serif text-[17px]"
          }`}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={transcribing}
              onClick={toggleRecording}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                recording
                  ? "border-seal bg-seal text-white animate-pulse"
                  : "border-line bg-paper text-ink hover:border-seal"
              }`}
            >
              {transcribing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Transcribing...
                </>
              ) : recording ? (
                <>
                  <Square className="h-3 w-3 fill-current" />
                  Stop speaking
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5 text-seal" />
                  Speak (Saaras)
                </>
              )}
            </button>

            <button
              type="button"
              disabled={polishing || body.trim().length < 5}
              onClick={handlePolish}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-medium text-ink hover:border-[#246365] disabled:opacity-50 transition-colors"
            >
              {polishing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Polishing...
                </>
              ) : (
                <>
                  <Wand2 className="h-3.5 w-3.5 text-[#246365]" />
                  Polish warmly (105B)
                </>
              )}
            </button>
          </div>
          <span>{body.length} / 5000</span>
        </div>
      </section>

      {/* 3. Envelope Sticker Picker */}
      <section className="rounded-3xl border border-line bg-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg text-ink">Pick an envelope sticker</h2>
          <span className="text-xs text-muted">
            Selected: {activeSticker.emoji} {activeSticker.label}
          </span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {STICKER_OPTIONS.map((s) => {
            const active = sticker === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSticker(s.id)}
                title={s.label}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-3 px-1 transition-all ${
                  active
                    ? "border-seal bg-seal/10 scale-105"
                    : "border-line bg-paper hover:border-ink/30"
                }`}
              >
                <span className="text-xl">{s.emoji}</span>
                <span className="text-[10px] text-muted truncate max-w-full">
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Delivery Delay Toggle */}
      <section className="rounded-3xl border border-line bg-card p-6 space-y-4">
        <h2 className="font-serif text-lg text-ink">When should it arrive?</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setDeliveryType("instant")}
            className={`rounded-2xl border p-4 text-left transition-colors ${
              deliveryType === "instant"
                ? "border-seal bg-seal/8"
                : "border-line bg-paper hover:border-ink/30"
            }`}
          >
            <Send className="h-4 w-4 text-seal mb-2" />
            <p className="text-sm font-medium text-ink">Send right now</p>
            <p className="text-xs text-muted mt-0.5">Drops straight into inbox</p>
          </button>

          <button
            type="button"
            onClick={() => setDeliveryType("evening_post")}
            className={`rounded-2xl border p-4 text-left transition-colors ${
              deliveryType === "evening_post"
                ? "border-seal bg-seal/8"
                : "border-line bg-paper hover:border-ink/30"
            }`}
          >
            <Clock className="h-4 w-4 text-warm mb-2" />
            <p className="text-sm font-medium text-ink">Schedule date &amp; time</p>
            <p className="text-xs text-muted mt-0.5">Pick exact day &amp; time (IST)</p>
          </button>

          <button
            type="button"
            onClick={() => setDeliveryType("milestone")}
            className={`rounded-2xl border p-4 text-left transition-all ${
              deliveryType === "milestone"
                ? "border-2 border-[#C59B38] bg-gradient-to-br from-[#FFF9E8] to-[#F3DD9F] shadow-xs"
                : "border-line bg-paper hover:border-ink/30"
            }`}
          >
            <Sparkles className="h-4 w-4 text-[#A67316] mb-2" />
            <p className="text-sm font-medium text-ink">Milestone keepsake</p>
            <p className="text-xs text-muted mt-0.5">Gold wax seal · birthdays &amp; exams</p>
          </button>
        </div>

        {(deliveryType === "evening_post" || deliveryType === "milestone") && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5">
                Delivery date &amp; time (IST)
              </label>
              <input
                required
                type="datetime-local"
                min={minIstDateTime}
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:outline-none focus:border-seal"
              />
            </div>
            {deliveryType === "milestone" && (
              <div>
                <label className="block text-xs font-medium text-muted mb-1.5">
                  Occasion label
                </label>
                <input
                  type="text"
                  placeholder="e.g. Happy Birthday, Maa"
                  value={milestoneLabel}
                  onChange={(e) => setMilestoneLabel(e.target.value)}
                  className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:outline-none focus:border-seal"
                />
              </div>
            )}
          </div>
        )}
      </section>

      {error && (
        <p className="rounded-2xl bg-seal/10 px-4 py-3 text-sm text-seal">
          {error}
        </p>
      )}

      {/* Submit Wax Seal button */}
      <div className="flex items-center justify-end gap-3 pb-10">
        <span className="text-xs text-muted">
          From {me.name} {activeSticker.emoji}
        </span>
        <button
          type="submit"
          disabled={sending}
          className={`inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-medium text-white shadow-sm disabled:opacity-60 transition-colors ${
            deliveryType === "milestone"
              ? "bg-gradient-to-r from-[#8E6212] via-[#B88424] to-[#8E6212] hover:brightness-95"
              : "bg-seal hover:bg-seal-hover"
          }`}
        >
          {deliveryType === "milestone" ? (
            <Lock className="h-4 w-4" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          {sending
            ? "Sealing..."
            : deliveryType === "instant"
            ? "Seal & send letter"
            : deliveryType === "evening_post"
            ? "Schedule letter"
            : "Seal milestone letter"}
        </button>
      </div>
    </form>
  );
}