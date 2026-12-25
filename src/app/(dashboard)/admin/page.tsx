import { redirect } from "next/navigation";
import { AdminDashboardView } from "@/components/admin/AdminDashboardView";
import { isAllowlistedAdminEmail } from "@/lib/auth/admin-allowlist.server";
import { getServerSession } from "@/lib/auth/session";
import { getAdminDashboardData } from "@/lib/dashboard/admin-dashboard.server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false },
};

const VALID_TABS = new Set([
  "overview",
  "moderation",
  "users",
  "swaps",
  "security",
]);

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/signin?returnTo=%2Fadmin");
  }

  // Strict server-side enforcement: non-allowlisted users can NEVER render /admin
  if (!session.isAdmin || !isAllowlistedAdminEmail(session.email)) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const tab = (
    params.tab && VALID_TABS.has(params.tab) ? params.tab : "overview"
  ) as "overview" | "moderation" | "users" | "swaps" | "security";

  const data = await getAdminDashboardData();

  return (
    <AdminDashboardView
      data={data}
      adminEmail={session.email}
      adminDisplayName={session.displayName}
      initialTab={tab}
    />
  );
}
