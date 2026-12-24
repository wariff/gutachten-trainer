export function notenstufe(p: number) {
  if (p >= 16) return "sehr gut";
  if (p >= 13) return "gut";
  if (p >= 10) return "vollbefriedigend";
  if (p >= 7) return "befriedigend";
  if (p >= 4) return "ausreichend";
  if (p >= 1) return "mangelhaft";
  return "ungenügend";
}
export const gebiet = (r: string) => r.split("–")[0].trim();
export const unterGebiet = (r: string) => r.split("–")[1]?.trim() ?? "";

export const NIVEAU_LABEL = { anfaenger: "Einstieg", fortgeschritten: "Fortgeschritten", examen: "Examen" } as const;
