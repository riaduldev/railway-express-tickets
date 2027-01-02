import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "My Bookings",
}

export default async function PassengerBookingsPage() {
  await requireRole(["passenger"])

  return (
    <DashboardShell
      title="My Bookings"
      description="View and manage your active and upcoming train bookings."
      roleLabel="Passenger"
    />
  )
}
