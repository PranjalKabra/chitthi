import type { DeliveryType } from "@/core/types";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // +05:30

/**
 * Returns the ISO timestamp for the next 9:00 PM IST.
 * If it's already past 9:00 PM IST today, schedules for tomorrow 9:00 PM IST.
 */
export function getNextEveningPostIso(nowMs: number = Date.now()): string {
  const istNow = new Date(nowMs + IST_OFFSET_MS);
  const year = istNow.getUTCFullYear();
  const month = istNow.getUTCMonth();
  const day = istNow.getUTCDate();

  let targetIstMs = Date.UTC(year, month, day, 21, 0, 0, 0);
  if (istNow.getTime() >= targetIstMs) {
    targetIstMs += 24 * 60 * 60 * 1000;
  }

  return new Date(targetIstMs - IST_OFFSET_MS).toISOString();
}
export function istLocalInputToIso(localDateTime: string): string {
  // Handle both "YYYY-MM-DDTHH:mm" and legacy "YYYY-MM-DD"
  const normalized = localDateTime.includes("T")
    ? `${localDateTime}:00+05:30`
    : `${localDateTime}T09:00:00+05:30`;
  return new Date(normalized).toISOString();
}

export function resolveDeliverAt(input: {
  deliveryType: DeliveryType;
  scheduledAt?: string | null;   // "YYYY-MM-DDTHH:mm"
  nowMs?: number;
}): string {
  const nowMs = input.nowMs ?? Date.now();

  if (input.deliveryType === "evening_post" || input.deliveryType === "milestone") {
    if (input.scheduledAt) {
      return istLocalInputToIso(input.scheduledAt);
    }
    return getNextEveningPostIso(nowMs);
  }

  return new Date(nowMs).toISOString();
}

export function isLetterDelivered(
  deliverAtIso: string,
  nowMs: number = Date.now()
): boolean {
  return new Date(deliverAtIso).getTime() <= nowMs;
}