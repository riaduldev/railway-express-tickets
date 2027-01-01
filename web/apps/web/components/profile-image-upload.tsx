"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { useToast } from "@/components/toast-provider";

interface ProfileImageUploadProps {
  value?: string | null;
  onChange?: (url: string | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

export function ProfileImageUpload({ value, onChange, onUploadingChange }: ProfileImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Allow selecting the same file again after a change.
    event.target.value = "";
    if (!file) {
      return;
    }
    if (!file.type.startsWith("image/")) {
      const msg = "Please choose an image file.";
      setError(msg);
      toast.error(msg);
      return;
    }

    setUploading(true);
    onUploadingChange?.(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Could not read the selected file."));
        reader.readAsDataURL(file);
      });
      const response = await fetch("/api/upload-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
      });
      const json = await response.json();
      if (!response.ok || typeof json?.url !== "string") {
        throw new Error(json?.error ?? "Image upload failed.");
      }
      onChange?.(json.url);
      toast.success("Image uploaded successfully.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Image upload failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-neutral-200">Profile image (optional)</p>
      {value ? (
        <div className="flex items-center gap-4">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-full border border-white/10 bg-white/[0.03]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Profile preview" className="size-full object-cover" />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-white/20 bg-transparent px-4 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:opacity-60"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Change
            </button>
            <button
              type="button"
              onClick={() => onChange?.(null)}
              disabled={uploading}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-white/20 bg-transparent px-4 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:opacity-60"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-white/20 bg-transparent px-4 py-3 text-sm font-medium text-neutral-300 transition-colors hover:border-emerald-400/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:opacity-60"
        >
          <ImagePlus className="size-4" aria-hidden="true" />
          {uploading ? "Uploading…" : "Upload image"}
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
      {uploading ? <p className="text-xs text-neutral-500">Uploading image…</p> : null}
      {error ? (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
