import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined), set: (n: string, v: string) => void jar.set(n, v), delete: (n: string | { name: string }) => void jar.delete(typeof n === "string" ? n : n.name) }),
  headers: async () => new Headers(),
}));

import { anmeldungAbschliessen } from "@/lib/auth";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { middleware } from "@/middleware";

beforeEach(() => {
  jar.clear();
  setzeStore(speicherStore());
});

describe("Konten bleiben getrennt", () => {
  it("eine neue Adresse übernimmt kein fremdes, bereits angemeldetes Konto", async () => {
    const a = await anmeldungAbschliessen("auth-a", "a@example.org");
    const b = await anmeldungAbschliessen("auth-b", "b@example.org"); // gleicher Browser, Sitzung von A noch aktiv
    expect(b).not.toBe(a);
    expect((await store().konto(a)).email).toBe("a@example.org");
    expect((await store().kontoPerEmail("a@example.org"))?.userId).toBe(a);
  });
});

describe("Herkunftsprüfung für schreibende API-Aufrufe", () => {
  const anfrage = (method: string, origin?: string) =>
    middleware(new NextRequest("https://gutachten-trainer.de/api/sync", { method, headers: { host: "gutachten-trainer.de", ...(origin ? { origin } : {}) } }));
  it("blockt fremde Seiten, lässt eigene und Server-Aufrufe durch", () => {
    expect(anfrage("POST", "https://evil.example").status).toBe(403);
    expect(anfrage("PUT", "null").status).toBe(403);
    expect(anfrage("POST", "https://gutachten-trainer.de").status).toBe(200);
    expect(anfrage("POST").status).toBe(200);
    expect(anfrage("GET", "https://evil.example").status).toBe(200);
  });
});
