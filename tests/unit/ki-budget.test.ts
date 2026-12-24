import { createServer, type Server } from "node:http";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as z from "zod/v4";

let server: Server;
let aufrufe = 0;
beforeAll(async () => {
  server = createServer((req, res) => {
    req.resume();
    req.on("end", () => {
      aufrufe++;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({
        id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5", stop_reason: "end_turn", stop_sequence: null,
        content: [{ type: "text", text: JSON.stringify({ ok: "ja" }) }], usage: { input_tokens: 100_000, output_tokens: 50_000 },
      }));
    });
  });
  await new Promise<void>((r) => server.listen(0, r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  process.env.ANTHROPIC_API_KEY = "test";
});
afterAll(() => {
  server.close();
  delete process.env.ANTHROPIC_BASE_URL;
});

describe("Kostenbremse für alle KI-Aufrufe", () => {
  beforeEach(async () => {
    const { setzeStore } = await import("@/lib/db");
    const { speicherStore } = await import("@/lib/db/speicher");
    setzeStore(speicherStore());
    aufrufe = 0;
  });
  afterEach(() => vi.unstubAllEnvs());
  const schema = z.object({ ok: z.string() });
  const agent = async () => (await import("@/lib/agenten/laufen")).agentLauf({ agent: "kritik", schluessel: "b", modell: "claude-opus-5-5", system: "s", nutzer: "n", schema });
  const direkt = async () => (await import("@/lib/llm/client")).strukturiert({ route: "analyse", schluessel: "b", modell: "claude-opus-5-5", systemStatisch: "s", nutzer: "n", schema });

  it("bucht Kosten und stoppt vor dem nächsten Aufruf, sobald das Tagesbudget erreicht ist", async () => {
    vi.stubEnv("KI_TAGESBUDGET_CENT", "150");
    const { kiStand } = await import("@/lib/llm/budget");
    const { store } = await import("@/lib/db");
    await agent(); // 1,40 $ = 128,8 ct
    expect((await kiStand()).tag).toBeCloseTo(128.8, 1);
    await direkt();
    expect((await store().kiKosten("2000-01-01")).map((k) => [k.route, k.aufrufe])).toEqual([["agent:kritik", 1], ["analyse", 1]]);
    const e = await agent().catch((x) => x);
    const { fehlerAntwort } = await import("@/lib/llm/route-helfer");
    expect(fehlerAntwort(e).status).toBe(503);
    await expect(direkt()).rejects.toThrow(/Budget/);
    expect(aufrufe).toBe(2);
  });

  it("gibt nichts aus, wenn der Stand nicht lesbar ist", async () => {
    const { store } = await import("@/lib/db");
    vi.spyOn(store(), "zaehlerErhoehen").mockRejectedValue(new Error("Datenbank weg"));
    await expect(agent()).rejects.toThrow();
    expect(aufrufe).toBe(0);
  });
});
