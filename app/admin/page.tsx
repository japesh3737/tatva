import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { AdminConsole } from "@/components/admin/admin-console";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Operations | Tatva",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  return <AdminConsole currentUser={admin} />;
}
