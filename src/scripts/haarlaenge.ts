import { erinnere, merke } from "@/scripts/sitzung";

/**
 * Die eigene Haarlänge gilt für die ganze Seite: Wer sie im Atelier, in der Preisliste oder in der
 * Buchung angibt, wird anderswo nicht noch einmal gefragt, auch nicht nach dem Neuladen.
 */
const EREIGNIS = "haarlaenge-gewaehlt";
const NAME = "haarlaenge";

export function meldeHaarlaenge(laenge: string, von: Element): void {
  merke(NAME, laenge);
  document.dispatchEvent(new CustomEvent(EREIGNIS, { detail: { laenge, von } }));
}

/** Die zuletzt angegebene Haarlänge; `null`, wenn noch niemand eine genannt hat. */
export const gemerkteHaarlaenge = () => erinnere(NAME) as string | null;

/** Ruft `uebernimm`, sobald außerhalb von `bereich` eine Haarlänge gewählt wurde. */
export function beachteHaarlaenge(bereich: Element, uebernimm: (laenge: string) => void): void {
  document.addEventListener(EREIGNIS, (event) => {
    const { laenge, von } = (event as CustomEvent<{ laenge: string; von: Element }>).detail;
    if (!bereich.contains(von)) uebernimm(laenge);
  });
}
