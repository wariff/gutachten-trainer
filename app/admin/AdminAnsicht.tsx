"use client";
import { useMemo, useState } from "react";
import { zeitText } from "@/lib/erklaerung";
import type { AdminKonto, BesuchQuelle, Erklaerung, KiKosten } from "@/lib/db/typen";

type Limits = Record<string, Record<string, number>>;
const ARTEN: [string, string][] = [["auswertung", "Korrekturen"], ["training", "Trainings"], ["rep", "Rep"], ["ocr_seiten", "OCR-Seiten"]];
const PLAN_NAME: Record<string, string> = { free: "Free", plus: "Plus", examen: "Examen", campus: "Campus" };
const euro = (cent: number) => (cent / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
/** Aufgabe hinter einem KI-Aufruf in Alltagssprache. */
const AUFGABE: [RegExp, string][] = [
  [/^agent:(experte:|kritik$)/, "Musterlösungen"], [/^agent:(diagnose|kritik-diagnose)/, "Korrekturen"], [/^agent:tutor/, "Tutor"],
  [/^agent:(repetitor|kritik-rep|experte-frage)/, "Repetitor"], [/^(analyse|schritt|hinweis)$/, "Geführtes Training"], [/^auswertung$/, "Korrekturen im Training"], [/ocr/, "Texterkennung"],
];
function jeAufgabe(l: KiKosten[]) {
  const m = new Map<string, number>();
  for (const k of l) {
    const name = AUFGABE.find(([r]) => r.test(k.route))?.[1] ?? k.route;
    m.set(name, (m.get(name) ?? 0) + k.kostenCent);
  }
  return [...m].sort((a, b) => b[1] - a[1]);
}
const datum = (d: string | null) => (d ? new Date(d).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }) : "–");

const monatsname = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("de-DE", { month: "long", year: "numeric" });

/** Echte KI-Kosten des Kontos im laufenden Monat in Cent. */
const kosten = (k: AdminKonto) => (k.nutzung.ki_kosten ?? 0) / 1000;

/** Wirksamer Plan: Campus-Mitglieder ohne eigenes Abo nutzen die Campus-Limits. */
const wirksam = (k: AdminKonto) => (k.plan === "free" && k.campus ? "campus" : k.plan);

