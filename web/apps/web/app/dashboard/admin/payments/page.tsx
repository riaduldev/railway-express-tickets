import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Payments",
}

export default async function AdminPaymentsPage() {
  await requireRole(["admin"])

  return (
    <DashboardShell
      title="Payments"
      description="Monitor simulated payment logs, failures, and refund records."
      roleLabel="Admin"
    />
  )
}
