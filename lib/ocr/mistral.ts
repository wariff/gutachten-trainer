/** Mistral OCR (EU-Anbieter). Aktiv, wenn MISTRAL_API_KEY gesetzt ist. */
export async function mistralOcr(buffer: Buffer, mime: string): Promise<string> {
  const key = process.env.MISTRAL_API_KEY;
  if (!key) throw new Error("MISTRAL_API_KEY fehlt");
  const daten = `data:${mime};base64,${buffer.toString("base64")}`;
  const document = mime === "application/pdf" ? { type: "document_url", document_url: daten } : { type: "image_url", image_url: daten };
  const res = await fetch("https://api.mistral.ai/v1/ocr", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: process.env.MISTRAL_OCR_MODEL || "mistral-ocr-latest", document }),
  });
  if (!res.ok) throw new Error(`Mistral OCR ${res.status}`);
  const json = (await res.json()) as { pages?: { markdown?: string }[] };
  return (json.pages ?? []).map((p) => p.markdown ?? "").join("\n\n").trim();
}
