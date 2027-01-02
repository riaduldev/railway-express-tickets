import type { ReactNode } from "react";

interface DashboardShellProps {
  title: string;
  description: string;
  roleLabel: string;
  children?: ReactNode;
}

export function DashboardShell({ title, description, roleLabel, children }: DashboardShellProps) {
  return (
    <section className="px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <div className="mx-auto max-w-5xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-400">
          {roleLabel} dashboard
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-300">{description}</p>

        <div className="mt-10 rounded-lg border border-white/10 bg-white/[0.03] p-6">
          {children ?? (
            <p className="text-sm text-neutral-400">
              This dashboard is ready for role-specific features. No additional modules have been added yet.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
