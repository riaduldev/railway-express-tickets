import { Resend } from "resend";

interface SendPasswordResetEmailInput {
  to: string;
  name?: string | null;
  resetUrl: string;
}

function getRequiredEnv(name: "RESEND_API_KEY" | "EMAIL_FROM"): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not configured.`);
  }
  return value;
}

export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
}: SendPasswordResetEmailInput): Promise<void> {
  const apiKey = getRequiredEnv("RESEND_API_KEY");
  const from = getRequiredEnv("EMAIL_FROM");
  const resend = new Resend(apiKey);

  const safeName = name?.trim() || "there";
  const subject = "Reset your RailLine password";
  const text = [
    `Hi ${safeName},`,
    "",
    "We received a request to reset your RailLine password.",
    "Use the link below to set a new password. This link expires in 30 minutes.",
    "",
    resetUrl,
    "",
    "If you did not request a password reset, you can safely ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:560px;margin:0 auto;padding:24px">
      <h1 style="font-size:20px;margin:0 0 16px">Reset your RailLine password</h1>
      <p style="margin:0 0 12px">Hi ${safeName},</p>
      <p style="margin:0 0 12px">We received a request to reset your RailLine password.</p>
      <p style="margin:0 0 20px">Use the button below to set a new password. This link expires in <strong>30 minutes</strong>.</p>
      <p style="margin:0 0 24px">
        <a href="${resetUrl}" style="display:inline-block;background:#0d6b50;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:6px;font-weight:600">Reset password</a>
      </p>
      <p style="margin:0 0 8px;font-size:14px;color:#4b5563">If the button does not work, copy and paste this link into your browser:</p>
      <p style="margin:0 0 20px;font-size:14px;word-break:break-word"><a href="${resetUrl}" style="color:#0d6b50">${resetUrl}</a></p>
      <p style="margin:0;font-size:14px;color:#4b5563">If you did not request a password reset, you can safely ignore this email.</p>
    </div>
  `;

  const { error } = await resend.emails.send({
    from,
    to,
    subject,
    text,
    html,
  });

  if (error) {
    throw new Error(error.message || "Failed to send password reset email.");
  }
}
