// Login (Entwicklungsmodus mit direktem Link) und Campus-Lizenzen Ende-zu-Ende.
// Start: App mit ADMIN_SECRET (≥ 24 Zeichen) laufen lassen; für den Rechnungstest zusätzlich STRIPE_SECRET_KEY (Testmodus).
//   BASE_URL=http://localhost:3000 ADMIN_SECRET=… node tests/e2e/login-campus.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const ADMIN = process.env.ADMIN_SECRET;
const AUSGABE = process.env.SCREENSHOTS || "";
const MIT_RECHNUNG = process.env.MIT_RECHNUNG === "1";

const b = await chromium.launch();
const schritt = async (msg, fn) => {
  try { await fn(); console.log("✓", msg); } catch (e) { console.log("✗", msg, e.message); process.exitCode = 1; }
};
const sitzung = async (ctx) => (await ctx.cookies()).find((c) => c.name === "gt_sitzung")?.value;
async function login(ctx, email, weiter = "/einstellungen") {
  const r = await ctx.request.post(`${BASE}/api/auth/link`, { data: { email, weiter } });
  const d = await r.json();
  if (!d.devLink) throw new Error(`kein Link: ${JSON.stringify(d)}`);
  const res = await ctx.request.get(d.devLink, { maxRedirects: 0 });
  if (res.status() !== 307 && res.status() !== 302) throw new Error(`Bestätigung: ${res.status()}`);
  return res.headers()["location"];
}
const ich = async (ctx) => (await ctx.request.get(`${BASE}/api/auth/ich`)).json();

const prof = await b.newContext(), stud = await b.newContext(), fremd = await b.newContext(), dom = await b.newContext();
let org, lehrendeCode, studCode, kursFallId;

await schritt("Anonym: kein Konto, Checkout verlangt Login", async () => {
  if ((await ich(stud)).angemeldet) throw new Error("angemeldet?");
  const r = await stud.request.post(`${BASE}/api/stripe/checkout`, { data: { preis: "plus_monat" } });
  const d = await r.json();
  if (r.status() !== 401 || !d.login) throw new Error(`${r.status()} ${JSON.stringify(d)}`);
});

await schritt("Login per Link: neue Sitzung, sichere Weiterleitung", async () => {
  await prof.request.get(`${BASE}/api/lernstand`); // anonyme Sitzung entsteht
  const vorher = await sitzung(prof);
  const ziel = await login(prof, "Prof@Uni-Test.de", "//boese.example/");
  if (!ziel.includes("/einstellungen?login=ok")) throw new Error(`Weiterleitung ${ziel}`);
  const nachher = await sitzung(prof);
  if (!nachher || nachher === vorher) throw new Error("Sitzung nicht erneuert");
  const k = await ich(prof);
  if (!k.angemeldet || k.email !== "prof@uni-test.de") throw new Error(JSON.stringify(k));
});

await schritt("Ungültiger Link → zurück zur Anmeldung", async () => {
  const r = await fremd.request.get(`${BASE}/auth/bestaetigen?dev=kaputt`, { maxRedirects: 0 });
  if (!r.headers()["location"]?.includes("/anmelden?fehler=link")) throw new Error(r.headers()["location"]);
});

await schritt("Admin-Route: ohne Geheimnis 401, mit Geheimnis Lizenz anlegen", async () => {
  const ohne = await prof.request.post(`${BASE}/api/admin/organisation`, { data: {} });
  if (ohne.status() !== 401) throw new Error(String(ohne.status()));
  const laufzeit = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
  const r = await prof.request.post(`${BASE}/api/admin/organisation`, {
    headers: { Authorization: `Bearer ${ADMIN}` },
    data: { name: "Universität Teststadt", typ: "uni", domains: ["uni-test.de"], plaetze: 3, laufzeitEnde: laufzeit, ...(MIT_RECHNUNG ? { rechnung: { email: "beschaffung@uni-test.de", preisProPlatzCent: 2000 } } : {}) },
  });
  const d = await r.json();
  if (r.status() !== 200) throw new Error(JSON.stringify(d));
  org = d.org; lehrendeCode = d.lehrendeCode;
  if (MIT_RECHNUNG) {
    if (!d.rechnung?.url?.includes("invoice.stripe.com") || d.rechnung.betrag !== 6000) throw new Error(JSON.stringify(d.rechnung));
    console.log("   Rechnung:", d.rechnung.betrag / 100, "€", d.rechnung.url.slice(0, 60) + "…");
  }
});

