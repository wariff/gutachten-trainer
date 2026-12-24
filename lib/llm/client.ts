import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type * as z from "zod/v4";
import { budgetSicherstellen, kostenBuchen } from "./budget";
import { protokolliere } from "./kosten";

export const MODELLE = {
  deep: process.env.LLM_MODEL_DEEP || "claude-opus-5-5",
  fast: process.env.LLM_MODEL_FAST || "claude-haiku-5-5",
};

/** Server-seitige Fallbacks bei Ablehnung gibt es nur für die großen Modelle (nicht Haiku). */
const hatFallback = (m: string) => /^claude-(opus-5|sonnet-5-5|fable-5)/.test(m);

/**
 * Fester Timeout knapp unter dem Vercel-Limit (300 s). Ohne expliziten Timeout verweigert das SDK
 * Anfragen ohne Streaming mit großem max_tokens (> ~21k) schon lokal („Streaming is required …“) –
 * das hat Musterlösung/Repetitor und die Handschrift-Erkennung (32k) blockiert.
 */
export const KI_TIMEOUT_MS = 280_000;
let _client: Anthropic | null = null;
export const client = () => (_client ??= new Anthropic({ timeout: KI_TIMEOUT_MS, maxRetries: 1 }));

/** Fehler der KI-Schnittstelle in eine verständliche Meldung übersetzen (Details nur ins Log). */
export function kiFehler(e: unknown): LLMFehler | null {
  if (e instanceof Anthropic.APIConnectionTimeoutError) return new LLMFehler("Die KI hat zu lange gebraucht. Bitte versuche es erneut.", 504);
  if (e instanceof Anthropic.RateLimitError) return new LLMFehler("Die KI ist gerade stark ausgelastet. Bitte versuche es in einer Minute erneut.", 503);
  if (e instanceof Anthropic.APIError) {
    if (e.status === 529 || (e.status ?? 0) >= 500) return new LLMFehler("Die KI ist gerade überlastet. Bitte versuche es gleich erneut.", 503);
    return new LLMFehler(`Die KI-Anfrage wurde abgelehnt (Fehler ${e.status ?? "?"}). Wir sehen uns das an.`, 502);
  }
  if (e instanceof Anthropic.AnthropicError) return new LLMFehler("Die KI-Anfrage konnte nicht gestellt werden. Wir sehen uns das an.", 502);
  return null;
}

export class LLMFehler extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

type Inhalt = string | Anthropic.Beta.Messages.BetaContentBlockParam[];

export async function strukturiert<S extends z.ZodType>(opts: {
  route: string;
  schluessel: string;
  modell: string;
  schema: S;
  systemStatisch: string;
  systemDynamisch?: string;
  nutzer: Inhalt;
  maxTokens?: number;
  effort?: "low" | "medium" | "high";
}): Promise<z.infer<S>> {
  const { modell } = opts;
  await budgetSicherstellen();
  const res = await client().beta.messages.parse({
    model: modell,
    max_tokens: opts.maxTokens ?? 16000,
    ...(hatFallback(modell) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    output_config: { effort: opts.effort ?? "medium", format: betaZodOutputFormat(opts.schema) },
    system: [
      { type: "text", text: opts.systemStatisch, cache_control: { type: "ephemeral" } },
      ...(opts.systemDynamisch ? [{ type: "text" as const, text: opts.systemDynamisch }] : []),
    ],
    messages: [{ role: "user", content: opts.nutzer }],
  });
  protokolliere(opts.schluessel, opts.route, res.model ?? modell, res.usage);
  await kostenBuchen(opts.route, res.model ?? modell, res.usage);
  if (res.stop_reason === "refusal") throw new LLMFehler("Die Anfrage wurde vom Modell abgelehnt.", 422);
  if (res.stop_reason === "max_tokens") throw new LLMFehler("Die Antwort wurde zu lang. Bitte reiche einen kürzeren Text ein.");
  if (!res.parsed_output) throw new LLMFehler("Antwort konnte nicht gelesen werden.");
  return res.parsed_output as z.infer<S>;
}

/** Freitext (für OCR-Transkription per Vision). */
export async function freitext(opts: { route: string; schluessel: string; modell: string; system: string; nutzer: Inhalt; maxTokens?: number }) {
  await budgetSicherstellen();
  const res = await client().beta.messages.create({
    model: opts.modell,
    max_tokens: opts.maxTokens ?? 16000,
    ...(hatFallback(opts.modell) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    output_config: { effort: "low" },
    system: opts.system,
    messages: [{ role: "user", content: opts.nutzer }],
  });
  protokolliere(opts.schluessel, opts.route, res.model ?? opts.modell, res.usage);
  await kostenBuchen(opts.route, res.model ?? opts.modell, res.usage);
  if (res.stop_reason === "refusal") throw new LLMFehler("Die Anfrage wurde vom Modell abgelehnt.", 422);
  return res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n");
}
