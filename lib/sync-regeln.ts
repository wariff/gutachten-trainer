/** Gemeinsame Regeln für die Synchronisierung (Client und Server). */
export const SYNC_PREFIX = "gutachten-trainer:";
/** Nur Bedienoberfläche – bleibt pro Gerät. */
export const NUR_GERAET = new Set(["menu-eingeklappt", "menu-gruppen"]);
export const SCHLUESSEL = /^[a-z0-9][a-z0-9:_.\-]{0,159}$/i;
export const MAX_WERT_BYTES = 300_000;
export const MAX_PRO_ANFRAGE = 300;

export const synchronisierbar = (k: string) => SCHLUESSEL.test(k) && !NUR_GERAET.has(k) && !k.startsWith("__");
