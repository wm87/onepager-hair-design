import { describe, expect, it } from "vitest";

import {
  feiertagInSachsen,
  formatDauer,
  formatTagRelativ,
  inOrtszeit,
  plusMonate,
  plusTage,
  tageImMonat,
  wochentagVon,
  zuMinuten,
  zuUhrzeit,
} from "@/lib/kalender";

describe("Kalender", () => {
  it("rechnet über Monats-, Jahres- und Zeitumstellungsgrenzen", () => {
    expect(plusTage("2026-12-31", 1)).toBe("2027-01-01");
    expect(plusTage("2028-02-28", 1)).toBe("2028-02-29");
    expect(plusTage("2027-03-27", 2)).toBe("2027-03-29");
    expect(plusMonate("2026-12", 1)).toBe("2027-01");
    expect(plusMonate("2027-01", -1)).toBe("2026-12");
    expect(tageImMonat("2027-02")).toHaveLength(28);
  });

  it("kennt die Wochentage", () => {
    expect(wochentagVon("2026-12-28")).toBe("Mo");
    expect(wochentagVon("2027-01-03")).toBe("So");
  });

  it("zeigt die Ortszeit des Salons im Winter und im Sommer", () => {
    expect(inOrtszeit(new Date("2026-12-23T23:30:00Z"))).toEqual({
      tag: "2026-12-24",
      minuten: 30,
    });
    expect(inOrtszeit(new Date("2027-07-01T07:05:00Z"))).toEqual({
      tag: "2027-07-01",
      minuten: 545,
    });
  });

  it("wandelt Uhrzeiten und Dauern um", () => {
    expect(zuMinuten("09:30")).toBe(570);
    expect(zuUhrzeit(570)).toBe("09:30");
    expect(formatDauer(45)).toBe("45 Min.");
    expect(formatDauer(90)).toBe("1 Std. 30 Min.");
    expect(formatDauer(180)).toBe("3 Std.");
  });

  it("nennt nahe Tage beim Namen", () => {
    expect(formatTagRelativ("2026-12-28", "2026-12-28")).toBe("Heute");
    expect(formatTagRelativ("2026-12-29", "2026-12-28")).toBe("Morgen");
    expect(formatTagRelativ("2026-12-30", "2026-12-28")).toMatch(/^Mi\.?, 30\.\sDez/);
  });
});

describe("Feiertage in Sachsen", () => {
  it.each([
    ["2027-01-01", "Neujahr"],
    ["2027-03-26", "Karfreitag"],
    ["2027-03-29", "Ostermontag"],
    ["2027-05-06", "Christi Himmelfahrt"],
    ["2027-05-17", "Pfingstmontag"],
    ["2026-10-31", "Reformationstag"],
    ["2026-11-18", "Buß- und Bettag"],
    ["2027-11-17", "Buß- und Bettag"],
    ["2028-11-22", "Buß- und Bettag"],
    ["2026-12-26", "2. Weihnachtstag"],
  ])("%s ist %s", (tag, name) => {
    expect(feiertagInSachsen(tag)).toBe(name);
  });

  // Unabhängige Quelle: feiertage-api.de, Land Sachsen, abgerufen am 23. Dezember 2026.
  it.each(
    Object.entries({
      "2024": "01-01 03-29 04-01 05-01 05-09 05-20 10-03 10-31 11-20 12-25 12-26",
      "2025": "01-01 04-18 04-21 05-01 05-29 06-09 10-03 10-31 11-19 12-25 12-26",
      "2026": "01-01 04-03 04-06 05-01 05-14 05-25 10-03 10-31 11-18 12-25 12-26",
      "2027": "01-01 03-26 03-29 05-01 05-06 05-17 10-03 10-31 11-17 12-25 12-26",
      "2028": "01-01 04-14 04-17 05-01 05-25 06-05 10-03 10-31 11-22 12-25 12-26",
      "2029": "01-01 03-30 04-02 05-01 05-10 05-21 10-03 10-31 11-21 12-25 12-26",
      "2030": "01-01 04-19 04-22 05-01 05-30 06-10 10-03 10-31 11-20 12-25 12-26",
      "2031": "01-01 04-11 04-14 05-01 05-22 06-02 10-03 10-31 11-19 12-25 12-26",
      "2032": "01-01 03-26 03-29 05-01 05-06 05-17 10-03 10-31 11-17 12-25 12-26",
    }),
  )("stimmt %s mit der Vergleichsquelle überein", (jahr, erwartet) => {
    const gefunden: string[] = [];
    for (let tag = `${jahr}-01-01`; tag.startsWith(jahr); tag = plusTage(tag, 1)) {
      if (feiertagInSachsen(tag)) gefunden.push(tag.slice(5));
    }
    expect(gefunden.join(" ")).toBe(erwartet);
  });

  it("hält normale Tage und Feiertage anderer Länder frei", () => {
    for (const tag of ["2026-12-28", "2027-01-06", "2026-11-01", "2026-11-25", "2027-06-03"]) {
      expect(feiertagInSachsen(tag), tag).toBeUndefined();
    }
  });
});
