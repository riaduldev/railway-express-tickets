"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, TrainFront, X } from "lucide-react";
import type { HeaderAction, NavLink } from "@/lib/site-config";

interface SiteHeaderProps {
  brand: { name: string; href: string };
  links: readonly NavLink[];
  actions: readonly HeaderAction[];
}

function actionClasses(variant: HeaderAction["variant"]) {
  const base =
    "inline-flex h-9 items-center justify-center rounded-sm px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400";
  return variant === "primary"
    ? `${base} bg-[#0d6b50] text-white hover:bg-[#0f8061]`
    : `${base} border border-white/25 text-white hover:bg-white/10`;
}

export function SiteHeader({ brand, links, actions }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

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
              className={`relative flex items-center border-l border-white/10 px-6 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-400 ${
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
          {actions.map((action) => (
            <Link key={action.label} href={action.href} className={actionClasses(action.variant)}>
              {action.label}
            </Link>
          ))}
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
          <div className="mt-3 flex gap-2 border-t border-white/10 pt-3">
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
        </div>
      ) : null}
    </header>
  );
}
