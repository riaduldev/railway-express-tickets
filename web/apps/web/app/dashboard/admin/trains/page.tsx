import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Manage Trains",
}

export default async function AdminTrainsPage() {
  await requireRole(["admin"])

  return (
    <DashboardShell
      title="Manage Trains"
      description="Configure fleet inventory, train classes, and seat capacities."
      roleLabel="Admin"
    />
  )
}
