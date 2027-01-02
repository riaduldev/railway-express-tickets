import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Passenger Management",
}

export default async function OperatorPassengersPage() {
  await requireRole(["operator"])

  return (
    <DashboardShell
      title="Passenger Management"
      description="View passenger manifests and reservation statuses."
      roleLabel="Operator"
    />
  )
}
