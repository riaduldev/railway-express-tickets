import type { Metadata } from "next";
import { requireRole } from "@/lib/auth-session";
import { DashboardShell } from "@/components/dashboard-shell";

export const metadata: Metadata = {
  title: "Operator Dashboard",
};

export default async function OperatorDashboardPage() {
  const { session } = await requireRole(["operator"]);

  return (
    <DashboardShell
      title={`Welcome, ${session.user.name || "Operator"}`}
      description="Operator tools and controls will appear here."
      roleLabel="Operator"
    />
  );
}
