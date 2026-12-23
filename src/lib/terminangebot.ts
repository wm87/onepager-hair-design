import type { LeistungenDaten, SalonDaten, TermineDaten } from "@/data/schema";
import { formatPreis } from "@/lib/formatPreis";
import type { TerminLeistung, TerminMitglied, Terminregeln } from "@/lib/termine";

/** Aufbereitete Terminvergabe: Preise und Namen kommen aus den übrigen Inhaltsdateien. */
export interface Terminangebot {
  gruppen: { titel: string; leistungen: TerminLeistung[] }[];
  mitglieder: TerminMitglied[];
  regeln: Terminregeln;
}

/** Kürzt Freitextpreise auf den Einstiegspreis: `ab 33,90 € (40 g Farbe …)` wird zu `ab 33,90 €`. */
const kurzpreis = (hinweis: string) => /^ab [\d.,]+\s€/.exec(hinweis)?.[0] ?? hinweis;

function findePreis(position: string, preise: LeistungenDaten["preise"]): TerminLeistung["preis"] {
  const herren = preise.herren.positionen.find(({ leistung }) => leistung === position);
  if (herren) return formatPreis(herren.preis);

  const damen = preise.damen.positionen.find(({ leistung }) => leistung === position);
  if (!damen) throw new Error(`termine.json: „${position}“ steht nicht in der Preisliste.`);
  if ("hinweisText" in damen) return kurzpreis(damen.hinweisText);
  return Object.fromEntries(
    Object.entries(damen.preise).map(([laenge, preis]) => [laenge, formatPreis(preis)]),
  );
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
        const preis = findePreis(preisVon, leistungen.preise);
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
    salon.farbstudio.termin,
  ];
  for (const id of verweise) {
    if (!buchbar.has(id)) throw new Error(`termine.json: Die Leistung „${id}“ gibt es nicht.`);
  }
  for (const id of buchbar) {
    if (!angeboten.has(id)) throw new Error(`termine.json: Niemand im Team bietet „${id}“ an.`);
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
