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

/**
 * Links shown in the dashboard nav for a given role.
 * Admins also get the user role management page.
 */
export function getDashboardLinks(role: UserRole): DashboardNavLink[] {
  const links: DashboardNavLink[] = [
    {
      href: dashboardPathForRole(role),
      label: `${role.charAt(0).toUpperCase()}${role.slice(1)} Dashboard`,
    },
  ]
  if (role === "admin") {
    links.push({ href: "/dashboard/admin/users/role", label: "Users & Roles" })
  }
  return links
}
