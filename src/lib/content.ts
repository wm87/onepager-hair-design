import { z } from "zod";

import leistungenJson from "@/data/leistungen.json";
import salonJson from "@/data/salon.json";
import { leistungenSchema, salonSchema } from "@/data/schema";

/** Prüft Inhaltsdaten und bricht den Build mit einer lesbaren Meldung ab, wenn etwas nicht stimmt. */
export function parseContent<Schema extends z.ZodType>(
  schema: Schema,
  daten: unknown,
  datei: string,
): z.infer<Schema> {
  const ergebnis = schema.safeParse(daten);
  if (!ergebnis.success) {
    throw new Error(`Ungültige Daten in ${datei}:\n${z.prettifyError(ergebnis.error)}`);
  }
  return ergebnis.data;
}

/** Validierte Salon-Inhalte – einzige Datenquelle für Seiten und Komponenten. */
export const salon = parseContent(salonSchema, salonJson, "src/data/salon.json");

/** Validierte Leistungen und Preise. */
export const leistungen = parseContent(
  leistungenSchema,
  leistungenJson,
  "src/data/leistungen.json",
);
