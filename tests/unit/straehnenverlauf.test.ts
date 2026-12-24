import { describe, expect, it } from "vitest";

import { freieBreite, legeStraehne, type Rechteck } from "@/lib/straehnenverlauf";

const kasten = (left: number, top: number, right: number, bottom: number): Rechteck => ({
  left,
  top,
  right,
  bottom,
});

describe("legeStraehne", () => {
  it("behält in großen Fenstern den gewohnten Verlauf in voller Breite", () => {
    const { punkte, breite } = legeStraehne(
      { breite: 1440, hoehe: 834 },
      {
        text: [kasten(100, 111, 478, 500), kasten(100, 513, 424, 562)],
        auswahl: kasten(1040, 570, 1340, 770),
      },
    );
    expect(punkte[0]).toEqual([1.08 * 1440, -0.14 * 834]);
    expect(punkte.at(-1)?.[0]).toBeCloseTo(0);
    expect(breite).toBeCloseTo(0.2 * 834);
  });

  it.each([
    ["Handy quer", 844, 324, [kasten(34, 70, 360, 165), kasten(34, 180, 357, 225)], 510, 95],
    [
      "kleines Handy quer",
      800,
      294,
      [kasten(32, 56, 356, 150), kasten(32, 165, 357, 215)],
      468,
      65,
    ],
    ["flaches Fenster", 960, 534, [kasten(38, 77, 538, 222), kasten(38, 235, 362, 283)], 622, 298],
  ])("hält Text und Auswahl frei: %s", (_, breite, hoehe, text, links, oben) => {
    const auswahl = kasten(links, oben, breite - 34, hoehe - 40);
    const lage = legeStraehne({ breite, hoehe }, { text, auswahl });
    expect(freieBreite(lage.punkte, [...text, auswahl])).toBeGreaterThanOrEqual(lage.breite);
    // Sie soll noch als Strähne zu erkennen sein und durch die ganze Höhe laufen.
    expect(lage.breite).toBeGreaterThan(35);
    expect(lage.punkte[0]?.[1]).toBeLessThan(0);
    expect(lage.punkte.at(-1)?.[1]).toBeGreaterThan(hoehe);
  });

  it.each([
    ["iPad mini", 744, 1065, 353, 295, 780],
    ["iPad", 820, 1112, 355, 295, 826],
    ["iPad Pro", 1024, 1280, 358, 300, 994],
  ])("kommt auf dem hochkanten %s von ganz oben und bleibt voll", (_, ...masse) => {
    const [breite, hoehe, rechts, unten, oben] = masse;
    const text = [kasten(30, 44, 250, 190), kasten(30, 205, rechts, unten)];
    const auswahl = kasten(30, oben, breite - 30, hoehe - 36);
    const lage = legeStraehne({ breite, hoehe }, { text, auswahl });
    expect(lage.punkte[0]?.[1]).toBeLessThan(0);
    expect(lage.breite).toBeGreaterThan(breite * 0.16);
    expect(freieBreite(lage.punkte, [...text, auswahl])).toBeGreaterThan(lage.breite);
  });

  it("liegt zwischen Text und Auswahl, wenn beide untereinanderstehen", () => {
    // Quer gehaltenes kleines Handy: breiter als hoch und trotzdem einspaltig.
    const { punkte, breite } = legeStraehne(
      { breite: 740, hoehe: 690 },
      { text: [kasten(16, 56, 400, 200)], auswahl: kasten(16, 440, 330, 650) },
    );
    expect(breite).toBeCloseTo(0.4 * 240);
    for (const [x, y] of punkte.filter(([x]) => x > 0 && x < 400)) {
      expect(y, `x = ${x}`).toBeGreaterThan(200);
      expect(y, `x = ${x}`).toBeLessThan(440);
    }
  });
});
