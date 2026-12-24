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

/** Ist der Speicher gesperrt oder voll, gelten die Termine wenigstens, solange die Seite offen ist. */
let ohneSpeicher: string | null = null;

const leseInhalt = (): string | null => {
  try {
    return ohneSpeicher ?? localStorage.getItem(SCHLUESSEL);
  } catch {
    return null;
  }
};

/** Kommende Termine in zeitlicher Reihenfolge. Vergangene fallen automatisch heraus. */
export function ladeTermine(jetzt: Zeitpunkt): GespeicherterTermin[] {
  try {
    const termine = JSON.parse(leseInhalt() ?? "[]") as GespeicherterTermin[];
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
  const inhalt = JSON.stringify(termine);
  try {
    if (termine.length > 0) localStorage.setItem(SCHLUESSEL, inhalt);
    else localStorage.removeItem(SCHLUESSEL);
    ohneSpeicher = null;
  } catch {
    ohneSpeicher = inhalt;
  }
  document.dispatchEvent(new Event(TERMINE_GEAENDERT));
}

export const alsBelegung = ({ mitglied, tag, beginn, dauer }: GespeicherterTermin): Belegung => ({
  mitglied,
  tag,
  beginn,
  ende: beginn + dauer,
});
