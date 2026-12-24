import type { Tag } from "@/lib/kalender";
import { erinnere, merke } from "@/scripts/sitzung";

/** Angefangene Buchung, bewusst ohne Name, Kontaktdaten und selbst geschriebene Wünsche. */
export interface Terminentwurf {
  schritt: number;
  leistung: string;
  laenge: string;
  farbe: string;
  mitglied: string;
  tag: Tag;
  /** Selbst angetippter Tag; leer, wenn er nur vorgeschlagen war. */
  eigenerTag: Tag;
  zeit: string;
  /** Der Satz, mit dem der Look aus dem Atelier bei den Wünschen steht. */
  wunsch: string;
}

const NAME = "entwurf";

/** Merkt sich die Auswahl bis zum Schließen des Tabs, damit sie ein Neuladen übersteht. */
export const speichereEntwurf = (entwurf: Terminentwurf | null) => {
  merke(NAME, entwurf);
};
export const ladeEntwurf = () => erinnere(NAME) as Terminentwurf | null;
