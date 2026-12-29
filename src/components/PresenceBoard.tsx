"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import MyVoiceModel from "@/components/MyVoiceModel"
import { LogOut, QrCode, Phone, X, Copy, Check, Mic, Newspaper } from "lucide-react";
import type { CallWindowMatch, Family, Member, PresenceMode } from "@/core/types";

const MODE_META: Record<
  PresenceMode,
  { label: string; hint: string; dot: string }
> = {
  free: { label: "Free", hint: "Open for a quick call", dot: "bg-free" },
  study: { label: "Studying", hint: "Send a letter instead", dot: "bg-focus" },
  working: { label: "Working", hint: "Will reply after work", dot: "bg-focus" },
  aarti: { label: "Aarti", hint: "Quiet prayer time", dot: "bg-warm" },
};

const MODES: PresenceMode[] = ["free", "study", "working", "aarti"];

export default function PresenceBoard({
  family,
  initialMe,
  initialMembers,
  initialCallWindows,
  inviteUrl,
}: {
  family: Family;
  initialMe: Member;
  initialMembers: Member[];
  initialCallWindows: CallWindowMatch[];
  inviteUrl: string;
}) {
  const router = useRouter();
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [me, setMe] = useState<Member>(initialMe);
  const [callWindows, setCallWindows] = useState<CallWindowMatch[]>(initialCallWindows);
  const [updating, setUpdating] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showVoice, setShowVoice] = useState(false);

  async function setMode(mode: PresenceMode) {
    setUpdating(true);
    try {
      const res = await fetch("/api/presence", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      if (res.ok) {
        const refreshed = await fetch("/api/presence");
        const data = await refreshed.json();
        if (data.me) setMe(data.me);
        if (data.members) setMembers(data.members);
        if (data.callWindows) setCallWindows(data.callWindows);
      }
    } finally {
      setUpdating(false);
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    // Hard navigation clears Next.js Router Cache & all client memory for privacy!
    window.location.href = "/";
  }

  const isElder = me.role === "elder";

  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
      {/* Top bar */}
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted">
            Family Box · {family.keyword}
          </p>
          <h1 className="font-serif text-3xl text-ink">{family.displayName}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/box/sunday"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#211D18]/25 bg-[#F4ECE0] px-4 py-2 text-xs font-medium text-[#211D18] hover:border-[#211D18]/60 transition-colors"
          >
            <Newspaper className="h-3.5 w-3.5 text-[#211D18]" />
            Sunday Chitthi
          </Link>
          <button
            onClick={() => setShowQr(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-4 py-2 text-xs font-medium text-ink hover:border-ink/30 transition-colors"
          >
            <QrCode className="h-3.5 w-3.5 text-seal" />
            Invite QR
          </button>
          <button
            onClick={() => setShowVoice(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-4 py-2 text-xs font-medium text-ink hover:border-ink/30 transition-colors"
          >
            <Mic className="h-3.5 w-3.5 text-[#246365]" />
            {me.voiceCloneConsent ? "Voice ✓" : "My voice"}
          </button>
          <button
            onClick={handleLogout}
            aria-label="Log out"
            className="rounded-full border border-line bg-card p-2 text-muted hover:text-ink transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Good Time to Call subtle nudge */}
      {callWindows.length > 0 && (
        <section className="rounded-2xl border border-free/30 bg-free/10 px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="h-9 w-9 rounded-full bg-card flex items-center justify-center border border-free/20">
              <Phone className="h-4 w-4 text-free" />
            </span>
            <div>
              <p className="text-sm font-medium text-ink">
                Good time to call {callWindows[0].memberB.name}
              </p>
              {/* <p className="text-xs text-muted">
                You’ve both been free for {callWindows[0].overlapMinutes}+ mins.
              </p> */}
            </div>
          </div>
          <span className="text-xs font-medium text-free">10+ min window</span>
        </section>
      )}

      {/* Elder View: big, high-contrast quick-action buttons */}
      {isElder && (
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/box/compose"
            className="rounded-3xl bg-seal px-6 py-5 text-white flex items-center justify-center gap-3 text-lg font-medium shadow-sm hover:bg-seal-hover transition-colors"
          >
            <Mic className="h-6 w-6" />
            Speak / Write a Letter
          </Link>
          <Link
            href="/box/sunday"
            className="rounded-3xl bg-[#246365] px-6 py-5 text-white flex items-center justify-center gap-3 text-lg font-medium shadow-sm hover:bg-[#1A4E50] transition-colors"
          >
            <Newspaper className="h-6 w-6" />
            Read Sunday Chitthi
          </Link>
        </section>
      )}

      {/* Your Presence Mode switcher */}
      <section className="rounded-3xl border border-line bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-serif text-xl text-ink inline-flex items-center gap-2">
              Hi, {me.name}
              {isElder && (
                <span className="rounded-full bg-[#246365]/10 border border-[#246365]/30 px-2.5 py-0.5 text-[11px] font-sans font-medium text-[#246365]">
                  Elder View · Large text
                </span>
              )}
            </h2>
            <p className="text-xs text-muted">
              Set your mode so family knows when to call or leave a letter.
            </p>
          </div>
          <span className="text-xs text-muted">
            {updating ? "Saving..." : MODE_META[me.presenceMode].hint}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {MODES.map((mode) => {
            const active = me.presenceMode === mode;
            return (
              <button
                key={mode}
                type="button"
                disabled={updating}
                onClick={() => setMode(mode)}
                className={`inline-flex items-center gap-2 rounded-full font-medium border transition-colors ${
                  isElder ? "px-6 py-3 text-base" : "px-4 py-2 text-sm"
                } ${
                  active
                    ? "border-seal bg-seal text-white"
                    : "border-line bg-paper text-ink hover:border-ink/30"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    active ? "bg-white" : MODE_META[mode].dot
                  }`}
                />
                {MODE_META[mode].label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Family members strip */}
      <section>
        <h2 className="font-serif text-xl text-ink mb-3">Your family</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {members.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl border border-line bg-card p-5 flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-medium text-ink">
                  {m.name}{" "}
                  {m.id === me.id && (
                    <span className="text-xs text-muted font-normal">(you)</span>
                  )}
                </p>
                <p className="text-xs text-muted mt-0.5">
                  {m.city || "Home"} · {m.role === "elder" ? "Elder view" : "Member"}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-paper border border-line px-3 py-1 text-xs text-ink">
                <span className={`h-2 w-2 rounded-full ${MODE_META[m.presenceMode].dot}`} />
                {MODE_META[m.presenceMode].label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* QR Invite Modal */}
      {showQr && (
        <div className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-[2px] flex items-center justify-center p-6">
          <div className="w-full max-w-sm rounded-3xl border border-line bg-card p-7 text-center relative shadow-xl">
            <button
              onClick={() => setShowQr(false)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-1.5 text-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="font-serif text-2xl text-ink mb-1">
              Invite parents & elders
            </h3>
            <p className="text-xs text-muted mb-5">
              Scan this QR code with any phone camera to join {family.displayName}.
            </p>
            <div className="inline-block rounded-2xl border border-line bg-white p-4 mb-5">
              <QRCodeSVG value={inviteUrl} size={176} fgColor="#2C2825" />
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-line bg-paper px-3 py-2">
              <span className="text-xs text-muted truncate flex-1 text-left">
                {inviteUrl}
              </span>
              <button
                onClick={handleCopy}
                className="text-xs font-medium text-seal inline-flex items-center gap-1"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </div>
      )}
      {showVoice && (
        <MyVoiceModel
          preferredLang={me.preferredLang}
          alreadySaved={me.voiceCloneConsent}
          onSaved={() => setMe((prev) => ({ ...prev, voiceCloneConsent: true }))}
          onClose={() => setShowVoice(false)}
        />
      )}
    </div>
  );
}