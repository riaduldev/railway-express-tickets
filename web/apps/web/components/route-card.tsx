import Link from "next/link";
import { ArrowRight, Clock, Repeat, TrainFront } from "lucide-react";
import type { PopularRoute } from "@/lib/routes-data";

interface RouteCardProps {
  route: PopularRoute;
}

export function RouteCard({ route }: RouteCardProps) {
  return (
    <article className="group flex h-full flex-col rounded-lg border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-emerald-400/40 hover:bg-white/[0.05]">
      <div className="flex items-center gap-3 text-sm font-semibold text-white">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-400/20">
          <TrainFront className="size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-base">
            {route.fromCity} <span aria-hidden="true" className="text-emerald-400">→</span> {route.toCity}
          </span>
          <span className="block truncate text-xs font-normal text-neutral-400">
            {route.fromStation} · {route.toStation}
          </span>
        </span>
      </div>

      <dl className="mt-5 space-y-2.5 text-sm text-neutral-300">
        <div className="flex items-center gap-2.5">
          <Clock className="size-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <dt className="sr-only">Duration</dt>
          <dd>{route.duration}</dd>
        </div>
        <div className="flex items-center gap-2.5">
          <Repeat className="size-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <dt className="sr-only">Frequency</dt>
          <dd>{route.frequency}</dd>
        </div>
        <p className="pt-1 text-xs leading-relaxed text-neutral-500">{route.classes}</p>
      </dl>

      <Link
        href="/trains"
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 transition-colors hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        aria-label={`Search trains from ${route.fromCity} to ${route.toCity}`}
      >
        Search this route
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </article>
  );
}
