import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Manage Bookings",
}

export default async function OperatorBookingsPage() {
  await requireRole(["operator"])

  return (
    <DashboardShell
      title="Manage Bookings"
      description="Review and assist with passenger bookings for your services."
      roleLabel="Operator"
    />
  )
}
