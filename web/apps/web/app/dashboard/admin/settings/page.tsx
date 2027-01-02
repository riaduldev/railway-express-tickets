import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "System Settings",
}

export default async function AdminSettingsPage() {
  await requireRole(["admin"])

  return (
    <DashboardShell
      title="System Settings"
      description="Configure platform-wide booking, hold duration, and system preferences."
      roleLabel="Admin"
    />
  )
}
