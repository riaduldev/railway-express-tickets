import type { Metadata } from "next"
import { requireRole } from "@/lib/auth-session"
import { db } from "@/lib/auth"
import { toUserRecord, type UserRecord } from "@/lib/user-records"
import { UserRoleManager } from "@/components/user-role-manager"

export const metadata: Metadata = {
  title: "Users & Roles",
}

async function listUsers(): Promise<UserRecord[]> {
  const docs = await db.collection("user").find({}).toArray()
  return docs
    .map((doc) => toUserRecord(doc))
    .filter((user): user is UserRecord => user !== null)
}

export default async function UserRolePage() {
  // Role Management is admin-only on the server. Non-admins are
  // redirected to their own dashboard; the API route re-checks too.
  await requireRole(["admin"])

  const users = await listUsers()

  return <UserRoleManager users={users} />
}
