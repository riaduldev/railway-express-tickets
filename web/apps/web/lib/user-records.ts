import { getUserRole, type UserRole } from "@/lib/auth-roles"

export interface UserRecord {
  id: string
  name: string
  email: string
  role: UserRole
}

/**
 * Convert a raw Better Auth "user" collection document into a UserRecord.
 * Returns null when the document has no usable id.
 */
export function toUserRecord(doc: unknown): UserRecord | null {
  if (typeof doc !== "object" || doc === null) {
    return null
  }

  const record = doc as Record<string, unknown>
  let id = typeof record.id === "string" ? record.id.trim() : ""
  if (!id && record._id) {
    // Better Auth may store the id on the Mongo _id instead of a string id.
    id = String(record._id)
  }
  if (!id) {
    return null
  }

  const name =
    typeof record.name === "string" && record.name.trim()
      ? record.name
      : typeof record.email === "string" && record.email.trim()
        ? record.email
        : "Unnamed user"

  return {
    id,
    name,
    email: typeof record.email === "string" ? record.email : "",
    role: getUserRole(record),
  }
}
