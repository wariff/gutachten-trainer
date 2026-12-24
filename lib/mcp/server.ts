import { abgabeVerarbeiten, lernstand, musterloesungAlsText, musterloesungFuerNutzer, tutorGespraech } from "../agenten/orchestrator";
import { store } from "../db";
import { findeKonzept } from "../konzepte";
import { erstatte, mitDeckel, verbrauche } from "../kontingent";

/**
 * Minimaler MCP-Server (JSON-RPC 2.0, Streamable HTTP ohne Sessions).
 * Werkzeuge spiegeln die Web-App; die Musterlösung gibt es auch hier erst nach eigener Abgabe.
 */
export const PROTOKOLL = "2025-06-18";

type Json = Record<string, unknown>;
type Anfrage = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Json };
type Kontext = { userId: string; schluessel: string };

const str = (d: string) => ({ type: "string", description: d });
const schema = (props: Record<string, unknown>, required: string[]) => ({ type: "object", properties: props, required, additionalProperties: false });

export const WERKZEUGE = [
  { name: "faelle_auflisten", description: "Listet die Übungsfälle der Bibliothek (ID, Titel, Rechtsgebiet, Schwierigkeit).", inputSchema: schema({ rechtsgebiet: { type: "string", enum: ["zivil", "straf", "oeffentlich", "alle"] } }, []) },
  { name: "fall_lesen", description: "Liefert Sachverhalt und Fallfrage eines Falls.", inputSchema: schema({ fall_id: str("ID aus faelle_auflisten") }, ["fall_id"]) },
  { name: "abgabe_einreichen", description: "Reicht Gliederung und Lösungstext ein. Antwort: Punktespanne, Fehlerursachen, Tutor-Feedback, abgabe_id.", inputSchema: schema({ fall_id: str("Fall-ID"), gliederung: str("Gliederung der Lösung"), text: str("Lösungstext im Gutachtenstil") }, ["fall_id", "gliederung", "text"]) },
  { name: "tutor_fragen", description: "Rückfrage an den Tutor zu einer Abgabe. Der Tutor gibt Hinweise, aber keine Lösung.", inputSchema: schema({ abgabe_id: str("ID aus abgabe_einreichen"), nachricht: str("Frage") }, ["abgabe_id", "nachricht"]) },
  { name: "lernstand_abrufen", description: "Beherrschung je Konzept, häufigste Fehlermuster und empfohlener nächster Fall.", inputSchema: schema({}, []) },
  { name: "musterloesung_abrufen", description: "Musterlösung eines Falls – nur nach eigener Abgabe zu diesem Fall.", inputSchema: schema({ fall_id: str("Fall-ID") }, ["fall_id"]) },
];

const text = (t: string, isError = false) => ({ content: [{ type: "text", text: t }], ...(isError ? { isError: true } : {}) });
const s = (v: unknown) => (typeof v === "string" ? v : "");

