import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Reports & Analytics",
}

export default async function AdminReportsPage() {
  await requireRole(["admin"])

  return (
    <DashboardShell
      title="Reports & Analytics"
      description="Review booking trends, occupancy metrics, and operational summaries."
      roleLabel="Admin"
    />
  )
}
