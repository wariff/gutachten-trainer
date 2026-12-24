"use client";

import { useEffect } from "react";

/**
 * Echte Lichtbrechung für Glasflächen (Chrome/Edge): pro Element eine SVG-Verschiebungskarte,
 * die den Hintergrund am Rand wie eine gewölbte Glaskante verbiegt. Safari/Firefox unterstützen
 * SVG-Filter in backdrop-filter nicht und behalten das normale Milchglas.
 */
const ZIELE: [string, number][] = [
  [".topbar.insel", 5],
  [".sekundaer", 3],
  [".chip", 3],
  [".kachel.gross", 6],
  [".nav-pille", 1.5],
];
const SVG_NS = "http://www.w3.org/2000/svg";

function unterstuetzt() {
  const ua = navigator.userAgent;
  if (!/Chrome\/\d+/.test(ua) || /CriOS|FxiOS/.test(ua)) return false; // iOS-Browser sind immer WebKit
  if (matchMedia("(prefers-reduced-transparency: reduce)").matches)
    return false;
  return (
    CSS.supports("backdrop-filter", "url(#x)") ||
    CSS.supports("-webkit-backdrop-filter", "url(#x)")
  );
}

/** Verschiebungskarte für ein abgerundetes Rechteck: R/G = Versatz in x/y, 128 = keiner. */
function karte(w: number, h: number, radius: number): string {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const bild = ctx.createImageData(w, h);
  const r = Math.min(radius, w / 2, h / 2);
  const rand = Math.max(6, Math.min(h * 0.32, 22)); // Breite der lichtbrechenden Kante
  const hx = w / 2 - r,
    hy = h / 2 - r;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2,
        py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - hx,
        qy = Math.abs(py) - hy;
      // Abstand zur Kante (innen positiv) und Normale nach außen
      let nx = 0,
        ny = 0,
        abstand: number;
      if (qx > 0 && qy > 0) {
        const l = Math.hypot(qx, qy) || 1;
        abstand = r - l;
        nx = (qx / l) * Math.sign(px);
        ny = (qy / l) * Math.sign(py);
      } else if (qx > qy) {
        abstand = r - qx;
        nx = Math.sign(px);
      } else {
        abstand = r - qy;
        ny = Math.sign(py);
      }
      const s =
        abstand < rand ? Math.pow(1 - Math.max(0, abstand) / rand, 2) : 0;
      const i = (y * w + x) * 4;
      bild.data[i] = 128 + nx * s * 127;
      bild.data[i + 1] = 128 + ny * s * 127;
      bild.data[i + 2] = 128;
      bild.data[i + 3] = 255;
    }
  }
  ctx.putImageData(bild, 0, 0);
  return c.toDataURL();
}

export default function GlasBrechung() {
  useEffect(() => {
    if (!unterstuetzt()) return;
    document.documentElement.classList.add("brechung");
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute(
      "style",
      "position:absolute;width:0;height:0;overflow:hidden",
    );
    document.body.appendChild(svg);

    const filter = new Map<
      HTMLElement,
      { f: SVGFilterElement; w: number; h: number; unschaerfe: number }
    >();
    let zaehler = 0;
    let warte = 0;

    const aufbauen = (el: HTMLElement, unschaerfe: number) => {
      const rect = el.getBoundingClientRect();
      const w = Math.round(rect.width),
        h = Math.round(rect.height);
      if (w < 8 || h < 8) return;
      let e = filter.get(el);
      if (e && e.w === w && e.h === h) return;
      if (!e) {
        const f = document.createElementNS(SVG_NS, "filter");
        f.id = `glas-${++zaehler}`;
        svg.appendChild(f);
        e = { f, w, h, unschaerfe };
        filter.set(el, e);
        beobachter.observe(el);
      }
      e.w = w;
      e.h = h;
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      const staerke = Math.min(28, Math.max(10, h * 0.4));
      e.f.setAttribute("x", "0");
      e.f.setAttribute("y", "0");
      e.f.setAttribute("width", String(w));
      e.f.setAttribute("height", String(h));
      e.f.setAttribute("filterUnits", "userSpaceOnUse");
      e.f.setAttribute("color-interpolation-filters", "sRGB");
      e.f.innerHTML = `<feImage href="${karte(w, h, radius)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="karte"/><feDisplacementMap in="SourceGraphic" in2="karte" scale="${staerke}" xChannelSelector="R" yChannelSelector="G"/>`;
      el.style.backdropFilter = `url(#${e.f.id}) blur(${unschaerfe}px) saturate(180%)`;
    };

    const beobachter = new ResizeObserver((eintraege) => {
      for (const ei of eintraege) {
        const el = ei.target as HTMLElement;
        const e = filter.get(el);
        if (e) aufbauen(el, e.unschaerfe);
      }
    });

    const scannen = () => {
      warte = 0;
      for (const [el, e] of filter) {
        if (!el.isConnected) {
          beobachter.unobserve(el);
          e.f.remove();
          filter.delete(el);
        }
      }
      for (const [sel, unschaerfe] of ZIELE)
        document
          .querySelectorAll<HTMLElement>(sel)
          .forEach((el) => aufbauen(el, unschaerfe));
    };
    const spaeter = () => {
      if (!warte) warte = requestAnimationFrame(scannen);
    };
    const dom = new MutationObserver(spaeter);
    dom.observe(document.body, { childList: true, subtree: true });
    scannen();
    return () => {
      dom.disconnect();
      beobachter.disconnect();
      cancelAnimationFrame(warte);
      svg.remove();
      document.documentElement.classList.remove("brechung");
    };
  }, []);
  return null;
}
