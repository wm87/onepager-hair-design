import { z } from "zod";

const text = z.string().trim().min(1);
const httpsUrl = z.url({ protocol: /^https$/ });

/** Pfad relativ zu `src/assets/images/`, z. B. `galerie/galerie-01.jpg`. */
const bildPfad = z.string().regex(/^[\w-]+(?:\/[\w-]+)*\.(?:jpe?g|png|webp|avif)$/, {
  error: "Erwartet wird ein Pfad relativ zu src/assets/images/, z. B. galerie/galerie-01.jpg",
});

const eindeutigeIds = (eintraege: readonly { id: string }[]) =>
  new Set(eintraege.map(({ id }) => id)).size === eintraege.length;

/* ---------- Leistungen & Preise ---------- */

const laengenSpalte = z.strictObject({ key: text, label: text, hinweis: text });

const damenPosition = z.union(
  [
    z.strictObject({ leistung: text, preise: z.record(z.string(), z.number().nonnegative()) }),
    z.strictObject({ leistung: text, hinweisText: text }),
  ],
  { error: "Jede Position braucht entweder `preise` (Zahlen) oder `hinweisText`." },
);

export const leistungenSchema = z.strictObject({
  bereich: z.strictObject({
    eyebrow: text,
    titel: text,
    intro: text,
    listeTitel: text,
    video: z.strictObject({
      /** YouTube-ID (11 Zeichen). `null` blendet den Videobereich aus. */
      videoId: z
        .string()
        .regex(/^[\w-]{11}$/, { error: "Eine YouTube-ID besteht aus genau 11 Zeichen." })
        .nullable(),
      titel: text,
      eyebrow: text,
      heading: text,
      hinweis: text,
      buttonLabel: text,
    }),
  }),
  leistungen: z
    .array(z.strictObject({ id: text, titel: text }))
    .min(1)
    .refine(eindeutigeIds, { error: "Jede `id` darf nur einmal vorkommen." }),
  preise: z.strictObject({
    eyebrow: text,
    titel: text,
    hinweis: text,
    damen: z
      .strictObject({
        ueberschrift: text,
        ersteSpalteLabel: text,
        laengenSpalten: z.array(laengenSpalte).min(1),
        positionen: z.array(damenPosition).min(1),
      })
      .superRefine(({ laengenSpalten, positionen }, ctx) => {
        const erlaubt = new Set(laengenSpalten.map(({ key }) => key));
        positionen.forEach((position, index) => {
          if (!("preise" in position)) return;
          const vorhanden = new Set(Object.keys(position.preise));
          const fehlend = [...erlaubt].filter((key) => !vorhanden.has(key));
          const unbekannt = [...vorhanden].filter((key) => !erlaubt.has(key));
          if (fehlend.length > 0 || unbekannt.length > 0) {
            ctx.addIssue({
              code: "custom",
              path: ["positionen", index, "preise"],
              message:
                `„${position.leistung}“ passt nicht zu den Längenspalten` +
                (fehlend.length > 0 ? `, es fehlt: ${fehlend.join(", ")}` : "") +
                (unbekannt.length > 0 ? `, unbekannt: ${unbekannt.join(", ")}` : ""),
            });
          }
        });
      }),
    herren: z.strictObject({
      ueberschrift: text,
      positionen: z
        .array(z.strictObject({ leistung: text, preis: z.number().nonnegative() }))
        .min(1),
    }),
  }),
});

/* ---------- Salon ---------- */

export const WOCHENTAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"] as const;

const uhrzeit = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, {
  error: "Uhrzeiten im Format HH:MM angeben, z. B. 09:00",
});

const oeffnungszeit = z
  .strictObject({ tage: z.array(z.enum(WOCHENTAGE)).min(1), von: uhrzeit, bis: uhrzeit })
  .refine(({ von, bis }) => von < bis, { error: "`von` muss vor `bis` liegen." });

export const salonSchema = z.strictObject({
  /** `true` sperrt Suchmaschinen aus und zeigt den Demo-Hinweis in der Fußzeile. */
  demo: z.boolean(),
  name: text,
  beschreibung: text.max(160),
  hero: z.strictObject({
    eyebrow: text,
    titel: text,
    text,
    bild: bildPfad,
    schwerpunkte: z
      .array(z.strictObject({ icon: z.enum(["schere", "beratung", "standort"]), text }))
      .min(1),
    karte: z.strictObject({ eyebrow: text, text }),
  }),
  team: z.strictObject({
    eyebrow: text,
    titel: text,
    intro: text,
    mitglieder: z
      .array(z.strictObject({ id: text, name: text, rolle: text, bild: bildPfad, bildAlt: text }))
      .min(1)
      .refine(eindeutigeIds, { error: "Jede `id` darf nur einmal vorkommen." }),
  }),
  galerie: z.strictObject({
    eyebrow: text,
    titel: text,
    bilder: z
      .array(z.strictObject({ id: text, bild: bildPfad, alt: text, beschriftung: text }))
      .min(1)
      .refine(eindeutigeIds, { error: "Jede `id` darf nur einmal vorkommen." }),
  }),
  kontakt: z.strictObject({
    eyebrow: text,
    titel: text,
    adresse: z.strictObject({
      strasse: text,
      plz: z.string().regex(/^\d{5}$/, { error: "Die PLZ besteht aus 5 Ziffern." }),
      ort: text,
    }),
    telefon: z.strictObject({
      anzeige: text,
      /** Internationale Schreibweise für `tel:`-Links, z. B. +49351123456 */
      international: z.e164(),
    }),
    email: z.email(),
    oeffnungszeiten: z.array(oeffnungszeit).min(1),
    formular: z.strictObject({
      titel: text,
      /** HTTPS-Endpunkt eines Formulardienstes. `null` öffnet stattdessen das E-Mail-Programm. */
      endpoint: httpsUrl.nullable(),
    }),
    karte: z.strictObject({
      src: httpsUrl,
      titel: text,
      eyebrow: text,
      heading: text,
      hinweis: text,
      buttonLabel: text,
    }),
  }),
  rechtliches: z.strictObject({
    impressum: z.strictObject({
      anbieter: text,
      inhaber: text,
      berufsbezeichnung: text.optional(),
      kammer: text.optional(),
      hinweis: text.optional(),
    }),
    datenschutz: z.strictObject({
      hosting: z.strictObject({
        text,
        /** Link zur Datenschutzerklärung des Hosters. */
        link: z.strictObject({ text, url: httpsUrl }).optional(),
      }),
      kontaktaufnahme: text,
      externeDienste: text,
      hinweis: text.optional(),
    }),
  }),
});

export type LeistungenDaten = z.infer<typeof leistungenSchema>;
export type SalonDaten = z.infer<typeof salonSchema>;
export type Wochentag = (typeof WOCHENTAGE)[number];
export type Oeffnungszeit = SalonDaten["kontakt"]["oeffnungszeiten"][number];
