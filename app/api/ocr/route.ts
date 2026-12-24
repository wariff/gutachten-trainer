import { NextResponse } from "next/server";
import { erkenne, MAX_BYTES, OcrFehler } from "@/lib/ocr";
import { fehler, fehlerAntwort, LIMITS } from "@/lib/llm/route-helfer";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";
import { loginSicherstellen, mitDeckel, planVon, verbrauche } from "@/lib/kontingent";
import { nutzerId } from "@/lib/nutzer";
import { PLAENE } from "@/lib/plaene";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * Datei → Text. Dateien werden nur im Speicher verarbeitet und nicht abgelegt
 * (damit entfallen auch EXIF-Daten und Löschfristen; Supabase Storage folgt mit P1).
 */
export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.MISTRAL_API_KEY) return fehler("Keine OCR-Engine konfiguriert.", 500);
  const userId = await nutzerId();
  try {
    await loginSicherstellen(userId); // Uploads nur mit Konto
  } catch (e) {
    return fehlerAntwort(e);
  }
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

  const plan = await planVon(userId);
  if (PLAENE[plan].uploads === "keine") return NextResponse.json({ fehler: "Datei-Uploads sind ab dem Plan Plus enthalten. Text kannst du jederzeit einfügen.", upgrade: true }, { status: 402 });
  try {
    const buffer = Buffer.from(await datei.arrayBuffer());
    return NextResponse.json(
      await mitDeckel(userId, () => erkenne(buffer, datei.type, ip, async (seiten) => {
        // Scans/Fotos/Handschrift: nur im Examen-Plan, zählt gegen das Seitenkontingent.
        await verbrauche(userId, "ocr_seiten", seiten);
      }))
    );
  } catch (e) {
    if (e instanceof OcrFehler) return fehler(e.message);
    return fehlerAntwort(e);
  }
}
