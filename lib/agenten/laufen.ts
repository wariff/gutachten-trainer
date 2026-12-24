import type Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type * as z from "zod/v4";
import { client, LLMFehler } from "../llm/client";
import { budgetSicherstellen, kostenBuchen } from "../llm/budget";
import { protokolliere } from "../llm/kosten";

export type Werkzeug = {
  name: string;
  beschreibung: string;
  eingabe: Record<string, { type: "string"; description: string }>;
  ausfuehren: (eingabe: Record<string, string>) => Promise<string>;
};

const hatFallback = (m: string) =>
  /^claude-(opus-5|sonnet-5-5|fable-5)/.test(m);

/**
 * Agentenschleife: Claude darf Werkzeuge aufrufen (auto), die Schlussantwort ist per
 * Structured Outputs an das Schema gebunden. Höchstens `maxRunden` Werkzeugrunden.
 */
export async function agentLauf<S extends z.ZodType>(o: {
  agent: string;
  schluessel: string;
  modell: string;
  system: string;
  systemDynamisch?: string;
  nutzer: string;
  schema: S;
  werkzeuge?: Werkzeug[];
  maxRunden?: number;
  maxTokens?: number;
  effort?: "low" | "medium" | "high";
}): Promise<z.infer<S>> {
  const tools: Anthropic.Beta.Messages.BetaTool[] = (o.werkzeuge ?? []).map(
    (w) => ({
      name: w.name,
      description: w.beschreibung,
      strict: true,
      input_schema: {
        type: "object",
        properties: w.eingabe,
        required: Object.keys(w.eingabe),
        additionalProperties: false,
      },
    }),
  );
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [
    { role: "user", content: o.nutzer },
  ];
  const max = o.maxRunden ?? 6;

  for (let runde = 0; runde <= max; runde++) {
    const letzte = runde === max;
    // Werkzeugrunden senden das bisherige Gespräch erneut: mit wanderndem Cache-Punkt
    // lesen Folgerunden es zu ~10 % des Preises (und schneller) statt es neu zu verarbeiten.
    const gesendet = tools.length ? mitCachePunkt(messages) : messages;
    await budgetSicherstellen();
    const res = await client().beta.messages.parse({
      model: o.modell,
      max_tokens: o.maxTokens ?? 16000,
      ...(hatFallback(o.modell)
        ? {
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default" as const,
          }
        : {}),
      output_config: {
        effort: o.effort ?? "medium",
        format: betaZodOutputFormat(o.schema),
      },
      system: [
        { type: "text", text: o.system, cache_control: { type: "ephemeral" } },
        ...(o.systemDynamisch
          ? [{ type: "text" as const, text: o.systemDynamisch }]
          : []),
      ],
      ...(tools.length && !letzte
        ? { tools, tool_choice: { type: "auto" as const } }
        : {}),
      messages: gesendet,
    });
    protokolliere(
      o.schluessel,
      `agent:${o.agent}`,
      res.model ?? o.modell,
      res.usage,
    );
    await kostenBuchen(`agent:${o.agent}`, res.model ?? o.modell, res.usage);

    if (res.stop_reason === "refusal")
      throw new LLMFehler(`${o.agent}: Anfrage abgelehnt.`, 422);
    if (res.stop_reason === "max_tokens")
      throw new LLMFehler(`${o.agent}: Antwort zu lang.`);
    if (res.stop_reason !== "tool_use") {
      if (!res.parsed_output)
        throw new LLMFehler(`${o.agent}: Antwort nicht lesbar.`);
      return res.parsed_output as z.infer<S>;
    }

    // Werkzeugaufrufe ausführen, alle Ergebnisse in EINER Nutzernachricht zurückgeben.
    messages.push({
      role: "assistant",
      content: res.content as Anthropic.Beta.Messages.BetaContentBlockParam[],
    });
    const ergebnisse: Anthropic.Beta.Messages.BetaToolResultBlockParam[] = [];
    for (const b of res.content) {
      if (b.type !== "tool_use") continue;
      const w = o.werkzeuge?.find((x) => x.name === b.name);
      try {
        const text = w
          ? await w.ausfuehren(b.input as Record<string, string>)
          : "Unbekanntes Werkzeug.";
        ergebnisse.push({
          type: "tool_result",
          tool_use_id: b.id,
          content: text,
          is_error: !w,
        });
      } catch (e) {
        ergebnisse.push({
          type: "tool_result",
          tool_use_id: b.id,
          content: `Fehler: ${e instanceof Error ? e.message : "unbekannt"}`,
          is_error: true,
        });
      }
    }
    messages.push({ role: "user", content: ergebnisse });
  }
  throw new LLMFehler(`${o.agent}: zu viele Werkzeugrunden.`);
}

/** Kopie der Nachrichten mit Cache-Punkt am letzten Block (höchstens 2 Punkte je Anfrage: System + dieser). */
export function mitCachePunkt(
  messages: Anthropic.Beta.Messages.BetaMessageParam[],
): Anthropic.Beta.Messages.BetaMessageParam[] {
  if (!messages.length) return messages;
  const letzte = messages[messages.length - 1] as { content?: unknown };
  const inhalt = letzte.content;
  const bloecke: Record<string, unknown>[] =
    typeof inhalt === "string"
      ? [{ type: "text", text: inhalt }]
      : Array.isArray(inhalt)
        ? [...inhalt]
        : [];
  if (!bloecke.length) return messages;
  bloecke[bloecke.length - 1] = {
    ...bloecke[bloecke.length - 1],
    cache_control: { type: "ephemeral" },
  };
  return [
    ...messages.slice(0, -1),
    {
      ...letzte,
      content: bloecke,
    } as unknown as Anthropic.Beta.Messages.BetaMessageParam,
  ];
}
