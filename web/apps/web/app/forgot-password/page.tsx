import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/forgot-password-form";
import { redirectIfAuthenticated } from "@/lib/auth-session";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Reset your RailLine account password.",
};

export default async function ForgotPasswordPage() {
  await redirectIfAuthenticated();

  return (
    <section className="px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-md flex-col gap-8">
        <ForgotPasswordForm />
      </div>
    </section>
  );
}
