import { describe, expect, it } from "vitest";

import leistungenJson from "@/data/leistungen.json";
import salonJson from "@/data/salon.json";
import termineJson from "@/data/termine.json";
import { leistungenSchema, salonSchema, termineSchema } from "@/data/schema";
import { terminangebot } from "@/lib/content";
import { formatPreis } from "@/lib/formatPreis";
import { plusTage, zuMinuten, zuUhrzeit } from "@/lib/kalender";
import { erstelleKalenderdatei } from "@/lib/kalenderdatei";
import { erstelleTerminangebot } from "@/lib/terminangebot";
import {
  demoBelegungen,
  freieZeiten,
  fuellstand,
  oeffnungAm,
  oeffnungsstatus,
  schliesstagAm,
  type Belegung,
  type TerminMitglied,
  type Terminregeln,
} from "@/lib/termine";

const regeln: Terminregeln = {
  rasterMinuten: 30,
  vorlaufMinuten: 120,
  maxTageImVoraus: 60,
  geschlossen: [{ tag: "12-24", name: "Heiligabend" }],
  oeffnungszeiten: [
    { tage: ["Mo", "Di", "Mi", "Do", "Fr"], von: "09:00", bis: "12:00" },
    { tage: ["Sa"], von: "09:00", bis: "10:00" },
  ],
};
const person = (id: string, tage: TerminMitglied["tage"] = ["Mo", "Di", "Sa"]): TerminMitglied => ({
  id,
  name: id,
  tage,
  pause: { von: "10:30", bis: "11:00" },
  leistungen: ["schnitt"],
});
const MONTAG = "2026-12-28";
const jetzt = { tag: "2026-12-27", minuten: 600 };

const uhrzeiten = (anfrage: Partial<Parameters<typeof freieZeiten>[0]>) =>
  freieZeiten({
    tag: MONTAG,
    dauer: 30,
    mitglieder: [person("a")],
    belegungen: [],
    regeln,
    jetzt,
    ...anfrage,
  }).map(({ beginn }) => zuUhrzeit(beginn));

describe("Freie Zeiten", () => {
  it("liegen in der Öffnungszeit und lassen die Pause frei", () => {
    expect(uhrzeiten({})).toEqual(["09:00", "09:30", "10:00", "11:00", "11:30"]);
  });

  it("berücksichtigen die Dauer bis zur Pause und bis Ladenschluss", () => {
    expect(uhrzeiten({ dauer: 60 })).toEqual(["09:00", "09:30", "11:00"]);
    expect(uhrzeiten({ dauer: 180 })).toEqual([]);
  });

  it("überschneiden sich nie mit bestehenden Terminen", () => {
    const belegungen = [{ mitglied: "a", tag: MONTAG, beginn: 555, ende: 585 }];
    expect(uhrzeiten({ belegungen })).toEqual(["10:00", "11:00", "11:30"]);
  });

  it("halten heute den Vorlauf ein und zeigen nichts Vergangenes", () => {
    const heute = { tag: MONTAG, minuten: zuMinuten("08:45") };
    expect(uhrzeiten({ jetzt: heute })).toEqual(["11:00", "11:30"]);
    expect(uhrzeiten({ jetzt: { tag: "2026-12-29", minuten: 0 } })).toEqual([]);
  });

  it("enden mit dem Buchungszeitraum", () => {
    expect(uhrzeiten({ jetzt: { tag: plusTage(MONTAG, -60), minuten: 0 } })).not.toEqual([]);
    expect(uhrzeiten({ jetzt: { tag: plusTage(MONTAG, -61), minuten: 0 } })).toEqual([]);
  });

  it("gibt es nicht an Ruhetagen, Feiertagen, Schließtagen und freien Tagen der Person", () => {
    for (const tag of ["2027-01-03", "2027-01-01", "2026-12-24", "2026-12-30"]) {
      expect(uhrzeiten({ tag }), tag).toEqual([]);
    }
  });

  it("gehen bei freier Personenwahl an die Person mit der geringsten Auslastung", () => {
    const belegungen: Belegung[] = [{ mitglied: "a", tag: MONTAG, beginn: 540, ende: 600 }];
    const frei = freieZeiten({
      tag: MONTAG,
      dauer: 30,
      mitglieder: [person("a"), person("b")],
      belegungen,
      regeln,
      jetzt,
    });
    expect(new Set(frei.map(({ mitglied }) => mitglied))).toEqual(new Set(["b"]));
  });
});

