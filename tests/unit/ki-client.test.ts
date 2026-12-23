import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as z from "zod/v4";

let server: Server;
let empfangen: { max_tokens?: number } | null = null;

beforeAll(async () => {
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      empfangen = JSON.parse(body);
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({
        id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5", stop_reason: "end_turn", stop_sequence: null,
        content: [{ type: "text", text: JSON.stringify({ ok: "ja" }) }],
        usage: { input_tokens: 1, output_tokens: 1 },
      }));
    });
  });
  await new Promise<void>((r) => server.listen(0, r));
  const port = (server.address() as { port: number }).port;
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${port}`;
  process.env.ANTHROPIC_API_KEY = "test";
});
afterAll(() => {
  server.close();
  delete process.env.ANTHROPIC_BASE_URL;
});

describe("KI-Client", () => {
  it("schickt Anfragen mit 32k max_tokens ohne Streaming (kein SDK-Abbruch)", async () => {
    const { agentLauf } = await import("@/lib/agenten/laufen");
    const r = await agentLauf({ agent: "test", schluessel: "t", modell: "claude-opus-5-5", system: "s", nutzer: "n", schema: z.object({ ok: z.string() }), maxTokens: 32000 });
    expect(r).toEqual({ ok: "ja" });
    expect(empfangen?.max_tokens).toBe(32000);
  });

  it("übersetzt API-Fehler in verständliche Meldungen", async () => {
    const Anthropic = (await import("@anthropic-ai/sdk")).default;
    const { kiFehler } = await import("@/lib/llm/client");
    const e = Anthropic.APIError.generate(400, { error: { type: "invalid_request_error", message: "bad" } }, "bad", new Headers());
    expect(kiFehler(e)).toMatchObject({ status: 502, message: expect.stringContaining("Fehler 400") });
    expect(kiFehler(Anthropic.APIError.generate(529, undefined, "overloaded", new Headers()))).toMatchObject({ status: 503 });
    expect(kiFehler(new Error("x"))).toBeNull();
  });
});
