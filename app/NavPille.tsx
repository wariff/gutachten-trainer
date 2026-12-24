"use client";

import { useEffect, useRef } from "react";

/**
 * Liquid-Glass-Pille im Seitenmenü: liegt über dem aktiven Eintrag und gleitet
 * beim Klick zum neuen Ziel. Die Lichtbrechung kommt aus GlasBrechung (.nav-pille).
 */
export default function NavPille({ schluessel }: { schluessel: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const pille = ref.current;
    const nav = pille?.parentElement;
    if (!pille || !nav) return;

    let faehrtBis = 0;
    const hin = (el: Element | null, sofort = false) => {
      const r = el?.getBoundingClientRect();
      if (!el || !r || !r.width || !r.height) {
        pille.style.opacity = "0";
        return;
      }
      const n = nav.getBoundingClientRect();
      if (sofort) pille.style.transition = "none";
      else {
        // Beim Gleiten kurz in die Länge ziehen (flüssiger Tropfen)
        pille.classList.remove("faehrt");
        void pille.offsetWidth;
        pille.classList.add("faehrt");
        window.clearTimeout(faehrtBis);
        faehrtBis = window.setTimeout(
          () => pille.classList.remove("faehrt"),
          520,
        );
      }
      pille.style.width = `${r.width}px`;
      pille.style.height = `${r.height}px`;
      pille.style.transform = `translate(${r.left - n.left + nav.scrollLeft}px, ${r.top - n.top + nav.scrollTop}px)`;
      pille.style.opacity = "1";
      if (sofort) {
        void pille.offsetWidth;
        pille.style.transition = "";
      }
    };
    const aktiv = () => nav.querySelector(".nav-item.an");
    let erstes = pille.style.opacity === "";
    const sync = () => {
      const a = aktiv();
      if (a)
        nav
          .querySelectorAll(".nav-item.ziel")
          .forEach((z) => z !== a && z.classList.remove("ziel"));
      hin(nav.querySelector(".nav-item.ziel") ?? a, erstes);
      erstes = false;
    };

    // Beim Klick sofort losgleiten, nicht erst nach dem Seitenwechsel
    const klick = (e: MouseEvent) => {
      const el = (e.target as Element).closest(".nav-item");
      if (!el || !nav.contains(el) || el.tagName !== "A") return;
      nav
        .querySelectorAll(".nav-item.ziel")
        .forEach((z) => z.classList.remove("ziel"));
      el.classList.add("ziel");
      hin(el);
    };
    nav.addEventListener("click", klick);
    nav.classList.add("mit-pille");

    // Menü klappt Gruppen auf/zu, wird breiter/schmaler → nachziehen
    let warte = 0;
    const spaeter = () => {
      cancelAnimationFrame(warte);
      warte = requestAnimationFrame(sync);
    };
    const ro = new ResizeObserver(spaeter);
    ro.observe(nav);
    nav
      .querySelectorAll(".nav-gruppe, .nav-fuss")
      .forEach((g) => ro.observe(g));
    const mo = new MutationObserver(spaeter);
    mo.observe(nav, {
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
      childList: true,
    });
    sync();

    return () => {
      nav.removeEventListener("click", klick);
      nav.classList.remove("mit-pille");
      ro.disconnect();
      mo.disconnect();
      cancelAnimationFrame(warte);
    };
  }, [schluessel]);

  return <span ref={ref} className="nav-pille" aria-hidden />;
}
