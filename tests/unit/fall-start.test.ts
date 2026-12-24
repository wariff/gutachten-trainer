import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const uid = "00000000-0000-4000-8000-0000000000b7";
const gestartet: unknown[] = [];
vi.mock("@/lib/nutzer", () => ({ nutzerId: async () => uid }));
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), after: (f: unknown) => gestartet.push(f) }));

import { POST } from "@/app/api/fall/start/route";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";

const start = (caseId: string) => POST(new Request("http://localhost/api/fall/start", { method: "POST", body: JSON.stringify({ caseId }) }));

describe("Musterlösung vorbereiten (teuerster KI-Aufruf)", () => {
  beforeEach(async () => {
    setzeStore(speicherStore());
    process.env.LOGIN_PFLICHT = "1";
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    gestartet.length = 0;
    await store().nutzerSichern(uid);
  });
  afterEach(() => {
    delete process.env.LOGIN_PFLICHT;
    vi.unstubAllEnvs();
  });

  it("startet für Gäste nichts", async () => {
    expect((await start("bgb-kaufvertrag-fahrrad")).status).toBe(401);
    expect(gestartet).toHaveLength(0);
  });

  it("startet mit Konto je Fall nur einmal und je Nutzer:in höchstens dreimal pro Stunde", async () => {
    await store().kontoVerknuepfen(uid, null, "test@example.org");
    for (const id of ["bgb-kaufvertrag-fahrrad", "bgb-kaufvertrag-fahrrad", "stgb-diebstahl-handy", "oer-versammlung", "stgb-raub-handtasche"]) await start(id);
    expect(gestartet).toHaveLength(2); // der doppelte Aufruf zählt mit
  });
});
