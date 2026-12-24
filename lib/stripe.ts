import { konfigurierteUrl } from "./seite";
import Stripe from "stripe";
import { vertragBestaetigen } from "./bestaetigung";
import { store } from "./db";
import { lookupKey, planAusLookupKey, PUNKTE_PAKETE, type PaketKey, type Plan, type PreisKey } from "./plaene";
import { paketGutschreiben } from "./punkte";

let _stripe: Stripe | null = null;

/** Fetch-basierter HTTP-Client: läuft auf Vercel (Node/Edge) und hinter Proxys. */
export function stripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY ist nicht gesetzt.");
  return (_stripe ??= new Stripe(process.env.STRIPE_SECRET_KEY, { httpClient: Stripe.createFetchHttpClient(), appInfo: { name: "gutachten-trainer" } }));
}

export const appUrl = (req: Request) => konfigurierteUrl() || new URL(req.url).origin;

export async function checkoutStarten(o: { userId: string; preis: PreisKey; basisUrl: string; email?: string | null }) {
  const s = stripe();
  const preise = await s.prices.list({ lookup_keys: [lookupKey(o.preis)], active: true, limit: 1 });
  if (!preise.data.length) throw new Error(`Preis ${lookupKey(o.preis)} fehlt – npm run stripe:setup ausführen.`);
  const abo = await store().abo(o.userId);
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: preise.data[0].id, quantity: 1 }],
    client_reference_id: o.userId,
    ...(abo.stripeCustomerId ? { customer: abo.stripeCustomerId } : o.email ? { customer_email: o.email } : {}),
    subscription_data: { metadata: { user_id: o.userId } },
    metadata: { user_id: o.userId, preis: o.preis, zustimmung: "sofortiger Beginn verlangt" },
    allow_promotion_codes: true,
    custom_text: { submit: { message: o.preis.endsWith("_jahr")
      ? "Mit dem Klick bestellst du zahlungspflichtig. Laufzeit zwölf Monate, danach unbefristet und jederzeit mit einem Monat Frist kündbar."
      : "Mit dem Klick bestellst du zahlungspflichtig. Das Abo läuft unbefristet und ist jederzeit zum Ende des Abrechnungsmonats kündbar." } },
    locale: "de",
    success_url: `${o.basisUrl}/einstellungen?abo=erfolg&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${o.basisUrl}/preise?abo=abgebrochen`,
  });
  return session.url!;
}

/** Einmaliger Kauf eines Punktepakets. */
export async function punkteCheckout(o: { userId: string; paket: PaketKey; basisUrl: string; email: string }) {
  const s = stripe();
  const preise = await s.prices.list({ lookup_keys: [lookupKey(o.paket)], active: true, limit: 1 });
  if (!preise.data.length) throw new Error(`Preis ${lookupKey(o.paket)} fehlt – npm run stripe:setup ausführen.`);
  const { stripeCustomerId } = await store().abo(o.userId);
  const metadata = { user_id: o.userId, paket: o.paket, zustimmung: "sofortiger Beginn verlangt" };
  const session = await s.checkout.sessions.create({
    mode: "payment",
    line_items: [{ price: preise.data[0].id, quantity: 1 }],
    client_reference_id: o.userId,
    ...(stripeCustomerId ? { customer: stripeCustomerId } : { customer_email: o.email }),
    metadata,
    payment_intent_data: { metadata },
    custom_text: { submit: { message: "Mit dem Klick bestellst du zahlungspflichtig. Einmaliger Kauf, kein Abo." } },
    locale: "de",
    success_url: `${o.basisUrl}/einstellungen?punkte=erfolg&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${o.basisUrl}/einstellungen#punkte`,
  });
  return session.url!;
}

/** Bezahltes Punktepaket gutschreiben. Bei SEPA und Ähnlichem kommt das Geld später: erst dann gibt es die Punkte. */
async function punkteKaufVerarbeiten(cs: Stripe.Checkout.Session): Promise<string> {
  const paket = cs.metadata?.paket;
  if (!cs.client_reference_id || !paket || !Object.hasOwn(PUNKTE_PAKETE, paket)) return "kein Punktepaket";
  if (cs.payment_status !== "paid") return "Zahlung offen";
  const neu = await paketGutschreiben(cs.client_reference_id, paket as PaketKey, cs.id);
  await vertragBestaetigen(cs);
  return neu ? "punkte" : "bereits verarbeitet";
}

