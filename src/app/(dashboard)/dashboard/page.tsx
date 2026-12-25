import { redirect } from "next/navigation";
import { UserDashboardView } from "@/components/dashboard/UserDashboardView";
import { getServerSession } from "@/lib/auth/session";
import { getUserDashboardData } from "@/lib/dashboard/user-dashboard.server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

const VALID_INTENTS = new Set([
  "borrow",
  "lend",
  "swap",
  "chat",
  "notifications",
]);

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string }>;
}) {
  const params = await searchParams;
  const intent =
    params.intent && VALID_INTENTS.has(params.intent) ? params.intent : null;

  const session = await getServerSession();
  if (!session) {
    const returnTarget = intent ? `/dashboard?intent=${intent}` : "/dashboard";
    redirect(`/signin?returnTo=${encodeURIComponent(returnTarget)}`);
  }

  const data = await getUserDashboardData({
    uid: session.uid,
    email: session.email,
    displayName: session.displayName,
    photoURL: session.photoURL,
  });

  return (
    <UserDashboardView
      data={data}
      isAdmin={session.isAdmin}
      role={session.role}
      initialIntent={intent}
    />
  );
}
