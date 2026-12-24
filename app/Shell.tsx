"use client";

import { newsletterEinloesen } from "@/lib/newsletter";
import NavPille from "./NavPille";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FallKarte } from "@/lib/faelle";
import { gebiet, unterGebiet } from "@/lib/format";
import { hatEntwurf, KEYS, lese, schreibe, useLernstand } from "@/lib/speicher";
import { abgleich, syncStarten } from "@/lib/sync";
import Icon, { IconName } from "./Icon";
import UpsellFenster from "./UpsellFenster";
import Logo from "./Logo";
import { usePhase } from "./StartPhase";
import { START_TEXT } from "@/lib/start";
import { SPRUECHE } from "@/lib/sprueche";
import { KONTO_HINWEIS } from "@/lib/seite";

/** Merkt im Browser, ob ein Konto angemeldet ist (siehe Skript in layout.tsx: blendet Gäste-Inhalte sofort aus). */
function kontoMerken(angemeldet: boolean) {
  try {
    if (angemeldet) localStorage.setItem(KONTO_HINWEIS, "1");
    else localStorage.removeItem(KONTO_HINWEIS);
  } catch {
    /* Speicher nicht verfügbar */
  }
  document.documentElement.classList.toggle("hat-konto", angemeldet);
}

const SEITEN: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Start", icon: "start" },
  { href: "/neu", label: "Eigene Aufgabe hochladen", icon: "neu" },
  { href: "/faelle", label: "Fallbibliothek", icon: "bibliothek" },
  { href: "/profil", label: "Fehlerprofil", icon: "profil" },
  { href: "/leitfaden", label: "Leitfaden", icon: "buch" },
  { href: "/blog", label: "Blog", icon: "info" },
  { href: "/preise", label: "Preise & Abo", icon: "stern" },
  { href: "/campus", label: "Campus", icon: "uni" },
];

