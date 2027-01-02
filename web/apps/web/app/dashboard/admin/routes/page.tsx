import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Manage Routes",
}

export default async function AdminRoutesPage() {
  await requireRole(["admin"])

  return (
    <DashboardShell
      title="Manage Routes"
      description="Create and maintain railway corridors, stops, and route definitions."
      roleLabel="Admin"
    />
  )
}
