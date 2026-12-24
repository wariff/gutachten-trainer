// Upgrade-Fenster nach dem Login: nur im Free-Plan, bei jedem Login einmal, schließbar, führt zum Checkout.
// Start: App im Entwicklungsmodus (oder mit AUTH_DEV_LINKS=1) und ADMIN_SECRET (≥ 24 Zeichen) laufen lassen.
//   BASE_URL=http://localhost:3000 ADMIN_SECRET=… node tests/e2e/upsell.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const AUSGABE = process.env.SCREENSHOTS || "";
const b = await chromium.launch();
const ctx = await b.newContext({ deviceScaleFactor: 2 });
ctx.setDefaultTimeout(8000);
const seite = await ctx.newPage();
const fenster = seite.getByRole("dialog");
const schritt = async (msg, fn) => {
  try { await fn(); console.log("✓", msg); } catch (e) { console.log("✗", msg, e.message); process.exitCode = 1; }
};
const pruefe = (ok, msg) => { if (!ok) throw new Error(msg); };
let nr = 0; // eigene Absenderadresse je Login, sonst greift das Rate-Limit pro IP
async function login(email, weiter = "/einstellungen", s = seite) {
  const r = await s.context().request.post(`${BASE}/api/auth/link`, { headers: { "x-forwarded-for": `10.0.0.${++nr}` }, data: { email, weiter } });
  await s.goto((await r.json()).devLink);
}
async function bleibtZu(s = seite) {
  await s.waitForFunction(() => !location.search.includes("login=ok"));
  await s.waitForLoadState("networkidle");
  pruefe((await s.getByRole("dialog").count()) === 0, "Fenster ist offen");
}

await schritt("Free: Fenster nach Login, Parameter entfernt, Neuladen zeigt nichts", async () => {
  await login("free@example.org");
  await fenster.waitFor();
  await seite.waitForFunction(() => !location.search.includes("login=ok"));
  if (AUSGABE) {
    await seite.waitForTimeout(400);
    await seite.screenshot({ path: `${AUSGABE}/upsell-desktop.png` });
  }
  await seite.reload();
  await bleibtZu();
});

for (const [name, zu] of [
  ["×", () => seite.getByRole("button", { name: "Schließen", exact: true }).click()],
  ["„Weiter mit Free“", () => seite.getByRole("button", { name: "Weiter mit Free" }).click()],
  ["Escape", () => seite.keyboard.press("Escape")],
  ["Klick daneben", () => seite.mouse.click(5, 5)],
]) {
  await schritt(`Erneuter Login zeigt es wieder; schließen per ${name}`, async () => {
    await login("free@example.org");
    await fenster.waitFor();
    await zu();
    await fenster.waitFor({ state: "detached" });
  });
}

await schritt("Tastaturfokus bleibt im Fenster", async () => {
  await login("fokus@example.org");
  await fenster.waitFor();
  for (const t of ["Tab", "Shift+Tab"])
    for (let i = 0; i < 10; i++) {
      await seite.keyboard.press(t);
      pruefe(await fenster.evaluate((d) => d.contains(document.activeElement)), `${t} ${i + 1} verlässt das Fenster`);
    }
});

await schritt("Kaufknöpfe senden den gewählten Tarif und führen zum Checkout", async () => {
  let preis;
  await seite.route("**/api/stripe/checkout", (r) => {
    preis = r.request().postDataJSON().preis;
    return r.fulfill({ json: { url: `${BASE}/preise?checkout=test` } });
  });
  for (const [plan, intervall, erwartet] of [["Plus", "Jährlich", "plus_jahr"], ["Examen", "Jährlich", "examen_jahr"], ["Plus", "Monatlich", "plus_monat"], ["Examen", "Monatlich", "examen_monat"]]) {
    await login("kauf@example.org");
    await fenster.waitFor();
    await fenster.getByRole("button", { name: intervall }).click();
    const kauf = fenster.getByRole("button", { name: `${plan} freischalten` });
    preis = null;
    await kauf.click();
    await fenster.getByText("Bitte setze zuerst diesen Haken.").waitFor();
    pruefe(preis === null, "Kauf ohne Zustimmung gestartet");
    await fenster.getByRole("checkbox").check();
    await kauf.click();
    await seite.waitForURL("**/preise?checkout=test");
    pruefe(preis === erwartet, `${preis} statt ${erwartet}`);
  }
});

await schritt("Passwort-Login von der Anmeldeseite (ohne Neuladen der Seite)", async () => {
  await seite.route("**/api/auth/methoden", (r) => r.fulfill({ json: { google: false, passwort: true } }));
  await seite.route("**/api/auth/passwort", (r) => r.fulfill({ json: { ziel: "/einstellungen?login=ok" } }));
  await seite.goto(`${BASE}/anmelden`);
  await seite.getByLabel("E-Mail-Adresse").fill("free@example.org");
  await seite.locator('input[autocomplete="current-password"]').fill("geheim123");
  await seite.locator("form.anmelde-form button.primaer").click();
  await fenster.waitFor();
});

await schritt("Login mit Rücksprungziel Anmeldeseite landet in den Einstellungen", async () => {
  await login("ziel@example.org", "/anmelden");
  await fenster.waitFor();
  pruefe(new URL(seite.url()).pathname === "/einstellungen", seite.url());
});

await schritt("Bezahlter Plan und anonyme Besucher sehen kein Fenster", async () => {
  const r = await ctx.request.post(`${BASE}/api/admin/organisation`, {
    headers: { Authorization: `Bearer ${process.env.ADMIN_SECRET}` },
    data: { name: "Upsell-Uni", typ: "uni", domains: ["upsell-uni.de"], plaetze: 3, laufzeitEnde: new Date(Date.now() + 864e6).toISOString().slice(0, 10) },
  });
  pruefe(r.ok(), `Lizenz: ${r.status()}`);
  const campus = await (await b.newContext()).newPage();
  await login("stud@upsell-uni.de", "/einstellungen", campus);
  await bleibtZu(campus);
  const anonym = await (await b.newContext()).newPage();
  await anonym.goto(`${BASE}/einstellungen?login=ok`);
  await bleibtZu(anonym);
  const plus = await (await b.newContext()).newPage();
  await plus.route("**/api/auth/ich", (x) => x.fulfill({ json: { angemeldet: true, email: "p@example.org", plan: "plus", campus: [] } }));
  await plus.goto(`${BASE}/einstellungen?login=ok`);
  await bleibtZu(plus);
});

await schritt("Handy: Fenster passt in die Breite und ist bis unten erreichbar", async () => {
  const h = await (await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2 })).newPage();
  await login("handy@example.org", "/einstellungen", h);
  const d = h.getByRole("dialog");
  await d.waitFor();
  await h.waitForTimeout(400);
  if (AUSGABE) await h.screenshot({ path: `${AUSGABE}/upsell-handy.png` });
  pruefe(await d.evaluate((x) => x.scrollWidth <= x.clientWidth), "Inhalt breiter als das Fenster");
  await h.getByRole("button", { name: "Weiter mit Free" }).click();
  await d.waitFor({ state: "detached" });
});

await b.close();
