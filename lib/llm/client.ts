import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type * as z from "zod/v4";
import { protokolliere } from "./kosten";

export const MODELLE = {
  deep: process.env.LLM_MODEL_DEEP || "claude-opus-5-5",
  fast: process.env.LLM_MODEL_FAST || "claude-haiku-5-5",
};

/** Server-seitige Fallbacks bei Ablehnung gibt es nur für die großen Modelle (nicht Haiku). */
const hatFallback = (m: string) => /^claude-(opus-5|sonnet-5-5|fable-5)/.test(m);

let _client: Anthropic | null = null;
export const client = () => (_client ??= new Anthropic());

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
  if (res.stop_reason === "refusal") throw new LLMFehler("Die Anfrage wurde vom Modell abgelehnt.", 422);
  if (res.stop_reason === "max_tokens") throw new LLMFehler("Antwort zu lang – bitte kürzeren Text einreichen.");
  if (!res.parsed_output) throw new LLMFehler("Antwort konnte nicht gelesen werden.");
  return res.parsed_output as z.infer<S>;
}

/** Freitext (für OCR-Transkription per Vision). */
export async function freitext(opts: { route: string; schluessel: string; modell: string; system: string; nutzer: Inhalt; maxTokens?: number }) {
  const res = await client().beta.messages.create({
    model: opts.modell,
    max_tokens: opts.maxTokens ?? 16000,
    ...(hatFallback(opts.modell) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    output_config: { effort: "low" },
    system: opts.system,
    messages: [{ role: "user", content: opts.nutzer }],
  });
  protokolliere(opts.schluessel, opts.route, res.model ?? opts.modell, res.usage);
  if (res.stop_reason === "refusal") throw new LLMFehler("Die Anfrage wurde vom Modell abgelehnt.", 422);
  return res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n");
}
