-- Beginn des Abos: Ab diesem Tag zählen die Monatskontingente (lib/zeitraum.ts).
-- usage_counters.monat enthält seitdem den ersten Tag des Zeitraums ('YYYY-MM-DD'), für gekaufte Punkte fest 'punkte'.
alter table users add column if not exists abo_anker timestamptz;
