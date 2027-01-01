"use client";

import { useState, type FormEvent } from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { AlertCircle, Loader2, Mail, TrainFront } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import Link from "next/link";
import { AuthField } from "@/components/auth-field";
import { authClient } from "@/lib/auth.client";

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordForm() {
  const reduceMotion = useReducedMotion();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Email is required.");
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(undefined);
    setStatus("submitting");
    setNotice(null);
    try {
      const { error: apiError } = await authClient.requestPasswordReset({
        email: trimmed,
        redirectTo: "/login",
      });
      if (apiError) {
        setStatus("idle");
        setNotice(
          apiError.message ||
            "Password reset is not available right now. Please contact support.",
        );
        return;
      }
      setStatus("success");
      setNotice(
        "If an account exists for this email, a reset link will be sent. (Email delivery must be configured on the server.)",
      );
    } catch {
      setStatus("idle");
      setNotice("Password reset is not available right now. Please contact support.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <motion.div
        variants={containerVariants}
        initial={reduceMotion ? false : "hidden"}
        animate="show"
        className="rounded-lg border border-white/10 bg-white/[0.03] p-6 sm:p-8"
      >
        <motion.div variants={itemVariants} className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-400/20">
            <TrainFront className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white">Reset your password</h2>
            <p className="text-sm text-neutral-400">Enter your email and we&apos;ll send a reset link.</p>
          </div>
        </motion.div>

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          <motion.div variants={itemVariants}>
            <AuthField
              id="reset-email"
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              autoComplete="email"
              placeholder="you@example.com"
              icon={<Mail className="size-4" />}
              error={error}
            />
          </motion.div>
          <motion.div variants={itemVariants}>
            <Button
              type="submit"
              disabled={status === "submitting" || status === "success"}
              className="w-full justify-center gap-2 rounded-md bg-[#0d6b50] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0f8061] disabled:opacity-60"
            >
              {status === "submitting" ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Sending…
                </>
              ) : (
                "Send reset link"
              )}
            </Button>
          </motion.div>
        </form>

        {notice ? (
          <motion.div
            variants={itemVariants}
            role="status"
            className="mt-6 flex items-start gap-2.5 rounded-md border border-emerald-400/20 bg-emerald-500/[0.06] px-4 py-3 text-sm text-emerald-100/90"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <span>{notice}</span>
          </motion.div>
        ) : null}

        <motion.p variants={itemVariants} className="mt-6 text-center text-sm text-neutral-400">
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-medium text-emerald-400 transition-colors hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            Back to sign in
          </Link>
        </motion.p>
      </motion.div>
    </div>
  );
}
