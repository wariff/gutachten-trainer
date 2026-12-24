/**
 * Dezente Animationen mit anime.js (MIT). Wird erst bei Bedarf geladen und
 * respektiert „Bewegung reduzieren“ – dann passiert nichts.
 */
export const bewegungErlaubt = () =>
  typeof window !== "undefined" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Zahl in einem Element von 0 auf den Zielwert hochzählen. */
export async function hochzaehlen(
  el: HTMLElement | null,
  ziel: number,
  dauer = 1100,
) {
  if (!el || !bewegungErlaubt()) return;
  const { animate } = await import("animejs");
  const wert = { n: 0 };
  const endtext = el.textContent ?? "";
  el.textContent = "0";
  animate(wert, {
    n: ziel,
    duration: dauer,
    ease: "outExpo",
    onUpdate: () => {
      el.textContent = String(Math.round(wert.n));
    },
    onComplete: () => {
      el.textContent = endtext;
    },
  });
}

/** Elemente kurz versetzt einblenden (von unten bzw. von der Seite). */
export async function versetztEinblenden(
  els: Element[],
  { x = 0, y = 10, abstand = 60, start = 0 } = {},
) {
  if (!els.length || !bewegungErlaubt()) return;
  const { animate, stagger } = await import("animejs");
  animate(els, {
    opacity: [0, 1],
    translateX: [x, 0],
    translateY: [y, 0],
    duration: 520,
    delay: stagger(abstand, { start }),
    ease: "outQuint",
  });
}

/** Elemente einblenden, sobald sie ins Bild scrollen. */
export function beimScrollenEinblenden(els: HTMLElement[]) {
  if (!els.length || !bewegungErlaubt() || !("IntersectionObserver" in window))
    return () => {};
  const sichtbar = (el: HTMLElement) =>
    el.getBoundingClientRect().top < window.innerHeight;
  const spaeter = els.filter((el) => !sichtbar(el)); // was schon sichtbar ist, bleibt einfach stehen
  spaeter.forEach((el) => (el.style.opacity = "0"));
  const io = new IntersectionObserver(
    (eintraege) => {
      const neu = eintraege
        .filter((e) => e.isIntersecting)
        .map((e) => e.target as HTMLElement);
      if (!neu.length) return;
      neu.forEach((el) => io.unobserve(el));
      void versetztEinblenden(neu, { y: 16, abstand: 90 });
    },
    { rootMargin: "0px 0px -10% 0px" },
  );
  spaeter.forEach((el) => io.observe(el));
  return () => io.disconnect();
}
