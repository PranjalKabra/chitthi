"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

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

function EnterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const urlTab = params.get("tab") === "join" ? "join" : "create";

  const [tab, setTab] = useState<"create" | "join">(urlTab);

  useEffect(() => {
    setTab(urlTab);
    setError(null);
  }, [urlTab]);
  const [displayName, setDisplayName] = useState("");
  const [keyword, setKeyword] = useState("");
  const [password, setPassword] = useState("");
  const [memberName, setMemberName] = useState("");
  const [city, setCity] = useState("");
  const [role, setRole] = useState<"member" | "elder">("member");
  const [preferredLang, setPreferredLang] = useState("en-IN");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const endpoint = tab === "create" ? "/api/auth/create" : "/api/auth/join";
    const payload =
      tab === "create"
        ? { displayName, keyword, password, memberName, role, city, preferredLang }
        : { keyword, password, memberName, role, city, preferredLang };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      router.push("/box");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-seal transition-colors";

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
        <h1 className="font-serif text-3xl text-ink mb-1">
          {tab === "create" ? "Open your family box" : "Join your family"}
        </h1>
        <p className="text-sm text-muted mb-6">
          {tab === "create"
            ? "One simple keyword & password for everyone."
            : "Enter the keyword your family shared with you."}
        </p>

        {/* Minimal tab switch */}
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
            Join
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === "create" && (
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
          )}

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

          <div className="pt-2 border-t border-line grid grid-cols-2 gap-3">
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
            {loading
              ? "Opening..."
              : tab === "create"
              ? "Create family box"
              : "Enter family box"}
          </button>
        </form>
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