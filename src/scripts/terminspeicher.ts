import type { Tag, Zeitpunkt } from "@/lib/kalender";
import type { Belegung } from "@/lib/termine";
import type { Lockenlook } from "@/scripts/locke";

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
  /** Die Strähne aus dem Atelier, wenn vor der Buchung eine gestaltet wurde. */
  look?: Lockenlook | undefined;
}

const SCHLUESSEL = "hair-design-dd:termine";

/** Ereignis am Dokument, sobald ein Termin gebucht oder abgesagt wurde. */
export const TERMINE_GEAENDERT = "termine-geaendert";

/**
 * Kommende Termine in zeitlicher Reihenfolge. Vergangene fallen automatisch heraus.
 * `null` heißt: Der Speicher ist gesperrt, die Buchung funktioniert dann ohne Gedächtnis.
 */
export function ladeTermine(jetzt: Zeitpunkt): GespeicherterTermin[] | null {
  let inhalt: string | null;
  try {
    inhalt = localStorage.getItem(SCHLUESSEL);
  } catch {
    return null;
  }
  try {
    const termine = JSON.parse(inhalt ?? "[]") as GespeicherterTermin[];
    return termine
      .filter(({ tag, beginn, dauer }) =>
        tag === jetzt.tag ? beginn + dauer > jetzt.minuten : tag > jetzt.tag,
      )
      .sort((a, b) => a.tag.localeCompare(b.tag) || a.beginn - b.beginn);
  } catch {
    // Unlesbarer Inhalt, zum Beispiel von einer älteren Fassung der Seite.
    return [];
  }
}

export function speichereTermine(termine: readonly GespeicherterTermin[]): void {
  try {
    if (termine.length > 0) localStorage.setItem(SCHLUESSEL, JSON.stringify(termine));
    else localStorage.removeItem(SCHLUESSEL);
  } catch {
    // Speicher gesperrt oder voll: Der Termin gilt trotzdem, er wird nur nicht wiedergefunden.
  }
  document.dispatchEvent(new Event(TERMINE_GEAENDERT));
}

export const alsBelegung = ({ mitglied, tag, beginn, dauer }: GespeicherterTermin): Belegung => ({
  mitglied,
  tag,
  beginn,
  ende: beginn + dauer,
});
