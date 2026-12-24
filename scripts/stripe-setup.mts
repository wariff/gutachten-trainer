// Legt Produkte, Preise (mit lookup_keys) und das Kundenportal in Stripe an. Idempotent.
// Aufruf: STRIPE_SECRET_KEY=sk_test_… npm run stripe:setup   (zuerst im Testmodus!)
import Stripe from "stripe";
import { PLAENE, PREIS_KEYS, PUNKTE_PAKETE, lookupKey, type PaketKey, type PreisKey } from "../lib/plaene.ts";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) throw new Error("STRIPE_SECRET_KEY fehlt.");
const s = new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });

const produkte: Record<string, string> = {};
const alle = await s.products.list({ active: true, limit: 100 });
for (const plan of ["plus", "examen"] as const) {
  const p = alle.data.find((x) => x.metadata?.gt_plan === plan) ?? (await s.products.create({
    name: `Gutachten-Trainer ${PLAENE[plan].name}`,
    description: PLAENE[plan].vorteile.join(" · "),
    metadata: { gt_plan: plan },
  }));
  produkte[plan] = p.id;
  const beschreibung = PLAENE[plan].vorteile.join(" · ");
  if (p.description !== beschreibung) await s.products.update(p.id, { description: beschreibung });
  console.log(`Produkt ${plan}: ${p.id}`);
}

const preisIds: string[] = [];
for (const k of Object.keys(PREIS_KEYS) as PreisKey[]) {
  const d = PREIS_KEYS[k];
  const lk = lookupKey(k);
  const vorhanden = (await s.prices.list({ lookup_keys: [lk], limit: 1 })).data[0];
  if (vorhanden && vorhanden.unit_amount === d.betrag && vorhanden.recurring?.interval === d.intervall) {
    preisIds.push(vorhanden.id);
    console.log(`Preis ${lk}: vorhanden (${vorhanden.id})`);
    continue;
  }
  // Neuer Preis übernimmt den lookup_key (transfer_lookup_key), alte Abos laufen weiter.
  const p = await s.prices.create({
    product: produkte[d.plan], currency: "eur", unit_amount: d.betrag, recurring: { interval: d.intervall },
    lookup_key: lk, transfer_lookup_key: true, tax_behavior: "inclusive", metadata: { gt_plan: d.plan },
  });
  preisIds.push(p.id);
  console.log(`Preis ${lk}: angelegt (${p.id}, ${(d.betrag / 100).toFixed(2)} €/${d.intervall})`);
}

// Punktepakete: einmalige Zahlung.
const punkte = alle.data.find((x) => x.metadata?.gt_punkte === "1") ?? (await s.products.create({
  name: "Gutachten-Trainer Punkte", description: "Zusätzliche Trainings, Korrekturen und Besprechungen, ohne Ablauf zum Monatsende.", metadata: { gt_punkte: "1" },
}));
for (const k of Object.keys(PUNKTE_PAKETE) as PaketKey[]) {
  const lk = lookupKey(k);
  const { betrag, punkte: n } = PUNKTE_PAKETE[k];
  const vorhanden = (await s.prices.list({ lookup_keys: [lk], limit: 1 })).data[0];
  if (vorhanden?.unit_amount === betrag) { console.log(`Preis ${lk}: vorhanden (${vorhanden.id})`); continue; }
  const p = await s.prices.create({ product: punkte.id, currency: "eur", unit_amount: betrag, nickname: `${n} Punkte`, lookup_key: lk, transfer_lookup_key: true, tax_behavior: "inclusive" });
  console.log(`Preis ${lk}: angelegt (${p.id})`);
}

// Kundenportal: kündigen, Tarif wechseln, Zahlungsmethode, Rechnungen.
const configs = await s.billingPortal.configurations.list({ is_default: true, limit: 1 });
const portal = {
  business_profile: { headline: "Gutachten-Trainer – Abo verwalten" },
  features: {
    invoice_history: { enabled: true },
    payment_method_update: { enabled: true },
    customer_update: { enabled: true, allowed_updates: ["email", "address"] as Stripe.BillingPortal.ConfigurationCreateParams.Features.CustomerUpdate.AllowedUpdate[] },
    subscription_cancel: { enabled: true, mode: "at_period_end" as const },
    subscription_update: {
      enabled: true,
      default_allowed_updates: ["price"] as Stripe.BillingPortal.ConfigurationCreateParams.Features.SubscriptionUpdate.DefaultAllowedUpdate[],
      proration_behavior: "create_prorations" as const,
      products: [
        { product: produkte.plus, prices: preisIds.slice(0, 2) },
        { product: produkte.examen, prices: preisIds.slice(2, 4) },
      ],
    },
  },
};
if (configs.data[0]) {
  await s.billingPortal.configurations.update(configs.data[0].id, portal);
  console.log(`Kundenportal aktualisiert (${configs.data[0].id})`);
} else {
  const c = await s.billingPortal.configurations.create(portal);
  console.log(`Kundenportal angelegt (${c.id})`);
}
