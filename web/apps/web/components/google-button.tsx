import { Button } from "@workspace/ui/components/button";
import { GoogleIcon } from "@/components/google-icon";

interface GoogleButtonProps {
  onClick?: () => void;
  disabled?: boolean;
}

export function GoogleButton({ onClick, disabled }: GoogleButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      disabled={disabled}
      className="w-full justify-center gap-2.5 rounded-md border-white/15 bg-transparent py-3 text-sm font-medium text-white transition-colors hover:bg-white/[0.06] hover:text-white"
    >
      <GoogleIcon className="size-4" />
      Continue with Google
    </Button>
  );
}
