import type { Tag, Zeitpunkt } from "@/lib/kalender";
import type { Belegung } from "@/lib/termine";

/** Gebuchter Termin, wie er auf dem Gerät bleibt – bewusst ohne Namen und Kontaktdaten. */
export interface GespeicherterTermin {
  id: string;
  titel: string;
  preis: string;
  farbe: string | null;
  mitglied: string;
  tag: Tag;
  beginn: number;
  dauer: number;
}

const SCHLUESSEL = "hair-design-dd:termine";

/** Kommende Termine in zeitlicher Reihenfolge. Vergangene fallen automatisch heraus. */
export function ladeTermine(jetzt: Zeitpunkt): GespeicherterTermin[] {
  try {
    const termine = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? "[]") as GespeicherterTermin[];
    return termine
      .filter(({ tag, beginn, dauer }) =>
        tag === jetzt.tag ? beginn + dauer > jetzt.minuten : tag > jetzt.tag,
      )
      .sort((a, b) => a.tag.localeCompare(b.tag) || a.beginn - b.beginn);
  } catch {
    // Speicher gesperrt oder Inhalt unlesbar: Die Buchung funktioniert auch ohne Gedächtnis.
    return [];
  }
}

export function speichereTermine(termine: readonly GespeicherterTermin[]): void {
  try {
    if (termine.length > 0) localStorage.setItem(SCHLUESSEL, JSON.stringify(termine));
    else localStorage.removeItem(SCHLUESSEL);
  } catch {
    // Siehe oben.
  }
}

export const alsBelegung = ({ mitglied, tag, beginn, dauer }: GespeicherterTermin): Belegung => ({
  mitglied,
  tag,
  beginn,
  ende: beginn + dauer,
});
