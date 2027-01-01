export const ROLES = ["passenger", "operator", "admin"] as const;

export type UserRole = (typeof ROLES)[number];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function getUserRole(user: unknown): UserRole {
  if (
    typeof user === "object" &&
    user !== null &&
    "role" in user &&
    isUserRole((user as { role?: unknown }).role)
  ) {
    return (user as { role: UserRole }).role;
  }
  // Default to least-privileged role when missing/invalid.
  return "passenger";
}

export function dashboardPathForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/dashboard/admin";
    case "operator":
      return "/dashboard/operator";
    case "passenger":
    default:
      return "/dashboard/passenger";
  }
}

export function isAdmin(role: UserRole): boolean {
  return role === "admin";
}
