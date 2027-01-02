"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "@/lib/auth.client"
import { getUserRole, getDashboardLinks } from "@/lib/auth-roles"
import { Menu, ShieldCheck, User, Users, Wrench, X } from "lucide-react"

// Icons for the known dashboard nav hrefs; keeps the nav declarative.
const ICONS: Record<string, typeof ShieldCheck> = {
  "/dashboard/admin": ShieldCheck,
  "/dashboard/passenger": User,
  "/dashboard/operator": Wrench,
  "/dashboard/admin/users/role": Users,
}

export function DashboardNav() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const { data: session } = useSession()

  // Role-based links: only signed-in users get links, and each role
  // only sees its own dashboard (admins also see the role management page).
  const role = session ? getUserRole(session.user) : undefined
  const links = role ? getDashboardLinks(role) : []

  // Close the sidebar with Escape, following the SiteHeader pattern.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open])

  // Signed-in users only; the pages themselves redirect guests to /login.
  if (!role) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="dashboard-nav"
        aria-label={open ? "Close dashboard menu" : "Open dashboard menu"}
        className="inline-flex size-10 items-center justify-center rounded-sm border border-white/20 text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
      >
        {open ? (
          <X className="size-5" aria-hidden="true" />
        ) : (
          <Menu className="size-5" aria-hidden="true" />
        )}
      </button>
      {open ? (
        <aside
          id="dashboard-nav"
          className="w-full shrink-0 rounded-lg border border-white/10 bg-white/[0.03] p-2 lg:w-60"
        >
          <nav aria-label="Dashboard" className="flex flex-col gap-1">
            {links.map((link) => {
              const Icon = ICONS[link.href] ?? ShieldCheck
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={
                    "inline-flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 " +
                    (active
                      ? "bg-emerald-500/10 text-white"
                      : "text-neutral-300 hover:bg-white/5 hover:text-white")
                  }
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  {link.label}
                </Link>
              )
            })}
          </nav>
        </aside>
      ) : null}
    </>
  )
}
