import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { findFamilyById, listFamilyMembers } from "@/lib/db/familyRepo";
import SundayChitthi from "@/components/SundayChitthi";

async function SundayContent() {
  await connection();

  const session = await getSession();
  if (!session) redirect("/enter?tab=join");

  const [family, members] = await Promise.all([
    findFamilyById(session.familyId),
    listFamilyMembers(session.familyId),
  ]);

  if (!family) redirect("/enter?tab=create");
  const me = members.find((m) => m.id === session.memberId);

  return (
    <div className={me?.role === "elder" ? "elder-view" : ""}>
      <SundayChitthi
        key={`${family.id}-${me?.id ?? "guest"}`}
        familyName={family.displayName}
        preferredLang={me?.preferredLang ?? "en-IN"}
      />
    </div>
  );
}

export default function SundayPage() {
  return (
    <main className="min-h-screen bg-paper">
      <Suspense
        fallback={
          <div className="max-w-4xl mx-auto px-6 py-20 text-center text-sm text-muted">
            Warming up the Sunday Chitthi press...
          </div>
        }
      >
        <SundayContent />
      </Suspense>
    </main>
  );
}
