-- Wann die Bestätigungsmail rausging. Leer: steht noch aus (z. B. Mailversand noch nicht eingerichtet).
alter table warteliste add column if not exists mail_am timestamptz;
