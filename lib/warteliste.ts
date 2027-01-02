import { BETREIBER } from "./betreiber";
import { store } from "./db";
import { mailSenden } from "./mail";
import { SEITE_URL } from "./seite";
import { phase, START_LANG } from "./start";

/** Darf diese (bestätigte) Adresse jetzt ein neues Konto anlegen? */
export async function neuesKontoErlaubt(email: string): Promise<boolean> {
  const p = phase();
  return p === "offen" || (p === "frueh" && (await store().wartelisteBestaetigt(email)));
}

const S = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;";

/** Gleiche Gestaltung wie die Login-Mails in supabase/templates. Alle Texte stammen aus diesem Modul. */
const html = (titel: string, text: string, knopf: string, link: string, klein: string) => `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${titel}</title></head>
<body style="margin:0;padding:0;background:#f5f5f9;${S}color:#1e2130;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f5f5f9" style="padding:36px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:520px;border:1px solid #e4e4ee;border-radius:16px;">
<tr><td style="padding:30px 36px 6px;${S}font-size:21px;font-weight:700;letter-spacing:-0.02em;">Gutachten<span style="color:#4f46e5;font-weight:400;">trainer</span></td></tr>
<tr><td style="padding:18px 36px 30px;">
<h1 style="margin:0 0 12px;${S}font-size:26px;line-height:1.25;letter-spacing:-0.02em;">${titel}</h1>
<p style="margin:0 0 26px;font-size:15px;line-height:1.6;color:#474c61;">${text}</p>
<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td bgcolor="#4f46e5" style="border-radius:999px;"><a href="${link}" style="display:inline-block;padding:17px 44px;font-size:17px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px;">${knopf}</a></td></tr></table>
<p style="margin:22px 0 0;text-align:center;font-size:13px;line-height:1.6;color:#666b80;">${klein}</p>
</td></tr></table></td></tr></table></body></html>`;

/** Bestätigungsmail (Double-Opt-in). Wer schon bestätigt hat, bekommt stattdessen einen Hinweis; die Website antwortet in beiden Fällen gleich. */
export function wartelisteMail(email: string, token: string, bestaetigt: boolean) {
  const raus = `${SEITE_URL}/warteliste/abmelden?t=${token}`;
  if (bestaetigt) {
    const text = `Deine Adresse ist schon bestätigt. Wir starten am ${START_LANG}, du kommst einen Tag früher rein. Wir schreiben dir, sobald es losgeht.`;
    return mailSenden(email, "Du stehst schon auf der Warteliste", `${text}\n\nVon der Warteliste abmelden: ${raus}`,
      html("Du stehst schon auf der Liste", text, "Zur Website", SEITE_URL, `<a href="${raus}" style="color:#666b80;">Von der Warteliste abmelden</a>`));
  }
  const link = `${SEITE_URL}/warteliste/bestaetigen?t=${token}`;
  const text = `Ein Klick fehlt noch, dann stehst du auf der Warteliste. Wir starten am ${START_LANG}, und du kommst einen Tag früher rein.`;
  const klein = "Du hast dich nicht eingetragen? Dann ignoriere diese Mail. Ohne Bestätigung löschen wir deine Adresse nach 14 Tagen.";
  return mailSenden(email, "Bestätige deinen Platz auf der Warteliste", `${text}\n\nPlatz bestätigen: ${link}\n\n${klein}`,
    html("Bestätige deinen Platz", text, "Platz bestätigen", link, klein));
}

/** Hinweis an den Betreiber bei jeder neuen Bestätigung, ohne die Adresse. Fehler stören die Bestätigung nicht. */
export async function wartelisteMelden(): Promise<void> {
  try {
    const n = (await store().wartelisteListe()).length;
    await mailSenden(BETREIBER.email, `Neu auf der Warteliste (${n} insgesamt)`,
      `Gerade hat sich jemand auf die Warteliste eingetragen und die Adresse bestätigt.\n\nBestätigte Einträge insgesamt: ${n}\n\nZur Übersicht: ${SEITE_URL}/admin`);
  } catch (e) {
    console.error("Warteliste, Hinweis an den Betreiber:", (e as Error).message);
  }
}
