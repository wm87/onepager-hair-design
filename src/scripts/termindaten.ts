import type { Lookzuordnung } from "@/lib/look";
import type { Terminangebot } from "@/lib/terminangebot";
import type { Farbton } from "@/scripts/haarzeichner";

/** Daten, die der Build für den Browser in die Startseite schreibt. */
export interface Termindaten extends Terminangebot {
  demo: boolean;
  endpoint: string | null;
  salon: { name: string; adresse: string; telefon: string };
  /** Welche Leistung zu welchem Look gehört, die Farben je Ton und die, mit denen es beginnt. */
  atelier: { termine: Lookzuordnung; toene: Record<string, Farbton>; startton: Farbton };
}

/** Liest die eingebetteten Daten; auf Unterseiten gibt es keine. */
export function leseTermindaten(): Termindaten | null {
  const element = document.getElementById("termindaten");
  return element ? (JSON.parse(element.textContent) as Termindaten) : null;
}
