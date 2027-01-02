import { DashboardNav } from "@/components/dashboard-nav"
import { getUserRole } from "@/lib/auth-roles"
import { requireServerSession } from "@/lib/auth-session"

/**
 * Shared layout for every /dashboard/* route.
 *
 * Enforces authentication for all dashboard pages; individual pages
 * still enforce their own role checks via requireRole().
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireServerSession()
  const role = getUserRole(session.user)

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col lg:flex-row">
      <DashboardNav role={role} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
