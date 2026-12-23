import { z } from "zod";

import leistungenJson from "@/data/leistungen.json";
import salonJson from "@/data/salon.json";
import { leistungenSchema, salonSchema, termineSchema } from "@/data/schema";
import termineJson from "@/data/termine.json";
import { erstelleTerminangebot } from "@/lib/terminangebot";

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

/** Validierte Regeln und Texte der Online-Terminvergabe. */
export const termine = parseContent(termineSchema, termineJson, "src/data/termine.json");

/** Buchbare Leistungen mit Preisen, Team und Zeitregeln. */
export const terminangebot = erstelleTerminangebot(termine, leistungen, salon);

/**
 * Ohne Buchungsdienst gibt es Online-Termine nur als Simulation in der Demo.
 * Ein echter Salon darf keine Termine bestätigen, von denen er nichts erfährt.
 */
export const onlineTermine = salon.demo || termine.endpoint !== null;
