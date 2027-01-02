import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Payment History",
}

export default async function PassengerPaymentsPage() {
  await requireRole(["passenger"])

  return (
    <DashboardShell
      title="Payment History"
      description="Track your simulated payment transactions and refund statuses."
      roleLabel="Passenger"
    />
  )
}
