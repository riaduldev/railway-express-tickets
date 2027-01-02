import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Manage Trains",
}

export default async function OperatorTrainsPage() {
  await requireRole(["operator"])

  return (
    <DashboardShell
      title="Manage Trains"
      description="View and manage assigned trains and service availability."
      roleLabel="Operator"
    />
  )
}
