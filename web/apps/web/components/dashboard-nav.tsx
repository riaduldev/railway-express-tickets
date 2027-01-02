"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { authClient } from "@/lib/auth.client"
import {
  getDashboardLinks,
  roleDisplayName,
  type UserRole,
} from "@/lib/auth-roles"
import { useToast } from "@/components/toast-provider"
import {
  BarChart3,
  CalendarClock,
  CircleHelp,
  CreditCard,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  Route,
  Settings,
  ShieldCheck,
  Ticket,
  TrainFront,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"

// Icons for the known dashboard nav hrefs; keeps the nav declarative.
const ICONS: Record<string, LucideIcon> = {
  // Overview
  "/dashboard/admin": LayoutDashboard,
  "/dashboard/passenger": LayoutDashboard,
  "/dashboard/operator": LayoutDashboard,
  // Passenger
  "/trains": TrainFront,
  "/dashboard/passenger/bookings": Ticket,
  "/dashboard/passenger/history": History,
  "/dashboard/passenger/payments": CreditCard,
  // Operator
  "/dashboard/operator/trains": TrainFront,
  "/dashboard/operator/schedules": CalendarClock,
  "/dashboard/operator/bookings": Ticket,
  "/dashboard/operator/passengers": Users,
  // Admin
  "/dashboard/admin/users": Users,
  "/dashboard/admin/users/role": ShieldCheck,
  "/dashboard/admin/trains": TrainFront,
  "/dashboard/admin/routes": Route,
  "/dashboard/admin/stations": MapPin,
  "/dashboard/admin/schedules": CalendarClock,
  "/dashboard/admin/bookings": Ticket,
  "/dashboard/admin/payments": CreditCard,
  "/dashboard/admin/reports": BarChart3,
  "/dashboard/admin/settings": Settings,
  // Account & Common
  "/dashboard/profile": User,
  "/dashboard/settings": Settings,
  "/help": CircleHelp,
}

function itemClassName(active: boolean) {
  return (
    "flex w-full items-center gap-2.5 rounded-md border-l-2 px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 " +
    (active
      ? "border-emerald-400 bg-emerald-500/10 text-white"
      : "border-transparent text-neutral-300 hover:bg-white/[0.06] hover:text-white")
  )
}

interface DashboardNavProps {
  role: UserRole
}

export function DashboardNav({ role }: DashboardNavProps) {
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const { toast } = useToast()

  const sections = getDashboardLinks(role)
  const label = roleDisplayName(role)

  // Pick the most specific matching link so only one item is active.
  // E.g. on /dashboard/admin/users/role, "Role Management" wins over
  // the admin "Overview" prefix match.
  const activeHref = sections
    .flatMap((section) => section.links)
    .filter(
      (link) => pathname === link.href || pathname.startsWith(`${link.href}/`)
    )
    .sort((a, b) => b.href.length - a.href.length)[0]?.href

  // Close the mobile drawer with Escape, following the SiteHeader pattern.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open])

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    const { error } = await authClient.signOut()
    if (error) {
      setSigningOut(false)
      toast.error(error.message || "Could not sign out. Please try again.")
      return
    }
    setOpen(false)
    toast.success("Signed out successfully.")
    router.push("/")
    router.refresh()
  }

  return (
    <div className="border-b border-white/10 bg-[#0d0d0d] lg:sticky lg:top-16 lg:h-[calc(100svh-4rem)] lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
      {/* Mobile toolbar */}
      <div className="flex items-center justify-between px-4 py-3 sm:px-6 lg:hidden">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-300 ring-1 ring-emerald-400/20">
            {label}
          </span>
          <span className="text-sm font-medium text-neutral-200">
            Dashboard menu
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="dashboard-nav"
          aria-label={open ? "Close dashboard menu" : "Open dashboard menu"}
          className="inline-flex size-9 items-center justify-center rounded-sm border border-white/20 text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        >
          {open ? (
            <X className="size-4" aria-hidden="true" />
          ) : (
            <Menu className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Navigation sidebar: collapsible on mobile, persistent on desktop */}
      <aside
        id="dashboard-nav"
        className={`${
          open ? "flex" : "hidden"
        } flex-col border-t border-white/10 px-3 py-4 lg:flex lg:h-full lg:border-t-0 lg:px-4 lg:py-6`}
      >
        {/* Desktop role badge */}
        <div className="mb-4 hidden border-b border-white/10 px-3 pb-4 lg:block">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
            Workspace
          </p>
          <p className="mt-2 inline-flex rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-400/20">
            {label}
          </p>
        </div>

        <nav
          aria-label="Dashboard"
          className="flex flex-1 flex-col gap-5 overflow-y-auto"
        >
          {sections.map((section) => (
            <div key={section.label} className="flex flex-col gap-1">
              <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                {section.label}
              </p>
              {section.links.map((link) => {
                const Icon = ICONS[link.href] ?? LayoutDashboard
                const active = activeHref === link.href
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={itemClassName(active)}
                  >
                    <Icon
                      className={`size-4 shrink-0 ${
                        active ? "text-emerald-400" : "text-neutral-400"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{link.label}</span>
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="mt-5 border-t border-white/10 pt-3 lg:mt-auto">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className={`${itemClassName(false)} disabled:pointer-events-none disabled:opacity-60`}
          >
            {signingOut ? (
              <Loader2
                className="size-4 shrink-0 animate-spin text-neutral-400"
                aria-hidden="true"
              />
            ) : (
              <LogOut
                className="size-4 shrink-0 text-neutral-400"
                aria-hidden="true"
              />
            )}
            <span>{signingOut ? "Signing out..." : "Logout"}</span>
          </button>
        </div>
      </aside>
    </div>
  )
}
