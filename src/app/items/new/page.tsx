import { redirect } from "next/navigation";
import { CreateItemForm } from "@/components/items/CreateItemForm";
import { getServerSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "List an Item",
  robots: { index: false, follow: false },
};

export default async function NewItemPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/signin?returnTo=%2Fitems%2Fnew");
  }

  return <CreateItemForm />;
}
