// Abo-Ablauf gegen den Stripe-TESTMODUS: Checkout-URL, Test-Abo, signierte Webhooks, Limits, Kündigung.
// Start: App mit STRIPE_SECRET_KEY (sk_test_…) und STRIPE_WEBHOOK_SECRET laufen lassen, dann
//   BASE_URL=http://localhost:3000 STRIPE_SECRET_KEY=… STRIPE_WEBHOOK_SECRET=… node tests/e2e/stripe.mjs
import { createRequire } from "node:module";
import Stripe from "stripe";
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { httpClient: Stripe.createFetchHttpClient() });
const SECRET = process.env.STRIPE_WEBHOOK_SECRET;

const b = await chromium.launch();
const ctx = await b.newContext();
const api = ctx.request;
const schritt = async (msg, fn) => {
  try { await fn(); console.log("✓", msg); } catch (e) { console.log("✗", msg, e.message); process.exitCode = 1; }
};
const webhook = async (event) => {
  const payload = JSON.stringify(event);
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET });
  const r = await api.post(`${BASE}/api/stripe/webhook`, { data: payload, headers: { "stripe-signature": header, "content-type": "application/json" } });
  return { status: r.status(), body: await r.json() };
};
const abo = async () => (await api.get(`${BASE}/api/abo`)).json();

let uid, kunde, sub;

await schritt("Free: Limits und Sperren", async () => {
  const a = await abo();
  if (a.plan !== "free" || a.limits.auswertung !== 3) throw new Error(JSON.stringify(a));
  const k = await api.post(`${BASE}/api/schluessel`);
  if (k.status() !== 402) throw new Error(`Schlüssel im Free-Plan: ${k.status()}`);
  const ocr = await api.post(`${BASE}/api/ocr`, { multipart: { datei: { name: "a.png", mimeType: "image/png", buffer: Buffer.from("x") } } });
  if (ocr.status() !== 402) throw new Error(`Upload im Free-Plan: ${ocr.status()}`);
});

await schritt("Checkout erst nach Login, dann Sitzung bei Stripe", async () => {
  const ohne = await api.post(`${BASE}/api/stripe/checkout`, { data: { preis: "examen_monat" } });
  if (ohne.status() !== 401) throw new Error(`ohne Login: ${ohne.status()}`);
  const { devLink } = await (await api.post(`${BASE}/api/auth/link`, { data: { email: `kaeufer${Date.now()}@example.com` } })).json();
  await api.get(devLink);
  const r = await api.post(`${BASE}/api/stripe/checkout`, { data: { preis: "examen_monat" } });
  const d = await r.json();
  if (!d.url?.startsWith("https://checkout.stripe.com/")) throw new Error(JSON.stringify(d));
  const cs = await stripe.checkout.sessions.retrieve(d.url.match(/cs_test_[A-Za-z0-9]+/)[0]);
  uid = cs.client_reference_id;
  if (!uid || !cs.customer_email) throw new Error("Sitzung ohne Nutzer oder E-Mail");
  const unbekannt = await api.post(`${BASE}/api/stripe/checkout`, { data: { preis: "gratis" } });
  if (unbekannt.status() !== 400) throw new Error("unbekannter Tarif akzeptiert");
});

await schritt("Webhook ohne gültige Signatur wird abgelehnt", async () => {
  const r = await api.post(`${BASE}/api/stripe/webhook`, { data: "{}", headers: { "stripe-signature": "t=1,v1=falsch" } });
  if (r.status() !== 400) throw new Error(String(r.status()));
});

await schritt("Test-Abo (Karte 4242) + checkout.session.completed → Examen", async () => {
  const preis = (await stripe.prices.list({ lookup_keys: ["gt_examen_monat"], limit: 1 })).data[0];
  kunde = await stripe.customers.create({ email: "test@example.com", payment_method: "pm_card_visa", invoice_settings: { default_payment_method: "pm_card_visa" }, metadata: { test: "e2e" } });
  sub = await stripe.subscriptions.create({ customer: kunde.id, items: [{ price: preis.id }], metadata: { user_id: uid } });
  if (sub.status !== "active") throw new Error(`Abo-Status ${sub.status}`);
  const w = await webhook({ id: `evt_test_${Date.now()}`, object: "event", type: "checkout.session.completed", data: { object: { id: "cs_test", object: "checkout.session", client_reference_id: uid, customer: kunde.id, subscription: sub.id, customer_details: { email: "test@example.com" }, metadata: {} } } });
  if (w.status !== 200) throw new Error(JSON.stringify(w));
  const a = await abo();
  if (a.plan !== "examen" || a.limits.ocr_seiten !== 150 || !a.periodeEnde) throw new Error(JSON.stringify(a));
});

await schritt("Webhook ist idempotent", async () => {
  const id = `evt_dupe_${Date.now()}`;
  const e = { id, object: "event", type: "customer.subscription.updated", data: { object: sub } };
  const w1 = await webhook(e), w2 = await webhook(e);
  if (w2.body.ergebnis !== "bereits verarbeitet") throw new Error(JSON.stringify([w1, w2]));
});

await schritt("Examen: Schlüssel, Kundenportal, Plugin", async () => {
  const k = await api.post(`${BASE}/api/schluessel`);
  const { schluessel } = await k.json();
  if (!schluessel?.startsWith("gt_")) throw new Error(String(k.status()));
  const p = await (await api.post(`${BASE}/api/stripe/portal`)).json();
  if (!p.url?.startsWith("https://billing.stripe.com/")) throw new Error(JSON.stringify(p));
  const mcp = await api.post(`${BASE}/api/mcp`, { data: { jsonrpc: "2.0", id: 1, method: "tools/list" }, headers: { Authorization: `Bearer ${schluessel}` } });
  if (mcp.status() !== 200) throw new Error(`MCP ${mcp.status()}`);
  // Gerät übertragen: neuer Browser-Kontext mit Schlüssel → gleiches Abo
  const zweit = await b.newContext();
  const an = await zweit.request.post(`${BASE}/api/anmelden`, { data: { schluessel } });
  const a2 = await (await zweit.request.get(`${BASE}/api/abo`)).json();
  if (an.status() !== 200 || a2.plan !== "examen") throw new Error(JSON.stringify(a2));
  await zweit.close();
});

await schritt("Kündigung → customer.subscription.deleted → Free", async () => {
  const beendet = await stripe.subscriptions.cancel(sub.id);
  await webhook({ id: `evt_del_${Date.now()}`, object: "event", type: "customer.subscription.deleted", data: { object: beendet } });
  const a = await abo();
  if (a.plan !== "free") throw new Error(JSON.stringify(a));
  await stripe.customers.del(kunde.id);
});

await b.close();
