import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { findFamilyById, listFamilyMembers } from "@/lib/db/familyRepo";
import { findGoodCallWindows } from "@/core/rules/callWindow";
import PresenceBoard from "@/components/PresenceBoard";

export default async function BoxPage() {
  const session = await getSession();
  if (!session) redirect("/enter?tab=join");

  const [family, members] = await Promise.all([
    findFamilyById(session.familyId),
    listFamilyMembers(session.familyId),
  ]);

  if (!family) redirect("/enter?tab=create");

  const me = members.find((m) => m.id === session.memberId);
  if (!me) redirect("/enter?tab=join");

  const callWindows = findGoodCallWindows(me, members);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const inviteUrl = `${appUrl}/enter?tab=join&invite=${family.inviteToken}`;

  return (
    <main className="min-h-screen bg-paper">
      <PresenceBoard
        family={family}
        initialMe={me}
        initialMembers={members}
        initialCallWindows={callWindows}
        inviteUrl={inviteUrl}
      />
    </main>
  );
}