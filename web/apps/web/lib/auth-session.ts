import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { dashboardPathForRole, getUserRole, type UserRole } from "@/lib/auth-roles";

export async function getServerSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function requireServerSession() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function requireRole(allowed: UserRole[]) {
  const session = await requireServerSession();
  const role = getUserRole(session.user);
  if (!allowed.includes(role)) {
    // Send users to their own dashboard instead of exposing other-role pages.
    redirect(dashboardPathForRole(role));
  }
  return { session, role };
}

export async function redirectIfAuthenticated() {
  const session = await getServerSession();
  if (session) {
    redirect(dashboardPathForRole(getUserRole(session.user)));
  }
}
