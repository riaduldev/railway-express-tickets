"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { Eye, EyeOff, Loader2, Lock, Mail, Save, Shield, User } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { AuthField } from "@/components/auth-field";
import { ProfileImageUpload } from "@/components/profile-image-upload";
import { PasswordStrengthIndicator } from "@/components/password-strength";
import { authClient } from "@/lib/auth.client";
import { useToast } from "@/components/toast-provider";
import type { UserRole } from "@/lib/auth-roles";

interface ProfileFormProps {
  user: {
    name: string;
    email: string;
    image: string | null;
    role: UserRole;
  };
}

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

function validatePassword(password: string): string | undefined {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Z]/.test(password)) return "Password must include an uppercase letter.";
  if (!/[a-z]/.test(password)) return "Password must include a lowercase letter.";
  if (!/\d/.test(password)) return "Password must include a number.";
  return undefined;
}

function roleLabel(role: UserRole) {
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export function ProfileForm({ user }: ProfileFormProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { toast } = useToast();

  const [name, setName] = useState(user.name);
  const [imageUrl, setImageUrl] = useState<string | null>(user.image);
  const [imageUploading, setImageUploading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError("Full name is required.");
      return;
    }
    if (trimmed.length < 2) {
      setNameError("Enter your full name.");
      return;
    }
    setNameError(undefined);
    setSavingProfile(true);
    try {
      const { error } = await authClient.updateUser({
        name: trimmed,
        image: imageUrl,
      });
      if (error) {
        toast.error(error.message || "Could not update profile. Please try again.");
        return;
      }
      toast.success("Profile updated successfully.");
      router.refresh();
    } catch {
      toast.error("Could not update profile. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: { current?: string; next?: string; confirm?: string } = {};
    if (!currentPassword) nextErrors.current = "Current password is required.";
    if (!newPassword) nextErrors.next = "New password is required.";
    else {
      const strengthError = validatePassword(newPassword);
      if (strengthError) nextErrors.next = strengthError;
    }
    if (!confirmPassword) nextErrors.confirm = "Please confirm your new password.";
    else if (newPassword && confirmPassword !== newPassword) nextErrors.confirm = "Passwords do not match.";
    setPasswordErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSavingPassword(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
      if (error) {
        const msg = error.message || "Could not change password.";
        if (/credential|password|not found/i.test(msg)) {
          toast.error("Password change is not available for this account. If you signed in with Google, use Google to manage your password.");
        } else {
          toast.error(msg);
        }
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordErrors({});
      toast.success("Password changed successfully.");
    } catch {
      toast.error("Could not change password. Please try again.");
    } finally {
      setSavingPassword(false);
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
    <section className="px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <motion.div
        variants={container}
        initial={reduceMotion ? false : "hidden"}
        animate="show"
        className="mx-auto max-w-4xl space-y-8"
      >
        <motion.div variants={item}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-400">Account</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">Your profile</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-neutral-300">
            Manage your personal information, profile photo, and password.
          </p>
        </motion.div>

        <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
          <motion.div variants={item} className="min-w-0 rounded-lg border border-white/10 bg-white/[0.03] p-5 sm:p-6">
            <div className="flex items-center gap-4">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-full border border-white/10 bg-white/[0.03]">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageUrl} alt="Profile" className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center bg-emerald-500/10 text-emerald-300">
                    <User className="size-8" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold text-white">{name || user.name || "Your account"}</p>
                <p className="truncate text-sm text-neutral-400">{user.email}</p>
                <p className="mt-2 inline-flex rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-400/20">
                  {roleLabel(user.role)}
                </p>
              </div>
            </div>

            <div className="mt-8 space-y-4 border-t border-white/10 pt-6">
              <div>
                <p className="text-sm font-medium text-neutral-200">Email</p>
                <p className="mt-1 flex min-w-0 items-center gap-2 break-all text-sm text-neutral-400">
                  <Mail className="size-4 shrink-0 text-neutral-500" aria-hidden="true" />
                  <span>{user.email}</span>
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-neutral-200">Role</p>
                <p className="mt-1 flex items-center gap-2 text-sm text-neutral-400">
                  <Shield className="size-4 text-neutral-500" aria-hidden="true" />
                  {roleLabel(user.role)} (managed by administrators)
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div variants={item} className="min-w-0 rounded-lg border border-white/10 bg-white/[0.03] p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-white">Personal information</h2>
            <p className="mt-1 text-sm text-neutral-400">Update your photo and name.</p>

            <form onSubmit={handleSaveProfile} noValidate className="mt-6 space-y-5">
              <ProfileImageUpload
                value={imageUrl}
                onChange={setImageUrl}
                onUploadingChange={setImageUploading}
              />
              <AuthField
                id="profile-name"
                label="Full Name"
                type="text"
                value={name}
                onChange={setName}
                autoComplete="name"
                placeholder="Your full name"
                icon={<User className="size-4" />}
                error={nameError}
              />
              <Button
                type="submit"
                disabled={savingProfile || imageUploading}
                className="w-full justify-center gap-2 rounded-md bg-[#0d6b50] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0f8061] disabled:opacity-60"
              >
                {savingProfile ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="size-4" aria-hidden="true" />
                    Save changes
                  </>
                )}
              </Button>
            </form>
          </motion.div>
        </div>

        <motion.div variants={item} className="rounded-lg border border-white/10 bg-white/[0.03] p-6">
          <h2 className="text-lg font-semibold text-white">Change password</h2>
          <p className="mt-1 text-sm text-neutral-400">
            Use a strong password. If you signed in with Google, password change may not apply.
          </p>

          <form onSubmit={handleChangePassword} noValidate className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2 md:max-w-md">
              <AuthField
                id="current-password"
                label="Current password"
                type={showCurrent ? "text" : "password"}
                value={currentPassword}
                onChange={setCurrentPassword}
                autoComplete="current-password"
                placeholder="Enter current password"
                icon={<Lock className="size-4" />}
                trailing={passwordToggle(showCurrent, () => setShowCurrent((v) => !v), showCurrent ? "Hide current password" : "Show current password")}
                error={passwordErrors.current}
              />
            </div>
            <div>
              <AuthField
                id="new-password"
                label="New password"
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={setNewPassword}
                autoComplete="new-password"
                placeholder="Enter new password"
                icon={<Lock className="size-4" />}
                trailing={passwordToggle(showNew, () => setShowNew((v) => !v), showNew ? "Hide new password" : "Show new password")}
                error={passwordErrors.next}
              />
              {newPassword ? (
                <div className="mt-3">
                  <PasswordStrengthIndicator password={newPassword} />
                </div>
              ) : null}
            </div>
            <div>
              <AuthField
                id="confirm-new-password"
                label="Confirm new password"
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
                placeholder="Re-enter new password"
                icon={<Lock className="size-4" />}
                trailing={passwordToggle(showConfirm, () => setShowConfirm((v) => !v), showConfirm ? "Hide confirm password" : "Show confirm password")}
                error={passwordErrors.confirm}
              />
            </div>
            <div className="md:col-span-2">
              <Button
                type="submit"
                disabled={savingPassword}
                className="w-full justify-center gap-2 rounded-md bg-[#0d6b50] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0f8061] disabled:opacity-60 md:w-auto"
              >
                {savingPassword ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Updating password…
                  </>
                ) : (
                  "Update password"
                )}
              </Button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </section>
  );
}
