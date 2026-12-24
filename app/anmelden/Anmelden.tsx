"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { NEWSLETTER_TEXT, newsletterVormerken } from "@/lib/newsletter";

const ABSENDER = "login@gutachten-trainer.de";
const WARTEN = 60; // Sekunden bis zum erneuten Senden (Supabase-Mindestabstand)
const PASSWORT_MIN = 8;

type Modus = "passwort" | "registrieren" | "link" | "vergessen";
type Gesendet = "link" | "registrieren" | "vergessen";

const FEHLER: Record<string, string> = {
  link: "Der Link ist ungültig oder abgelaufen. Fordere einfach einen neuen an.",
  google: "Die Anmeldung mit Google hat nicht geklappt. Bitte versuche es erneut oder nutze E-Mail.",
};

export default function Anmelden() {
  const p = useSearchParams();
  const router = useRouter();
  const weiter = p.get("weiter") ?? "/einstellungen";
  const [modus, setModus] = useState<Modus>(p.get("modus") === "registrieren" ? "registrieren" : "passwort");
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
    if (methoden && !methoden.passwort) setModus("link");
  }, [methoden]);
  useEffect(() => {
    if (rest <= 0) return;
    const t = setTimeout(() => setRest((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [rest]);

  const wechseln = (m: Modus) => {
    setModus(m);
    setFehler(null);
  };

  async function absenden(e?: React.FormEvent, art: Modus = modus) {
    e?.preventDefault();
    setErneut(gesendet !== null);
    setLaedt(true);
    setFehler(null);
    try {
      const r =
        art === "link"
          ? await fetch("/api/auth/link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, weiter }) })
          : await fetch("/api/auth/passwort", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ aktion: art === "passwort" ? "anmelden" : art, email, passwort, weiter }),
            });
      const d = await r.json();
      if (!r.ok) {
        setFehler(d.fehler ?? "Das hat nicht geklappt.");
        return;
      }
      if (art === "passwort") {
        router.replace(d.ziel);
        router.refresh();
        return;
      }
      if (art === "registrieren" || newsletter) newsletterVormerken(email, newsletter);
      setDevLink(d.devLink ?? null);
      setGesendet(art as Gesendet);
      setRest(WARTEN);
    } catch {
      setFehler("Keine Verbindung. Bitte versuche es erneut.");
    } finally {
      setLaedt(false);
    }
  }

  if (gesendet) {
    const text =
      gesendet === "registrieren" ? (
        <>Fast geschafft: Wir haben dir eine Mail an <b>{email}</b> geschickt. Tippe dort auf den Button, um deine Adresse zu bestätigen. Danach bist du angemeldet.</>
      ) : gesendet === "vergessen" ? (
        <>Wir haben dir an <b>{email}</b> einen Link geschickt, mit dem du ein neues Passwort festlegst. Er ist 15 Minuten gültig.</>
      ) : (
        <>{erneut ? "Neuer Link unterwegs" : "Wir haben dir einen Link"} an <b>{email}</b> geschickt. Er ist 15 Minuten gültig.</>
      );
    return (
      <>
        <Kopf />
        <div className="leer-box">
          <p>{text}</p>
          <div className="spam-hinweis" role="note">
            <b>Keine Mail im Posteingang?</b>
            <ul>
              <li>Sieh im Ordner <b>Spam</b>, <b>Junk</b> oder <b>Werbung</b> nach.</li>
              <li>Absender ist <b>Gutachten-Trainer &lt;{ABSENDER}&gt;</b>. Markiere die Mail als „Kein Spam“, dann kommen künftige Mails direkt an.</li>
              <li>Prüfe die Schreibweise deiner Adresse.</li>
            </ul>
            <button className="textlink" onClick={() => absenden(undefined, gesendet)} disabled={rest > 0 || laedt}>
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
          <button className="textlink" onClick={() => { setGesendet(null); setRest(0); setModus("passwort"); }}>
            Zurück zur Anmeldung
          </button>
        </div>
      </>
    );
  }

  const mitPasswort = modus === "passwort" || modus === "registrieren";
  const knopf = { passwort: "Anmelden", registrieren: "Konto erstellen", link: "Login-Link senden", vergessen: "Link zum Zurücksetzen senden" }[modus];

  return (
    <>
      <Kopf />
      <div className="anmelde-karte">
        {methoden?.google && (
          <>
            <a className="google-knopf" href={`/api/auth/google?weiter=${encodeURIComponent(weiter)}`}>
              <GoogleLogo />
              Mit Google fortfahren
            </a>
            <div className="oder">
              <span>oder mit E-Mail</span>
            </div>
          </>
        )}

        {methoden?.passwort !== false && modus !== "vergessen" && (
          <div className="anmelde-tabs" role="tablist">
            {(["passwort", "registrieren", "link"] as const).map((m) => (
              <button key={m} type="button" role="tab" aria-selected={modus === m} className={modus === m ? "an" : ""} onClick={() => wechseln(m)}>
                {m === "passwort" ? "Anmelden" : m === "registrieren" ? "Registrieren" : "Ohne Passwort"}
              </button>
            ))}
          </div>
        )}

        <form className="anmelde-form" onSubmit={absenden}>
          {modus === "vergessen" && <p className="hint">Gib deine E-Mail-Adresse ein. Wir schicken dir einen Link, mit dem du ein neues Passwort festlegst.</p>}
          {modus === "link" && <p className="hint">Wir schicken dir einen Anmeldelink per E-Mail. Ein Passwort brauchst du nicht.</p>}
          <label>
            E-Mail-Adresse
            <input type="email" required autoComplete={modus === "registrieren" ? "email" : "username"} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="du@uni-beispiel.de" />
          </label>
          {mitPasswort && (
            <label>
              Passwort
              <span className="passwort-feld">
                <input
                  type={zeigen ? "text" : "password"}
                  required
                  minLength={modus === "registrieren" ? PASSWORT_MIN : undefined}
                  maxLength={72}
                  autoComplete={modus === "registrieren" ? "new-password" : "current-password"}
                  value={passwort}
                  onChange={(e) => setPasswort(e.target.value)}
                />
                <button type="button" className="textlink" onClick={() => setZeigen(!zeigen)} aria-label={zeigen ? "Passwort verbergen" : "Passwort anzeigen"}>
                  {zeigen ? "Verbergen" : "Anzeigen"}
                </button>
              </span>
            </label>
          )}
          {modus === "registrieren" && <p className="hint">Mindestens {PASSWORT_MIN} Zeichen. Danach bestätigst du einmalig deine E-Mail-Adresse.</p>}
          {(modus === "registrieren" || modus === "link") && (
            <p className="hint">Mit deiner Hochschuladresse wirst du automatisch einer Campus-Lizenz deiner Hochschule zugeordnet, falls es eine gibt.</p>
          )}
          {(modus === "registrieren" || modus === "link") && (
            <label className="einwilligung">
              <input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} />
              <span>{NEWSLETTER_TEXT} (freiwillig)</span>
            </label>
          )}
          <button className="primaer" disabled={laedt}>
            {laedt ? "Bitte warten …" : knopf}
          </button>
          {fehler && <p className="fehler">{fehler}</p>}
          {modus === "passwort" && (
            <button type="button" className="textlink" onClick={() => wechseln("vergessen")}>
              Passwort vergessen?
            </button>
          )}
          {modus === "vergessen" && (
            <button type="button" className="textlink" onClick={() => wechseln("passwort")}>
              Zurück zur Anmeldung
            </button>
          )}
        </form>
      </div>
    </>
  );
}

function Kopf() {
  return (
    <header className="seitenkopf">
      <h1>Anmelden</h1>
      <p className="lead">Dein bisheriger Lernstand auf diesem Gerät wird übernommen.</p>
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
