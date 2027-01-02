import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Manage Schedules",
}

export default async function AdminSchedulesPage() {
  await requireRole(["admin"])

  return (
    <DashboardShell
      title="Manage Schedules"
      description="Publish and adjust timetables across all routes and trains."
      roleLabel="Admin"
    />
  )
}
