"use client";

import { useState } from "react";
import Link from "next/link";
import { Feather, MailOpen, Clock } from "lucide-react";
import type { InboxLetter, SentLetter } from "@/core/types";
import EnvelopeCard from "@/components/envelope/EnvelopeCard";

function formatScheduledLabel(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

export default function Letterbox({
  initialInbox,
  initialSent,
}: {
  initialInbox: InboxLetter[];
  initialSent: SentLetter[];
}) {
  const [tab, setTab] = useState<"inbox" | "sent">("inbox");
  const [inbox, setInbox] = useState<InboxLetter[]>(initialInbox);

  const sealedCount = inbox.filter((l) => !l.openedAt).length;

  function handleOpened(id: string, openedAt: string, body: string) {
    setInbox((prev) =>
      prev.map((l) =>
        l.id === id ? { ...l, openedAt, body, isDelivered: true } : l
      )
    );
  }

  return (
    <section className="max-w-3xl mx-auto px-6 pb-16 space-y-5">
      {/* Header + Write CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-ink">
            Letterbox
            {sealedCount > 0 && (
              <span className="ml-2 inline-flex items-center rounded-full bg-seal/10 px-2.5 py-0.5 text-xs font-sans font-medium text-seal align-middle">
                {sealedCount} sealed
              </span>
            )}
          </h2>
          <p className="text-xs text-muted">
            Tap any wax seal to open your envelope.
          </p>
        </div>

        <Link
          href="/box/compose"
          className="inline-flex items-center gap-2 rounded-full bg-seal px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-seal-hover transition-colors"
        >
          <Feather className="h-4 w-4" />
          Write a letter
        </Link>
      </div>

      {/* Inbox / Sent switcher */}
      <div className="inline-flex rounded-full border border-line bg-card p-1 text-xs">
        <button
          type="button"
          onClick={() => setTab("inbox")}
          className={`rounded-full px-4 py-1.5 font-medium transition-colors ${
            tab === "inbox" ? "bg-paper text-ink shadow-xs" : "text-muted"
          }`}
        >
          Inbox ({inbox.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("sent")}
          className={`rounded-full px-4 py-1.5 font-medium transition-colors ${
            tab === "sent" ? "bg-paper text-ink shadow-xs" : "text-muted"
          }`}
        >
          Sent ({initialSent.length})
        </button>
      </div>

      {/* Content */}
      {tab === "inbox" ? (
        inbox.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line bg-card/60 p-10 text-center">
            <p className="font-serif text-lg text-ink">No letters yet</p>
            <p className="text-sm text-muted mt-1">
              Write the first Chitthi for your family—even a two-line note warms someone’s day.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {inbox.map((letter) => (
              <EnvelopeCard
                key={letter.id}
                letter={letter}
                onOpened={handleOpened}
              />
            ))}
          </div>
        )
      ) : initialSent.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-card/60 p-10 text-center">
          <p className="font-serif text-lg text-ink">Nothing sent yet</p>
          <p className="text-sm text-muted mt-1">
            Letters you send will show here with delivery & read status.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {initialSent.map((letter) => {
            const openedRecipients = letter.recipients.filter((r) => r.openedAt);
            return (
              <div
                key={letter.id}
                className="rounded-2xl border border-line bg-card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="min-w-0">
                  <h3 className="font-serif text-lg text-ink truncate">
                    {letter.subject || "A letter for family"}
                  </h3>
                  <p className="text-xs text-muted mt-1">
                    To: {letter.recipients.map((r) => r.name).join(", ")}
                  </p>
                  <p className="text-[11px] text-muted mt-0.5">
                    Sent {formatScheduledLabel(letter.createdAt)} IST
                  </p>
                  {openedRecipients.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5">
                      {openedRecipients.map((r) => (
                        <span
                          key={r.id}
                          className="inline-flex items-center gap-1 text-[11px] text-free"
                        >
                          <MailOpen className="h-3 w-3" />
                          {r.name} opened {formatScheduledLabel(r.openedAt!)} IST
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <span className="inline-flex items-center gap-1 text-xs text-muted">
                    {openedRecipients.length > 0 ? (
                      <>
                        <MailOpen className="h-3.5 w-3.5 text-free" />
                        {openedRecipients.length}/{letter.recipients.length} opened
                      </>
                    ) : (
                      <>
                        <Clock className="h-3.5 w-3.5 text-warm" />
                        {letter.deliveryType === "instant"
                          ? "Sealed"
                          : `Scheduled for ${formatScheduledLabel(letter.deliverAt)} IST`}
                      </>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}