import { redirect } from "next/navigation";
import { requireServerSession } from "@/lib/auth-session";
import { dashboardPathForRole, getUserRole } from "@/lib/auth-roles";

export default async function DashboardIndexPage() {
  const session = await requireServerSession();
  redirect(dashboardPathForRole(getUserRole(session.user)));
}
