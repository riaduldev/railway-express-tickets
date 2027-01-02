"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail, TrainFront, User } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import Link from "next/link";
import { AuthField } from "@/components/auth-field";
import { GoogleButton } from "@/components/google-button";
import { PasswordStrengthIndicator } from "@/components/password-strength";
import { ProfileImageUpload } from "@/components/profile-image-upload";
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

type FormErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validatePassword(password: string): string | undefined {
  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include an uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include a lowercase letter.";
  }
  if (!/\d/.test(password)) {
    return "Password must include a number.";
  }
  return undefined;
}

export function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();
  const { toast } = useToast();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [notice, setNotice] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);

  useEffect(() => {
    const err = searchParams.get("error");
    if (err) {
      const msg = "Google sign-up is not configured or was cancelled. Please use email and password, or ask the administrator to configure Google OAuth.";
      setNotice(msg);
      toast.error(msg);
    }
  }, [searchParams, toast]);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!fullName.trim()) {
      next.fullName = "Full name is required.";
    } else if (fullName.trim().length < 2) {
      next.fullName = "Enter your full name.";
    }
    if (!email.trim()) {
      next.email = "Email is required.";
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!password) {
      next.password = "Password is required.";
    } else {
      const passwordError = validatePassword(password);
      if (passwordError) {
        next.password = passwordError;
      }
    }
    if (!confirmPassword) {
      next.confirmPassword = "Please confirm your password.";
    } else if (password && confirmPassword !== password) {
      next.confirmPassword = "Passwords do not match.";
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
      const { error } = await authClient.signUp.email({
        name: fullName.trim(),
        email: email.trim(),
        password,
        // Store uploaded image URL in Better Auth's built-in user.image field.
        ...(imageUrl ? { image: imageUrl } : {}),
        callbackURL: "/dashboard",
      });
      if (error) {
        setStatus("idle");
        const msg = error.message || "Registration failed. Please try again.";
        setNotice(msg);
        toast.error(msg);
        return;
      }
      setStatus("success");
      toast.success("Account created successfully.");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setStatus("idle");
      const msg = "Registration failed. Please try again.";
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
        errorCallbackURL: "/register?error=google",
        // No role is sent; server assigns default passenger role.
      });
      if (result?.error) {
        const msg = result.error.message || "";
        if (/provider|google|configur/i.test(msg)) {
          const m = "Google sign-up is not configured yet. Please use email and password, or contact the administrator.";
          setNotice(m);
          toast.error(m);
        } else {
          const m = msg || "Google sign-up failed. Please try again.";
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
      const m = "Google sign-up is not available right now. Please try again later.";
      setNotice(m);
      toast.error(m);
    }
  };

  const passwordToggle = (visible: boolean, toggle: () => void) => (
    <motion.button
      type="button"
      onClick={toggle}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      transition={{ duration: 0.15 }}
      aria-label={visible ? "Hide password" : "Show password"}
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
            <h2 className="text-2xl font-bold tracking-tight text-white">Create your account</h2>
            <p className="text-sm text-neutral-400">Join RailLine to book tickets and manage your trips.</p>
          </div>
        </motion.div>

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          <motion.div variants={itemVariants}>
            <AuthField
              id="register-full-name"
              label="Full Name"
              type="text"
              value={fullName}
              onChange={setFullName}
              autoComplete="name"
              placeholder="e.g. Shovon"
              icon={<User className="size-4" />}
              error={errors.fullName}
            />
          </motion.div>
          <motion.div variants={itemVariants}>
            <ProfileImageUpload value={imageUrl} onChange={setImageUrl} onUploadingChange={setImageUploading} />
          </motion.div>
          <motion.div variants={itemVariants}>
            <AuthField
              id="register-email"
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
              id="register-password"
              label="Password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              placeholder="Enter your password"
              icon={<Lock className="size-4" />}
              trailing={passwordToggle(showPassword, () => setShowPassword((previous) => !previous))}
              error={errors.password}
            />
          </motion.div>
          {password ? (
            <motion.div variants={itemVariants}>
              <PasswordStrengthIndicator password={password} />
            </motion.div>
          ) : null}
          <motion.div variants={itemVariants}>
            <AuthField
              id="register-confirm-password"
              label="Confirm Password"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              icon={<Lock className="size-4" />}
              trailing={passwordToggle(showConfirmPassword, () => setShowConfirmPassword((previous) => !previous))}
              error={errors.confirmPassword}
            />
          </motion.div>
          <motion.div variants={itemVariants}>
            <Button
              type="submit"
              disabled={status === "submitting" || status === "success" || imageUploading}
              className="w-full justify-center gap-2 rounded-md bg-[#0d6b50] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0f8061] disabled:opacity-60"
            >
              {status === "submitting" ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Creating account…
                </>
              ) : status === "success" ? (
                "Account created"
              ) : (
                "Create Account"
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
            <GoogleButton onClick={handleGoogleClick} disabled={status === "submitting" || status === "success" || imageUploading} />
          </motion.div>
          <motion.p variants={itemVariants} className="text-center text-sm text-neutral-400">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-emerald-400 transition-colors hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              Sign in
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



