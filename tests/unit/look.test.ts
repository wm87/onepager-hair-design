import { describe, expect, it } from "vitest";

import { leistungen, salon, terminangebot } from "@/lib/content";
import { formatPreis } from "@/lib/formatPreis";
import {
  beschreibeHandwerk,
  beschreibeLook,
  beschreibeSchnitt,
  FORMEN,
  KUERZESTER_REST,
  leistungFuer,
  reichweite,
  type Look,
} from "@/lib/look";

const { termine: zuordnung, formen, startlaenge } = salon.atelier;
const laengen = leistungen.preise.damen.laengenSpalten.map(({ key }) => key);
const heute: Look = { farbe: null, laenge: "lang", schnitt: 0, form: "glatt" };

describe("leistungFuer", () => {
  it("bietet nichts an, solange alles bleibt, wie es ist", () => {
    expect(leistungFuer(heute, zuordnung)).toBeNull();
  });

  it.each<[string, Partial<Look>, string]>([
    ["Schnitt", { schnitt: 0.3 }, "schnitt-damen"],
    ["Farbe", { farbe: "Kupfer" }, "farbe"],
    ["Farbe und Schnitt in einem Termin", { farbe: "Kupfer", schnitt: 0.1 }, "farbe-schnitt"],
    ["Locken", { form: "locken" }, "styling"],
    ["Zopf", { form: "zopf" }, "hochsteckfrisur"],
    ["Locken nach dem Schnitt", { form: "locken", schnitt: 0.5 }, "schnitt-damen"],
  ])("findet die Leistung für %s", (_, wunsch, leistung) => {
    expect(leistungFuer({ ...heute, ...wunsch }, zuordnung)).toBe(leistung);
  });
});

describe("beschreibeLook", () => {
  it("nennt den Schnitt so, wie man ihn im Salon sagen würde", () => {
    expect([0, 0.05, 0.14, 0.24, 0.36, 0.5, 0.75].map(beschreibeSchnitt)).toEqual([
      "",
      "nur die Spitzen ab",
      "nur die Spitzen ab",
      "ein Viertel kürzer",
      "ein Drittel kürzer",
      "um die Hälfte kürzer",
      "richtig kurz",
    ]);
  });

  it("fasst alles in einer Zeile zusammen", () => {
    const namen = { laenge: "lang", form: "gelockt" };
    expect(beschreibeLook({ ...heute, form: "locken" }, namen)).toBe("Lang, gelockt");
    expect(beschreibeLook({ ...heute, farbe: "Kupfer", schnitt: 0.36 }, namen)).toBe(
      "Kupfer, ein Drittel kürzer, gelockt",
    );
  });

  it("nennt für die Buchung nur, wofür sie kein eigenes Feld hat", () => {
    expect(beschreibeHandwerk({ schnitt: 0.24 }, "gelockt")).toBe("ein Viertel kürzer, gelockt");
    expect(beschreibeHandwerk({ schnitt: 0 }, "glatt")).toBe("glatt");
  });
});

describe("Inhalte des Ateliers", () => {
  it("kennt jede Haarlänge der Preisliste, von kurz nach lang", () => {
    const reichweiten = laengen.map(reichweite);
    expect(reichweiten).toEqual(reichweiten.toSorted((a, b) => a - b));
    expect(new Set(reichweiten).size).toBe(laengen.length);
    // Selbst kurzes Haar lässt sich noch schneiden.
    expect(reichweiten[0]).toBeGreaterThan(KUERZESTER_REST + 0.1);
    expect(laengen).toContain(startlaenge);
  });

  it("zeigt jede Form genau einmal", () => {
    expect(formen.map(({ id }) => id).toSorted()).toEqual([...FORMEN].toSorted());
  });

  it("nennt den Handgriff jeder Form, die als eigene Leistung dazukommt", () => {
    const mitHandgriff = formen.filter(({ styling }) => styling).map(({ id }) => id);
    expect(mitHandgriff.toSorted()).toEqual(Object.keys(zuordnung.formen).toSorted());
  });

  it("addiert Farbe und Schnitt je Haarlänge und spart dabei Zeit", () => {
    const alle = terminangebot.gruppen.flatMap((gruppe) => gruppe.leistungen);
    const kombi = alle.find(({ id }) => id === zuordnung.farbeUndSchnitt);
    expect(kombi?.preis).toEqual({
      kurz: `ab ${formatPreis(69.8)}`,
      mittellang: `ab ${formatPreis(73.8)}`,
      lang: `ab ${formatPreis(79.8)}`,
      xlang: `ab ${formatPreis(89.8)}`,
    });
    const dauer = (id: string) => alle.find((leistung) => leistung.id === id)?.dauer;
    const farbe = dauer(zuordnung.farbe) as number;
    const schnitt = dauer(zuordnung.schnitt) as Record<string, number>;
    for (const [laenge, minuten] of Object.entries(kombi?.dauer ?? {})) {
      expect(minuten).toBeLessThan(farbe + (schnitt[laenge] ?? 0));
      expect(minuten).toBeGreaterThan(farbe);
    }
  });
});
