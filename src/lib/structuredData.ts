import type { SalonDaten } from "@/data/schema";
import type { Wochentag } from "@/lib/kalender";

const SCHEMA_TAGE: Record<Wochentag, string> = {
  Mo: "Monday",
  Di: "Tuesday",
  Mi: "Wednesday",
  Do: "Thursday",
  Fr: "Friday",
  Sa: "Saturday",
  So: "Sunday",
};

/** Baut die schema.org-Beschreibung des Salons für Suchmaschinen (JSON-LD). */
export function createSalonJsonLd(salon: SalonDaten, urls: { site: string; bild: string }) {
  const { adresse, telefon, email, oeffnungszeiten } = salon.kontakt;

  return {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    "@id": `${urls.site}#salon`,
    name: salon.name,
    description: salon.beschreibung,
    url: urls.site,
    image: urls.bild,
    telephone: telefon.international,
    email,
    address: {
      "@type": "PostalAddress",
      streetAddress: adresse.strasse,
      postalCode: adresse.plz,
      addressLocality: adresse.ort,
      addressCountry: "DE",
    },
    openingHoursSpecification: oeffnungszeiten.map(({ tage, von, bis }) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: tage.map((tag) => SCHEMA_TAGE[tag]),
      opens: von,
      closes: bis,
    })),
  };
}

/** Serialisiert JSON-LD so, dass Inhalte das umgebende `<script>` nicht beenden können. */
export function serializeJsonLd(daten: object): string {
  return JSON.stringify(daten).replaceAll("<", "\\u003c");
}
