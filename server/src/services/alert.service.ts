import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

export interface MatchAlertItem {
  title: string;
  company: string;
  score: number;
  url: string;
}

export interface AlertDispatchResult {
  telegramSent: boolean;
  brevoSent: boolean;
}

export type HttpFetcher = (url: string, init: RequestInit) => Promise<{ ok: boolean; status: number }>;

let activeFetch: HttpFetcher = async (url, init) => {
  const res = await fetch(url, init);
  return { ok: res.ok, status: res.status };
};

export function setAlertHttpFetcher(fetcher: HttpFetcher): void {
  activeFetch = fetcher;
}

export function resetAlertHttpFetcher(): void {
  activeFetch = async (url, init) => {
    const res = await fetch(url, init);
    return { ok: res.ok, status: res.status };
  };
}

export async function sendHighMatchAlert(input: {
  to: string;
  userName: string;
  matches: MatchAlertItem[];
}): Promise<AlertDispatchResult> {
  if (input.matches.length === 0) {
    return { telegramSent: false, brevoSent: false };
  }

  let telegramSent = false;
  let brevoSent = false;

  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    const textLines = input.matches.map(
      (m) => `• ${m.score}% — ${m.title} @ ${m.company}\n  ${m.url}`
    );
    const res = await activeFetch(
      `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text: `AI Job Hunter (${input.matches.length} matches for ${input.userName}):\n${textLines.join("\n")}`,
          disable_web_page_preview: true,
        }),
      }
    );
    telegramSent = res.ok;
    if (!res.ok) logger.warn({ status: res.status }, "Telegram HTTPS alert failed");
  }

  if (env.BREVO_API_KEY && env.BREVO_SENDER_EMAIL) {
    const rows = input.matches
      .map(
        (m) =>
          `<li><strong>${m.score}%</strong> — <a href="${m.url}">${m.title}</a> at ${m.company}</li>`
      )
      .join("");
    const res = await activeFetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: { name: "AI Job Hunter", email: env.BREVO_SENDER_EMAIL },
        to: [{ email: input.to, name: input.userName }],
        subject: `AI Job Hunter: ${input.matches.length} High-Match Senior Roles`,
        htmlContent: `<p>Hi ${input.userName},</p><ul>${rows}</ul>`,
      }),
    });
    brevoSent = res.ok;
    if (!res.ok) logger.warn({ status: res.status }, "Brevo HTTPS email alert failed");
  }

  return { telegramSent, brevoSent };
}
