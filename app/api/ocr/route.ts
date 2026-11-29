import { NextResponse } from "next/server";
import { erkenne, MAX_BYTES, OcrFehler } from "@/lib/ocr";
import { fehler, fehlerAntwort, LIMITS } from "@/lib/llm/route-helfer";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * Datei → Text. Dateien werden nur im Speicher verarbeitet und nicht abgelegt
 * (damit entfallen auch EXIF-Daten und Löschfristen; Supabase Storage folgt mit P1).
 */
export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.MISTRAL_API_KEY) return fehler("Keine OCR-Engine konfiguriert.", 500);
  const ip = clientIp(req);
  const rl = await pruefeRateLimit(`ocr:${ip}`, LIMITS.ocr);
  if (!rl.ok) return fehler("Limit für Uploads erreicht. Bitte später erneut versuchen.", 429);

  let datei: File | null = null;
  try {
    const form = await req.formData();
    const f = form.get("datei");
    datei = f instanceof File ? f : null;
  } catch {
    return fehler("Ungültiger Upload.");
  }
  if (!datei) return fehler("Keine Datei erhalten.");
  if (datei.size > MAX_BYTES) return fehler("Datei zu groß (max. 20 MB).");

  try {
    const buffer = Buffer.from(await datei.arrayBuffer());
    return NextResponse.json(await erkenne(buffer, datei.type, ip));
  } catch (e) {
    if (e instanceof OcrFehler) return fehler(e.message);
    return fehlerAntwort(e);
  }
}
