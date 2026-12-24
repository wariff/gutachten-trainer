import type Stripe from "stripe";
import { store } from "./db";
import { zeitText } from "./erklaerung";
import { mailBereit, mailSenden } from "./mail";
import { euro, PUNKTE_PAKETE, type PaketKey } from "./plaene";
import { agb, alsText, WIDERRUFSBELEHRUNG, WIDERRUFSFORMULAR } from "./rechtstexte";
import { ABO_ZUSTIMMUNG, PUNKTE_ZUSTIMMUNG } from "./zustimmung";

/** Vertragsbestätigung nach § 312f Abs. 2 BGB: Vertragsinhalt, AGB und Widerrufsbelehrung im Wortlaut. */
export function vertragsText(o: { produkt: string; preis: string; laufzeit: string; zustimmung: string | null; am: string }): string {
  return [
    `Danke für deinen Kauf. Das ist die Bestätigung deines Vertrags mit dem Gutachten-Trainer.`,
    [`Produkt: ${o.produkt}`, `Preis: ${o.preis}`, `Vertragsschluss: ${zeitText(o.am)}`, `Laufzeit: ${o.laufzeit}`, "Bereitstellung: sofort"].join("\n"),
    ...(o.zustimmung ? [`Du hast beim Kauf bestätigt: „${o.zustimmung}“`] : []),
    `WIDERRUFSBELEHRUNG\n\n${alsText(WIDERRUFSBELEHRUNG)}`,
    `MUSTER-WIDERRUFSFORMULAR\n\n${WIDERRUFSFORMULAR.join("\n")}`,
    `ALLGEMEINE GESCHÄFTSBEDINGUNGEN\n\n${alsText(agb(o.zustimmung === PUNKTE_ZUSTIMMUNG))}`,
  ].join("\n\n\n");
}

/** Schickt die Bestätigung je Bezahlvorgang einmal. Fehler halten die Freischaltung nicht auf. */
export async function vertragBestaetigen(cs: Stripe.Checkout.Session): Promise<void> {
  if (!mailBereit()) return;
  try {
    const s = store();
    const userId = cs.client_reference_id;
    const an = (userId && (await s.konto(userId)).email) || cs.customer_details?.email;
    if (!an) return;
    const am = new Date((cs.created ?? Date.now() / 1000) * 1000).toISOString();
    const marke = [`mail:${cs.id}`, am.slice(0, 10)] as const;
    if ((await s.zaehlerErhoehen(...marke, 1)) !== 1) return;
    const preis = euro((cs.amount_total ?? 0) / 100);
    const paket = cs.metadata?.paket as PaketKey | undefined;
    const jahr = cs.metadata?.preis?.endsWith("_jahr");
    const text = vertragsText(
      paket && Object.hasOwn(PUNKTE_PAKETE, paket)
        ? { produkt: `${PUNKTE_PAKETE[paket].punkte} Punkte`, preis: `${preis}, einmalig`, laufzeit: "Einmalkauf ohne Verlängerung", zustimmung: PUNKTE_ZUSTIMMUNG, am }
        : {
            produkt: `Abo ${cs.metadata?.preis?.startsWith("examen") ? "Examen" : "Plus"}, ${jahr ? "jährliche" : "monatliche"} Zahlung`,
            preis: `${preis} für ${jahr ? "das erste Jahr" : "den ersten Monat"}`,
            laufzeit: jahr ? "zwölf Monate, danach auf unbestimmte Zeit mit einer Kündigungsfrist von einem Monat" : "unbestimmt, kündbar jederzeit zum Ende des Abrechnungsmonats",
            zustimmung: cs.metadata?.zustimmung ? ABO_ZUSTIMMUNG : null,
            am,
          }
    );
    if (!(await mailSenden(an, "Bestätigung deines Vertrags", text))) await s.zaehlerErhoehen(...marke, -1);
  } catch (e) {
    console.error("Vertragsbestätigung nicht gesendet:", (e as Error).message);
  }
}
