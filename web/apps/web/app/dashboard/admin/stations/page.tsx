import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Manage Stations",
}

export default async function AdminStationsPage() {
  await requireRole(["admin"])

  return (
    <DashboardShell
      title="Manage Stations"
      description="Manage station codes, names, locations, and platform details."
      roleLabel="Admin"
    />
  )
}
