"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, TrainFront } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import Link from "next/link";
import { AuthField } from "@/components/auth-field";
import { PasswordStrengthIndicator } from "@/components/password-strength";
import { authClient } from "@/lib/auth.client";
import { useToast } from "@/components/toast-provider";

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

type FormErrors = { password?: string; confirmPassword?: string };

function validatePassword(password: string): string | undefined {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Z]/.test(password)) return "Password must include an uppercase letter.";
  if (!/[a-z]/.test(password)) return "Password must include a lowercase letter.";
  if (!/\d/.test(password)) return "Password must include a number.";
  return undefined;
}

export function ResetPasswordForm({
  token,
  tokenError,
}: {
  token: string;
  tokenError: string;
}) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [notice, setNotice] = useState<string | null>(null);

  const tokenMissing = !token;
  const tokenInvalid = tokenError === "INVALID_TOKEN" || tokenError === "EXPIRED_TOKEN";
  const blocked = tokenMissing || tokenInvalid;

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!password) next.password = "Password is required.";
    else {
      const strengthError = validatePassword(password);
      if (strengthError) next.password = strengthError;
    }
    if (!confirmPassword) next.confirmPassword = "Please confirm your password.";
    else if (password && confirmPassword !== password) next.confirmPassword = "Passwords do not match.";
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (blocked) return;
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setStatus("submitting");
    setNotice(null);
    try {
      const { error } = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (error) {
        setStatus("idle");
        const msg =
          /invalid|expired|token/i.test(error.message || "")
            ? "This reset link is invalid or has expired. Please request a new one."
            : "Could not reset your password. Please try again.";
        setNotice(msg);
        toast.error(msg);
        return;
      }
      setStatus("success");
      toast.success("Password reset successfully. Please sign in.");
      router.push("/login");
      router.refresh();
    } catch {
      setStatus("idle");
      const msg = "Could not reset your password. Please try again.";
      setNotice(msg);
      toast.error(msg);
    }
  };

  const passwordToggle = (visible: boolean, toggle: () => void, label: string) => (
    <motion.button
      type="button"
      onClick={toggle}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      transition={{ duration: 0.15 }}
      aria-label={label}
      className="rounded-sm p-1.5 text-neutral-500 transition-colors hover:text-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
    >
      {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
    </motion.button>
  );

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
            <h2 className="text-2xl font-bold tracking-tight text-white">Set a new password</h2>
            <p className="text-sm text-neutral-400">Choose a strong password for your account.</p>
          </div>
        </motion.div>

        {blocked ? (
          <motion.div
            variants={itemVariants}
            className="mt-8 rounded-md border border-red-400/20 bg-red-500/[0.06] px-4 py-4 text-sm text-red-100/90"
            role="alert"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-400" aria-hidden="true" />
              <div>
                <p>This password reset link is invalid or has expired.</p>
                <Link
                  href="/forgot-password"
                  className="mt-3 inline-flex font-medium text-emerald-400 hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                >
                  Request a new reset link
                </Link>
              </div>
            </div>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
            <motion.div variants={itemVariants}>
              <AuthField
                id="new-password"
                label="New password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                placeholder="Enter new password"
                icon={<Lock className="size-4" />}
                trailing={passwordToggle(showPassword, () => setShowPassword((v) => !v), showPassword ? "Hide password" : "Show password")}
                error={errors.password}
              />
              {password ? (
                <div className="mt-3">
                  <PasswordStrengthIndicator password={password} />
                </div>
              ) : null}
            </motion.div>
            <motion.div variants={itemVariants}>
              <AuthField
                id="confirm-password"
                label="Confirm password"
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
                placeholder="Re-enter new password"
                icon={<Lock className="size-4" />}
                trailing={passwordToggle(showConfirm, () => setShowConfirm((v) => !v), showConfirm ? "Hide confirm password" : "Show confirm password")}
                error={errors.confirmPassword}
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
                    Resetting password…
                  </>
                ) : (
                  "Reset password"
                )}
              </Button>
            </motion.div>
          </form>
        )}

        {notice ? (
          <motion.div
            variants={itemVariants}
            role="status"
            className="mt-6 flex items-start gap-2.5 rounded-md border border-red-400/20 bg-red-500/[0.06] px-4 py-3 text-sm text-red-100/90"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-400" aria-hidden="true" />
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
