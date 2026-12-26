export type PresenceMode = "free" | "study" | "working"| "aarti";
export type MemberRole = "member" | "elder";
export type DeliveryType = "instant" | "evening_post" | "milestone";

export interface Family {
  id: string;
  keyword: string;
  displayName: string;
  inviteToken: string;
  createdAt: string;
}

export interface Member {
  id: string;
  familyId: string;
  name: string;
  role: MemberRole;
  city: string | null;
  preferredLang: string;
  presenceMode: PresenceMode;
  presenceSince: string;
  presenceUntil: string | null;
  voiceCloneConsent: boolean;
  createdAt: string;
}

export interface CallWindowMatch {
  memberA: Member;
  memberB: Member;
  overlapMinutes: number;
}