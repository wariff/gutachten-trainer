import { konfigurierteUrl } from "./seite";
import Stripe from "stripe";
import { store } from "./db";
import { lookupKey, planAusLookupKey, type Plan, type PreisKey } from "./plaene";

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
    metadata: { user_id: o.userId },
    allow_promotion_codes: true,
    locale: "de",
    success_url: `${o.basisUrl}/einstellungen?abo=erfolg&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${o.basisUrl}/preise?abo=abgebrochen`,
  });
  return session.url!;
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

/** Webhook-Ereignis verarbeiten (idempotent über event.id). */
export async function ereignisVerarbeiten(e: Stripe.Event): Promise<string> {
  const s = store();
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
        await s.aboSetzen(userId, { plan: planAusAbo(sub), periodeEnde: periodeEnde(sub) });
      }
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
      });
      return e.type;
    }
    default:
      return "ignoriert";
  }
}
