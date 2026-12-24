/** CSV zum Herunterladen. Felder, die Excel als Formel lesen würde, werden entschärft. */
export function csvAntwort(datei: string, kopf: string[], zeilen: string[][]) {
  const feld = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  return new Response([kopf.join(","), ...zeilen.map((z) => z.map(feld).join(","))].join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${datei}"`, "Cache-Control": "no-store" },
  });
}
