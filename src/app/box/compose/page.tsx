import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { listFamilyMembers } from "@/lib/db/familyRepo";
import LetterComposer from "@/components/LetterComposer";

async function ComposeContent() {
  await connection();

  const session = await getSession();
  if (!session) redirect("/enter?tab=join");

  const members = await listFamilyMembers(session.familyId);
  const me = members.find((m) => m.id === session.memberId);
  if (!me) redirect("/enter?tab=join");

  return (
    <div className={me.role === "elder" ? "elder-view" : ""}>
      <LetterComposer me={me} familyMembers={members} />
    </div>
  );
}

export default function ComposePage() {
  return (
    <main className="min-h-screen bg-paper">
      <Suspense
        fallback={
          <div className="max-w-3xl mx-auto px-6 py-20 text-center text-sm text-muted">
            Preparing your notepad...
          </div>
        }
      >
        <ComposeContent />
      </Suspense>
    </main>
  );
}
