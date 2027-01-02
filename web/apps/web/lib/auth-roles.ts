export const ROLES = ["passenger", "operator", "admin"] as const

export type UserRole = (typeof ROLES)[number]

export function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" && (ROLES as readonly string[]).includes(value)
  )
}

export function getUserRole(user: unknown): UserRole {
  if (
    typeof user === "object" &&
    user !== null &&
    "role" in user &&
    isUserRole((user as { role?: unknown }).role)
  ) {
    return (user as { role: UserRole }).role
  }
  // Default to least-privileged role when missing/invalid.
  return "passenger"
}

export function dashboardPathForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/dashboard/admin"
    case "operator":
      return "/dashboard/operator"
    case "passenger":
    default:
      return "/dashboard/passenger"
  }
}

export function isAdmin(role: UserRole): boolean {
  return role === "admin"
}

/** Human-readable role label, e.g. "passenger" -> "Passenger". */
export function roleDisplayName(role: UserRole): string {
  return role.charAt(0).toUpperCase() + role.slice(1)
}

export interface DashboardNavLink {
  href: string
  label: string
}

export interface DashboardNavSection {
  label: string
  links: DashboardNavLink[]
}

/**
 * Links shown in the dashboard nav for a given role.
 * Common links (Help & Support) are appended for every role.
 * Links are grouped so related items sit together.
 * Role Management is strictly admin-only.
 */
export function getDashboardLinks(role: UserRole): DashboardNavSection[] {
  const sections: DashboardNavSection[] = []
  const addSection = (label: string, links: DashboardNavLink[]) => {
    if (links.length > 0) {
      sections.push({ label, links })
    }
  }

  const overviewLink: DashboardNavLink = {
    href: dashboardPathForRole(role),
    label: "Overview",
  }

  switch (role) {
    case "passenger":
      addSection("Dashboard", [overviewLink])
      addSection("Travel & Bookings", [
        { href: "/trains", label: "Find Trains" },
        { href: "/dashboard/passenger/bookings", label: "My Bookings" },
        { href: "/dashboard/passenger/history", label: "Booking History" },
        { href: "/dashboard/passenger/payments", label: "Payment History" },
      ])
      addSection("Account", [
        { href: "/dashboard/profile", label: "My Profile" },
        { href: "/dashboard/settings", label: "Settings" },
      ])
      break
    case "operator":
      addSection("Dashboard", [overviewLink])
      addSection("Operations", [
        { href: "/dashboard/operator/trains", label: "Manage Trains" },
        { href: "/dashboard/operator/schedules", label: "Manage Schedules" },
        { href: "/dashboard/operator/bookings", label: "Manage Bookings" },
        {
          href: "/dashboard/operator/passengers",
          label: "Passenger Management",
        },
      ])
      addSection("Account", [
        { href: "/dashboard/profile", label: "My Profile" },
        { href: "/dashboard/settings", label: "Settings" },
      ])
      break
    case "admin":
      addSection("Dashboard", [overviewLink])
      addSection("Users & Access", [
        { href: "/dashboard/admin/users", label: "Manage Users" },
        { href: "/dashboard/admin/users/role", label: "Role Management" },
      ])
      addSection("Rail Operations", [
        { href: "/dashboard/admin/trains", label: "Manage Trains" },
        { href: "/dashboard/admin/routes", label: "Manage Routes" },
        { href: "/dashboard/admin/stations", label: "Manage Stations" },
        { href: "/dashboard/admin/schedules", label: "Manage Schedules" },
      ])
      addSection("Bookings & Finance", [
        { href: "/dashboard/admin/bookings", label: "Manage Bookings" },
        { href: "/dashboard/admin/payments", label: "Payments" },
        { href: "/dashboard/admin/reports", label: "Reports & Analytics" },
      ])
      addSection("System & Account", [
        { href: "/dashboard/admin/settings", label: "System Settings" },
        { href: "/dashboard/profile", label: "My Profile" },
      ])
      break
  }

  addSection("Support", [{ href: "/help", label: "Help & Support" }])
  return sections
}