await schritt("Lehrende treten bei, erzeugen Code und Kursfall", async () => {
  const j = await prof.request.post(`${BASE}/api/campus/beitreten`, { data: { code: lehrendeCode } });
  if ((await j.json()).rolle !== "lehrende") throw new Error("Rolle");
  const e = await (await prof.request.post(`${BASE}/api/campus/einladung`, { data: { orgId: org.id, rolle: "studierende", maxNutzungen: 50, tage: 30 } })).json();
  studCode = e.code;
  const f = await (await prof.request.post(`${BASE}/api/campus/fall`, { data: {
    orgId: org.id, titel: "Der geliehene Laptop", rechtsgebiet: "straf",
    sachverhalt: "S leiht sich von seiner Kommilitonin K deren Laptop für ein Referat und verkauft ihn anschließend über eine Kleinanzeige an D.",
    fallfrage: "Strafbarkeit des S?", loesungsskizze: "§ 246 I StGB (Unterschlagung): fremde bewegliche Sache, Zueignung durch Verkauf; § 242 scheidet mangels Wegnahme aus. Schwerpunkt: Abgrenzung 242/246.",
    konzepte: ["wegnahme", "zueignungsabsicht"] } })).json();
  if (!f.id) throw new Error(JSON.stringify(f));
  kursFallId = f.id;
});

await schritt("Studierende: Login, Beitritt per Code → Plan Campus, Kursfall sichtbar", async () => {
  await login(stud, "student@gmail.com");
  const j = await stud.request.post(`${BASE}/api/campus/beitreten`, { data: { code: studCode } });
  if (j.status() !== 200) throw new Error(JSON.stringify(await j.json()));
  const abo = await (await stud.request.get(`${BASE}/api/abo`)).json();
  if (abo.plan !== "campus" || abo.limits.ocr_seiten !== 60) throw new Error(JSON.stringify(abo));
  const seite = await stud.newPage();
  await seite.goto(`${BASE}/faelle`);
  await seite.waitForSelector("text=Fälle deines Kurses");
  const r = await seite.goto(`${BASE}/fall/${kursFallId}`);
  if (r.status() !== 200 || !(await seite.textContent("h1")).includes("geliehene Laptop")) throw new Error("Kursfall nicht erreichbar");
  if (AUSGABE) await seite.screenshot({ path: `${AUSGABE}/campus-1-kursfall.png` });
  await seite.close();
});

await schritt("Fremde sehen den Kursfall nicht", async () => {
  const seite = await fremd.newPage();
  const r = await seite.goto(`${BASE}/fall/${kursFallId}`);
  if (r.status() !== 404) throw new Error(String(r.status()));
  const api = await fremd.request.post(`${BASE}/api/fall/start`, { data: { caseId: kursFallId } });
  if (api.status() === 200) throw new Error("API-Zugriff möglich");
  await seite.close();
});

await schritt("Domain-Beitritt beim Login (Subdomain)", async () => {
  await login(dom, "anna@stud.uni-test.de");
  const k = await ich(dom);
  if (!k.campus.some((c) => c.orgId === org.id && c.rolle === "studierende")) throw new Error(JSON.stringify(k));
});

await schritt("Plätze voll: weiterer Beitritt abgelehnt", async () => {
  const x = await b.newContext();
  await login(x, "dritter@web.de");
  const y = await b.newContext();
  await login(y, "vierter@web.de");
  const r1 = await x.request.post(`${BASE}/api/campus/beitreten`, { data: { code: studCode } });
  const r2 = await y.request.post(`${BASE}/api/campus/beitreten`, { data: { code: studCode } });
  if (r1.status() !== 200 || r2.status() !== 409) throw new Error(`${r1.status()} ${r2.status()}`);
  await x.close(); await y.close();
});

await schritt("Studierende dürfen nicht verwalten", async () => {
  const r = await stud.request.post(`${BASE}/api/campus/einladung`, { data: { orgId: org.id } });
  if (r.status() !== 403) throw new Error(String(r.status()));
});

await schritt("Lehrenden-Dashboard", async () => {
  const seite = await prof.newPage();
  await seite.goto(`${BASE}/campus`);
  await seite.waitForSelector("text=Plätze belegt");
  if (AUSGABE) await seite.screenshot({ path: `${AUSGABE}/campus-2-uebersicht.png` });
  await seite.click("button:has-text('Einladungen')");
  await seite.waitForSelector(`text=${studCode}`);
  await seite.click("button:has-text('Kursfälle')");
  await seite.waitForSelector("text=Neuen Kursfall anlegen");
  if (AUSGABE) await seite.screenshot({ path: `${AUSGABE}/campus-3-faelle.png`, fullPage: true });
  await seite.click("button:has-text('Mitglieder')");
  await seite.waitForSelector("text=student@gmail.com");
  await seite.close();
});

