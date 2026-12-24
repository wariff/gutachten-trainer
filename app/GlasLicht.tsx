"use client";

import { useEffect } from "react";

/** Lichtreflex auf dem Glas der Bedienebene (Insel, aktiver Menüeintrag): folgt Maus bzw. Finger (setzt --mx/--my auf dem Element). */
const GLAS = ".topbar.insel, .nav-item.an";

export default function GlasLicht() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let el: HTMLElement | null = null;
    let raf = 0;
    const bewegen = (e: PointerEvent) => {
      const ziel = (e.target as Element | null)?.closest?.(GLAS) as HTMLElement | null;
      if (el && el !== ziel) el.style.removeProperty("--licht");
      el = ziel;
      if (!el) return;
      cancelAnimationFrame(raf);
      const x = e.clientX, y = e.clientY;
      raf = requestAnimationFrame(() => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${((x - r.left) / r.width) * 100}%`);
        el.style.setProperty("--my", `${((y - r.top) / r.height) * 100}%`);
        el.style.setProperty("--licht", "1");
      });
    };
    const weg = () => el?.style.removeProperty("--licht");
    document.addEventListener("pointermove", bewegen, { passive: true });
    document.addEventListener("pointerleave", weg);
    return () => {
      document.removeEventListener("pointermove", bewegen);
      document.removeEventListener("pointerleave", weg);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
