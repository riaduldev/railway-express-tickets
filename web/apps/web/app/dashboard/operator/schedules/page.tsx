import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Manage Schedules",
}

export default async function OperatorSchedulesPage() {
  await requireRole(["operator"])

  return (
    <DashboardShell
      title="Manage Schedules"
      description="Coordinate departure times, platforms, and route schedules."
      roleLabel="Operator"
    />
  )
}
