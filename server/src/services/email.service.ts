import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

export interface ResetEmailResult {
  sent: boolean;
  provider: "brevo" | "none";
}

/**
 * Sends a 6-digit password reset verification code over HTTPS via Brevo REST API.
 * Never uses blocked SMTP ports and never logs the verification code in production.
 */
export async function sendPasswordResetCodeEmail(
  toEmail: string,
  code: string
): Promise<ResetEmailResult> {
  if (!env.BREVO_API_KEY) {
    logger.warn(
      { hasBrevoKey: false },
      "Password reset code generated, but BREVO_API_KEY is not configured; email delivery skipped"
    );
    return { sent: false, provider: "none" };
  }

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": env.BREVO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: "AI Job Hunter", email: env.BREVO_SENDER_EMAIL },
        to: [{ email: toEmail }],
        subject: "Your AI Job Hunter password reset code",
        textContent: [
          "You requested a password reset for your AI Job Hunter account.",
          "",
          `Verification code: ${code}`,
          "",
          "This code expires in 15 minutes. If you did not request this, you can safely ignore this email.",
        ].join("\n"),
        htmlContent: `
          <div style="font-family:Inter,system-ui,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">
            <h2 style="margin:0 0 12px;">Reset your AI Job Hunter password</h2>
            <p style="margin:0 0 16px;color:#475569;font-size:14px;">
              Enter this 6-digit verification code on the password reset page. It expires in <strong>15 minutes</strong>.
            </p>
            <div style="font-size:28px;font-weight:800;letter-spacing:6px;padding:16px 20px;background:#eef2ff;color:#3730a3;border-radius:12px;text-align:center;margin:16px 0;">
              ${code}
            </div>
            <p style="margin:16px 0 0;color:#64748b;font-size:12px;">
              If you did not request a password reset, you can safely ignore this email.
            </p>
          </div>
        `,
      }),
    });

    if (!res.ok) {
      logger.warn({ status: res.status }, "Brevo password reset email failed");
      return { sent: false, provider: "brevo" };
    }
    return { sent: true, provider: "brevo" };
  } catch (err) {
    logger.warn({ err }, "Brevo password reset email request error");
    return { sent: false, provider: "brevo" };
  }
}
