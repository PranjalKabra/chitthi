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

export function resolveDeliverAt(input: {
  deliveryType: DeliveryType;
  milestoneDate?: string | null; // "YYYY-MM-DD"
  nowMs?: number;
}): string {
  const nowMs = input.nowMs ?? Date.now();

  if (input.deliveryType === "evening_post") {
    return getNextEveningPostIso(nowMs);
  }

  if (input.deliveryType === "milestone" && input.milestoneDate) {
    // Unlock at 9:00 AM IST on the chosen milestone date
    const [y, m, d] = input.milestoneDate.split("-").map(Number);
    const istMorningMs = Date.UTC(y, m - 1, d, 9, 0, 0, 0);
    return new Date(istMorningMs - IST_OFFSET_MS).toISOString();
  }

  return new Date(nowMs).toISOString();
}

export function isLetterDelivered(
  deliverAtIso: string,
  nowMs: number = Date.now()
): boolean {
  return new Date(deliverAtIso).getTime() <= nowMs;
}