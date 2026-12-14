import { claudeVisionOcr, VISION_BILDTYPEN } from "./claudeVision";
import { docxZuText } from "./docx";
import { mistralOcr } from "./mistral";
import { pdfZuText } from "./pdfText";
import { istSchlecht, unbekannteWoerterQuote } from "./qualitaet";

export const MAX_BYTES = 20 * 1024 * 1024;
export const MAX_SEITEN = 30;

export type OcrErgebnis = { text: string; engine: string; qualitaet: number; warnung?: string };

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export class OcrFehler extends Error {}

/** Wählt die Engine nach Dateityp und Qualität: lokal → Mistral → Claude Vision. */
/** `vorOcr(seiten)` wird vor einer kostenpflichtigen Texterkennung aufgerufen (Kontingent prüfen, darf werfen). */
export async function erkenne(
  buffer: Buffer, mime: string, schluessel: string, vorOcr: (seiten: number) => Promise<void> = async () => {}
): Promise<OcrErgebnis> {
  if (buffer.length > MAX_BYTES) throw new OcrFehler("Datei zu groß (max. 20 MB).");

  if (mime === DOCX) {
    const text = await docxZuText(buffer);
    return { text, engine: "docx", qualitaet: 1 };
  }
  if (mime === "text/plain") {
    return { text: buffer.toString("utf8"), engine: "text", qualitaet: 1 };
  }

  const istPdf = mime === "application/pdf";
  if (!istPdf && !(VISION_BILDTYPEN as readonly string[]).includes(mime)) {
    throw new OcrFehler("Dateityp nicht unterstützt. Erlaubt: PDF, DOCX, JPG, PNG, WEBP (HEIC bitte als JPG exportieren).");
  }

  let seiten = 1;
  if (istPdf) {
    const p = await pdfZuText(buffer);
    seiten = p.seiten;
    if (seiten > MAX_SEITEN) throw new OcrFehler(`Zu viele Seiten (max. ${MAX_SEITEN}).`);
    // Textlayer vorhanden und brauchbar → keine OCR nötig.
    if (p.text.length > 80 * seiten && !istSchlecht(p.text)) return { text: p.text, engine: "pdf-text", qualitaet: 1 - unbekannteWoerterQuote(p.text) };
  }
  await vorOcr(seiten);

  let text = "";
  let engine = "";
  if (process.env.MISTRAL_API_KEY) {
    try {
      text = await mistralOcr(buffer, mime);
      engine = "mistral";
    } catch (e) {
      console.error("Mistral OCR fehlgeschlagen:", e);
    }
  }
  if (!text || istSchlecht(text)) {
    const vision = await claudeVisionOcr(buffer, mime, schluessel);
    if (vision.trim()) {
      text = vision;
      engine = engine ? `${engine}+claude` : "claude";
    }
  }
  const q = 1 - unbekannteWoerterQuote(text);
  return {
    text: text.trim(),
    engine,
    qualitaet: Math.round(q * 100) / 100,
    warnung: istSchlecht(text) ? "Die Erkennung ist unsicher – bitte den Text sorgfältig prüfen und korrigieren." : undefined,
  };
}