export default function Shell({
  alleFaelle,
  vorschauIds,
  children,
}: {
  alleFaelle: FallKarte[];
  /** Fälle, die Gäste sehen. */
  vorschauIds: string[];
  children: React.ReactNode;
}) {
  const pfad = usePathname();
  const offen = usePhase() === "offen";
  const router = useRouter();
  const { profil, verlauf, bestwert } = useLernstand();
  const [menuOffen, setMenuOffen] = useState(false);
  const [eingeklappt, setEingeklappt] = useState(false);
  const [suche, setSuche] = useState("");
  const [zu, setZu] = useState<Record<string, boolean>>({});
  const [entwuerfe, setEntwuerfe] = useState<Record<string, boolean>>({});
  const sucheRef = useRef<HTMLInputElement>(null);
  const [konto, setKonto] = useState<{
    angemeldet: boolean;
    email: string | null;
    plan?: string;
  } | null>(null);
  // Bis die Antwort da ist, entscheidet der Merker im Browser (auf dem Server: Gast).
  const [gast, setGast] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem(KONTO_HINWEIS)) setGast(false);
    } catch {
      /* Speicher nicht verfügbar */
    }
  }, []);
  const faelle = useMemo(
    () => (gast ? alleFaelle.filter((f) => vorschauIds.includes(f.id)) : alleFaelle),
    [gast, alleFaelle, vorschauIds],
  );
  const [upsell, setUpsell] = useState(false);
  // Dynamic Island: beim Scrollen kompakter, bei Seitenwechsel kurzer Puls.
  const [kompakt, setKompakt] = useState(false);
  const [puls, setPuls] = useState(false);
  // Easter Egg: bei jedem Einklappen der Insel ein neuer Spruch (nie zweimal hintereinander derselbe)
  const [spruch, setSpruch] = useState("");
  // Breite des Markennamens → Logo sitzt in der großen Insel direkt rechts daneben
  const markeRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = markeRef.current;
    if (!el) return;
    const setzen = () =>
      el
        .closest<HTMLElement>(".topbar")
        ?.style.setProperty("--marke-b", `${el.offsetWidth}px`);
    setzen();
    const ro = new ResizeObserver(setzen);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!kompakt) return;
    setSpruch((alt) => {
      let neu = alt;
      while (neu === alt)
        neu = SPRUECHE[Math.floor(Math.random() * SPRUECHE.length)];
      return neu;
    });
  }, [kompakt]);
  useEffect(() => {
    let an = false;
    const pruefen = () => {
      const y = window.scrollY;
      // Hysterese, damit die Insel an der Schwelle nicht flackert
      if (!an && y > 48) setKompakt((an = true));
      else if (an && y < 16) setKompakt((an = false));
    };
    pruefen();
    window.addEventListener("scroll", pruefen, { passive: true });
    return () => window.removeEventListener("scroll", pruefen);
  }, []);
  useEffect(() => {
    setPuls(true);
    const t = setTimeout(() => setPuls(false), 650);
    return () => clearTimeout(t);
  }, [pfad]);
  const schliesseUpsell = useCallback(() => setUpsell(false), []);
  // Nach jedem Login im Free-Plan: Upgrade-Angebot (einmal pro Login; Parameter danach entfernen).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("login") !== "ok") return;
    fetch("/api/auth/ich")
      .then((r) => r.json())
      .then((d: { angemeldet: boolean; plan?: string }) => {
        if (d.angemeldet && d.plan === "free") setUpsell(true);
      })
      .catch(() => {})
      .finally(() => {
        p.delete("login");
        const q = p.toString();
        window.history.replaceState(
          null,
          "",
          window.location.pathname + (q ? `?${q}` : "") + window.location.hash,
        );
      });
  }, [pfad]);
  // Lernstand mit dem Konto abgleichen (geräteübergreifend); nach dem Login sofort.
  useEffect(() => syncStarten(), []);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("login") === "ok")
      void abgleich();
  }, [pfad]);

  useEffect(() => {
    fetch("/api/auth/ich")
      .then((r) => r.json())
      .then((k) => {
        setKonto(k);
        setGast(!k?.angemeldet);
        kontoMerken(!!k?.angemeldet);
        if (k?.angemeldet) void newsletterEinloesen(k.email);
      })
      .catch(() => {});
  }, [pfad]);
  async function abmelden() {
    await abgleich().catch(() => {}); // offene Änderungen vorher ins Konto sichern
    await fetch("/api/auth/abmelden", { method: "POST" });
    kontoMerken(false);
    window.location.href = "/";
  }

  useEffect(() => {
    setEingeklappt(lese(KEYS.menu, false));
    setZu(lese(KEYS.gruppen, {}));
  }, []);
  useEffect(() => {
    schreibe(KEYS.menu, eingeklappt);
  }, [eingeklappt]);
  useEffect(() => {
    schreibe(KEYS.gruppen, zu);
  }, [zu]);
  useEffect(() => {
    setMenuOffen(false);
    setEntwuerfe(
      Object.fromEntries(faelle.map((f) => [f.id, hatEntwurf(f.id)])),
    );
  }, [pfad, verlauf, faelle]);

  // Offener Fall in einem der drei Modi; das Menü bleibt beim Blättern im selben Modus.
  const [, modus, id] =
    pfad.match(/^\/(fall|training|rep)\/([^/]+)/) ?? [];
  const aktiverFall = id ? decodeURIComponent(id) : null;
  const modusPfad = `/${modus ?? "training"}`;
  const gruppen = useMemo(() => {
    const m = new Map<string, FallKarte[]>();
    faelle.forEach((f) =>
      m.set(gebiet(f.rechtsgebiet), [
        ...(m.get(gebiet(f.rechtsgebiet)) || []),
        f,
      ]),
    );
    return [...m.entries()];
  }, [faelle]);
  const bearbeitet = faelle.filter((f) => verlauf[f.id]?.length).length;

  const passt = (f: FallKarte) =>
    !suche ||
    `${f.titel} ${f.rechtsgebiet} ${f.fallfrage}`
      .toLowerCase()
      .includes(suche.toLowerCase());
  const treffer = faelle.filter(passt);

  const mobil = () => window.matchMedia("(max-width: 900px)").matches;
  function toggleMenu() {
    if (mobil()) setMenuOffen((o) => !o);
    else setEingeklappt((e) => !e);
  }
  function ausklappenUndSuchen() {
    const sofort = !mobil() && !eingeklappt;
    if (mobil()) setMenuOffen(true);
    else setEingeklappt(false);
    if (sofort) sucheRef.current?.focus();
    else setTimeout(() => sucheRef.current?.focus(), 60);
  }
  function zufallsfall() {
    const offen = faelle.filter(
      (f) => !verlauf[f.id]?.length && f.id !== aktiverFall,
    );
    const pool = offen.length
      ? offen
      : faelle.filter((f) => f.id !== aktiverFall);
    const f = pool[Math.floor(Math.random() * pool.length)];
    if (f) router.push(`${modusPfad}/${f.id}`);
  }

  useEffect(() => {
    function taste(e: KeyboardEvent) {
      const ziel = e.target as HTMLElement;
      const tippt = ziel.tagName === "TEXTAREA" || ziel.tagName === "INPUT";
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleMenu();
      } else if (e.key === "/" && !tippt) {
        e.preventDefault();
        ausklappenUndSuchen();
      } else if (e.key === "Escape" && menuOffen) {
        setMenuOffen(false);
      } else if (e.altKey && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        e.preventDefault();
        const i = faelle.findIndex((f) => f.id === aktiverFall);
        const n = faelle.length;
        const j =
          i < 0 ? 0 : e.key === "ArrowDown" ? (i + 1) % n : (i - 1 + n) % n;
        router.push(`${modusPfad}/${faelle[j].id}`);
      }
    }
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });

  // Lange Seitenleiste: den offenen Fall in Sicht holen, ohne die Seite selbst zu bewegen (das Handy-Menü beginnt oben).
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (mobil()) return;
    const t = setTimeout(() => {
      const nav = navRef.current;
      const an = nav?.querySelector<HTMLElement>(".nav-item.an");
      if (!nav || !an) return;
      const n = nav.getBoundingClientRect();
      const a = an.getBoundingClientRect();
      if (a.top < n.top + 60 || a.bottom > n.bottom - 24)
        nav.scrollBy({ top: a.top - n.top - n.height / 2, behavior: "smooth" });
    }, 280); // nach dem Aufklappen der Gruppe
    return () => clearTimeout(t);
  }, [pfad, gast]);

  function hervorheben(text: string) {
    const i = suche ? text.toLowerCase().indexOf(suche.toLowerCase()) : -1;
    if (i < 0) return text;
    return (
      <>
        {text.slice(0, i)}
        <mark>{text.slice(i, i + suche.length)}</mark>
        {text.slice(i + suche.length)}
      </>
    );
  }

  return (
    <div
      className={`app ${menuOffen ? "menu-offen" : ""} ${eingeklappt ? "eingeklappt" : ""}`}
    >
      {upsell && <UpsellFenster onSchliessen={schliesseUpsell} />}
      <div
        className={`topbar insel${kompakt && !menuOffen ? " kompakt" : ""}${puls ? " puls" : ""}`}
      >
        <button
          className="burger"
          aria-label={menuOffen ? "Menü schließen" : "Menü öffnen"}
          aria-expanded={menuOffen}
          title="Menü (Strg/⌘ + B)"
          // Desktop/iPad quer: Seitenleiste ein-/ausklappen; Handy/iPad hochkant: Menü öffnen
          onClick={() =>
            window.matchMedia("(min-width: 901px)").matches
              ? toggleMenu()
              : setMenuOffen(!menuOffen)
          }
        >
          <span />
          <span />
        </button>
        {/* Mitte: Marke + Logo zentriert; kompakt wandert das Logo nach rechts und die Marke wird zum Spruch */}
        <Link
          href="/"
          className="insel-mitte"
          aria-label="Gutachten-Trainer, zur Startseite"
        >
          <span className="insel-marke" ref={markeRef}>
            Gutachten<em>trainer</em>
          </span>
          <span className="insel-satz" aria-hidden>
            {spruch}
          </span>
          <span className="insel-logo" aria-hidden>
            <Logo size={26} kachel />
          </span>
        </Link>
      </div>
      <div
        className="schleier"
        onClick={() => setMenuOffen(false)}
        aria-hidden
      />

      <nav className="seitenleiste" aria-label="Hauptmenü" ref={navRef}>
        <NavPille schluessel={`${pfad}|${aktiverFall ?? ""}|${eingeklappt}`} />
        <div className="nav-kopf">
          <Link href="/" className="wortmarke" aria-label="Startseite">
            <Logo size={30} />
            <span className="voll">
              Gutachten<em>trainer</em>
            </span>
          </Link>
          <button
            className="nav-toggle"
            onClick={toggleMenu}
            aria-label={eingeklappt ? "Menü ausklappen" : "Menü einklappen"}
            data-tip={eingeklappt ? "Ausklappen (Strg B)" : undefined}
            title="Strg/⌘ + B"
          >
            <Icon name={eingeklappt ? "aus" : "ein"} />
          </button>
        </div>

        <label
          className="suche"
          onClick={() => eingeklappt && ausklappenUndSuchen()}
        >
          <Icon name="lupe" />
          <input
            ref={sucheRef}
            value={suche}
            onChange={(e) => setSuche(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setSuche("");
                e.currentTarget.blur();
              }
              if (e.key === "Enter" && treffer[0]) {
                router.push(`${modusPfad}/${treffer[0].id}`);
                setSuche("");
              }
            }}
            placeholder="Fall suchen"
            aria-label="Fall suchen"
          />
          <kbd>/</kbd>
        </label>

        <div className="nav-gruppe">
          {SEITEN.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className={`nav-item ${pfad === s.href || (s.href === "/blog" && pfad.startsWith("/blog/")) ? "an" : ""}`}
              data-tip={s.label}
              aria-current={pfad === s.href ? "page" : undefined}
            >
              <Icon name={s.icon} /> <span className="nav-text">{s.label}</span>
              {s.href === "/profil" && profil.__versuche ? (
                <span className="zahl">{profil.__versuche}</span>
              ) : null}
            </Link>
          ))}
        </div>

        <div className="nav-gruppe faelle-nav">
          <div className="nav-titel">
            Fälle{" "}
            <span>
              {bearbeitet}/{faelle.length}
            </span>
          </div>
          <div className="gesamt" aria-hidden>
            <span
              style={{
                width: `${(bearbeitet / Math.max(1, faelle.length)) * 100}%`,
              }}
            />
          </div>

          {gruppen.map(([g, liste]) => {
            const sicht = liste.filter(passt);
            if (suche && !sicht.length) return null;
            // Ohne eigene Wahl ist nur die Gruppe mit dem offenen Fall aufgeklappt.
            const offen =
              !!suche || !(zu[g] ?? !liste.some((f) => f.id === aktiverFall));
            const fertig = liste.filter((f) => verlauf[f.id]?.length).length;
            return (
              <div key={g} className={`nav-sub ${offen ? "offen" : ""}`}>
                <button
                  className="nav-subtitel"
                  onClick={() => setZu({ ...zu, [g]: offen })}
                  aria-expanded={offen}
                >
                  <Icon name="pfeil" />
                  <span className="nav-text">{g}</span>
                  <span className="zahl">
                    {fertig}/{liste.length}
                  </span>
                </button>
                <div className="klappe">
                  <div>
                    {sicht.map((f) => {
                      const bw = bestwert(f.id);
                      const entwurf = bw === null && entwuerfe[f.id];
                      const an = aktiverFall === f.id;
                      return (
                        <Link
                          key={f.id}
                          href={`${modusPfad}/${f.id}`}
                          className={`nav-item fall ${an ? "an" : ""}`}
                          data-tip={f.titel}
                          aria-current={an ? "page" : undefined}
                          onClick={() => setSuche("")}
                        >
                          <span
                            className={`punkt ${bw !== null ? (bw >= 7 ? "gut" : "mittel") : entwurf ? "entwurf" : ""}`}
                          />
                          <span className="nav-text">
                            {hervorheben(f.titel)}
                            <small>{unterGebiet(f.rechtsgebiet)}</small>
                          </span>
                          {bw !== null ? (
                            <span className="zahl">{bw}</span>
                          ) : entwurf ? (
                            <span className="zahl">Entwurf</span>
                          ) : null}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
          {suche && !treffer.length && (
            <p className="nav-leer">
              Kein Fall zu „{suche}“{gast && " in der Vorschau"}.
            </p>
          )}
          {gast && (
            <Link
              href={offen ? "/registrieren?weiter=%2Ffaelle" : "/warteliste"}
              className="nav-mehr"
            >
              {alleFaelle.length - faelle.length} weitere Fälle {offen ? "mit Konto" : `ab dem ${START_TEXT}`}
            </Link>
          )}

          <div className="nav-aktionen">
            <button
              className="nav-item"
              onClick={zufallsfall}
              data-tip="Zufälliger Fall"
            >
              <Icon name="zufall" />{" "}
              <span className="nav-text">Zufälliger Fall</span>
            </button>
            <Link
              href="/neu"
              className={`nav-item eigen ${aktiverFall === "eigen" ? "an" : ""}`}
              data-tip="Eigener Sachverhalt"
            >
              <Icon name="plus" />{" "}
              <span className="nav-text">Eigener Sachverhalt</span>
            </Link>
          </div>
        </div>

        <div className="nav-fuss">
          {konto?.angemeldet ? (
            <div className="konto-zeile" data-tip={konto.email ?? ""}>
              <Icon name="person" />{" "}
              <span className="nav-text">{konto.email}</span>
              <button className="textlink" onClick={abmelden}>
                Abmelden
              </button>
            </div>
          ) : (
            <Link
              href={`/anmelden?weiter=${encodeURIComponent(pfad)}`}
              className={`nav-item ${pfad === "/anmelden" || pfad === "/registrieren" ? "an" : ""}`}
              data-tip="Anmelden"
            >
              <Icon name="person" /> <span className="nav-text">Anmelden</span>
            </Link>
          )}
          <Link
            href="/einstellungen"
            className={`nav-item ${pfad === "/einstellungen" ? "an" : ""}`}
            data-tip="Einstellungen & Daten"
          >
            <Icon name="zahnrad" />{" "}
            <span className="nav-text">Einstellungen & Daten</span>
          </Link>
          <Link
            href="/ueber"
            className={`nav-item ${pfad === "/ueber" ? "an" : ""}`}
            data-tip="Über & Datenschutz"
          >
            <Icon name="info" />{" "}
            <span className="nav-text">Über & Datenschutz</span>
          </Link>
          <p className="tasten">
            <span>
              <kbd>Strg</kbd>
              <kbd>B</kbd> Menü
            </span>
            <span>
              <kbd>/</kbd> Suche
            </span>
          </p>
        </div>
      </nav>

      <main className="inhalt">
        {children}
        <footer className="rechtslinks">
          <Link href="/impressum">Impressum</Link>
          <Link href="/datenschutz">Datenschutz</Link>
          <Link href="/agb">AGB</Link>
          <Link href="/widerruf" className="betont">Vertrag widerrufen</Link>
          <Link href="/kuendigen" className="betont">Verträge hier kündigen</Link>
        </footer>
      </main>
    </div>
  );
}
