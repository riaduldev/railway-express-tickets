import type { Metadata } from "next";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to RailLine to manage bookings and tickets.",
};

export default function LoginPage() {
  return (
    <section className="px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-md flex-col gap-8">
        <SignInForm />
      </div>
    </section>
  );
}
