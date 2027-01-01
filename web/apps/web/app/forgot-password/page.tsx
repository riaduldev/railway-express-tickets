import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Reset your RailLine account password.",
};

export default function ForgotPasswordPage() {
  return (
    <section className="px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-md">
        <div className="w-full rounded-lg border border-white/10 bg-white/[0.03] p-8 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-white">Forgot password?</h1>
          <p className="mt-3 text-sm text-neutral-400">
            Password reset is not available in this task (UI only).
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex items-center justify-center rounded-md bg-[#0d6b50] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0f8061] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    </section>
  );
}
