import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";

/**
 * Blog: Artikel liegen als Markdown mit Kopfzeilen in content/blog/*.md.
 * Nur status: veroeffentlicht erscheint auf der Seite; Entwürfe (status: entwurf)
 * werden erst nach Freigabe sichtbar.
 */
export type Artikel = {
  slug: string;
  titel: string;
  beschreibung: string;
  datum: string; // YYYY-MM-DD
  /** Letzte inhaltliche Änderung (Kopfzeile „aktualisiert“), sonst = datum */
  aktualisiert: string;
  rechtsgebiet: string;
  fall: string | null; // passender Übungsfall
  schlagworte: string[];
  status: "veroeffentlicht" | "entwurf";
  inhalt: string; // Markdown
};

const ORDNER = path.join(process.cwd(), "content", "blog");

export function kopfLesen(roh: string): { kopf: Record<string, string>; inhalt: string } {
  const m = roh.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { kopf: {}, inhalt: roh };
  const kopf: Record<string, string> = {};
  for (const zeile of m[1].split(/\r?\n/)) {
    const i = zeile.indexOf(":");
    if (i > 0) kopf[zeile.slice(0, i).trim()] = zeile.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  return { kopf, inhalt: m[2].trim() };
}

export function artikelAus(slug: string, roh: string): Artikel {
  const { kopf, inhalt } = kopfLesen(roh);
  return {
    slug,
    titel: kopf.titel ?? slug,
    beschreibung: kopf.beschreibung ?? "",
    datum: kopf.datum ?? "1970-01-01",
    aktualisiert: kopf.aktualisiert || kopf.datum || "1970-01-01",
    rechtsgebiet: kopf.rechtsgebiet ?? "",
    fall: kopf.fall || null,
    schlagworte: (kopf.schlagworte ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    status: kopf.status === "veroeffentlicht" ? "veroeffentlicht" : "entwurf",
    inhalt,
  };
}

function alle(): Artikel[] {
  if (!fs.existsSync(ORDNER)) return [];
  return fs
    .readdirSync(ORDNER)
    .filter((f) => f.endsWith(".md"))
    .map((f) => artikelAus(f.replace(/\.md$/, ""), fs.readFileSync(path.join(ORDNER, f), "utf8")));
}

/** Veröffentlichte Artikel, neueste zuerst. */
export function artikelListe(): Artikel[] {
  return alle()
    .filter((a) => a.status === "veroeffentlicht")
    .sort((a, b) => b.datum.localeCompare(a.datum) || a.titel.localeCompare(b.titel));
}

export function artikel(slug: string): Artikel | null {
  return artikelListe().find((a) => a.slug === slug) ?? null;
}

/** Markdown → HTML. Inhalte stammen aus dem Repo (redaktionell), nicht von Nutzer:innen. */
export const html = (md: string) => marked.parse(md, { async: false, gfm: true }) as string;

export const lesezeit = (md: string) => Math.max(1, Math.round(md.split(/\s+/).length / 200));

export const datumDE = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