async function werkzeugAufrufen(name: string, a: Json, k: Kontext) {
  switch (name) {
    case "faelle_auflisten": {
      const g = s(a.rechtsgebiet);
      const liste = (await store().faelle()).filter((f) => !g || g === "alle" || f.rechtsgebiet === g);
      return text(liste.map((f) => `${f.id} · ${f.titel} · ${f.rechtsgebietDetail} · ${f.schwierigkeit}`).join("\n"));
    }
    case "fall_lesen": {
      const f = await store().fall(s(a.fall_id));
      if (!f || (f.ownerId && f.ownerId !== k.userId)) return text("Fall nicht gefunden.", true);
      return text(`${f.titel} (${f.rechtsgebietDetail})\n\nSachverhalt:\n${f.sachverhalt}\n\nFallfrage: ${f.fallfrage}`);
    }
    case "abgabe_einreichen": {
      const gl = s(a.gliederung).trim(), t = s(a.text).trim();
      if (gl.length < 20 || t.length < 100) return text("Gliederung (mind. 20 Zeichen) und Text (mind. 100 Zeichen) sind nötig.", true);
      // Punkte setzt niemand unbemerkt aus einem Chat heraus ein.
      const buchung = await verbrauche(k.userId, "auswertung", 1, { ohnePunkte: true });
      const r = await mitDeckel(k.userId, () => abgabeVerarbeiten({ userId: k.userId, schluessel: k.schluessel, caseId: s(a.fall_id), gliederung: gl.slice(0, 4000), text: t.slice(0, 20000), ocrQuelle: "mcp" })).catch(async (e) => {
        await erstatte(k.userId, buchung);
        throw e;
      });
      const fehler = r.fehler.map((f) => `- ${f.label} (${f.schwere}${f.zeile ? `, Zeile ${f.zeile}` : ""}): ${f.ursache}`).join("\n");
      const hinweise = r.tutor.hinweise.map((h) => `Stufe ${h.stufe}: ${h.text}`).join("\n");
      return text(
        `abgabe_id: ${r.abgabeId}\nÜbungseinschätzung: ${r.korrektur.spanne.min}–${r.korrektur.spanne.max} Punkte (unverbindlich, KI-erstellt)\n\nTutor: ${r.tutor.feedback}\n\nFehlerursachen:\n${fehler || "–"}\n\nRückfragen:\n${r.tutor.rueckfragen.join("\n") || "–"}\n\nHinweise:\n${hinweise || "–"}${r.empfehlung ? `\n\nNächster Fall: ${r.empfehlung.id} (${r.empfehlung.titel})` : ""}`
      );
    }
    case "tutor_fragen": {
      const t = await mitDeckel(k.userId, () => tutorGespraech({ userId: k.userId, schluessel: k.schluessel, abgabeId: s(a.abgabe_id), verlauf: [], nachricht: s(a.nachricht).slice(0, 1500) }));
      return text([t.feedback, ...t.rueckfragen, ...t.hinweise.map((h) => `Hinweis Stufe ${h.stufe}: ${h.text}`)].join("\n\n"));
    }
    case "lernstand_abrufen": {
      const l = await lernstand(k.userId);
      const konz = l.konzepte.sort((x, y) => x.beherrschung - y.beherrschung).map((c) => `${findeKonzept(c.conceptId)?.name ?? c.conceptId}: ${Math.round(c.beherrschung * 100)} %`);
      const must = l.muster.sort((x, y) => y.haeufigkeit - x.haeufigkeit).map((m) => `${m.fehlertyp}: ${m.haeufigkeit}×`);
      return text(`Konzepte (schwächste zuerst):\n${konz.join("\n") || "–"}\n\nFehlermuster:\n${must.join("\n") || "–"}${l.empfehlung ? `\n\nEmpfohlen: ${l.empfehlung.id} (${l.empfehlung.titel})` : ""}`);
    }
    case "musterloesung_abrufen": {
      const m = await musterloesungFuerNutzer(k.userId, s(a.fall_id));
      return text(`${m.kritikerFreigabe ? "" : "Hinweis: Diese Musterlösung hat die Qualitätsprüfung nicht vollständig bestanden.\n\n"}${musterloesungAlsText(m.inhalt)}`);
    }
    default:
      return text(`Unbekanntes Werkzeug: ${name}`, true);
  }
}

/** Verarbeitet eine JSON-RPC-Nachricht. `null` = Benachrichtigung, keine Antwort. */
export async function verarbeite(n: Anfrage, k: Kontext): Promise<Json | null> {
  const antwort = (result: unknown) => ({ jsonrpc: "2.0", id: n.id ?? null, result });
  const fehler = (code: number, message: string) => ({ jsonrpc: "2.0", id: n.id ?? null, error: { code, message } });
  if (n.id === undefined) return null; // Notification (z. B. notifications/initialized)
  switch (n.method) {
    case "initialize":
      return antwort({
        protocolVersion: typeof n.params?.protocolVersion === "string" ? n.params.protocolVersion : PROTOKOLL,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "gutachten-trainer", version: "0.2.0" },
        instructions: "Übungswerkzeug für den juristischen Gutachtenstil. Lass Studierende selbst schreiben; Musterlösungen erst nach eigener Abgabe.",
      });
    case "ping":
      return antwort({});
    case "tools/list":
      return antwort({ tools: WERKZEUGE });
    case "tools/call": {
      const name = s(n.params?.name);
      try {
        return antwort(await werkzeugAufrufen(name, (n.params?.arguments as Json) ?? {}, k));
      } catch (e) {
        return antwort(text(e instanceof Error ? e.message : "Fehler", true));
      }
    }
    default:
      return fehler(-32601, `Methode nicht unterstützt: ${n.method}`);
  }
}
