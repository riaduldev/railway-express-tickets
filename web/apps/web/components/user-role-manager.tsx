
"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { useToast } from "@/components/toast-provider"
import { Button } from "@workspace/ui/components/button"
import { Loader2 } from "lucide-react"
import { ROLES, roleDisplayName, type UserRole } from "@/lib/auth-roles"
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

      toast.success(`Role updated to ${roleDisplayName(newRole)}.`)

      setUserId("")
      setNewRole("passenger")
      router.refresh()
    } catch {
      toast.error("Could not reach the server. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputClassName =
    "w-full rounded-md border border-white/10 bg-[#141418] px-3 py-3 text-sm text-white transition-colors outline-none focus:border-emerald-400/60 focus:ring-1 focus:ring-emerald-400/40 disabled:cursor-not-allowed disabled:opacity-60"

  return (
    <section className="px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <div className="mx-auto max-w-5xl space-y-8">
      {/* Page Header */}
      <div>
        <p className="text-[11px] font-semibold tracking-[0.18em] text-emerald-400 uppercase">
          Users &amp; Roles
        </p>

        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Manage user roles
        </h1>

        <p className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-400">
          Pick a user, choose operator, admin, or passenger, then save the
          change.
        </p>
      </div>

      {/* Registered Users */}
      <div className="rounded-xl border border-white/10 bg-[#0f0f13] p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Registered users
          </h2>

          <p className="mt-1 text-sm text-neutral-400">
            View registered users and their current roles.
          </p>
        </div>

        {users.length === 0 ? (
          <p className="mt-5 rounded-lg border border-white/5 bg-white/[0.02] p-4 text-sm text-neutral-400">
            No users found.
          </p>
        ) : (
          <div className="-mx-1 mt-5 overflow-x-auto px-1">
            <table className="w-full min-w-[460px] text-sm">
              <caption className="sr-only">Registered users</caption>

              <thead>
                <tr className="border-b border-white/10 text-left text-xs font-semibold tracking-wider text-neutral-400 uppercase">
                  <th scope="col" className="pb-3 pr-4">
                    Name
                  </th>

                  <th scope="col" className="pb-3 pr-4">
                    Email
                  </th>

                  <th scope="col" className="pb-3">
                    Current role
                  </th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-white/5 text-neutral-300 transition-colors hover:bg-white/[0.02]"
                  >
                    <td className="py-3 pr-4 font-medium text-white">
                      {user.name}
                    </td>

                    <td className="py-3 pr-4 text-neutral-400">
                      {user.email}
                    </td>

                    <td className="py-3">
                      <span className="inline-flex rounded-md border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
                        {roleDisplayName(user.role)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Change Role Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-xl border border-white/10 bg-[#0f0f13] p-5 sm:p-6"
      >
        <div>
          <h2 className="text-lg font-semibold text-white">
            Change a role
          </h2>

          <p className="mt-1 text-sm text-neutral-400">
            Select a user and assign their new role.
          </p>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {/* User Select */}
          <div className="space-y-2">
            <label
              htmlFor="role-user"
              className="text-sm font-medium text-neutral-200"
            >
              Select user
            </label>

            <select
              id="role-user"
              name="userId"
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              disabled={isSubmitting || users.length === 0}
              className={inputClassName}
            >
              <option value="" className="bg-[#141418] text-neutral-400">
                Select a user
              </option>

              {users.map((user) => (
                <option
                  key={user.id}
                  value={user.id}
                  className="bg-[#141418] text-white"
                >
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </div>

          {/* Role Select */}
          <div className="space-y-2">
            <label
              htmlFor="role-new"
              className="text-sm font-medium text-neutral-200"
            >
              New role
            </label>

            <select
              id="role-new"
              name="role"
              value={newRole}
              onChange={(event) =>
                setNewRole(event.target.value as UserRole)
              }
              disabled={isSubmitting}
              className={inputClassName}
            >
              {ROLES.map((role) => (
                <option
                  key={role}
                  value={role}
                  className="bg-[#141418] text-white"
                >
                  {roleDisplayName(role)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Submit Button */}
        <div className="mt-6">
          <Button
            type="submit"
            disabled={isSubmitting || users.length === 0 || !userId}
            className="gap-2 rounded-md bg-[#0d6b50] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0f8061] focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f0f13] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                Updating...
              </>
            ) : (
              "Update role"
            )}
          </Button>
        </div>
      </form>
      </div>
    </section>
  )
}
