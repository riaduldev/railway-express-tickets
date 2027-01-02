import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Booking History",
}

export default async function PassengerHistoryPage() {
  await requireRole(["passenger"])

  return (
    <DashboardShell
      title="Booking History"
      description="Review your past and cancelled train reservations."
      roleLabel="Passenger"
    />
  )
}
