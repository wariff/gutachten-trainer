import { extractText, getDocumentProxy } from "unpdf";

/** Textlayer eines PDFs. Liefert auch die Seitenzahl, um Scans zu erkennen. */
export async function pdfZuText(buffer: Buffer): Promise<{ text: string; seiten: number }> {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { totalPages, text } = await extractText(pdf, { mergePages: true });
  return { text: text.replace(/[ \t]+\n/g, "\n").trim(), seiten: totalPages };
}
