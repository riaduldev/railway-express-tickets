import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Manage Users",
}

export default async function AdminUsersPage() {
  await requireRole(["admin"])

  return (
    <DashboardShell
      title="Manage Users"
      description="View and manage registered accounts across the platform."
      roleLabel="Admin"
    />
  )
}