export default function AdminAnsicht({ konten, anonym, monat, limits, besucheHeute, quellen, newsletter, warteliste, ausstehend, erklaerungen, ki, deckel }: { erklaerungen: Erklaerung[] | null; deckel: Record<string, number>; ki: { tag: number; monat: number; tagMax: number; monatMax: number; aufgaben: KiKosten[] } | null; quellen: BesuchQuelle[] | null; newsletter: number | null; warteliste: number | null; ausstehend: number; konten: AdminKonto[]; anonym: number; monat: string; limits: Limits; besucheHeute: { besucher: number; aufrufe: number } | null }) {
  const [suche, setSuche] = useState("");
  const [plan, setPlan] = useState("alle");
  const [sortierung, setSortierung] = useState<"neu" | "nutzung" | "kosten">("neu");

  const zahlend = konten.filter((k) => k.plan !== "free");
  const summe = (art: string) => konten.reduce((n, k) => n + (k.nutzung[art] ?? 0), 0);
  const gesamt = (k: AdminKonto) => ARTEN.reduce((n, [a]) => n + (k.nutzung[a] ?? 0), 0);

  const liste = useMemo(() => {
    const q = suche.trim().toLowerCase();
    const l = konten.filter((k) => (plan === "alle" || wirksam(k) === plan) && (!q || k.email.toLowerCase().includes(q)));
    if (sortierung === "kosten") return [...l].sort((a, b) => kosten(b) - kosten(a));
    return sortierung === "nutzung" ? [...l].sort((a, b) => gesamt(b) - gesamt(a)) : l;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [konten, suche, plan, sortierung]);

  async function abmelden() {
    await fetch("/api/admin/anmelden", { method: "DELETE" });
    location.reload();
  }

  return (
    <div className="admin">
      <header className="seitenkopf admin-kopf">
        <div>
          <h1>Betreiber-Übersicht</h1>
          <p className="hint">{monatsname(monat)}</p>
        </div>
        <button className="sekundaer" onClick={abmelden}>Admin abmelden</button>
      </header>

      <div className="admin-zahlen">
        <div><strong>{konten.length}</strong><span>Konten</span></div>
        <div><strong>{zahlend.length}</strong><span>Abos ({zahlend.filter((k) => k.plan === "plus").length} Plus, {zahlend.filter((k) => k.plan === "examen").length} Examen)</span></div>
        <div><strong>{summe("auswertung")}</strong><span>Korrekturen</span></div>
        <div><strong>{summe("training") + summe("rep")}</strong><span>Trainings und Rep</span></div>
        <div><strong>{besucheHeute ? besucheHeute.besucher : "–"}</strong><span>Besucher heute{besucheHeute ? ` (${besucheHeute.aufrufe} Aufrufe)` : ""}</span></div>
        <div><strong>{anonym}</strong><span>anonyme Sitzungen</span></div>
      </div>

      <section className="admin-block">
        <h2>KI-Kosten</h2>
        {ki ? (
          <>
            <p>Heute <strong>{euro(ki.tag)}</strong> von {euro(ki.tagMax)}, im Monat <strong>{euro(ki.monat)}</strong> von {euro(ki.monatMax)}.</p>
            {ki.aufgaben.length > 0 && (
              <div className="admin-tabelle-rahmen">
                <table className="admin-tabelle">
                  <thead><tr><th>Aufgabe</th><th className="zahl">Kosten im Monat</th></tr></thead>
                  <tbody>{jeAufgabe(ki.aufgaben).map(([n, c]) => <tr key={n}><td>{n}</td><td className="zahl">{euro(c)}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </>
        ) : <p className="hint">Gerade nicht verfügbar.</p>}
        <p className="artikel-hinweis">Berechnet aus den verbrauchten Token, die Rechnung von Anthropic kann leicht abweichen. Ist ein Budget erreicht, pausieren alle KI-Funktionen.</p>
      </section>

      <section className="admin-block">
        <h2>Woher Besucher kommen</h2>
        {quellen?.length ? (
          <div className="admin-tabelle-rahmen">
            <table className="admin-tabelle">
              <thead><tr><th>Quelle</th><th className="zahl">Besucher</th><th className="zahl">Neue Konten und Warteliste</th></tr></thead>
              <tbody>
                {quellen.map((q) => <tr key={q.quelle}><td>{q.quelle === "direkt" ? "Direkt oder nicht erkennbar" : q.quelle === "unbekannt" ? "Ohne gezählten Besuch" : q.quelle}</td><td className="zahl">{q.besucher}</td><td className="zahl">{q.konten}</td></tr>)}
              </tbody>
            </table>
          </div>
        ) : <p className="hint">{quellen ? "Noch keine Daten." : "Herkunft gerade nicht verfügbar."}</p>}
        <p className="artikel-hinweis">Letzte 30 Tage, Besucher je Tag einmal gezählt. Neue Konten und Einträge in die Warteliste (auch unbestätigte) werden der Quelle vom selben Tag zugerechnet. Eigene Links für genaue Zahlen: <code>gutachten-trainer.de/?utm_source=tiktok</code>, ebenso mit <code>instagram</code>, <code>youtube</code>, <code>reddit</code>, <code>whatsapp</code>, <code>facebook</code>, <code>fachschaft</code> oder <code>newsletter</code>. Bezahlte Anzeigen bekommen <code>tiktok-ads</code>, <code>instagram-ads</code> oder <code>facebook-ads</code> und stehen dann in einer eigenen Zeile.</p>
      </section>

      <section className="admin-block">
        <h2>Widerrufe und Kündigungen</h2>
        <p className="hint">{erklaerungen === null ? "Gerade nicht verfügbar." : erklaerungen.length ? "Bitte in Stripe ausführen. Bei einem Widerruf ist die Erstattung binnen 14 Tagen fällig." : "Bisher keine eingegangen."}</p>
        {!!erklaerungen?.length && (
          <ul className="erklaerungen">
            {erklaerungen.map((e) => (
              <li key={e.eingang + e.email}>
                <strong>{e.art === "widerruf" ? "Widerruf" : "Kündigung"}: {e.vertrag}</strong>
                <span>{e.name}, {e.email}</span>
                <span className="hint">Eingang {zeitText(e.eingang)}{e.angaben && `. ${e.angaben}`}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="admin-block admin-newsletter">
        <div>
          <h2>Warteliste</h2>
          <p className="hint">{warteliste === null ? "Gerade nicht verfügbar." : warteliste === 1 ? "1 bestätigte Adresse." : `${warteliste} bestätigte Adressen.`} Lade die Liste vor jedem Versand neu und setze in jede Mail den persönlichen Abmeldelink.</p>
        </div>
        {!!ausstehend && <Nachsenden offen={ausstehend} />}
        {!!warteliste && <a className="sekundaer" href="/api/admin/warteliste" download>Liste laden (CSV)</a>}
      </section>

      <section className="admin-block admin-newsletter">
        <div>
          <h2>Newsletter</h2>
          <p className="hint">{newsletter === null ? "Gerade nicht verfügbar." : newsletter === 1 ? "1 Person hat zugestimmt." : `${newsletter} Personen haben zugestimmt.`} Lade die Liste vor jedem Versand neu und setze in jede Mail den persönlichen Abmeldelink.</p>
        </div>
        {!!newsletter && <a className="sekundaer" href="/api/admin/newsletter" download>Liste laden (CSV)</a>}
      </section>

      <div className="admin-filter">
        <input className="suchfeld" type="search" placeholder="E-Mail suchen …" value={suche} onChange={(e) => setSuche(e.target.value)} aria-label="E-Mail suchen" />
        <select value={plan} onChange={(e) => setPlan(e.target.value)} aria-label="Plan filtern">
          <option value="alle">Alle Pläne</option>
          {Object.entries(PLAN_NAME).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
        <select value={sortierung} onChange={(e) => setSortierung(e.target.value as "neu" | "nutzung" | "kosten")} aria-label="Sortierung">
          <option value="neu">Neueste zuerst</option>
          <option value="nutzung">Höchste Nutzung zuerst</option>
          <option value="kosten">Höchste KI-Kosten zuerst</option>
        </select>
        <span className="admin-anzahl">{liste.length} von {konten.length}</span>
      </div>

      <div className="admin-tabelle-rahmen admin-konten">
        <table className="admin-tabelle">
          <thead>
            <tr>
              <th>Konto</th><th>Plan</th><th>Abo bis</th>
              {ARTEN.map(([a, n]) => <th key={a} className="zahl">{n}</th>)}
              <th className="zahl">KI-Kosten</th><th>Seit</th><th>Stripe</th>
            </tr>
          </thead>
          <tbody>
            {liste.map((k) => {
              const p = wirksam(k);
              return (
                <tr key={k.userId}>
                  <td className="admin-mail" title={k.userId}>{k.email}</td>
                  <td data-label="Plan"><span className={`admin-plan p-${p}`}>{PLAN_NAME[p] ?? p}</span>{!!k.nutzung.punkte && <small> + {k.nutzung.punkte} Pkt.</small>}</td>
                  <td data-label="Abo bis">{datum(k.periodeEnde)}</td>
                  {ARTEN.map(([a, name]) => {
                    const n = k.nutzung[a] ?? 0;
                    const max = limits[p]?.[a] ?? 0;
                    return <td key={a} data-label={name} className={`zahl${max > 0 && n >= max ? " voll" : ""}`}>{n}<small> / {max}</small></td>;
                  })}
                  <td data-label="KI-Kosten" className={`zahl${kosten(k) >= (deckel[p] ?? Infinity) ? " voll" : ""}`}>{euro(kosten(k))}<small> / {euro(deckel[p] ?? 0)}</small></td>
                  <td data-label="Seit">{datum(k.erstelltAm)}</td>
                  <td data-label="Stripe">{k.stripeCustomerId ? <a className="textlink" href={`https://dashboard.stripe.com/customers/${encodeURIComponent(k.stripeCustomerId)}`} target="_blank" rel="noreferrer noopener">öffnen</a> : "–"}</td>
                </tr>
              );
            })}
            {!liste.length && <tr><td colSpan={10} className="admin-leer">Keine Konten gefunden.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="artikel-hinweis">Der Verbrauch gilt für den laufenden Monat des Kontos, gerechnet ab Abo-Beginn oder Registrierung. Aus Punkten bezahlte KI-Kosten stehen nur in der Gesamtsumme oben. Rot markiert: Kontingent oder Kostengrenze erreicht. Zahlungen, Rechnungen und Kündigungen verwaltest du in Stripe.</p>
    </div>
  );
}

/** Bestätigungsmails der Warteliste nachsenden, die beim Eintragen nicht rausgehen konnten. */
function Nachsenden({ offen }: { offen: number }) {
  const [rest, setRest] = useState(offen);
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  async function senden() {
    setLaedt(true);
    setFehler(null);
    const r = await fetch("/api/admin/warteliste", { method: "POST" }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (r?.ok) setRest(d.offen);
    else setFehler(d?.fehler ?? "Das hat nicht geklappt.");
    setLaedt(false);
  }
  return (
    <div>
      <p className="hint">{rest ? `${rest} ${rest === 1 ? "Bestätigungsmail steht" : "Bestätigungsmails stehen"} noch aus.` : "Alle Bestätigungsmails sind raus."}</p>
      {!!rest && <button className="sekundaer" onClick={senden} disabled={laedt}>{laedt ? "Wird gesendet …" : "Jetzt senden"}</button>}
      {fehler && <p className="fehler">{fehler}</p>}
    </div>
  );
}
