"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail, TrainFront } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import Link from "next/link";
import { AuthField } from "@/components/auth-field";
import { RememberMe } from "@/components/remember-me";
import { GoogleButton } from "@/components/google-button";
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

type FormErrors = { email?: string; password?: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const err = searchParams.get("error");
    if (err === "google" || err === "OAuthAccountNotLinked" || err === "access_denied") {
      const msg = "Google sign-in is not configured or was cancelled. Please use email and password, or ask the administrator to configure Google OAuth.";
      setNotice(msg);
      toast.error(msg);
    } else if (err) {
      setNotice("Sign-in could not be completed. Please try again.");
      toast.error("Sign-in could not be completed. Please try again.");
    }
  }, [searchParams, toast]);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!email.trim()) {
      next.email = "Email is required.";
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!password) {
      next.password = "Password is required.";
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }
    setStatus("submitting");
    setNotice(null);
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe,
        callbackURL: "/dashboard",
      });
      if (error) {
        setStatus("idle");
        const msg = error.message || "Sign-in failed. Please check your details and try again.";
        setNotice(msg);
        toast.error(msg);
        return;
      }
      setStatus("success");
      toast.success("Signed in successfully.");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setStatus("idle");
      const msg = "Sign-in failed. Please try again.";
      setNotice(msg);
      toast.error(msg);
    }
  };

  const handleGoogleClick = async () => {
    setNotice(null);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: "/login?error=google",
      });
      if (result?.error) {
        const msg = result.error.message || "";
        if (/provider|google|configur/i.test(msg)) {
          const m = "Google sign-in is not configured yet. Please use email and password, or contact the administrator.";
          setNotice(m);
          toast.error(m);
        } else {
          const m = msg || "Google sign-in failed. Please try again.";
          setNotice(m);
          toast.error(m);
        }
        return;
      }

      const redirectUrl = (result?.data as { url?: string } | undefined)?.url;
      if (redirectUrl) {
        window.location.href = redirectUrl;
      }
    } catch {
      const m = "Google sign-in is not available right now. Please try again later.";
      setNotice(m);
      toast.error(m);
    }
  };

  const passwordToggle = (
    <motion.button
      type="button"
      onClick={() => setShowPassword((previous) => !previous)}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      transition={{ duration: 0.15 }}
      aria-label={showPassword ? "Hide password" : "Show password"}
      className="rounded-sm p-1.5 text-neutral-500 transition-colors hover:text-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
    >
      {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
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
            <h2 className="text-2xl font-bold tracking-tight text-white">Sign in to RailLine</h2>
            <p className="text-sm text-neutral-400">Welcome back. Sign in to continue your journey.</p>
          </div>
        </motion.div>

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          <motion.div variants={itemVariants}>
            <AuthField
              id="login-email"
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              autoComplete="email"
              placeholder="you@example.com"
              icon={<Mail className="size-4" />}
              error={errors.email}
            />
          </motion.div>
          <motion.div variants={itemVariants}>
            <AuthField
              id="login-password"
              label="Password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              placeholder="Enter your password"
              icon={<Lock className="size-4" />}
              trailing={passwordToggle}
              error={errors.password}
            />
          </motion.div>
          <motion.div variants={itemVariants} className="flex flex-wrap items-center justify-between gap-3">
            <RememberMe checked={rememberMe} onChange={setRememberMe} />
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-emerald-400 transition-colors hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              Forgot password?
            </Link>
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
                  Signing in…
                </>
              ) : status === "success" ? (
                "Signed in"
              ) : (
                "Sign In"
              )}
            </Button>
          </motion.div>
        </form>

        <div aria-hidden="true" className="my-6 flex items-center gap-4">
          <span className="h-px flex-1 bg-white/10" />
          <span className="text-xs font-medium uppercase tracking-widest text-neutral-500">or continue with</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <div className="space-y-4">
          <motion.div variants={itemVariants}>
            <GoogleButton onClick={handleGoogleClick} disabled={status === "submitting"} />
          </motion.div>
          <motion.p variants={itemVariants} className="text-center text-sm text-neutral-400">
            New to RailLine?{" "}
            <Link
              href="/register"
              className="font-medium text-emerald-400 transition-colors hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              Create an account
            </Link>
          </motion.p>
        </div>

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
      </motion.div>
    </div>
  );
}
