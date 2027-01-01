interface RememberMeProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Checkbox row item used next to the "Forgot password?" link. */
export function RememberMe({ checked, onChange }: RememberMeProps) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-neutral-300">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 cursor-pointer accent-[#0d6b50]"
      />
      <span>Remember me</span>
    </label>
  );
}
