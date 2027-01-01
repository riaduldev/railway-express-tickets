interface DemoDataBannerProps {
  message: string;
}

/** Non-dismissible DEMO DATA notice shown on every user-facing view (N5/FR-1). */
export function DemoDataBanner({ message }: DemoDataBannerProps) {
  return (
    <div
      role="note"
      className="border-b border-emerald-400/20 bg-emerald-950/50 px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-emerald-300"
    >
      {message}
    </div>
  );
}
