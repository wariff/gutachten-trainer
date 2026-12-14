/** Parser für die XML-Dateien von gesetze-im-internet.de (eine <norm> je Paragraph/Artikel). */
export type GeparsteNorm = { gesetz: string; paragraph: string; absatz: string; titel: string | null; text: string; stand: string | null };

const ENT: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'", "&#160;": " ", "&nbsp;": " " };
const entities = (s: string) => s.replace(/&(amp|lt|gt|quot|apos|nbsp|#160);/g, (m) => ENT[m] ?? m).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
const feld = (xml: string, tag: string) => xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? null;

/** Inhalt eines <Content>-Blocks in lesbaren Text umwandeln (Absätze und Aufzählungen als Zeilen). */
export function inhaltZuText(content: string): string {
  return entities(
    content
      .replace(/<BR\s*\/?>/gi, "\n")
      .replace(/<(DL|DT)\b[^>]*>/gi, "\n")
      .replace(/<\/(P|DD|LA|DT)>/gi, (m) => (/DT/i.test(m) ? " " : "\n"))
      .replace(/<[^>]+>/g, "")
  )
    .split("\n")
    .map((z) => z.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

export function parseGesetzXml(xml: string): GeparsteNorm[] {
  const stand = entities(feld(xml, "standkommentar") ?? "").replace(/\s+/g, " ").trim() || null;
  const out: GeparsteNorm[] = [];
  for (const m of xml.matchAll(/<norm\b[^>]*>([\s\S]*?)<\/norm>/g)) {
    const n = m[1];
    const jurabk = entities(feld(n, "jurabk") ?? "").trim();
    const enbez = entities(feld(n, "enbez") ?? "").trim();
    const content = feld(n, "Content");
    if (!jurabk || !enbez || !content) continue;
    const art = /^Art/i.test(enbez);
    const nr = enbez.replace(/^(§+|Art\.?|Artikel)\s*/i, "").trim();
    if (!/^\d/.test(nr)) continue; // Überschriften, Anlagen etc. überspringen
    const text = inhaltZuText(content);
    if (!text || /^\(weggefallen\)$/i.test(text)) continue;
    const titel = entities(feld(n, "titel") ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() || null;
    out.push({ gesetz: jurabk.toUpperCase().replace(/\s+/g, ""), paragraph: art ? `Art. ${nr}` : nr, absatz: "", titel, text, stand });
  }
  return out;
}
