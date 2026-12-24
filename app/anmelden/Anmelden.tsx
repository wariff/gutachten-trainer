"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { NUR_WARTELISTE } from "@/lib/start";
import { usePhase } from "../StartPhase";
import Warteliste from "../Warteliste";
import { NEWSLETTER_TEXT, newsletterVormerken } from "@/lib/newsletter";

const ABSENDER = "login@gutachten-trainer.de";
const WARTEN = 60; // Sekunden bis zum erneuten Senden (Supabase-Mindestabstand)
const PASSWORT_MIN = 8;

type Seite = "anmelden" | "registrieren";
type Art = "passwort" | "link" | "vergessen";
/** Welche Mail verschickt wurde (bestimmt Text und „Erneut senden“). */
type Gesendet = { seite: Seite; art: Art };

const FEHLER: Record<string, string> = {
  link: "Der Link ist ungültig oder abgelaufen. Fordere einfach einen neuen an.",
  warteliste: "Zu dieser Adresse gibt es noch kein Konto. Neue Konten sind vor dem Start nur über die Warteliste möglich.",
  google: "Die Anmeldung mit Google hat nicht geklappt. Bitte versuche es erneut oder nutze E-Mail.",
};

/** Anmelden und Registrieren: zwei Adressen, ein Formular. Beim Wechsel bleibt die eingegebene E-Mail stehen. */
export default function Anmelden({ start }: { start: Seite }) {
  const p = useSearchParams();
  const router = useRouter();
  const weiter = p.get("weiter") ?? "/einstellungen";
  const [seite, setSeite] = useState<Seite>(start);
  const [art, setArt] = useState<Art>("passwort");
  const neu = seite === "registrieren";
  const phase = usePhase();
  const [email, setEmail] = useState("");
  const [passwort, setPasswort] = useState("");
  const [zeigen, setZeigen] = useState(false);
  const [laedt, setLaedt] = useState(false);
  const [gesendet, setGesendet] = useState<Gesendet | null>(null);
  const [fehler, setFehler] = useState<string | null>(FEHLER[p.get("fehler") ?? ""] ?? null);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [rest, setRest] = useState(0);
  const [erneut, setErneut] = useState(false);
  const [newsletter, setNewsletter] = useState(false); // nie vorausgewählt
  const [methoden, setMethoden] = useState<{ google: boolean; passwort: boolean } | null>(null);

  useEffect(() => {
    fetch("/api/auth/methoden").then((r) => r.json()).then(setMethoden).catch(() => setMethoden({ google: false, passwort: false }));
  }, []);
  // Ohne Supabase (Entwicklung) gibt es nur den Link.
  useEffect(() => {
    if (methoden && !methoden.passwort) setArt("link");
  }, [methoden]);
  useEffect(() => {
    if (rest <= 0) return;
    const t = setTimeout(() => setRest((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [rest]);

  const zuArt = (a: Art) => {
    setArt(a);
    setFehler(null);
  };
  const zuSeite = (z: Seite) => {
    setSeite(z);
    setGesendet(null);
    setRest(0);
    zuArt(methoden?.passwort === false ? "link" : "passwort");
    const w = p.get("weiter");
    window.history.replaceState(null, "", `/${z}${w ? `?weiter=${encodeURIComponent(w)}` : ""}`);
    document.title = `${z === "registrieren" ? "Registrieren" : "Anmelden"} · Gutachten-Trainer`;
  };

  async function absenden(e?: React.FormEvent) {
    e?.preventDefault();
    setErneut(gesendet !== null);
    setLaedt(true);
    setFehler(null);
    try {
      const r =
        art === "link"
          ? await fetch("/api/auth/link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, weiter, nurBestehend: !neu }) })
          : await fetch("/api/auth/passwort", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ aktion: art === "vergessen" ? "vergessen" : seite, email, passwort, weiter }),
            });
      const d = await r.json();
      if (!r.ok) {
        setFehler(d.fehler ?? "Das hat nicht geklappt.");
        return;
      }
      if (art === "passwort" && !neu) {
        router.replace(d.ziel);
        router.refresh();
        return;
      }
      if (neu) newsletterVormerken(email, newsletter);
      setDevLink(d.devLink ?? null);
      setGesendet({ seite, art });
      setRest(WARTEN);
    } catch {
      setFehler("Keine Verbindung. Bitte versuche es erneut.");
    } finally {
      setLaedt(false);
    }
  }

  if (gesendet) {
    const text =
      gesendet.art === "vergessen" ? (
        <>Gibt es zu <b>{email}</b> ein Konto, ist ein Link unterwegs, mit dem du ein neues Passwort festlegst. Er ist 15 Minuten gültig.</>
      ) : gesendet.seite === "registrieren" ? (
        <>{erneut ? "Neue Mail unterwegs an" : "Fast geschafft: Wir haben eine Mail geschickt an"} <b>{email}</b>. Tippe dort auf den Button, um dein Konto zu bestätigen. Danach bist du angemeldet. Der Link ist 15 Minuten gültig.</>
      ) : (
        <>Gibt es zu <b>{email}</b> ein Konto, ist {erneut ? "ein neuer" : "dein"} Anmeldelink unterwegs. Er ist 15 Minuten gültig.</>
      );
    return (
      <>
        <Kopf titel={gesendet.seite === "registrieren" ? "Bestätige deine E-Mail" : "Sieh in dein Postfach"} />
        <div className="leer-box">
          <p>{text}</p>
          <div className="spam-hinweis" role="note">
            <b>Keine Mail im Posteingang?</b>
            <ul>
              <li>Sieh im Ordner <b>Spam</b>, <b>Junk</b> oder <b>Werbung</b> nach.</li>
              <li>Absender ist <b>Gutachten-Trainer &lt;{ABSENDER}&gt;</b>. Markiere die Mail als „Kein Spam“, dann kommen künftige Mails direkt an.</li>
              <li>Prüfe die Schreibweise deiner Adresse.</li>
            </ul>
            <button className="textlink" onClick={() => absenden()} disabled={rest > 0 || laedt}>
              {rest > 0 ? `Erneut senden in ${rest} s` : "Mail erneut senden"}
            </button>
          </div>
          {fehler && <p className="fehler">{fehler}</p>}
          {devLink && (
            <p className="hinweis">
              Entwicklungsmodus (kein E-Mail-Versand eingerichtet):{" "}
              <a className="textlink" href={devLink}>
                Jetzt anmelden
              </a>
            </p>
          )}
          {gesendet.seite === "anmelden" && (
            <p className="hint">
              Noch kein Konto?{" "}
              <button className="textlink" onClick={() => zuSeite("registrieren")}>
                Jetzt registrieren
              </button>
            </p>
          )}
          <button className="textlink" onClick={() => zuSeite("anmelden")}>
            Zurück zur Anmeldung
          </button>
        </div>
      </>
    );
  }

  if (neu && phase === "warteliste")
    return (
      <>
        <Kopf titel="Bald geht es los" text="Neue Konten öffnen wir zum Start. Trag dich ein, dann bist du einen Tag früher dabei." />
        {fehler && <p className="hinweis abstand-unten">{fehler}</p>}
        <Warteliste login={false} />
        <p className="konto-cta-login abstand-oben">
          Schon ein Konto?{" "}
          <button className="textlink" onClick={() => zuSeite("anmelden")}>
            Anmelden
          </button>
        </p>
      </>
    );

  const knopf = art === "vergessen" ? "Link zum Zurücksetzen senden" : neu ? "Konto erstellen" : art === "link" ? "Anmeldelink senden" : "Anmelden";

  return (
    <>
      <Kopf
        titel={art === "vergessen" ? "Passwort vergessen" : neu ? "Konto erstellen" : "Anmelden"}
        text={art === "vergessen" ? undefined : neu ? "Kostenlos starten. Dein bisheriger Lernstand auf diesem Gerät wird übernommen." : "Schön, dass du wieder da bist. Melde dich mit deinem bestehenden Konto an."}
      />
      <div className="anmelde-karte">
        {art !== "vergessen" && (
          <div className="anmelde-tabs" role="tablist" aria-label="Anmelden oder registrieren">
            {(["anmelden", "registrieren"] as const).map((z) => (
              <button key={z} type="button" role="tab" aria-selected={seite === z} className={seite === z ? "an" : ""} onClick={() => zuSeite(z)}>
                {z === "anmelden" ? "Anmelden" : phase === "warteliste" ? "Warteliste" : "Registrieren"}
              </button>
            ))}
          </div>
        )}
        {methoden?.google && art !== "vergessen" && (
          <>
            <a className="google-knopf" href={`/api/auth/google?weiter=${encodeURIComponent(weiter)}`}>
              <GoogleLogo />
              Mit Google {neu ? "registrieren" : "anmelden"}
            </a>
            <div className="oder">
              <span>oder mit E-Mail</span>
            </div>
          </>
        )}

        <form className="anmelde-form" onSubmit={(e) => absenden(e)}>
          {art === "vergessen" && <p className="hint">Gib deine E-Mail-Adresse ein. Wir schicken dir einen Link, mit dem du ein neues Passwort festlegst.</p>}
          {art === "link" && <p className="hint">{neu ? "Du brauchst kein Passwort: Wir schicken dir zum Anmelden jedes Mal einen Link per E-Mail." : "Wir schicken dir einen Anmeldelink per E-Mail. Ein Passwort brauchst du nicht."}</p>}
          <label>
            E-Mail-Adresse
            <input type="email" required autoComplete={neu ? "email" : "username"} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="du@uni-beispiel.de" />
          </label>
          {art === "passwort" && (
            <label>
              Passwort
              <span className="passwort-feld">
                <input
                  type={zeigen ? "text" : "password"}
                  required
                  minLength={neu ? PASSWORT_MIN : undefined}
                  maxLength={72}
                  autoComplete={neu ? "new-password" : "current-password"}
                  value={passwort}
                  onChange={(e) => setPasswort(e.target.value)}
                />
                <button type="button" className="textlink" onClick={() => setZeigen(!zeigen)} aria-label={zeigen ? "Passwort verbergen" : "Passwort anzeigen"}>
                  {zeigen ? "Verbergen" : "Anzeigen"}
                </button>
              </span>
            </label>
          )}
          {neu && phase === "frueh" && <p className="hinweis">{NUR_WARTELISTE} Nimm die Adresse, mit der du eingetragen bist.</p>}
          {neu && art === "passwort" && <p className="hint">Mindestens {PASSWORT_MIN} Zeichen. Danach bestätigst du einmalig deine E-Mail-Adresse.</p>}
          {neu && (
            <p className="hint">Mit deiner Hochschuladresse wirst du automatisch einer Campus-Lizenz deiner Hochschule zugeordnet, falls es eine gibt.</p>
          )}
          {neu && (
            <label className="einwilligung">
              <input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} />
              <span>{NEWSLETTER_TEXT} (freiwillig)</span>
            </label>
          )}
          <button className="primaer" disabled={laedt}>
            {laedt ? "Bitte warten …" : knopf}
          </button>
          {fehler && <p className="fehler">{fehler}</p>}
          {art === "passwort" && !neu && (
            <button type="button" className="textlink" onClick={() => zuArt("vergessen")}>
              Passwort vergessen?
            </button>
          )}
          {art === "vergessen" ? (
            <button type="button" className="textlink" onClick={() => zuArt("passwort")}>
              Zurück zur Anmeldung
            </button>
          ) : (
            methoden?.passwort && (
              <button type="button" className="textlink" onClick={() => zuArt(art === "link" ? "passwort" : "link")}>
                {art === "link" ? (neu ? "Doch mit Passwort registrieren" : "Mit Passwort anmelden") : neu ? "Ohne Passwort registrieren" : "Anmeldelink per E-Mail schicken"}
              </button>
            )
          )}
        </form>
      </div>
    </>
  );
}

function Kopf({ titel, text }: { titel: string; text?: string }) {
  return (
    <header className="seitenkopf">
      <h1>{titel}</h1>
      {text && <p className="lead">{text}</p>}
    </header>
  );
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
