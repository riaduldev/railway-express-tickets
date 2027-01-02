import Link from "next/link";
import { TrainFront } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { SocialIcon } from "@/components/social-icons";
import { FOOTER_CONFIG } from "@/lib/footer-config";

interface SiteFooterProps {
  config?: typeof FOOTER_CONFIG;
  className?: string;
}

const linkClasses =
  "inline-block py-1 text-base text-slate-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:text-lg";

const socialClasses =
  "flex size-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition-colors hover:border-sky-400/50 hover:text-sky-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400";

export function SiteFooter({ config = FOOTER_CONFIG, className }: SiteFooterProps) {
  return (
    <footer className={cn("bg-[#04091a] text-slate-300", className)}>
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand */}
          <div className="md:col-span-2 lg:col-span-4">
            <Link
              href="/"
              className="inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-400 ring-1 ring-sky-400/20">
                <TrainFront className="size-7" aria-hidden="true" />
              </span>
              <span className="text-3xl font-extrabold tracking-tight text-white">
                {config.brand.name}
              </span>
            </Link>

            <p className="mt-6 max-w-md text-base leading-relaxed text-slate-400 sm:text-lg">
              {config.description}
            </p>

            <ul className="mt-8 flex gap-3" aria-label="Social media">
              {config.socials.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className={socialClasses}
                  >
                    <SocialIcon name={social.icon} className="size-5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Link columns */}
          {config.columns.map((column) => (
            <nav
              key={column.id}
              aria-labelledby={`footer-heading-${column.id}`}
              className="lg:col-span-2"
            >
              <h2
                id={`footer-heading-${column.id}`}
                className="text-[15px] font-bold uppercase tracking-wide text-white"
              >
                {column.heading}
              </h2>
              <ul className="mt-5 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className={linkClasses}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          {/* Contact */}
          <div className="md:col-span-2 lg:col-span-4">
            <h2 className="text-[15px] font-bold uppercase tracking-wide text-white">
              Support &amp; Contact
            </h2>
            <ul className="mt-6 space-y-7">
              {config.contacts.map((contact) => {
                const Icon = contact.icon;
                const content = (
                  <>
                    <span className="mt-0.5 shrink-0 text-sky-400">
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block break-words text-lg font-bold text-white sm:text-xl">
                        {contact.value}
                      </span>
                      <span className="mt-1 block text-sm text-slate-500 sm:text-base">
                        {contact.detail}
                      </span>
                    </span>
                  </>
                );

                return (
                  <li key={contact.id} className="flex items-start gap-4">
                    {contact.href ? (
                      <a
                        href={contact.href}
                        className="flex items-start gap-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                      >
                        {content}
                      </a>
                    ) : (
                      content
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">{config.copyright}</p>
          <nav aria-label="Legal">
            <ul className="flex flex-wrap gap-x-8 gap-y-2">
              {config.legal.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:text-base"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
