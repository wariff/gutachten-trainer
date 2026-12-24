import { BETREIBER } from "./betreiber";

/** Eigene Mails der Website (Bestätigungen). Login-Mails verschickt Supabase selbst. */
export const mailBereit = () => !!process.env.RESEND_API_KEY;

export async function mailSenden(an: string, betreff: string, text: string, html?: string): Promise<boolean> {
  if (!mailBereit()) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.MAIL_VON || "Gutachten-Trainer <kontakt@gutachten-trainer.de>", to: [an], subject: betreff, text, ...(html ? { html } : {}),
        ...(BETREIBER.email.startsWith("[") ? {} : { reply_to: BETREIBER.email }),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error("Mail nicht gesendet:", r.status);
    return r.ok;
  } catch (e) {
    console.error("Mail nicht gesendet:", (e as Error).message);
    return false;
  }
}
