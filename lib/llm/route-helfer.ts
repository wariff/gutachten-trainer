import { NextResponse } from "next/server";
import { clientIp, pruefeRateLimit } from "../ratelimit";
import { BudgetFehler } from "./budget";
import { budgetStatus } from "./kosten";
import { GuardFehler } from "./guard";
import { kiFehler, LLMFehler, MODELLE } from "./client";
import { KontingentFehler, LoginFehler } from "../kontingent";

export const LIMITS = {
  auswertung: Number(process.env.RATE_LIMIT_PRO_STUNDE || 10),
  analyse: Number(process.env.RATE_LIMIT_ANALYSE || 15),
  schritt: Number(process.env.RATE_LIMIT_SCHRITT || 80),
  hinweis: Number(process.env.RATE_LIMIT_HINWEIS || 80),
  ocr: Number(process.env.RATE_LIMIT_OCR || 10),
};

export const fehler = (text: string, status = 400) => NextResponse.json({ fehler: text }, { status });

type Vorbereitet<B> = { ok: true; body: B; schluessel: string; modellDeep: string } | { ok: false; antwort: NextResponse };

/** Gemeinsamer Einstieg: API-Key, Rate-Limit, Budget, JSON-Body. */
export async function vorbereiten<B>(req: Request, bereich: keyof typeof LIMITS): Promise<Vorbereitet<B>> {
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, antwort: fehler("ANTHROPIC_API_KEY ist nicht gesetzt.", 500) };
  const schluessel = clientIp(req);
  const rl = await pruefeRateLimit(`${bereich}:${schluessel}`, LIMITS[bereich]);
  if (!rl.ok) {
    return {
      ok: false,
      antwort: NextResponse.json(
        { fehler: `Limit erreicht. Wieder möglich in ca. ${Math.ceil(rl.resetSek / 60)} Min.` },
        { status: 429, headers: { "Retry-After": String(rl.resetSek) } }
      ),
    };
  }
  const budget = budgetStatus(schluessel);
  if (budget === "gesperrt") return { ok: false, antwort: fehler("Monatliches Nutzungsbudget erreicht.", 429) };
  try {
    const body = (await req.json()) as B;
    return { ok: true, body, schluessel, modellDeep: budget === "sparen" ? MODELLE.fast : MODELLE.deep };
  } catch {
    return { ok: false, antwort: fehler("Ungültige Anfrage.") };
  }
}

export function fehlerAntwort(e: unknown) {
  if (e instanceof LoginFehler) return NextResponse.json({ fehler: e.message, login: true }, { status: 401 });
  if (e instanceof KontingentFehler) return NextResponse.json({ fehler: e.message, upgrade: true, plan: e.plan }, { status: 402 });
  if (e instanceof GuardFehler) return fehler("Die Antwort enthielt zu viel ausformulierten Text und wurde verworfen. Bitte erneut versuchen.", 502);
  if (e instanceof BudgetFehler) return fehler(e.message, 503);
  if (e instanceof LLMFehler) return fehler(e.message, e.status);
  console.error(e);
  const ki = kiFehler(e);
  if (ki) return fehler(ki.message, ki.status);
  return fehler("Anfrage fehlgeschlagen. Bitte später erneut versuchen.", 502);
}

export const MAX = { loesung: 20000, sachverhalt: 12000, fallfrage: 1000, schritt: 4000 };
