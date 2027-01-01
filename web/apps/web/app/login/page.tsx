import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/components/sign-in-form";
import { redirectIfAuthenticated } from "@/lib/auth-session";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to RailLine to manage bookings and tickets.",
};

export default async function LoginPage() {
  // Prevent authenticated users from accessing guest-only auth pages.
  await redirectIfAuthenticated();

  return (
    <section className="px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-md flex-col gap-8">
        <Suspense>
          <SignInForm />
        </Suspense>
      </div>
    </section>
  );
}
