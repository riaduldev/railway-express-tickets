import type { Metadata } from "next";
import { requireRole } from "@/lib/auth-session";
import { DashboardShell } from "@/components/dashboard-shell";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function AdminDashboardPage() {
  const { session } = await requireRole(["admin"]);

  return (
    <DashboardShell
      title={`Welcome, ${session.user.name || "Admin"}`}
      description="Administrative controls and role management will appear here."
      roleLabel="Admin"
    />
  );
}
