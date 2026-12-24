/**
 * Die eigene Haarlänge gilt für die ganze Seite: Wer sie im Atelier, in der Preisliste oder in der
 * Buchung angibt, wird anderswo nicht noch einmal gefragt.
 */
const EREIGNIS = "haarlaenge-gewaehlt";

export function meldeHaarlaenge(laenge: string, von: Element): void {
  document.dispatchEvent(new CustomEvent(EREIGNIS, { detail: { laenge, von } }));
}

/** Ruft `uebernimm`, sobald außerhalb von `bereich` eine Haarlänge gewählt wurde. */
export function beachteHaarlaenge(bereich: Element, uebernimm: (laenge: string) => void): void {
  document.addEventListener(EREIGNIS, (event) => {
    const { laenge, von } = (event as CustomEvent<{ laenge: string; von: Element }>).detail;
    if (!bereich.contains(von)) uebernimm(laenge);
  });
}
