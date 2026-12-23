import { describe, expect, it } from "vitest";

import { salon } from "@/lib/content";
import { createSalonJsonLd, serializeJsonLd } from "@/lib/structuredData";

const urls = { site: "https://example.com/", bild: "https://example.com/bild.jpg" };

describe("JSON-LD", () => {
  it("beschreibt Salon, Adresse und Öffnungszeiten nach schema.org", () => {
    const daten = createSalonJsonLd(salon, urls);
    expect(daten).toMatchObject({
      "@type": "HairSalon",
      name: "Hair Design DD",
      address: { addressCountry: "DE", addressLocality: "Dresden" },
    });
    expect(daten.openingHoursSpecification[1]).toMatchObject({
      dayOfWeek: ["Saturday"],
      opens: "09:00",
      closes: "13:00",
    });
  });

  it("kann das umgebende Script-Element nicht vorzeitig schließen", () => {
    const text = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});
