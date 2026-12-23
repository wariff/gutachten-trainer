import { afterEach, describe, expect, it } from "vitest";
import { konfigurierteUrl } from "@/lib/seite";

describe("Basisadresse", () => {
  afterEach(() => { delete process.env.NEXT_PUBLIC_APP_URL; });
  it("bildet die alte Vercel-Adresse auf die Hauptadresse ab", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://gutachten-trainer.vercel.app/";
    expect(konfigurierteUrl()).toBe("https://gutachten-trainer.de");
  });
  it("übernimmt andere Adressen unverändert", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://gutachten-trainer.de";
    expect(konfigurierteUrl()).toBe("https://gutachten-trainer.de");
  });
  it("ohne Variable: null", () => expect(konfigurierteUrl()).toBeNull());
});
