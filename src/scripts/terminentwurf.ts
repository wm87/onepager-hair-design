import type { Tag } from "@/lib/kalender";

/** Angefangene Buchung, bewusst ohne Name, Kontaktdaten und Wünsche. */
export interface Terminentwurf {
  schritt: number;
  leistung: string;
  laenge: string;
  farbe: string;
  mitglied: string;
  tag: Tag;
  zeit: string;
}

const SCHLUESSEL = "hair-design-dd:entwurf";

/** Merkt sich die Auswahl bis zum Schließen des Tabs, damit sie ein Neuladen übersteht. */
export function speichereEntwurf(entwurf: Terminentwurf | null): void {
  try {
    if (entwurf) sessionStorage.setItem(SCHLUESSEL, JSON.stringify(entwurf));
    else sessionStorage.removeItem(SCHLUESSEL);
  } catch {
    // Speicher gesperrt: Die Buchung funktioniert, nur ein Neuladen beginnt von vorn.
  }
}

export function ladeEntwurf(): Terminentwurf | null {
  try {
    return JSON.parse(sessionStorage.getItem(SCHLUESSEL) ?? "null") as Terminentwurf | null;
  } catch {
    return null;
  }
}
