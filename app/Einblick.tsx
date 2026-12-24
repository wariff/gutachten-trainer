"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "./Icon";

/**
 * Bilder-Karussell „Ein Blick in die App“ auf der Startseite (nur ohne Konto).
 * Die Bilder stammen aus der echten Oberfläche: `npm run einblick` (scripts/einblick-bilder.mjs).
 * Blättern: wischen/scrollen (CSS Scroll-Snap), Pfeile, Punkte, Pfeiltasten. Der automatische Wechsel
 * hält bei Mauszeiger über dem Karussell an, endet bei der ersten eigenen Bedienung und lässt sich
 * mit dem Pause-Knopf steuern; bei „Bewegung reduzieren“ läuft er gar nicht.
 */
const FOLIEN = [
  {
    id: "schritt",
    titel: "Schritt für Schritt statt Musterlösung",
    text: "Der Fall wird in Prüfungsschritte zerlegt. Du schreibst jeden selbst und bekommst sofort eine Rückmeldung.",
    alt: "Trainingsansicht: links der Sachverhalt, in der Mitte der eigene Text zum Prüfungsschritt mit Rückmeldung, rechts die Hinweis-Leiter.",
  },
  {
    id: "randbemerkungen",
    titel: "Randbemerkungen an der richtigen Zeile",
    text: "Was gelungen ist und wo es hakt, steht direkt neben deinem Satz, mit Schweregrad und Formulierungsgerüst.",
    alt: "Korrigierte Lösung: neben einzelnen Zeilen stehen grüne, rote und gelbe Randbemerkungen.",
  },
  {
    id: "bewertung",
    titel: "Punktespanne und Votum",
    text: "Eine Übungseinschätzung in Punkten, dazu deine Stärken und was du übersehen hast.",
    alt: "Auswertung: Punktespanne 8 bis 10, Notenstufe befriedigend, Votum, Stärken und übersehene Punkte.",
  },
  {
    id: "repetitor",
    titel: "Der KI-Repetitor fragt nach",
    text: "Besprich den Fall im Dialog. Statt die Lösung zu verraten, führt er dich mit Rückfragen zum Ergebnis.",
    alt: "Fallbesprechung als Dialog: Der Repetitor stellt Fragen zum Gewahrsam, daneben der Besprechungsplan.",
  },
  {
    id: "profil",
    titel: "Dein Fehlerprofil",
    text: "Über alle Korrekturen hinweg siehst du, welche Fehler sich wiederholen und welche Themen schon sitzen.",
    alt: "Fehlerprofil: Kennzahlen, Beherrschung je Konzept als Balken und die häufigsten Fehler.",
  },
] as const;

