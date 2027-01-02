import type { Metadata } from "next"
import { requireServerSession } from "@/lib/auth-session"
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
  // The page only requires a session for now; the role update
  // itself is still enforced by the API route (admin only).
  await requireServerSession()

  const users = await listUsers()

  return <UserRoleManager users={users} />
}
