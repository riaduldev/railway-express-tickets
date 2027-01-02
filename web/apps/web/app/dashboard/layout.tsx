import { DashboardNav } from "@/components/dashboard-nav"

/**
 * Shared layout for every /dashboard/* route.
 *
 * It renders the collapsible dashboard nav; each page keeps its
 * own session/role guard.
 */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-10 lg:flex-row lg:gap-12">
      <DashboardNav />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
