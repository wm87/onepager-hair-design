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

  it("hält normale Tage und Feiertage anderer Länder frei", () => {
    for (const tag of ["2026-12-28", "2027-01-06", "2026-11-01", "2026-11-25", "2027-06-03"]) {
      expect(feiertagInSachsen(tag), tag).toBeUndefined();
    }
  });
});
