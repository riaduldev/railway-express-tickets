"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, TrainFront, User, X } from "lucide-react";
import type { NavLink } from "@/lib/site-config";
import { authClient, useSession } from "@/lib/auth.client";
import { dashboardPathForRole, getUserRole } from "@/lib/auth-roles";
import { useToast } from "@/components/toast-provider";

interface SiteHeaderProps {
  brand: { name: string; href: string };
  links: readonly NavLink[];
  actions: readonly { label: string; href: string; variant?: "outline" | "primary" }[];
}

function actionClasses(variant: "outline" | "primary" | undefined) {
  const base =
    "inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-sm px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 lg:px-4";
  return variant === "primary"
    ? `${base} bg-[#0d6b50] text-white hover:bg-[#0f8061]`
    : `${base} border border-white/25 text-white hover:bg-white/10`;
}

function roleLabel(role: string) {
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export function SiteHeader({ brand, links, actions }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const { toast } = useToast();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    if (!menuOpen && !profileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, profileOpen]);

  useEffect(() => {
    if (!profileOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [profileOpen]);

  const handleSignOut = async () => {
    const { error } = await authClient.signOut();
    if (error) {
      toast.error(error.message || "Could not sign out. Please try again.");
      return;
    }
    setProfileOpen(false);
    setMenuOpen(false);
    toast.success("Signed out successfully.");
    router.push("/");
    router.refresh();
  };

  const user = session?.user;
  const role = getUserRole(user);
  const dashboardHref = dashboardPathForRole(role);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0a0a0a]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-sm focus:bg-emerald-400 focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-black"
      >
        Skip to main content
      </a>

      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 max-w-[1440px] items-stretch justify-between px-4 sm:px-6 lg:px-8"
      >
        <Link
          href={brand.href}
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
        >
          <span className="flex size-7 items-center justify-center rounded-sm bg-emerald-500 text-black">
            <TrainFront className="size-4" aria-hidden="true" />
          </span>
          <span>{brand.name}</span>
        </Link>

        <div className="hidden items-stretch md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={`relative flex items-center whitespace-nowrap border-l border-white/10 px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-400 lg:px-5 xl:px-6 ${
                isActive(link.href) ? "bg-white/[0.04] text-white" : "text-neutral-300 hover:bg-white/[0.03] hover:text-white"
              }`}
            >
              {link.label}
              {isActive(link.href) ? (
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-400" />
              ) : null}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {!isPending && user ? (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label="Open user menu"
                className="flex items-center gap-2 rounded-sm border border-white/15 px-2 py-1.5 text-sm text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.image} alt="" className="size-7 rounded-full object-cover" />
                ) : (
                  <span className="flex size-7 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                    <User className="size-4" aria-hidden="true" />
                  </span>
                )}
                <span className="max-w-[7rem] truncate lg:max-w-[10rem]">{user.name || "Account"}</span>
              </button>

              {profileOpen ? (
                <div
                  role="menu"
                  aria-label="User menu"
                  className="absolute right-0 top-full mt-2 w-72 rounded-md border border-white/10 bg-[#121212] p-2 shadow-xl"
                >
                  <div className="border-b border-white/10 px-3 py-3">
                    <p className="truncate text-sm font-medium text-white">{user.name || "Account"}</p>
                    <p className="truncate text-xs text-neutral-400">{user.email}</p>
                    <p className="mt-2 inline-flex rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-400/20">
                      {roleLabel(role)}
                    </p>
                  </div>
                  <div className="py-1">
                    <Link
                      role="menuitem"
                      href={dashboardHref}
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-sm px-3 py-2 text-sm text-neutral-200 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                    >
                      Dashboard
                    </Link>
                    <Link
                      role="menuitem"
                      href="/dashboard/profile"
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-sm px-3 py-2 text-sm text-neutral-200 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                    >
                      Profile
                    </Link>
                  </div>
                  <div className="border-t border-white/10 pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-neutral-200 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : !isPending ? (
            actions.map((action) => (
              <Link key={action.label} href={action.href} className={actionClasses(action.variant)}>
                {action.label}
              </Link>
            ))
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="flex size-10 self-center items-center justify-center rounded-sm border border-white/20 text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 md:hidden"
        >
          {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
        </button>
      </nav>

      {menuOpen ? (
        <div id="mobile-nav" className="border-t border-white/10 bg-[#0d0d0d] px-4 py-3 md:hidden">
          <ul className="flex flex-col">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`block rounded-sm px-3 py-3 text-sm font-medium ${
                    isActive(link.href) ? "bg-white/[0.06] text-emerald-300" : "text-neutral-200 hover:bg-white/5"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 border-t border-white/10 pt-3">
            {!isPending && user ? (
              <div className="space-y-2">
                <div className="flex items-center gap-3 px-3 py-2">
                  {user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.image} alt="" className="size-9 rounded-full object-cover" />
                  ) : (
                    <span className="flex size-9 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                      <User className="size-4" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{user.name || "Account"}</p>
                    <p className="truncate text-xs text-neutral-400">{user.email}</p>
                    <p className="text-[11px] text-emerald-300">{roleLabel(role)}</p>
                  </div>
                </div>
                <Link
                  href={dashboardHref}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-sm px-3 py-2 text-sm text-neutral-200 hover:bg-white/5"
                >
                  Dashboard
                </Link>
                <Link
                  href="/dashboard/profile"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-sm px-3 py-2 text-sm text-neutral-200 hover:bg-white/5"
                >
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-neutral-200 hover:bg-white/5"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            ) : !isPending ? (
              <div className="flex gap-2">
                {actions.map((action) => (
                  <Link
                    key={action.label}
                    href={action.href}
                    onClick={() => setMenuOpen(false)}
                    className={`${actionClasses(action.variant)} flex-1`}
                  >
                    {action.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  );
}
