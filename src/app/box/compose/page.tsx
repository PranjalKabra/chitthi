import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { listFamilyMembers } from "@/lib/db/familyRepo";
import LetterComposer from "@/components/LetterComposer";

export default async function ComposePage() {
  const session = await getSession();
  if (!session) redirect("/enter?tab=join");

  const members = await listFamilyMembers(session.familyId);
  const me = members.find((m) => m.id === session.memberId);
  if (!me) redirect("/enter?tab=join");

  return (
    <main className="min-h-screen bg-paper">
      <LetterComposer me={me} familyMembers={members} />
    </main>
  );
}