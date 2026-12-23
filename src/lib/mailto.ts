export interface Anfrage {
  name: string;
  email: string;
  betreff: string;
  nachricht: string;
}

/** Erstellt einen `mailto:`-Link mit vorausgefüllter Anfrage (Zeilenumbrüche nach RFC 6068). */
export function createMailtoUrl(empfaenger: string, anfrage: Anfrage): string {
  const betreff = anfrage.betreff || `Anfrage von ${anfrage.name}`;
  const text = `${anfrage.nachricht}\n\n${anfrage.name}\n${anfrage.email}`.replace(
    /\r?\n/g,
    "\r\n",
  );
  return `mailto:${empfaenger}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`;
}
