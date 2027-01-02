"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { useToast } from "@/components/toast-provider"
import { Button } from "@workspace/ui/components/button"
import { Loader2 } from "lucide-react"
import { ROLES, type UserRole } from "@/lib/auth-roles"
import type { UserRecord } from "@/lib/user-records"

interface UserRoleManagerProps {
  users: UserRecord[]
}

export function UserRoleManager({ users }: UserRoleManagerProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [userId, setUserId] = useState("")
  const [newRole, setNewRole] = useState<UserRole>("passenger")
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!userId) {
      toast.error("Choose a user to update.")
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch("/api/admin/users/role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role: newRole }),
      })
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean
        error?: string
      } | null

      if (!response.ok || !payload?.ok) {
        toast.error(
          payload?.error || "Could not update the role. Please try again."
        )
        return
      }

      toast.success(`Role updated to ${newRole}.`)
      setUserId("")
      setNewRole("passenger")
      router.refresh()
    } catch {
      toast.error("Could not reach the server. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.18em] text-emerald-400 uppercase">
          Users &amp; Roles
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Manage user roles
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-300">
          Pick a user, choose operator, admin, or passenger, then save the
          change.
        </p>
      </div>

      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-6">
        <h2 className="text-lg font-semibold text-white">Registered users</h2>
        {users.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-400">No users found.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Registered users</caption>
              <thead>
                <tr className="text-left text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                  <th scope="col" className="pr-4 pb-2">
                    Name
                  </th>
                  <th scope="col" className="pr-4 pb-2">
                    Email
                  </th>
                  <th scope="col" className="pb-2">
                    Current role
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="border-t border-white/5 text-neutral-300"
                  >
                    <td className="py-2 pr-4">{user.name}</td>
                    <td className="py-2 pr-4 text-neutral-400">{user.email}</td>
                    <td className="py-2">{user.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-lg border border-white/10 bg-white/[0.03] p-6"
      >
        <h2 className="text-lg font-semibold text-white">Change a role</h2>
        <p className="mt-1 text-sm text-neutral-400">
          Select a user and the role they should have.
        </p>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="role-user"
              className="text-sm font-medium text-neutral-200"
            >
              User
            </label>
            <select
              id="role-user"
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              className="w-full rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white transition-colors focus:ring-1 focus:ring-emerald-400/40 focus:outline-none"
            >
              <option value="">Select a user</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="role-new"
              className="text-sm font-medium text-neutral-200"
            >
              New role
            </label>
            <select
              id="role-new"
              value={newRole}
              onChange={(event) => setNewRole(event.target.value as UserRole)}
              className="w-full rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white transition-colors focus:ring-1 focus:ring-emerald-400/40 focus:outline-none"
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-6">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="gap-2 rounded-md bg-[#0d6b50] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0f8061] disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Updating…
              </>
            ) : (
              "Update role"
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
