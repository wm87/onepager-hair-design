import {
  feiertagInSachsen,
  plusTage,
  wochentagVon,
  zuMinuten,
  type Tag,
  type Wochentag,
  type Zeitpunkt,
} from "@/lib/kalender";

/** Zeitraum in Minuten ab Mitternacht. */
export interface Zeitraum {
  beginn: number;
  ende: number;
}

export interface Belegung extends Zeitraum {
  mitglied: string;
  tag: Tag;
}

export interface TerminMitglied {
  id: string;
  name: string;
  tage: Wochentag[];
  pause: { von: string; bis: string };
  leistungen: string[];
}

export interface TerminLeistung {
  id: string;
  titel: string;
  /** Eine feste Angabe oder je Haarlänge eine eigene. */
  dauer: number | Record<string, number>;
  preis: string | Record<string, string>;
  farbwahl: boolean;
}

/** Alles, was der Browser zum Berechnen freier Zeiten braucht. */
export interface Terminregeln {
  rasterMinuten: number;
  vorlaufMinuten: number;
  maxTageImVoraus: number;
  /** Jährlich wiederkehrende Schließtage im Format MM-TT. */
  geschlossen: string[];
  oeffnungszeiten: { tage: Wochentag[]; von: string; bis: string }[];
}

export interface FreieZeit {
  beginn: number;
  mitglied: string;
}

/** Öffnungszeit an einem Kalendertag; `null` bei Ruhetag, Feiertag oder Schließtag. */
export function oeffnungAm(
  tag: Tag,
  regeln: Pick<Terminregeln, "geschlossen" | "oeffnungszeiten">,
): Zeitraum | null {
  if (feiertagInSachsen(tag) || regeln.geschlossen.includes(tag.slice(5))) return null;
  const zeit = regeln.oeffnungszeiten.find(({ tage }) => tage.includes(wochentagVon(tag)));
  return zeit ? { beginn: zuMinuten(zeit.von), ende: zuMinuten(zeit.bis) } : null;
}

const ueberschneidet = (a: Zeitraum, b: Zeitraum) => a.beginn < b.ende && b.beginn < a.ende;

/**
 * Freie Anfangszeiten eines Tages. Sind mehrere Personen möglich, bekommt jede Uhrzeit
 * diejenige mit der geringsten Auslastung – so verteilen sich Termine von selbst.
 */
export function freieZeiten(anfrage: {
  tag: Tag;
  dauer: number;
  mitglieder: readonly TerminMitglied[];
  belegungen: readonly Belegung[];
  regeln: Terminregeln;
  jetzt: Zeitpunkt;
}): FreieZeit[] {
  const { tag, dauer, mitglieder, belegungen, regeln, jetzt } = anfrage;
  const oeffnung = oeffnungAm(tag, regeln);
  if (!oeffnung || tag < jetzt.tag || tag > plusTage(jetzt.tag, regeln.maxTageImVoraus)) return [];

  const fruehestens = tag === jetzt.tag ? jetzt.minuten + regeln.vorlaufMinuten : 0;
  const amTag = belegungen.filter((belegung) => belegung.tag === tag);
  const kandidaten = mitglieder
    .filter(({ tage }) => tage.includes(wochentagVon(tag)))
    .map(({ id, pause }) => {
      const belegt = amTag.filter(({ mitglied }) => mitglied === id);
      return {
        id,
        gesperrt: [...belegt, { beginn: zuMinuten(pause.von), ende: zuMinuten(pause.bis) }],
        auslastung: belegt.reduce((summe, { beginn, ende }) => summe + ende - beginn, 0),
      };
    })
    .sort((a, b) => a.auslastung - b.auslastung);

  const frei: FreieZeit[] = [];
  for (
    let beginn = oeffnung.beginn;
    beginn + dauer <= oeffnung.ende;
    beginn += regeln.rasterMinuten
  ) {
    if (beginn < fruehestens) continue;
    const zeitraum = { beginn, ende: beginn + dauer };
    const person = kandidaten.find(
      ({ gesperrt }) => !gesperrt.some((sperre) => ueberschneidet(zeitraum, sperre)),
    );
    if (person) frei.push({ beginn, mitglied: person.id });
  }
  return frei;
}

/** Zufallszahlen aus einem Text: gleicher Text, gleiche Folge (FNV-1a und Mulberry32). */
function zufallsfolge(text: string): () => number {
  let zustand = 2166136261;
  for (const zeichen of text) {
    zustand = Math.imul(zustand ^ (zeichen.codePointAt(0) ?? 0), 16777619);
  }
  return () => {
    zustand = (zustand + 0x6d2b79f5) | 0;
    let wert = Math.imul(zustand ^ (zustand >>> 15), 1 | zustand);
    wert = (wert + Math.imul(wert ^ (wert >>> 7), 61 | wert)) ^ wert;
    return ((wert ^ (wert >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Simulierter Terminkalender für die Demo. Er hängt nur von Person und Tag ab:
 * Alle Besucher sehen dieselbe Belegung, und sie ändert sich beim Neuladen nicht.
 */
export function demoBelegungen(
  tag: Tag,
  mitglieder: readonly TerminMitglied[],
  regeln: Terminregeln,
): Belegung[] {
  const oeffnung = oeffnungAm(tag, regeln);
  if (!oeffnung) return [];
  const amWochenende = ["Fr", "Sa"].includes(wochentagVon(tag));

  return mitglieder
    .filter(({ tage }) => tage.includes(wochentagVon(tag)))
    .flatMap(({ id }) => {
      const zufall = zufallsfolge(`${id} ${tag}`);
      const auslastung = (amWochenende ? 0.6 : 0.35) + zufall() * 0.4;
      const belegt: Belegung[] = [];
      for (let beginn = oeffnung.beginn; beginn < oeffnung.ende;) {
        const ende = Math.min(oeffnung.ende, beginn + 30 * (1 + Math.floor(zufall() * 4)));
        if (zufall() < auslastung) belegt.push({ mitglied: id, tag, beginn, ende });
        beginn = ende;
      }
      return belegt;
    });
}

export interface Oeffnungsstatus {
  offen: boolean;
  /** Bei geöffnetem Salon das Ende, sonst der Beginn der nächsten Öffnung. */
  wechsel: Zeitpunkt;
}

/** Ist der Salon gerade geöffnet, und wann ändert sich das? */
export function oeffnungsstatus(
  jetzt: Zeitpunkt,
  regeln: Pick<Terminregeln, "geschlossen" | "oeffnungszeiten">,
): Oeffnungsstatus | null {
  for (let abstand = 0; abstand < 31; abstand++) {
    const tag = plusTage(jetzt.tag, abstand);
    const oeffnung = oeffnungAm(tag, regeln);
    if (!oeffnung) continue;
    if (abstand > 0 || jetzt.minuten < oeffnung.beginn) {
      return { offen: false, wechsel: { tag, minuten: oeffnung.beginn } };
    }
    if (jetzt.minuten < oeffnung.ende) {
      return { offen: true, wechsel: { tag, minuten: oeffnung.ende } };
    }
  }
  return null;
}
