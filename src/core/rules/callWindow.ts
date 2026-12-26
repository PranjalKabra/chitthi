import type { CallWindowMatch, Member } from "@/core/types";

const MIN_OVERLAP_MINUTES = 10;

export function findGoodCallWindows(
  currentMember: Member,
  familyMembers: Member[],
  nowMs: number = Date.now()
): CallWindowMatch[] {
  if (currentMember.presenceMode !== "free") return [];

  const myFreeSince = new Date(currentMember.presenceSince).getTime();
  const matches: CallWindowMatch[] = [];

  for (const other of familyMembers) {
    if (other.id === currentMember.id) continue;
    if (other.presenceMode !== "free") continue;

    const otherFreeSince = new Date(other.presenceSince).getTime();
    const bothFreeSince = Math.max(myFreeSince, otherFreeSince);
    const overlapMinutes = Math.floor((nowMs - bothFreeSince) / 60_000);

    if (overlapMinutes >= MIN_OVERLAP_MINUTES) {
      matches.push({ memberA: currentMember, memberB: other, overlapMinutes });
    }
  }

  return matches;
}