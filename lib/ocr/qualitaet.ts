/**
 * Grobe Qualitätsheuristik für OCR-Text: Anteil „unbekannter“ Wörter
 * (Zeichenmüll, keine Vokale, Ziffern-Buchstaben-Mix). > 15 % gilt als schlecht.
 */
const ERLAUBT = /^[A-Za-zÄÖÜäöüß0-9§.,;:!?()\[\]\-–„“"'/%&+]+$/;
const VOKAL = /[aeiouyäöüAEIOUYÄÖÜ]/;

export function unbekannteWoerterQuote(text: string): number {
  const w = text.split(/\s+/).filter((x) => x.length > 1);
  if (!w.length) return 1;
  const schlecht = w.filter((x) => {
    const kern = x.replace(/^[„"'(\[]+|[.,;:!?)\]"'“]+$/g, "");
    if (!kern) return false;
    if (!ERLAUBT.test(kern)) return true;
    if (/^\d+([.,]\d+)*$/.test(kern) || /^§+$/.test(kern) || /^[IVX]+$/.test(kern)) return false;
    if (/\d/.test(kern) && /[a-zäöüß]{2,}/i.test(kern) && !/^\d+[a-z]?$/i.test(kern)) return true;
    return kern.length > 3 && !VOKAL.test(kern);
  });
  return schlecht.length / w.length;
}

export const istSchlecht = (text: string) => text.trim().length < 40 || unbekannteWoerterQuote(text) > 0.15;
