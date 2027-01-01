import { cn } from "@workspace/ui/lib/utils";

export interface PasswordStrength {
  /** Number of satisfied rules (0–4). */
  score: number;
  label: "Weak" | "Fair" | "Strong";
}

/**
 * Password strength rules: at least 8 characters, one uppercase letter,
 * one lowercase letter and one number.
 */
export function getPasswordStrength(password: string): PasswordStrength {
  if (password.length === 0) {
    return { score: 0, label: "Weak" };
  }
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /\d/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const label = score >= 3 ? "Strong" : score === 2 ? "Fair" : "Weak";
  return { score, label };
}

export function PasswordStrengthIndicator({ password }: { password: string }) {
  const { score, label } = getPasswordStrength(password);

  return (
    <div className="space-y-1.5">
      <p className="text-xs text-neutral-500">Password strength</p>
      <p className="text-xs font-medium text-neutral-400">{label}</p>
      <div className="flex gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className={cn("h-1.5 flex-1 rounded-full", index < score ? "bg-emerald-400" : "bg-white/10")}
          />
        ))}
      </div>
    </div>
  );
}
