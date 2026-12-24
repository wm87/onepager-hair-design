/** Der Look aus dem Haaratelier: was man sich wünscht, in Worten und als buchbare Leistung. */

export const FORMEN = ["glatt", "wellen", "locken", "zopf"] as const;
export type Form = (typeof FORMEN)[number];

export interface Look {
  /** Gewählter Farbton; `null`, solange niemand eine Farbe wollte. */
  farbe: string | null;
  /** Haarlänge heute. Nach ihr richtet sich der Preis, nicht nach der Länge nach dem Schnitt. */
  laenge: string;
  /** Wie viel vom heutigen Haar abkommt, als Anteil von 0 bis 1. */
  schnitt: number;
  form: Form;
}

/** Welche buchbare Leistung zu welchem Wunsch gehört; Kennungen aus `termine.json`. */
export interface Lookzuordnung {
  schnitt: string;
  farbe: string;
  farbeUndSchnitt: string;
  /** Leistung zu einer Form, wenn sonst nichts gewünscht ist. */
  formen: Partial<Record<Form, string>>;
}

/** So weit reicht das Haar im Bild, je Haarlänge aus der Preisliste. */
const REICHWEITE: Record<string, number> = { kurz: 0.46, mittellang: 0.66, lang: 0.88, xlang: 1 };
export const reichweite = (laenge: string) => REICHWEITE[laenge] ?? 1;

/** Kürzer lässt sich die Strähne nicht schneiden, sonst wäre nichts mehr zu sehen. */
export const KUERZESTER_REST = 0.22;

const SCHNITTE = [
  { bis: 0.14, text: "nur die Spitzen ab" },
  { bis: 0.3, text: "ein Viertel kürzer" },
  { bis: 0.42, text: "ein Drittel kürzer" },
  { bis: 0.6, text: "um die Hälfte kürzer" },
  { bis: 1, text: "richtig kurz" },
];

/** Der Schnitt in Worten, wie man ihn im Salon sagen würde; leer, wenn nichts abkommt. */
export const beschreibeSchnitt = (anteil: number): string =>
  anteil > 0 ? (SCHNITTE.find(({ bis }) => anteil <= bis)?.text ?? "") : "";

/** Der ganze Look in einer Zeile, z. B. `Kupfer, ein Drittel kürzer, gelockt`. */
export function beschreibeLook(look: Look, namen: { laenge: string; form: string }): string {
  const zeile = [look.farbe, beschreibeSchnitt(look.schnitt) || namen.laenge, namen.form]
    .filter(Boolean)
    .join(", ");
  return zeile.charAt(0).toUpperCase() + zeile.slice(1);
}

/** Was im Salon mit dem Haar geschieht, ohne die Farbe: z. B. `ein Drittel kürzer, gelockt`. */
export const beschreibeHandwerk = ({ schnitt }: Pick<Look, "schnitt">, form: string): string =>
  [beschreibeSchnitt(schnitt), form].filter(Boolean).join(", ");

/** Die passende Leistung; `null`, solange der Look dem eigenen Haar entspricht. */
export function leistungFuer(look: Look, zuordnung: Lookzuordnung): string | null {
  const geschnitten = look.schnitt > 0;
  if (look.farbe && geschnitten) return zuordnung.farbeUndSchnitt;
  if (look.farbe) return zuordnung.farbe;
  if (geschnitten) return zuordnung.schnitt;
  return zuordnung.formen[look.form] ?? null;
}
