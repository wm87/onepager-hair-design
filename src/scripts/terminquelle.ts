import { plusTage, zuMinuten, zuUhrzeit, type Tag } from "@/lib/kalender";
import { demoBelegungen, type Belegung } from "@/lib/termine";
import type { Termindaten } from "@/scripts/termindaten";

export interface Buchung {
  /** Bleibt bei einem erneuten Versuch gleich, damit der Dienst Wiederholungen erkennt. */
  id: string;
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

/** Der Dienst hat geantwortet und nicht gebucht. Jeder andere Fehler lässt das Ergebnis offen. */
export class BuchungAbgelehnt extends Error {}

/** Woher Belegungen kommen und wohin Buchungen gehen. */
export interface Terminquelle {
  /** Fragt den Kalender frisch ab. */
  ladeBelegungen(von: Tag, bis: Tag): Promise<Belegung[]>;
  /** Der zuletzt geladene Stand von heute, egal wer ihn geholt hat; sonst ein frischer. */
  bekannteBelegungen(von: Tag, bis: Tag): Promise<Belegung[]>;
  buche(buchung: Buchung): Promise<void>;
}
type Anschluss = Pick<Terminquelle, "ladeBelegungen" | "buche">;

/** Simulierter Kalender: rechnet im Browser und überträgt nichts. */
function demoquelle({ mitglieder, regeln }: Termindaten): Anschluss {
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

const FRIST_MS = 15_000;
const UHRZEIT = /^(?:[01]\d|2[0-4]):[0-5]\d$/;

/** Eine unlesbare Uhrzeit darf nicht als „frei“ durchgehen, sonst gäbe es Doppelbuchungen. */
function pruefeUhrzeit(uhrzeit: string): number {
  if (!UHRZEIT.test(uhrzeit)) throw new Error(`Ungültige Uhrzeit vom Buchungsdienst: ${uhrzeit}`);
  return zuMinuten(uhrzeit);
}

/** Buchungsdienst mit zwei Aufrufen; die Schnittstelle ist in docs/buchungsdienst.md beschrieben. */
function httpquelle(endpoint: string): Anschluss {
  const basis = endpoint.replace(/\/$/, "");
  const json = { Accept: "application/json" };
  return {
    ladeBelegungen: async (von, bis) => {
      const suche = new URLSearchParams({ von, bis });
      const antwort = await fetch(`${basis}/belegungen?${suche.toString()}`, {
        headers: json,
        cache: "no-store",
        signal: AbortSignal.timeout(FRIST_MS),
      });
      if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
      const { belegt } = (await antwort.json()) as BelegungAntwort;
      return belegt.map(({ mitglied, tag, beginn, ende }) => ({
        mitglied,
        tag,
        beginn: pruefeUhrzeit(beginn),
        ende: pruefeUhrzeit(ende),
      }));
    },
    buche: async (buchung) => {
      const antwort = await fetch(`${basis}/termine`, {
        method: "POST",
        headers: { ...json, "Content-Type": "application/json" },
        body: JSON.stringify({ ...buchung, beginn: zuUhrzeit(buchung.beginn) }),
        signal: AbortSignal.timeout(FRIST_MS),
      });
      if (antwort.status === 409) throw new TerminVergeben();
      if (!antwort.ok) throw new BuchungAbgelehnt(`HTTP ${antwort.status}`);
    },
  };
}

/** Letzter Stand des Kalenders, gemeinsam für Atelier und Buchung. */
let stand: { von: Tag; belegungen: Promise<Belegung[]> } | null = null;

export function erstelleTerminquelle(daten: Termindaten): Terminquelle {
  const anschluss = daten.endpoint ? httpquelle(daten.endpoint) : demoquelle(daten);
  const ladeBelegungen = (von: Tag, bis: Tag) => {
    const neu = { von, belegungen: anschluss.ladeBelegungen(von, bis) };
    stand = neu;
    // Ein Fehlschlag wird nicht gemerkt, beim nächsten Mal wird es wieder versucht.
    neu.belegungen.catch(() => {
      if (stand === neu) stand = null;
    });
    return neu.belegungen;
  };
  return {
    ladeBelegungen,
    bekannteBelegungen: (von, bis) =>
      stand?.von === von ? stand.belegungen : ladeBelegungen(von, bis),
    buche: (buchung) => anschluss.buche(buchung),
  };
}
