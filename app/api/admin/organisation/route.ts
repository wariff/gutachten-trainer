import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { organisationAnlegen } from "@/lib/campus";
import { campusFehler } from "@/lib/campus-route";
import { store } from "@/lib/db";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";

const berechtigt = (req: Request) => {
  const soll = process.env.ADMIN_SECRET;
  const ist = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  return !!soll && soll.length >= 24 && ist.length === soll.length && timingSafeEqual(Buffer.from(ist), Buffer.from(soll));
};

type Body = {
  name?: string; typ?: "uni" | "fh_verwaltung" | "repetitorium" | "sonstige"; domains?: string[]; plaetze?: number; laufzeitEnde?: string;
  rechnung?: { email: string; preisProPlatzCent: number; bezeichnung?: string; zahlungszielTage?: number };
};

/**
 * Betreiber-Route: Campus-Lizenz anlegen, Einladungscode für Lehrende erzeugen,
 * optional Rechnung über Stripe Invoicing versenden (Hochschulen zahlen per Überweisung).
 */
export async function POST(req: Request) {
  if (!berechtigt(req)) return NextResponse.json({ fehler: "Nicht berechtigt." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Body;
  try {
    const { org, lehrendeCode } = await organisationAnlegen({
      name: String(b.name ?? ""), typ: b.typ ?? "uni", domains: b.domains ?? [], plaetze: Number(b.plaetze ?? 0), laufzeitEnde: String(b.laufzeitEnde ?? ""),
    });
    let rechnung: { id: string; url: string | null; betrag: number } | null = null;
    if (b.rechnung) {
      const s = stripe();
      const kunde = await s.customers.create({ name: org.name, email: b.rechnung.email, metadata: { org_id: org.id }, preferred_locales: ["de"] });
      await store().orgSetzen(org.id, { stripeCustomerId: kunde.id });
      const inv = await s.invoices.create({
        customer: kunde.id, collection_method: "send_invoice", days_until_due: b.rechnung.zahlungszielTage ?? 30,
        metadata: { org_id: org.id }, description: `Campus-Lizenz Gutachten-Trainer bis ${org.laufzeitEnde}`, auto_advance: true,
      });
      await s.invoiceItems.create({
        customer: kunde.id, invoice: inv.id, currency: "eur", amount: org.plaetze * Math.round(b.rechnung.preisProPlatzCent),
        description: b.rechnung.bezeichnung ?? `${org.plaetze} Lizenzplätze à ${(b.rechnung.preisProPlatzCent / 100).toFixed(2).replace(".", ",")} € – Gutachten-Trainer (Laufzeit bis ${org.laufzeitEnde})`,
      });
      const fertig = await s.invoices.finalizeInvoice(inv.id!);
      const versendet = await s.invoices.sendInvoice(fertig.id!);
      rechnung = { id: versendet.id!, url: versendet.hosted_invoice_url ?? null, betrag: versendet.amount_due };
    }
    return NextResponse.json({ org, lehrendeCode, beitrittslink: `/campus?code=${lehrendeCode}`, rechnung });
  } catch (e) {
    return campusFehler(e);
  }
}
