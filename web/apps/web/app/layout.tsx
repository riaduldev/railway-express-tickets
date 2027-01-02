import { Geist, Geist_Mono } from "next/font/google"

import "@workspace/ui/globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { ToastProvider } from "@/components/toast-provider"
import { DemoDataBanner } from "@/components/demo-data-banner"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { SITE_CONFIG } from "@/lib/site-config"
import { cn } from "@workspace/ui/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata = {
  title: {
    default: "RailLine — Express rail, precisely timed (DEMO DATA)",
    template: "%s · RailLine (DEMO)",
  },
  description:
    "Simulated city-center to city-center rail booking experience. Fictional DEMO DATA only; not an official railway service.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", geist.variable)}
    >
      <body suppressHydrationWarning>
        <ThemeProvider>
          <ToastProvider>
            <div className="flex min-h-svh flex-col overflow-x-clip bg-[#0b0b0b] text-neutral-100">
              <DemoDataBanner message={SITE_CONFIG.demoNotice} />
              <SiteHeader
                brand={SITE_CONFIG.brand}
                links={SITE_CONFIG.navLinks}
                actions={SITE_CONFIG.actions}
              />
              <main id="main-content" className="flex-1">
                {children}
              </main>
              <SiteFooter />
            </div>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
