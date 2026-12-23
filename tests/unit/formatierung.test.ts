import { describe, expect, it } from "vitest";

import { formatPreis } from "@/lib/formatPreis";
import { createMailtoUrl } from "@/lib/mailto";
import { formatRuhetage, formatTage, formatZeitraum } from "@/lib/oeffnungszeiten";
import { withBase } from "@/lib/url";

describe("formatPreis", () => {
  it.each([
    [35.9, "35,90\u00a0€"],
    [0, "0,00\u00a0€"],
    [1234.5, "1.234,50\u00a0€"],
  ])("formatiert %d als %s", (betrag, erwartet) => {
    expect(formatPreis(betrag)).toBe(erwartet);
  });
});

describe("withBase", () => {
  it.each([
    ["/", "/impressum/", "/impressum/"],
    ["/demo", "/impressum/", "/demo/impressum/"],
    ["/demo/", "/#team", "/demo/#team"],
    ["/demo/", "/", "/demo/"],
  ] as const)("setzt %s vor %s", (basis, pfad, erwartet) => {
    expect(withBase(pfad, basis)).toBe(erwartet);
  });
});

describe("formatTage", () => {
  it("fasst zusammenhängende Tage zusammen", () => {
    expect(formatTage(["Mo", "Di", "Mi", "Do", "Fr"])).toBe("Mo–Fr");
  });

  it("listet einzelne und getrennte Tage auf", () => {
    expect(formatTage(["Sa"])).toBe("Sa");
    expect(formatTage(["Mo", "Di"])).toBe("Mo, Di");
    expect(formatTage(["Fr", "Mo", "Di", "Mi"])).toBe("Mo–Mi, Fr");
  });
});

describe("formatRuhetage", () => {
  it("nennt alle Tage ohne Öffnungszeit und die Feiertage", () => {
    expect(formatRuhetage([{ tage: ["Mo", "Di", "Mi", "Do", "Fr"] }, { tage: ["Sa"] }])).toBe(
      "So & Feiertage",
    );
    expect(formatRuhetage([{ tage: ["Di", "Mi", "Do", "Fr", "Sa"] }])).toBe("Mo, So & Feiertage");
    expect(formatRuhetage([{ tage: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"] }])).toBe(
      "Feiertage",
    );
  });
});

describe("formatZeitraum", () => {
  it("lässt volle Stunden kurz und behält Minuten", () => {
    expect(formatZeitraum({ von: "09:00", bis: "18:00" })).toBe("9–18 Uhr");
    expect(formatZeitraum({ von: "09:30", bis: "18:00" })).toBe("9:30–18 Uhr");
    expect(formatZeitraum({ von: "10:00", bis: "20:00" })).toBe("10–20 Uhr");
  });
});

describe("createMailtoUrl", () => {
  const anfrage = {
    name: "Ada",
    email: "ada@example.com",
    betreff: "",
    nachricht: "Hallo\nWelt & Co",
  };

  it("kodiert Inhalt und Zeilenumbrüche", () => {
    const url = createMailtoUrl("salon@example.com", { ...anfrage, betreff: "Termin?" });
    expect(url).toMatch(/^mailto:salon@example\.com\?subject=Termin%3F&body=/);
    expect(url).toContain("Hallo%0D%0AWelt%20%26%20Co");
    expect(url).toContain("ada%40example.com");
  });

  it("ergänzt einen Betreff, wenn keiner angegeben ist", () => {
    expect(createMailtoUrl("a@b.de", anfrage)).toContain("subject=Anfrage%20von%20Ada");
  });
});
