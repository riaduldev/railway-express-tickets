import type { Metadata } from "next";
import { requireRole } from "@/lib/auth-session";
import { DashboardShell } from "@/components/dashboard-shell";

export const metadata: Metadata = {
  title: "Passenger Dashboard",
};

export default async function PassengerDashboardPage() {
  const { session } = await requireRole(["passenger"]);

  return (
    <DashboardShell
      title={`Welcome, ${session.user.name || "Passenger"}`}
      description="View and manage your passenger account from here."
      roleLabel="Passenger"
    />
  );
}
