import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import { getServerSession } from "@/lib/auth/session";
import { SignOutButton } from "@/features/authentication/components/SignOutButton";
import "@/styles/home-page.css";

export const metadata = {
  title: "Dashboard",
};

const intentLabels: Record<string, string> = {
  borrow: "Borrow Items",
  lend: "Lend an Item",
  swap: "Weekly Swap Game",
  chat: "Messages",
  notifications: "Notifications",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string }>;
}) {
  const params = await searchParams;
  const intent = params.intent && intentLabels[params.intent] ? params.intent : null;

  const session = await getServerSession();
  if (!session) {
    const returnTarget = intent ? `/dashboard?intent=${intent}` : "/dashboard";
    redirect(`/signin?returnTo=${encodeURIComponent(returnTarget)}`);
  }

  return (
    <div className="min-h-screen bg-[#0b100e] text-[#f5f3ee]">
      <HomeNavbar />
      <section className="mx-auto max-w-5xl px-6 pb-16 pt-36 sm:px-8">
      <div className="glass-panel flex flex-col justify-between gap-6 rounded-3xl p-8 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          {session.photoURL ? (
            <img
              src={session.photoURL}
              alt={session.displayName}
              className="h-14 w-14 rounded-full border border-white/15 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] font-[family-name:var(--font-jakarta)] text-lg font-bold text-[#d99b52]">
              {session.displayName.charAt(0).toUpperCase()}
            </div>
          )}

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#d99b52]">
              Authenticated via Google
            </p>
            <h1 className="mt-1 font-[family-name:var(--font-jakarta)] text-2xl font-semibold text-[#f5f3ee]">
              {session.displayName}
            </h1>
            <p className="text-sm text-[#a3b0aa]">{session.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7ea384]/30 bg-[#7ea384]/10 px-3.5 py-1.5 text-xs font-semibold text-[#7ea384]">
            <ShieldCheck className="h-3.5 w-3.5" />
            {session.role}
          </span>
          <SignOutButton />
        </div>
      </div>

      {intent ? (
        <div className="mt-6 rounded-2xl border border-[#d99b52]/30 bg-[#d99b52]/10 px-5 py-4 text-sm text-[#ecc086]">
          Resumed workspace view for <strong>{intentLabels[intent]}</strong>.
          No transaction is ever executed automatically—availability and
          permissions will be revalidated before confirmation.
        </div>
      ) : null}

      <div className="mt-8 rounded-3xl border border-white/[0.08] bg-[#121916] p-8">
        <h2 className="font-[family-name:var(--font-jakarta)] text-lg font-semibold text-[#f5f3ee]">
          Antlers 3.0 Workspace Ready
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a3b0aa]">
          Your Google session is verified server-side via HTTP-only Firebase
          session cookies. Lending, Borrowing, Swap Game, Chat, and Moderation
          modules will be mounted here in Phase 4 once the foundation build is
          verified.
        </p>
      </div>
      </section>
    </div>
  );
}
