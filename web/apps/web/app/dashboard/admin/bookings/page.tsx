import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Manage Bookings",
}

export default async function AdminBookingsPage() {
  await requireRole(["admin"])

  return (
    <DashboardShell
      title="Manage Bookings"
      description="Oversee all ticket reservations, holds, and cancellations."
      roleLabel="Admin"
    />
  )
}