export async function portalStarten(userId: string, basisUrl: string) {
  const abo = await store().abo(userId);
  if (!abo.stripeCustomerId) throw new Error("Kein Abo vorhanden.");
  const p = await stripe().billingPortal.sessions.create({ customer: abo.stripeCustomerId, return_url: `${basisUrl}/einstellungen`, locale: "de" });
  return p.url;
}

const AKTIV: Stripe.Subscription.Status[] = ["active", "trialing", "past_due"];

/** Plan aus einem Abo ableiten: aktiv → Plan des Preises, sonst free. */
export function planAusAbo(sub: Pick<Stripe.Subscription, "status" | "items">): Exclude<Plan, "campus"> {
  if (!AKTIV.includes(sub.status)) return "free";
  // Nach einer Preisänderung verlieren alte Preise ihren lookup_key → Plan dann aus den Metadaten (gt_plan).
  const ausMeta = (m: Stripe.Metadata | null | undefined): Plan | null => (m?.gt_plan === "plus" || m?.gt_plan === "examen" ? m.gt_plan : null);
  const plaene = sub.items.data.map((i) => planAusLookupKey(i.price.lookup_key) ?? ausMeta(i.price.metadata)).filter(Boolean) as Plan[];
  return plaene.includes("examen") ? "examen" : plaene.includes("plus") ? "plus" : "free";
}

const periodeEnde = (sub: Stripe.Subscription) => {
  const ende = sub.items.data[0]?.current_period_end;
  return ende ? new Date(ende * 1000).toISOString() : null;
};

/**
 * Der erste Beginn bleibt für die Dauer des Abos bestehen. Stripe setzt den Abrechnungstag beim Wechsel zwischen Monat
 * und Jahr neu; sonst ließen sich die Kontingente durch Hin- und Herwechseln auffüllen.
 */
async function ankerFuer(userId: string, sub: Stripe.Subscription) {
  const abo = await store().abo(userId);
  if (abo.plan !== "free" && abo.anker) return abo.anker;
  return sub.billing_cycle_anchor ? new Date(sub.billing_cycle_anchor * 1000).toISOString() : null;
}

/** Webhook-Ereignis verarbeiten (idempotent über event.id). */
export async function ereignisVerarbeiten(e: Stripe.Event): Promise<string> {
  const s = store();
  if (e.type === "checkout.session.completed" || e.type === "checkout.session.async_payment_succeeded") {
    const cs = e.data.object as Stripe.Checkout.Session;
    if (cs.mode === "payment") return punkteKaufVerarbeiten(cs); // eigener Schutz gegen doppelte Gutschrift
  }
  if (!(await s.stripeEreignisNeu(e.id, e.type))) return "bereits verarbeitet";

  switch (e.type) {
    case "checkout.session.completed": {
      const cs = e.data.object as Stripe.Checkout.Session;
      const userId = cs.client_reference_id ?? cs.metadata?.user_id;
      if (!userId || !cs.customer) return "ohne Nutzer";
      await s.nutzerSichern(userId);
      await s.aboSetzen(userId, { stripeCustomerId: String(cs.customer), email: cs.customer_details?.email ?? null });
      if (cs.subscription) {
        const sub = await stripe().subscriptions.retrieve(String(cs.subscription));
        await s.aboSetzen(userId, { plan: planAusAbo(sub), periodeEnde: periodeEnde(sub), anker: await ankerFuer(userId, sub) });
      }
      await vertragBestaetigen(cs);
      return "checkout";
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = e.data.object as Stripe.Subscription;
      const userId = (await s.nutzerPerStripeKunde(String(sub.customer))) ?? sub.metadata?.user_id;
      if (!userId) return "Kunde unbekannt";
      await s.aboSetzen(userId, {
        stripeCustomerId: String(sub.customer),
        plan: e.type === "customer.subscription.deleted" ? "free" : planAusAbo(sub),
        periodeEnde: periodeEnde(sub),
        anker: await ankerFuer(userId, sub),
      });
      return e.type;
    }
    default:
      return "ignoriert";
  }
}
