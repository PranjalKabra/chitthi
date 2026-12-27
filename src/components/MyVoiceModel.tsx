"use client";

import { useRef, useState } from "react";
import { Mic, Square, X, CheckCircle2, Loader2 } from "lucide-react";

export default function MyVoiceModal({
  preferredLang,
  alreadySaved,
  onSaved,
  onClose,
}: {
  preferredLang: string;
  alreadySaved: boolean;
  onSaved: () => void;
  onClose: () => void;
}) {
  const [consent, setConsent] = useState(alreadySaved);
  const [recording, setRecording] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [done, setDone] = useState(alreadySaved);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function toggleRecord() {
    setError(null);
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    if (!consent) {
      setError("Please tick the consent box first.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      setSeconds(0);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });

        setSaving(true);
        try {
          const form = new FormData();
          form.append("file", blob, "voice-sample.webm");
          form.append("languageCode", preferredLang || "en-IN");
          form.append("consent", String(consent));

          const res = await fetch("/api/voice/clone", { method: "POST", body: form });
          const data = await res.json();
          if (!res.ok) {
            setError(data.error ?? "Could not save your voice.");
            return;
          }
          setDone(true);
          onSaved();
        } catch {
          setError("Network error while saving voice.");
        } finally {
          setSaving(false);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      setError("Microphone permission denied.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-[2px] flex items-center justify-center p-6">
      <div className="relative w-full max-w-md rounded-3xl border border-line bg-card p-7 shadow-xl space-y-5">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-1.5 text-muted hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>

        <div>
          <h3 className="font-serif text-2xl text-ink">Your letter voice</h3>
          <p className="text-xs text-muted mt-1">
            Record 10–15 seconds so family hears <strong>your real voice</strong> read your letters aloud—even when translated.
          </p>
        </div>

        <div className="rounded-2xl border border-dashed border-line bg-paper p-4 text-sm text-ink leading-relaxed italic">
          “Hi Maa, I’m doing well here and just finished my classes. I miss evening chai at home—can’t wait to visit soon and hear how everyone is doing.”
        </div>

        <label className="flex items-start gap-2.5 text-xs text-muted cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 accent-seal"
          />
          <span>
            I give consent for Chitthi to clone my own voice privately via Sarvam AI so my family can listen to letters I send.
          </span>
        </label>

        {done && !recording && !saving && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-free">
            <CheckCircle2 className="h-4 w-4" />
            Voice saved! Future letters you send can be heard in your voice.
          </p>
        )}

        {error && <p className="text-xs text-seal">{error}</p>}

        <button
          type="button"
          disabled={saving}
          onClick={toggleRecord}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-full py-3 text-sm font-medium text-white transition-colors ${
            recording ? "bg-seal animate-pulse" : "bg-[#246365] hover:bg-[#1a4b4d]"
          }`}
        >
          {saving ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> Saving your voice...</>
          ) : recording ? (
            <><Square className="h-3.5 w-3.5 fill-current" /> Stop recording ({seconds}s)</>
          ) : (
            <><Mic className="h-4 w-4" /> {done ? "Re-record my voice" : "Start 10–15s recording"}</>
          )}
        </button>
      </div>
    </div>
  );
}