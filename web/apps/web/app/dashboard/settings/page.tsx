import type { Metadata } from "next"
import { requireServerSession } from "@/lib/auth-session"
import { getUserRole, roleDisplayName } from "@/lib/auth-roles"
import { DashboardShell } from "@/components/dashboard-shell"

export const metadata: Metadata = {
  title: "Settings",
}

export default async function DashboardSettingsPage() {
  const session = await requireServerSession()
  const role = getUserRole(session.user)

  return (
    <DashboardShell
      title="Settings"
      description="Manage your account preferences and notification settings."
      roleLabel={roleDisplayName(role)}
    />
  )
}
