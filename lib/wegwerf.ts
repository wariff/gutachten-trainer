/** Bekannte Wegwerf-E-Mail-Dienste. Konten damit würden nur zum Umgehen des Free-Kontingents angelegt. */
const DOMAINS = new Set([
  "10minutemail.com", "10minutemail.net", "10minemail.com", "20minutemail.com", "33mail.com", "anonaddy.me", "burnermail.io",
  "byom.de", "discard.email", "dispostable.com", "dropmail.me", "einrot.com", "emailondeck.com", "emltmp.com", "fakeinbox.com",
  "fakemail.net", "getairmail.com", "getnada.com", "guerrillamail.biz", "guerrillamail.com", "guerrillamail.de", "guerrillamail.info",
  "guerrillamail.net", "guerrillamail.org", "guerrillamailblock.com", "harakirimail.com", "inboxbear.com", "inboxkitten.com",
  "mail-temp.com", "mailcatch.com", "maildrop.cc", "mailinator.com", "mailinator.net", "mailnesia.com", "mailpoof.com",
  "mintemail.com", "moakt.com", "mohmal.com", "mytemp.email", "nada.email", "sharklasers.com", "spam4.me", "spambog.com",
  "spambog.de", "spamgourmet.com", "spoofmail.de", "temp-mail.io", "temp-mail.org", "tempail.com", "tempmail.com", "tempmail.de",
  "tempmail.net", "tempmailo.com", "tempr.email", "throwawaymail.com", "tmail.ws", "tmpmail.net", "tmpmail.org", "trash-mail.com",
  "trash-mail.de", "trashmail.com", "trashmail.de", "trashmail.net", "wegwerfemail.de", "wegwerfmail.de", "wegwerfmail.net",
  "wegwerfmail.org", "yopmail.com", "yopmail.fr", "yopmail.net", "emailfake.com", "fakemailgenerator.com", "minuteinbox.com",
  "mailtemp.net", "tempinbox.com", "luxusmail.org", "cryptogmail.com", "vomoto.com", "1secmail.com", "1secmail.net", "1secmail.org",
]);

export function istWegwerfAdresse(email: string): boolean {
  const d = email.trim().toLowerCase().split("@")[1] ?? "";
  if (!d) return false;
  // auch Subdomains (z. B. x.mailinator.com)
  const teile = d.split(".");
  for (let i = 0; i < teile.length - 1; i++) if (DOMAINS.has(teile.slice(i).join("."))) return true;
  return false;
}

export const WEGWERF_TEXT = "Bitte nutze eine dauerhafte E-Mail-Adresse (z. B. deine Uni- oder private Adresse). Wegwerf-Adressen sind nicht möglich.";
