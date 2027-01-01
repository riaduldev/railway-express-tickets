import { cn } from "@workspace/ui/lib/utils";
import type { ReactNode } from "react";

export interface AuthFieldProps {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete?: string;
  placeholder?: string;
  icon?: ReactNode;
  trailing?: ReactNode;
}

/**
 * Labelled input used by the auth forms.
 * The optional `icon` is rendered inside the input on the left and
 * optional `trailing` (e.g. a show/hide password toggle) on the right.
 */
export function AuthField({
  id,
  label,
  type,
  value,
  onChange,
  error,
  autoComplete,
  placeholder,
  icon,
  trailing,
}: AuthFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-neutral-200">
        {label}
      </label>
      <div className="relative">
        {icon ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-500"
          >
            {icon}
          </span>
        ) : null}
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "w-full rounded-md border bg-white/[0.03] py-3 text-sm text-white transition-colors placeholder:text-neutral-500 focus:outline-none focus:ring-1 focus:ring-emerald-400/40",
            icon ? "pl-10" : "pl-3",
            trailing ? "pr-10" : "pr-3",
            error ? "border-red-400/60 focus:border-red-400/60" : "border-white/10 focus:border-emerald-400/60",
          )}
        />
        {trailing ? (
          <div className="absolute inset-y-0 right-0 flex items-center pr-1.5">{trailing}</div>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
