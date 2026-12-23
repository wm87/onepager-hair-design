import { describe, expect, it } from "vitest";

import leistungenJson from "@/data/leistungen.json";
import salonJson from "@/data/salon.json";
import { leistungenSchema, salonSchema } from "@/data/schema";
import { parseContent } from "@/lib/content";

const kopie = <T>(daten: T): T => structuredClone(daten);

describe("Inhaltsdaten", () => {
  it("akzeptiert die ausgelieferten JSON-Dateien", () => {
    expect(() => parseContent(salonSchema, salonJson, "salon.json")).not.toThrow();
    expect(() => parseContent(leistungenSchema, leistungenJson, "leistungen.json")).not.toThrow();
  });

  it("nennt bei Fehlern Datei und Feld", () => {
    const daten = kopie(salonJson);
    daten.kontakt.adresse.plz = "123";
    expect(() => parseContent(salonSchema, daten, "salon.json")).toThrow(
      /salon\.json[\s\S]*PLZ[\s\S]*kontakt\.adresse\.plz/,
    );
  });

  it("meldet Tippfehler in Feldnamen", () => {
    expect(salonSchema.safeParse({ ...salonJson, beschreibng: "x" }).success).toBe(false);
  });

  it("verlangt für jede Haarlänge einen Preis", () => {
    const daten = kopie(leistungenJson);
    daten.preise.damen.positionen[0] = { leistung: "Schnitt", preise: { kurz: 10 } } as never;
    expect(() => parseContent(leistungenSchema, daten, "leistungen.json")).toThrow(
      /Schnitt.*es fehlt: mittellang, lang, xlang/,
    );
  });

  it("lehnt vertauschte Öffnungszeiten ab", () => {
    const daten = kopie(salonJson);
    daten.kontakt.oeffnungszeiten = [{ tage: ["Mo"], von: "18:00", bis: "09:00" }];
    expect(salonSchema.safeParse(daten).success).toBe(false);
  });

  it("lehnt eine Platzhalter-Video-ID ab, erlaubt aber null", () => {
    const daten: unknown = JSON.parse(
      JSON.stringify(leistungenJson).replace('"videoId":null', '"videoId":"DEINE_VIDEO_ID"'),
    );
    expect(leistungenSchema.safeParse(daten).success).toBe(false);
    expect(leistungenSchema.safeParse(leistungenJson).success).toBe(true);
  });
});
