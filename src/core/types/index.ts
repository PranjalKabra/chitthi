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

export interface Letter {
  id: string;
  familyId: string;
  senderId: string;
  subject: string | null;
  body: string;
  originalLang: string;
  sticker: string;
  audioPath: string | null;
  deliveryType: DeliveryType;
  deliverAt: string;
  milestoneLabel: string | null;
  createdAt: string;
}

export interface InboxLetter extends Letter {
  senderName: string;
  senderCity: string | null;
  openedAt: string | null; // null = wax seal intact!
  isDelivered: boolean;    // false = still in transit / time-locked
}

export interface SentLetter extends Letter {
  recipients: { id: string; name: string; openedAt: string | null }[];
}

export interface MealSnap {
  id: string;
  familyId: string;
  memberId: string;
  memberName: string;
  memberCity: string | null;
  photoPath: string;   // relative key like "familyId/uuid.jpg" (S3-portable!)
  photoUrl: string;    // temporary signed URL returned by our server
  caption: string | null;
  createdAt: string;
}