describe("Simulierter Kalender der Demo", () => {
  const { mitglieder, regeln: echte } = terminangebot;
  const tage = Array.from({ length: 60 }, (_, index) => plusTage("2027-01-04", index));

  it("liefert für denselben Tag immer dieselbe Belegung", () => {
    expect(demoBelegungen(MONTAG, mitglieder, echte)).toEqual(
      demoBelegungen(MONTAG, mitglieder, echte),
    );
    expect(demoBelegungen(MONTAG, mitglieder, echte)).not.toEqual(
      demoBelegungen("2027-01-04", mitglieder, echte),
    );
  });

  it("bleibt innerhalb der Öffnungszeiten und ohne Überschneidungen je Person", () => {
    for (const tag of tage) {
      const oeffnung = oeffnungAm(tag, echte);
      const belegungen = demoBelegungen(tag, mitglieder, echte);
      if (!oeffnung) expect(belegungen).toEqual([]);
      for (const { id } of mitglieder) {
        let ende = oeffnung?.beginn ?? 0;
        for (const belegung of belegungen.filter(({ mitglied }) => mitglied === id)) {
          expect(belegung.beginn).toBeGreaterThanOrEqual(ende);
          ({ ende } = belegung);
        }
        expect(ende).toBeLessThanOrEqual(oeffnung?.ende ?? 0);
      }
    }
  });

  it("lässt jede Leistung an vielen Tagen buchbar, aber nicht jede Uhrzeit", () => {
    for (const { id, dauer } of terminangebot.gruppen.flatMap(({ leistungen }) => leistungen)) {
      const laengste = typeof dauer === "number" ? dauer : Math.max(...Object.values(dauer));
      const buchbareTage = tage.filter(
        (tag) =>
          freieZeiten({
            tag,
            dauer: laengste,
            mitglieder: mitglieder.filter(({ leistungen }) => leistungen.includes(id)),
            belegungen: demoBelegungen(tag, mitglieder, echte),
            regeln: echte,
            jetzt: { tag: "2027-01-04", minuten: 0 },
          }).length > 0,
      );
      expect(buchbareTage.length, id).toBeGreaterThan(12);
    }
    expect(tage.flatMap((tag) => demoBelegungen(tag, mitglieder, echte)).length).toBeGreaterThan(
      200,
    );
  });
});

describe("Öffnungsstatus", () => {
  it("nennt während der Öffnung das Ende", () => {
    expect(oeffnungsstatus({ tag: MONTAG, minuten: 600 }, regeln)).toEqual({
      offen: true,
      wechsel: { tag: MONTAG, minuten: 720 },
      feiertags: false,
    });
  });

  it("überspringt Ruhetage und Feiertage bis zur nächsten Öffnung", () => {
    // Mittwoch vor Weihnachten nach Ladenschluss: 24. geschlossen, 25./26. Feiertage, 27. Sonntag.
    expect(oeffnungsstatus({ tag: "2026-12-23", minuten: 1100 }, regeln)).toEqual({
      offen: false,
      wechsel: { tag: MONTAG, minuten: 540 },
      feiertags: true,
    });
  });

  it("nennt keinen Feiertag, wenn nur Feierabend oder Sonntag ist", () => {
    for (const jetzt of [
      { tag: MONTAG, minuten: 1100 },
      { tag: "2027-01-09", minuten: 1100 },
      { tag: MONTAG, minuten: 300 },
    ]) {
      expect(oeffnungsstatus(jetzt, regeln), jetzt.tag).toMatchObject({
        offen: false,
        feiertags: false,
      });
    }
  });

  it("warnt während der Öffnung, wenn der nächste Tag ein Feiertag ist", () => {
    expect(oeffnungsstatus({ tag: "2026-12-23", minuten: 600 }, regeln)).toMatchObject({
      offen: true,
      feiertags: true,
    });
    expect(oeffnungsstatus({ tag: "2027-01-09", minuten: 550 }, regeln)?.feiertags).toBe(false);
  });
});

describe("Schließtage", () => {
  it("nennt Feiertage und eigene Schließtage beim Namen", () => {
    expect(schliesstagAm("2026-12-24", regeln)).toBe("Heiligabend");
    expect(schliesstagAm("2026-12-25", regeln)).toBe("1. Weihnachtstag");
    expect(schliesstagAm("2027-03-29", regeln)).toBe("Ostermontag");
    expect(schliesstagAm(MONTAG, regeln)).toBeUndefined();
  });

  it("erwähnt Feiertage nicht, die auf einen Ruhetag fallen", () => {
    // Der Tag der Deutschen Einheit 2027 ist ein Sonntag, da ist ohnehin zu.
    expect(schliesstagAm("2027-10-03", regeln)).toBeUndefined();
    expect(oeffnungAm("2027-10-03", regeln)).toBeNull();
  });

  it.each(["02-30", "13-01", "00-10", "12-32", "1-1"])("lehnt den Schließtag %s ab", (tag) => {
    const daten = { ...termineJson, geschlossen: [{ tag, name: "Test" }] };
    expect(termineSchema.safeParse(daten).success).toBe(false);
  });

  it("erlaubt den 29. Februar", () => {
    const daten = { ...termineJson, geschlossen: [{ tag: "02-29", name: "Test" }] };
    expect(termineSchema.safeParse(daten).success).toBe(true);
  });
});

