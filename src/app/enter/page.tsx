"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserPlus } from "lucide-react";
import type { Member } from "@/core/types";

const LANGUAGES = [
  { code: "en-IN", label: "English (India)" },
  { code: "hi-IN", label: "Hindi (हिन्दी)" },
  { code: "mr-IN", label: "Marathi (मराठी)" },
  { code: "bn-IN", label: "Bengali (বাংলা)" },
  { code: "ta-IN", label: "Tamil (தமிழ்)" },
  { code: "te-IN", label: "Telugu (తెలుగు)" },
  { code: "gu-IN", label: "Gujarati (ગુજરાતી)" },
  { code: "kn-IN", label: "Kannada (ಕನ್ನಡ)" },
  { code: "ml-IN", label: "Malayalam (മലയാളം)" },
  { code: "pa-IN", label: "Punjabi (ਪੰਜਾਬੀ)" },
];

type VerifiedFamily = { id: string; displayName: string; keyword: string };

function EnterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const inviteToken = params.get("invite");
  const urlTab = inviteToken || params.get("tab") === "join" ? "join" : "create";

  const [tab, setTab] = useState<"create" | "join">(urlTab);
  // Step 2 state for Join / QR flow ("Who are you?")
  const [verifiedFamily, setVerifiedFamily] = useState<VerifiedFamily | null>(null);
  const [existingMembers, setExistingMembers] = useState<Member[]>([]);
  const [addingNew, setAddingNew] = useState(false);

  // Shared form fields
  const [displayName, setDisplayName] = useState("");
  const [keyword, setKeyword] = useState("");
  const [password, setPassword] = useState("");
  const [memberName, setMemberName] = useState("");
  const [city, setCity] = useState("");
  const [role, setRole] = useState<"member" | "elder">("member");
  const [preferredLang, setPreferredLang] = useState("en-IN");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setTab(urlTab);
    setError(null);
    if (!inviteToken) {
      setVerifiedFamily(null);
      setExistingMembers([]);
      setAddingNew(false);
    }
  }, [urlTab, inviteToken]);

  // If user arrived via QR invite link, bypass keyword + password automatically!
  useEffect(() => {
    if (!inviteToken) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inviteToken }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error ?? "Invalid invite link.");
          return;
        }
        setVerifiedFamily(data.family);
        setExistingMembers(data.members ?? []);
        setAddingNew((data.members ?? []).length === 0);
      })
      .catch(() => {
        if (!cancelled) setError("Could not verify invite link.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [inviteToken]);

  async function handleCreateFamily(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          keyword,
          password,
          memberName,
          role,
          city,
          preferredLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create family.");
        return;
      }
      // Full navigation ensures zero stale family data in Router Cache
      window.location.href = "/box";
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyKeyword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not verify family.");
        return;
      }
      setVerifiedFamily(data.family);
      setExistingMembers(data.members ?? []);
      setAddingNew((data.members ?? []).length === 0);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handlePickExisting(memberId: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/select-member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ existingMemberId: memberId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not sign in.");
        return;
      }
      // Full navigation ensures zero stale family data in Router Cache
      window.location.href = "/box";
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAddNewMember(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/select-member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newMember: { name: memberName, city, role, preferredLang },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not add member.");
        return;
      }
      // Full navigation ensures zero stale family data in Router Cache
      window.location.href = "/box";
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-seal transition-colors";

  const memberFields = (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            Your name
          </label>
          <input
            required
            placeholder="Aarav / Mom"
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            City (for stamps)
          </label>
          <input
            placeholder="Pilani / Jaipur"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            Preferred language
          </label>
          <select
            value={preferredLang}
            onChange={(e) => setPreferredLang(e.target.value)}
            className={inputClass}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            View style
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as "member" | "elder")}
            className={inputClass}
          >
            <option value="member">Standard</option>
            <option value="elder">Elder (Big text)</option>
          </select>
        </div>
      </div>
    </>
  );

  return (
    <div className="w-full max-w-md mx-auto">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink transition-colors mb-8"
      >
        <ArrowLeft className="h-4 w-4" />
        Back home
      </Link>

      <div className="rounded-3xl border border-line bg-card p-8 shadow-[0_8px_30px_rgba(44,40,37,0.04)]">
        {/* STEP 2: Family verified (via QR or keyword+password) -> Who are you? */}
        {verifiedFamily ? (
          <>
            <p className="text-xs uppercase tracking-widest text-muted mb-1">
              {inviteToken ? "Invited via QR" : `Family · ${verifiedFamily.keyword}`}
            </p>
            <h1 className="font-serif text-3xl text-ink mb-1">
              Welcome to {verifiedFamily.displayName}
            </h1>
            <p className="text-sm text-muted mb-6">
              Tap your name to continue, or add yourself if it’s your first time.
            </p>

            {existingMembers.length > 0 && (
              <div className="space-y-2 mb-5">
                {existingMembers.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={loading}
                    onClick={() => handlePickExisting(m.id)}
                    className="w-full rounded-2xl border border-line bg-paper px-4 py-3.5 text-left flex items-center justify-between hover:border-seal transition-colors disabled:opacity-60"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">{m.name}</p>
                      <p className="text-xs text-muted">
                        {m.city || "Home"} ·{" "}
                        {m.role === "elder" ? "Elder view" : "Member"}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-seal">Enter →</span>
                  </button>
                ))}
              </div>
            )}

            {!addingNew ? (
              <button
                type="button"
                onClick={() => {
                  setAddingNew(true);
                  setError(null);
                }}
                className="w-full rounded-full border border-dashed border-line py-3 text-sm font-medium text-muted hover:text-ink hover:border-ink/30 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <UserPlus className="h-4 w-4" />
                I’m new here — add my name
              </button>
            ) : (
              <form onSubmit={handleAddNewMember} className="space-y-4 pt-3 border-t border-line">
                {memberFields}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-seal py-3.5 text-sm font-medium text-white hover:bg-seal-hover disabled:opacity-60 transition-colors"
                >
                  {loading ? "Entering..." : "Join family box"}
                </button>
              </form>
            )}

            {error && (
              <p className="mt-4 rounded-xl bg-seal/10 px-4 py-2.5 text-sm text-seal">
                {error}
              </p>
            )}
          </>
        ) : (
          <>
            <h1 className="font-serif text-3xl text-ink mb-1">
              {tab === "create" ? "Open your family box" : "Sign in to your family"}
            </h1>
            <p className="text-sm text-muted mb-6">
              {tab === "create"
                ? "Create one simple keyword & password for everyone."
                : "Enter your family keyword & password to pick your name."}
            </p>

            {!inviteToken && (
              <div className="grid grid-cols-2 rounded-full border border-line bg-paper p-1 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setTab("create");
                    setError(null);
                  }}
                  className={`rounded-full py-2 text-sm font-medium transition-colors ${
                    tab === "create" ? "bg-card text-ink shadow-xs" : "text-muted"
                  }`}
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab("join");
                    setError(null);
                  }}
                  className={`rounded-full py-2 text-sm font-medium transition-colors ${
                    tab === "join" ? "bg-card text-ink shadow-xs" : "text-muted"
                  }`}
                >
                  Join / Login
                </button>
              </div>
            )}

            {inviteToken ? (
              <p className="text-sm text-muted py-6 text-center">
                {loading ? "Opening your family invite..." : error ?? "Invalid invite."}
              </p>
            ) : tab === "create" ? (
              <form onSubmit={handleCreateFamily} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-muted mb-1.5">
                    Family name
                  </label>
                  <input
                    required
                    placeholder="Sharma Parivaar"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1.5">
                      Family keyword
                    </label>
                    <input
                      required
                      placeholder="sharma-ghar"
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value.toLowerCase())}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1.5">
                      Password
                    </label>
                    <input
                      required
                      type="password"
                      placeholder="••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="pt-2 border-t border-line space-y-4">
                  {memberFields}
                </div>
                {error && (
                  <p className="rounded-xl bg-seal/10 px-4 py-2.5 text-sm text-seal">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-seal py-3.5 text-sm font-medium text-white hover:bg-seal-hover disabled:opacity-60 transition-colors mt-2"
                >
                  {loading ? "Opening..." : "Create family box"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyKeyword} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-muted mb-1.5">
                    Family keyword
                  </label>
                  <input
                    required
                    placeholder="sharma-ghar"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value.toLowerCase())}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1.5">
                    Password
                  </label>
                  <input
                    required
                    type="password"
                    placeholder="••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                  />
                </div>
                {error && (
                  <p className="rounded-xl bg-seal/10 px-4 py-2.5 text-sm text-seal">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-seal py-3.5 text-sm font-medium text-white hover:bg-seal-hover disabled:opacity-60 transition-colors mt-2"
                >
                  {loading ? "Checking..." : "Continue →"}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function EnterPage() {
  return (
    <main className="min-h-screen flex items-center px-6 py-12">
      <Suspense fallback={<p className="mx-auto text-sm text-muted">Loading...</p>}>
        <EnterForm />
      </Suspense>
    </main>
  );
}