export default function Einblick() {
  const wurzel = useRef<HTMLElement>(null);
  const bahn = useRef<HTMLDivElement>(null);
  const finger = useRef<{ x: number; y: number } | null>(null); // Startpunkt einer Berührung
  const [aktiv, setAktiv] = useState(0);
  const [laeuft, setLaeuft] = useState(true); // automatischer Wechsel gewünscht
  const [sichtbar, setSichtbar] = useState(false);
  const n = FOLIEN.length;

  const zu = useCallback((i: number) => {
    const el = bahn.current;
    if (!el) return;
    const kinder = el.children;
    const ziel = kinder[((i % kinder.length) + kinder.length) % kinder.length] as HTMLElement;
    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Nur die Bahn bewegen (scrollIntoView würde auch die Seite verschieben).
    el.scrollTo({
      left: ziel.offsetLeft - (kinder[0] as HTMLElement).offsetLeft,
      behavior: ruhig ? "auto" : "smooth",
    });
  }, []);

  // Aktives Bild aus der Rollposition bestimmen.
  useEffect(() => {
    const el = bahn.current;
    if (!el) return;
    let raf = 0;
    const messen = () => {
      raf = 0;
      const kinder = [...el.children] as HTMLElement[];
      const max = el.scrollWidth - el.clientWidth;
      // Das letzte Bild kann nicht bis an den linken Rand rollen: am Ende der Bahn ist es das aktive.
      if (max > 0 && el.scrollLeft >= max - 2) return setAktiv(kinder.length - 1);
      const start = kinder[0].offsetLeft;
      let naechstes = 0;
      let abstand = Infinity;
      kinder.forEach((k, i) => {
        const a = Math.abs(k.offsetLeft - start - el.scrollLeft);
        if (a < abstand) {
          abstand = a;
          naechstes = i;
        }
      });
      setAktiv(naechstes);
    };
    const rollen = () => {
      if (!raf) raf = requestAnimationFrame(messen);
    };
    el.addEventListener("scroll", rollen, { passive: true });
    return () => {
      el.removeEventListener("scroll", rollen);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Automatisch nur wechseln, solange das Karussell im Bild ist.
  useEffect(() => {
    const el = wurzel.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setSichtbar(e.isIntersecting), { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const selbst = (i: number) => {
    setLaeuft(false);
    zu(Math.max(0, Math.min(n - 1, i)));
  };

  return (
    <section
      ref={wurzel}
      className={`block einblick${laeuft && sichtbar ? " auto" : ""}`}
      aria-roledescription="Karussell"
      aria-label="Ein Blick in die App"
    >
      <div className="einblick-kopf">
        <div>
          <h2 className="label">Ein Blick in die App</h2>
          <p>So sieht das Training aus, hier am Übungsfall „Das Handy in der Mensa“.</p>
        </div>
        <div className="einblick-knoepfe">
          <button
            type="button"
            className="einblick-pause"
            onClick={() => setLaeuft((l) => !l)}
            aria-label={laeuft ? "Automatischen Bildwechsel anhalten" : "Automatischen Bildwechsel starten"}
          >
            <Icon name={laeuft ? "pause" : "abspielen"} size={15} />
          </button>
          <button type="button" className="zurueck" onClick={() => selbst(aktiv - 1)} disabled={aktiv === 0} aria-label="Vorheriges Bild">
            <Icon name="pfeil" size={18} />
          </button>
          <button type="button" onClick={() => selbst(aktiv + 1)} disabled={aktiv === n - 1} aria-label="Nächstes Bild">
            <Icon name="pfeil" size={18} />
          </button>
        </div>
      </div>

      <div
        ref={bahn}
        className="einblick-bahn"
        tabIndex={0}
        aria-label="Bilder aus der App, mit den Pfeiltasten blättern"
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          selbst(aktiv + (e.key === "ArrowRight" ? 1 : -1));
        }}
        // Eigenes seitliches Wischen oder Scrollen beendet den automatischen Wechsel (senkrechtes Scrollen der Seite nicht).
        onWheel={(e) => {
          if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) setLaeuft(false);
        }}
        onTouchStart={(e) => {
          finger.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchMove={(e) => {
          const start = finger.current;
          if (!start) return;
          const dx = Math.abs(e.touches[0].clientX - start.x);
          if (dx > 10 && dx > Math.abs(e.touches[0].clientY - start.y)) {
            finger.current = null;
            setLaeuft(false);
          }
        }}
      >
        {FOLIEN.map((f, i) => (
          <figure
            key={f.id}
            className={`einblick-folie${i === aktiv ? " an" : ""}`}
            role="group"
            aria-roledescription="Bild"
            aria-label={`${i + 1} von ${n}: ${f.titel}`}
            onClick={i === aktiv ? undefined : () => selbst(i)}
          >
            <div className="einblick-bild">
              <picture>
                <source media="(max-width: 700px)" srcSet={`/einblick/${f.id}-mobil.webp`} width={780} height={1040} />
                <img
                  src={`/einblick/${f.id}.webp`}
                  width={2240}
                  height={1400}
                  alt={f.alt}
                  loading={i === 0 ? undefined : "lazy"}
                  decoding="async"
                  draggable={false}
                />
              </picture>
            </div>
            <figcaption>
              <strong>{f.titel}</strong>
              <span>{f.text}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="einblick-punkte">
        {FOLIEN.map((f, i) => (
          <button
            key={f.id}
            type="button"
            className={i === aktiv ? "an" : ""}
            onClick={() => selbst(i)}
            aria-label={`Bild ${i + 1} von ${n}: ${f.titel}`}
            aria-current={i === aktiv ? "true" : undefined}
          >
            <span className="punkt">
              {/* Füllt sich, solange das Bild steht; am Ende geht es zum nächsten (nach dem letzten wieder zum ersten). */}
              <i onAnimationEnd={i === aktiv ? () => zu(aktiv + 1) : undefined} />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