describe("Füllstand", () => {
  const anfrage = {
    tag: MONTAG,
    dauer: 30,
    mitglieder: [person("a")],
    belegungen: [] as Belegung[],
    regeln,
    jetzt,
  };

  it("misst am leeren Kalender derselben Leistung", () => {
    expect(fuellstand(anfrage)).toBe("viel");
    // Eine lange Behandlung passt nur einmal in den leeren Tag und ist trotzdem „viel frei“.
    expect(freieZeiten({ ...anfrage, dauer: 90 })).toHaveLength(1);
    expect(fuellstand({ ...anfrage, dauer: 90 })).toBe("viel");
  });

  it("sinkt mit jeder Belegung bis auf null", () => {
    const belegt = (ende: number) => [{ mitglied: "a", tag: MONTAG, beginn: 540, ende }];
    expect(fuellstand({ ...anfrage, belegungen: belegt(600) })).toBe("mittel");
    expect(fuellstand({ ...anfrage, belegungen: belegt(690) })).toBe("wenig");
    expect(fuellstand({ ...anfrage, belegungen: belegt(720) })).toBe("nichts");
  });
});

describe("Terminangebot", () => {
  const verknuepfe = (aendere: (daten: typeof termineJson) => void) => {
    const daten = structuredClone(termineJson);
    aendere(daten);
    return () =>
      erstelleTerminangebot(
        termineSchema.parse(daten),
        leistungenSchema.parse(leistungenJson),
        salonSchema.parse(salonJson),
      );
  };

  it("übernimmt Preise aus der Preisliste", () => {
    const alle = terminangebot.gruppen.flatMap(({ leistungen }) => leistungen);
    expect(alle.find(({ id }) => id === "schnitt-damen")?.preis).toMatchObject({
      lang: formatPreis(45.9),
    });
    expect(alle.find(({ id }) => id === "farbe")?.preis).toBe("ab 33,90 €");
    expect(alle.find(({ id }) => id === "kombi")?.preis).toBe(formatPreis(40));
  });

  it.each<[string, (daten: typeof termineJson) => void, RegExp]>([
    [
      "unbekannte Preisposition",
      (d) => Object.assign(d.gruppen[0]?.leistungen[0] ?? {}, { preisVon: "Gibt es nicht" }),
      /Gibt es nicht.*Preisliste/,
    ],
    [
      "fehlende Haarlänge",
      (d) => Object.assign(d.gruppen[0]?.leistungen[0] ?? {}, { dauer: { kurz: 45 } }),
      /schnitt-damen.*je Haarlänge/,
    ],
    ["unbekannte Person", (d) => Object.assign(d.team[0] ?? {}, { id: "max" }), /max.*salon\.json/],
    ["unbekannte Leistung", (d) => d.team[0]?.leistungen.push("massage"), /massage.*gibt es nicht/],
    [
      "Leistung ohne Personal",
      (d) => {
        for (const mitglied of d.team) {
          mitglied.leistungen = mitglied.leistungen.filter((id) => id !== "bart");
        }
      },
      /Niemand.*bart/,
    ],
  ])("meldet: %s", (_, aendere, meldung) => {
    expect(verknuepfe(aendere)).toThrow(meldung);
  });
});

describe("Kalenderdatei", () => {
  const datei = erstelleKalenderdatei({
    uid: "test@example.com",
    titel: "Haare, Bart; Föhnen",
    beschreibung: `Zeile 1\n${"ä".repeat(60)}`,
    ort: "Musterstraße 1, 01067 Dresden",
    tag: MONTAG,
    beginn: zuMinuten("09:30"),
    dauer: 90,
    erstellt: new Date("2026-12-23T17:00:00.123Z"),
  });

  it("nennt Beginn und Ende in der Zeitzone des Salons", () => {
    expect(datei).toContain("DTSTART;TZID=Europe/Berlin:20261228T093000\r\n");
    expect(datei).toContain("DTEND;TZID=Europe/Berlin:20261228T110000\r\n");
    expect(datei).toContain("DTSTAMP:20261223T170000Z\r\n");
  });

  it("maskiert Sonderzeichen und bricht lange Zeilen nach höchstens 75 Bytes um", () => {
    expect(datei).toContain("SUMMARY:Haare\\, Bart\\; Föhnen\r\n");
    for (const zeile of datei.split("\r\n")) {
      expect(new TextEncoder().encode(zeile).length).toBeLessThanOrEqual(75);
    }
    expect(datei.replaceAll("\r\n ", "")).toContain(`DESCRIPTION:Zeile 1\\n${"ä".repeat(60)}\r\n`);
  });
});
