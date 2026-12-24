import type { Lookzuordnung } from "@/lib/look";
import type { Terminangebot } from "@/lib/terminangebot";

/** Daten, die der Build für den Browser in die Startseite schreibt. */
export interface Termindaten extends Terminangebot {
  demo: boolean;
  endpoint: string | null;
  salon: { name: string; adresse: string; telefon: string };
  /** Welche Leistung zu welchem Look gehört und in welchen Farben die Strähne beginnt. */
  atelier: { termine: Lookzuordnung; startton: readonly string[] };
}

/** Liest die eingebetteten Daten; auf Unterseiten gibt es keine. */
export function leseTermindaten(): Termindaten | null {
  const element = document.getElementById("termindaten");
  return element ? (JSON.parse(element.textContent) as Termindaten) : null;
}
