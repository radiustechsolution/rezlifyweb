import type { Metadata } from "next";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { AdminVerifications } from "@/components/admin/AdminVerifications";
import { requireStaff } from "@/lib/server/staff";

export const metadata: Metadata = {
  title: "Verifications · Moderation",
  robots: { index: false, follow: false },
};

export default async function AdminVerificationsPage() {
  const staff = await requireStaff("/admin/verifications");

  return (
    <div className="container-x py-6 sm:py-10">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">Moderation</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Getting paid: verifications</h1>
        <p className="mt-1 text-sm text-muted">
          Signed in as {staff.name} · {staff.role === "admin" ? "Admin" : "Moderator"}
        </p>
        <AdminTabs isAdmin={staff.role === "admin"} />
      </div>

      <AdminVerifications />
    </div>
  );
}
