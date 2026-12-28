"use client";

import { useRef, useState } from "react";
import { Camera, Loader2, X, UtensilsCrossed } from "lucide-react";
import type { MealSnap } from "@/core/types";

function formatShortIst(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

/** Shrinks huge phone photos to max 1024px WebP/JPEG (~150KB) for fast uploads on Vercel! */
async function compressImage(file: File): Promise<Blob> {
  if (file.size < 450 * 1024) return file;
  const bitmap = await createImageBitmap(file);
  const maxSide = 1024;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => resolve(blob ?? file),
      "image/jpeg",
      0.8
    );
  });
}

export default function MealBoard({
  initialSnaps,
}: {
  initialSnaps: MealSnap[];
}) {
  const [snaps, setSnaps] = useState<MealSnap[]>(initialSnaps);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSnap, setActiveSnap] = useState<MealSnap | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
    setShowUpload(true);
  }

  function resetModal() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setCaption("");
    setError(null);
    setShowUpload(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) return;
    setUploading(true);
    setError(null);
    try {
      const compressed = await compressImage(selectedFile);
      const form = new FormData();
      form.append("file", compressed, "meal.jpg");
      form.append("caption", caption.trim());

      const res = await fetch("/api/meals", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Upload failed.");
        return;
      }
      setSnaps((prev) => [data.snap, ...prev]);
      resetModal();
    } catch {
      setError("Could not upload meal snap.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="max-w-3xl mx-auto px-6 pb-10 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl text-ink inline-flex items-center gap-2">
            <UtensilsCrossed className="h-4 w-4 text-warm" />
            What are you eating?
          </h2>
          <p className="text-xs text-muted">
            One quick snap from your table—mess dal vs. ghar ka khana.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-4 py-2 text-xs font-medium text-ink hover:border-seal transition-colors"
        >
          <Camera className="h-3.5 w-3.5 text-seal" />
          Share meal
        </button>
      </div>

      {snaps.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card/60 px-6 py-6 text-center">
          <p className="text-sm text-muted">
            No meal snaps yet. Tap <strong>Share meal</strong> to trade today’s plate with family.
          </p>
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {snaps.map((snap) => (
            <button
              key={snap.id}
              type="button"
              onClick={() => setActiveSnap(snap)}
              className="group w-44 shrink-0 text-left rounded-2xl border border-line bg-card overflow-hidden hover:border-seal/50 transition-colors"
            >
              <div className="h-32 w-full bg-paper overflow-hidden">
                <img
                  src={snap.photoUrl}
                  alt={snap.caption || `${snap.memberName}'s meal`}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-3">
                <p className="text-xs font-medium text-ink truncate">
                  {snap.memberName}
                  {snap.memberCity ? ` · ${snap.memberCity}` : ""}
                </p>
                {snap.caption && (
                  <p className="text-[11px] text-muted truncate mt-0.5">
                    {snap.caption}
                  </p>
                )}
                <p className="text-[10px] text-muted/80 mt-1">
                  {formatShortIst(snap.createdAt)} IST
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Upload Caption Modal */}
      {showUpload && previewUrl && (
        <div className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-[2px] flex items-center justify-center p-6">
          <form
            onSubmit={handleSubmit}
            className="relative w-full max-w-sm rounded-3xl border border-line bg-card p-6 shadow-xl space-y-4"
          >
            <button
              type="button"
              onClick={resetModal}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-1.5 text-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="font-serif text-xl text-ink">Share your plate</h3>
            <div className="h-52 w-full rounded-2xl overflow-hidden border border-line bg-paper">
              <img src={previewUrl} alt="Meal preview" className="h-full w-full object-cover" />
            </div>
            <input
              type="text"
              maxLength={120}
              placeholder="e.g. Hostel dal vs. missing Maa’s phulka"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-seal"
            />
            {error && <p className="text-xs text-seal">{error}</p>}
            <button
              type="submit"
              disabled={uploading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-seal py-3 text-sm font-medium text-white hover:bg-seal-hover disabled:opacity-60 transition-colors"
            >
              {uploading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Sharing...</>
              ) : (
                "Post to family board"
              )}
            </button>
          </form>
        </div>
      )}

      {/* Full Photo Lightbox */}
      {activeSnap && (
        <div
          onClick={() => setActiveSnap(null)}
          className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-line bg-card overflow-hidden shadow-2xl"
          >
            <img
              src={activeSnap.photoUrl}
              alt={activeSnap.caption || "Meal photo"}
              className="w-full max-h-[60vh] object-cover bg-paper"
            />
            <div className="p-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted">
                  {activeSnap.memberName}
                  {activeSnap.memberCity ? ` · ${activeSnap.memberCity}` : ""}
                </p>
                {activeSnap.caption && (
                  <p className="font-serif text-lg text-ink mt-1">
                    {activeSnap.caption}
                  </p>
                )}
                <p className="text-[11px] text-muted mt-1">
                  {formatShortIst(activeSnap.createdAt)} IST
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSnap(null)}
                className="rounded-full p-1.5 text-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}