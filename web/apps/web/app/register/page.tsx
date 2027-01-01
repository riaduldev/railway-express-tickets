import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUpForm } from "@/components/sign-up-form";
import { redirectIfAuthenticated } from "@/lib/auth-session";

export const metadata: Metadata = {
  title: "Sign Up",
  description: "Create a RailLine account.",
};

export default async function RegisterPage() {
  // Prevent authenticated users from accessing guest-only auth pages.
  await redirectIfAuthenticated();

  return (
    <section className="px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-md flex-col gap-8">
        <Suspense>
          <SignUpForm />
        </Suspense>
      </div>
    </section>
  );
}