await schritt("Abmelden und wieder anmelden → gleiches Konto", async () => {
  await stud.request.post(`${BASE}/api/auth/abmelden`);
  if ((await ich(stud)).angemeldet) throw new Error("noch angemeldet");
  await login(stud, "student@gmail.com");
  const k = await ich(stud);
  if (!k.campus.some((c) => c.orgId === org.id)) throw new Error(JSON.stringify(k));
});

await schritt("Anmelden und Registrieren sind getrennt: Anmelden legt kein Konto an", async () => {
  const c = await b.newContext();
  const s = await c.newPage();
  await s.goto(`${BASE}/anmelden?weiter=%2Ffaelle`, { waitUntil: "networkidle" });
  if ((await s.locator("h1").innerText()) !== "Anmelden") throw new Error("Überschrift Anmelden");
  if (await s.getByRole("checkbox").count()) throw new Error("Newsletter gehört nur zur Registrierung");
  await s.fill("input[type=email]", "unbekannt@example.org");
  await s.click("button.primaer");
  await s.waitForSelector("text=Noch kein Konto?");
  if (await s.locator(".hinweis a").count()) throw new Error("Link für unbekanntes Konto");
  await s.click("text=Jetzt registrieren");
  if (new URL(s.url()).pathname !== "/registrieren" || !s.url().includes("weiter=%2Ffaelle")) throw new Error(s.url());
  if ((await s.locator("h1").innerText()) !== "Konto erstellen") throw new Error("Überschrift Registrieren");
  if ((await s.inputValue("input[type=email]")) !== "unbekannt@example.org") throw new Error("E-Mail ging verloren");
  await s.goto(`${BASE}/anmelden?modus=registrieren&weiter=%2Ffaelle`);
  if (!s.url().includes("/registrieren?weiter=%2Ffaelle")) throw new Error(`alte Adresse: ${s.url()}`);
  await c.close();
});

await schritt("Newsletter: Haken beim Registrieren wirkt erst nach Bestätigung, Herkunft und Abmeldelink stimmen", async () => {
  // Eigene Browserkennung ohne „Headless“, sonst zählt der Besucherzähler nicht
  const c = await b.newContext({ userAgent: "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) Safari/604.1 e2e" });
  const s = await c.newPage();
  await s.goto(`${BASE}/?utm_source=tiktok`, { waitUntil: "networkidle" });
  await s.goto(`${BASE}/registrieren`, { waitUntil: "networkidle" });
  if (await s.getByRole("checkbox").isChecked()) throw new Error("Haken ist vorausgewählt");
  await s.fill("input[type=email]", "leserin@example.org");
  await s.getByRole("checkbox").check();
  if (AUSGABE) await s.screenshot({ path: `${AUSGABE}/newsletter-1-haken.png` });
  await s.click("button.primaer");
  await s.waitForSelector("text=Jetzt anmelden");
  if ((await (await c.request.get(`${BASE}/api/newsletter`)).json()).aktiv) throw new Error("schon vor der Bestätigung aktiv");
  const gesetzt = s.waitForResponse((r) => r.url().endsWith("/api/newsletter") && r.request().method() === "POST");
  await s.click("text=Jetzt anmelden");
  if ((await gesetzt).status() !== 200) throw new Error("Einwilligung nicht gespeichert");

  const a = await b.newContext();
  await a.request.post(`${BASE}/api/admin/anmelden`, { data: { secret: ADMIN } });
  const csv = await (await a.request.get(`${BASE}/api/admin/newsletter`)).text();
  const token = csv.match(/leserin@example\.org.*abmelden\?t=([0-9a-f-]{36})/)?.[1];
  if (!token) throw new Error(`nicht in der Liste: ${csv}`);
  const u = await a.newPage();
  await u.goto(`${BASE}/admin`);
  await u.waitForSelector("text=Woher Besucher kommen");
  const zeile = await u.locator("tr", { hasText: "TikTok" }).innerText();
  if (!/TikTok\s+1\s+1/.test(zeile)) throw new Error(`Herkunft: ${zeile}`);
  if (AUSGABE) await u.screenshot({ path: `${AUSGABE}/newsletter-2-admin.png` });
  await u.goto(`${BASE}/newsletter/abmelden?t=${token}`);
  await u.click("main button:has-text('Abmelden')");
  await u.waitForSelector("text=Du bist abgemeldet");
  await s.goto(`${BASE}/einstellungen`);
  await s.waitForSelector("button:has-text('Newsletter bestellen'):enabled");
  if (AUSGABE) await s.screenshot({ path: `${AUSGABE}/newsletter-3-einstellungen.png` });
  await c.close(); await a.close();
});

await b.close();
