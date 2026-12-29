import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { findFamilyById, listFamilyMembers } from "@/lib/db/familyRepo";
import { findGoodCallWindows } from "@/core/rules/callWindow";
import PresenceBoard from "@/components/PresenceBoard";
import { listInboxForMember, listSentByMember } from "@/lib/db/letterRepo";
import Letterbox from "@/components/LetterBox";
import { listRecentMealSnaps } from "@/lib/db/mealRepo";
import MealBoard from "@/components/MealBoard";

async function BoxContent() {
  // Next.js 16 Cache Components: opt into request-time rendering before Date.now() / cookies()
  await connection();

  const session = await getSession();
  if (!session) redirect("/enter?tab=join");

  const [family, members, inbox, sent, meals] = await Promise.all([
    findFamilyById(session.familyId),
    listFamilyMembers(session.familyId),
    listInboxForMember(session.familyId, session.memberId),
    listSentByMember(session.familyId, session.memberId),
    listRecentMealSnaps(session.familyId),
  ]);

  if (!family) redirect("/enter?tab=create");

  const me = members.find((m) => m.id === session.memberId);
  if (!me) redirect("/enter?tab=join");

  const callWindows = findGoodCallWindows(me, members);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const inviteUrl = `${appUrl}/enter?tab=join&invite=${family.inviteToken}`;

  const instanceKey = `${family.id}-${me.id}`;
  const isElder = me.role === "elder";

  return (
    <div className={isElder ? "elder-view" : ""}>
      <PresenceBoard
        key={`presence-${instanceKey}`}
        family={family}
        initialMe={me}
        initialMembers={members}
        initialCallWindows={callWindows}
        inviteUrl={inviteUrl}
      />
      <MealBoard key={`meals-${instanceKey}`} initialSnaps={meals} />
      <Letterbox
        key={`letters-${instanceKey}`}
        initialInbox={inbox}
        initialSent={sent}
      />
    </div>
  );
}

export default function BoxPage() {
  return (
    <main className="min-h-screen bg-paper">
      <Suspense
        fallback={
          <div className="max-w-3xl mx-auto px-6 py-20 text-center text-sm text-muted">
            Opening your family box...
          </div>
        }
      >
        <BoxContent />
      </Suspense>
    </main>
  );
}
