import type Anthropic from "@anthropic-ai/sdk";
import { freitext, MODELLE } from "../llm/client";

const SYSTEM = `Du transkribierst juristische Klausurtexte (gedruckt oder handschriftlich) aus Bildern/PDFs.
- Gib NUR den Text wieder, exakt und vollständig, in Lesereihenfolge. Zeilenumbrüche der Vorlage beibehalten.
- Nichts ergänzen, nicht korrigieren, nicht zusammenfassen, keine Kommentare.
- Unleserliche Stellen als [unleserlich] markieren. Durchgestrichenes weglassen.
- Paragraphenzeichen (§), Absätze (I, II, Abs.) und Abkürzungen originalgetreu übernehmen.`;

export const VISION_BILDTYPEN = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;

export async function claudeVisionOcr(buffer: Buffer, mime: string, schluessel: string): Promise<string> {
  const data = buffer.toString("base64");
  const block: Anthropic.Beta.Messages.BetaContentBlockParam =
    mime === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
      : { type: "image", source: { type: "base64", media_type: mime as (typeof VISION_BILDTYPEN)[number], data } };
  return freitext({
    route: "ocr",
    schluessel,
    modell: process.env.LLM_MODEL_OCR || MODELLE.deep,
    system: SYSTEM,
    nutzer: [block, { type: "text", text: "Transkribiere den Text." }],
    maxTokens: 32000,
  });
}
