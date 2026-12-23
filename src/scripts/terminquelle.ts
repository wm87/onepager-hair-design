import { plusTage, zuMinuten, zuUhrzeit, type Tag } from "@/lib/kalender";
import { demoBelegungen, type Belegung } from "@/lib/termine";
import type { Termindaten } from "@/scripts/termindaten";

export interface Buchung {
  leistung: string;
  laenge: string | null;
  farbe: string | null;
  mitglied: string;
  tag: Tag;
  beginn: number;
  dauer: number;
  name: string;
  email: string;
  telefon: string;
  notiz: string;
}

/** Der gewünschte Termin wurde in der Zwischenzeit vergeben. */
export class TerminVergeben extends Error {}

/** Woher Belegungen kommen und wohin Buchungen gehen. */
export interface Terminquelle {
  ladeBelegungen(von: Tag, bis: Tag): Promise<Belegung[]>;
  buche(buchung: Buchung): Promise<void>;
}

/** Simulierter Kalender: rechnet im Browser und überträgt nichts. */
function demoquelle({ mitglieder, regeln }: Termindaten): Terminquelle {
  return {
    ladeBelegungen: (von, bis) => {
      const belegungen: Belegung[] = [];
      for (let tag = von; tag <= bis; tag = plusTage(tag, 1)) {
        belegungen.push(...demoBelegungen(tag, mitglieder, regeln));
      }
      return Promise.resolve(belegungen);
    },
    buche: () => Promise.resolve(),
  };
}

interface BelegungAntwort {
  belegt: { mitglied: string; tag: Tag; beginn: string; ende: string }[];
}

/** Buchungsdienst mit zwei Aufrufen; die Schnittstelle ist in docs/buchungsdienst.md beschrieben. */
function httpquelle(endpoint: string): Terminquelle {
  const basis = endpoint.replace(/\/$/, "");
  const json = { Accept: "application/json" };
  return {
    ladeBelegungen: async (von, bis) => {
      const suche = new URLSearchParams({ von, bis });
      const antwort = await fetch(`${basis}/belegungen?${suche.toString()}`, { headers: json });
      if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
      const { belegt } = (await antwort.json()) as BelegungAntwort;
      return belegt.map(({ mitglied, tag, beginn, ende }) => ({
        mitglied,
        tag,
        beginn: zuMinuten(beginn),
        ende: zuMinuten(ende),
      }));
    },
    buche: async (buchung) => {
      const antwort = await fetch(`${basis}/termine`, {
        method: "POST",
        headers: { ...json, "Content-Type": "application/json" },
        body: JSON.stringify({ ...buchung, beginn: zuUhrzeit(buchung.beginn) }),
      });
      if (antwort.status === 409) throw new TerminVergeben();
      if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
    },
  };
}

export const erstelleTerminquelle = (daten: Termindaten): Terminquelle =>
  daten.endpoint ? httpquelle(daten.endpoint) : demoquelle(daten);
