import type { LeistungenDaten, SalonDaten, TermineDaten } from "@/data/schema";
import { formatPreis } from "@/lib/formatPreis";
import { formatDauer } from "@/lib/kalender";
import type { TerminLeistung, TerminMitglied, Terminregeln } from "@/lib/termine";

/** Aufbereitete Terminvergabe: Preise und Namen kommen aus den übrigen Inhaltsdateien. */
export interface Terminangebot {
  gruppen: { titel: string; leistungen: TerminLeistung[] }[];
  mitglieder: TerminMitglied[];
  regeln: Terminregeln;
}

/** Preis einer Position: für alle gleich oder je Haarlänge, bei `ab` als Einstiegspreis. */
interface Einzelpreis {
  ab: boolean;
  betrag: number | Record<string, number>;
}

/** Liest den Einstiegspreis aus Freitext wie `ab 33,90 € (40 g Farbe …)`. */
function leseEinstiegspreis(hinweis: string, position: string): Einzelpreis {
  const treffer = /^ab ([\d.]+,\d{2})\s€/.exec(hinweis)?.[1];
  if (!treffer) {
    throw new Error(`leistungen.json: Der Preis von „${position}“ muss mit „ab 0,00 €“ beginnen.`);
  }
  return { ab: true, betrag: Number(treffer.replace(".", "").replace(",", ".")) };
}

function findePreis(position: string, preise: LeistungenDaten["preise"]): Einzelpreis {
  const herren = preise.herren.positionen.find(({ leistung }) => leistung === position);
  if (herren) return { ab: false, betrag: herren.preis };

  const damen = preise.damen.positionen.find(({ leistung }) => leistung === position);
  if (!damen) throw new Error(`termine.json: „${position}“ steht nicht in der Preisliste.`);
  return "hinweisText" in damen
    ? leseEinstiegspreis(damen.hinweisText, position)
    : { ab: false, betrag: damen.preise };
}

/** Addiert die Positionen einer Leistung. Hängt eine von der Haarlänge ab, gilt das für die Summe. */
function berechnePreis(
  positionen: string | string[],
  preise: LeistungenDaten["preise"],
  laengen: readonly string[],
): TerminLeistung["preis"] {
  const teile = [positionen].flat().map((position) => findePreis(position, preise));
  const summe = (laenge: string) => {
    const betrag = teile.reduce(
      (bisher, teil) =>
        bisher + (typeof teil.betrag === "number" ? teil.betrag : (teil.betrag[laenge] ?? 0)),
      0,
    );
    return `${teile.some(({ ab }) => ab) ? "ab " : ""}${formatPreis(betrag)}`;
  };
  return teile.every(({ betrag }) => typeof betrag === "number")
    ? summe("")
    : Object.fromEntries(laengen.map((laenge) => [laenge, summe(laenge)]));
}

/** Kurzangabe für Übersichten; je Haarlänge gilt der kleinste Wert als Einstieg. */
export function einstiegVon({ dauer, preis }: Pick<TerminLeistung, "dauer" | "preis">): {
  preis: string;
  dauer: string;
} {
  const [erster = ""] = typeof preis === "string" ? [preis] : Object.values(preis);
  const minuten = typeof dauer === "number" ? dauer : Math.min(...Object.values(dauer));
  return {
    preis: typeof preis === "string" || erster.startsWith("ab ") ? erster : `ab ${erster}`,
    dauer: `${typeof dauer === "number" ? "" : "ab "}${formatDauer(minuten)}`,
  };
}

/** Verknüpft die Inhaltsdateien und meldet jeden Verweis, der ins Leere zeigt. */
export function erstelleTerminangebot(
  termine: TermineDaten,
  leistungen: LeistungenDaten,
  salon: SalonDaten,
): Terminangebot {
  const laengen = leistungen.preise.damen.laengenSpalten.map(({ key }) => key);

  const gruppen = termine.gruppen.map((gruppe) => ({
    titel: gruppe.titel,
    leistungen: gruppe.leistungen.map(
      ({ id, titel, preisVon, dauer, farbwahl }): TerminLeistung => {
        const preis = berechnePreis(preisVon, leistungen.preise, laengen);
        const passtZumPreis =
          typeof preis === "string"
            ? typeof dauer === "number"
            : typeof dauer === "object" &&
              Object.keys(dauer).length === laengen.length &&
              laengen.every((laenge) => laenge in dauer);
        if (!passtZumPreis) {
          const erwartet =
            typeof preis === "string" ? "als Zahl" : `je Haarlänge (${laengen.join(", ")})`;
          throw new Error(`termine.json: „${id}“ braucht die Dauer ${erwartet}.`);
        }
        return { id, titel, dauer, preis, farbwahl };
      },
    ),
  }));

  const buchbar = new Set(gruppen.flatMap((gruppe) => gruppe.leistungen.map(({ id }) => id)));
  const angeboten = new Set(termine.team.flatMap((person) => person.leistungen));
  const verweise = [
    ...angeboten,
    ...leistungen.leistungen.map(({ termin }) => termin),
    ...Object.values(salon.atelier.termine.formen),
    salon.atelier.termine.schnitt,
    salon.atelier.termine.farbe,
    salon.atelier.termine.farbeUndSchnitt,
  ];
  for (const id of verweise) {
    if (!buchbar.has(id)) throw new Error(`termine.json: Die Leistung „${id}“ gibt es nicht.`);
  }
  for (const id of buchbar) {
    if (!angeboten.has(id)) throw new Error(`termine.json: Niemand im Team bietet „${id}“ an.`);
  }

  if (!laengen.includes(salon.atelier.startlaenge)) {
    throw new Error(
      `salon.json: Die Startlänge „${salon.atelier.startlaenge}“ gibt es in der Preisliste nicht.`,
    );
  }

  const mitglieder = termine.team.map((person): TerminMitglied => {
    const name = salon.team.mitglieder.find(({ id }) => id === person.id)?.name;
    if (!name) throw new Error(`termine.json: „${person.id}“ fehlt im Team von salon.json.`);
    return { ...person, name };
  });

  const { rasterMinuten, vorlaufMinuten, maxTageImVoraus, geschlossen } = termine;
  const { oeffnungszeiten } = salon.kontakt;
  return {
    gruppen,
    mitglieder,
    regeln: { rasterMinuten, vorlaufMinuten, maxTageImVoraus, geschlossen, oeffnungszeiten },
  };
}
