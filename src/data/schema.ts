import { z } from "zod";

import { WOCHENTAGE } from "@/lib/kalender";
import { FORMEN } from "@/lib/look";

const text = z.string().trim().min(1);
const httpsUrl = z.url({ protocol: /^https$/ });

/** Pfad relativ zu `src/assets/images/`, z. B. `galerie/galerie-01.jpg`. */
const bildPfad = z.string().regex(/^[\w-]+(?:\/[\w-]+)*\.(?:jpe?g|png|webp|avif)$/, {
  error: "Erwartet wird ein Pfad relativ zu src/assets/images/, z. B. galerie/galerie-01.jpg",
});

const farbwert = z.string().regex(/^#[\da-f]{6}$/, {
  error: "Erwartet wird eine Farbe wie #deaa54.",
});
const farbton = z.strictObject({
  id: text,
  name: text,
  /** Von dunkel nach hell: Tiefe, Grundton, Mitte, Glanz. */
  farben: z.tuple([farbwert, farbwert, farbwert, farbwert]),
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
    titel: text,
    intro: text,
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
    .array(
      z.strictObject({
        id: text,
        titel: text,
        text,
        bild: bildPfad,
        /** `id` der buchbaren Leistung in `termine.json`. */
        termin: text,
      }),
    )
    .min(1)
    .refine(eindeutigeIds, { error: "Jede `id` darf nur einmal vorkommen." }),
  /** Gehört zu jedem Besuch und wird nicht einzeln gebucht. */
  inklusive: text,
  preise: z.strictObject({
    titel: text,
    intro: text,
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

const uhrzeit = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, {
  error: "Uhrzeiten im Format HH:MM angeben, z. B. 09:00",
});

const zeitspanne = z.strictObject({ von: uhrzeit, bis: uhrzeit });
const vonVorBis = ({ von, bis }: z.infer<typeof zeitspanne>) => von < bis;
const reihenfolge = { error: "`von` muss vor `bis` liegen." };

const wochentage = z.array(z.enum(WOCHENTAGE)).min(1);

const oeffnungszeit = zeitspanne.extend({ tage: wochentage }).refine(vonVorBis, reihenfolge);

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
  atelier: z.strictObject({
    titel: text,
    intro: text,
    /** Im ersten Ton hängt die Strähne, bis jemand eine Farbe wählt. */
    toene: z
      .tuple([farbton], farbton)
      .refine(eindeutigeIds, { error: "Jede `id` darf nur einmal vorkommen." }),
    formen: z
      .array(
        z.strictObject({
          id: z.enum(FORMEN),
          name: text,
          /** Handgriff, der nach Farbe oder Schnitt extra dazukommt. */
          styling: text.optional(),
        }),
      )
      .min(1),
    /** Haarlänge beim Öffnen der Seite, `key` einer Spalte der Damenpreise. */
    startlaenge: text,
    /** Welche buchbare Leistung in `termine.json` zu welchem Wunsch gehört. */
    termine: z.strictObject({
      schnitt: text,
      farbe: text,
      farbeUndSchnitt: text,
      formen: z.partialRecord(z.enum(FORMEN), text),
    }),
  }),
  team: z.strictObject({
    titel: text,
    intro: text,
    mitglieder: z
      .array(
        z.strictObject({
          id: text,
          name: text,
          beruf: text,
          text,
          bild: bildPfad,
          bildAlt: text,
        }),
      )
      .min(1)
      .refine(eindeutigeIds, { error: "Jede `id` darf nur einmal vorkommen." }),
  }),
  galerie: z.strictObject({
    titel: text,
    intro: text,
    bilder: z
      .array(z.strictObject({ id: text, bild: bildPfad, alt: text, beschriftung: text }))
      .min(1)
      .refine(eindeutigeIds, { error: "Jede `id` darf nur einmal vorkommen." }),
  }),
  kontakt: z.strictObject({
    titel: text,
    intro: text,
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
      onlineTermine: text,
      externeDienste: text,
      hinweis: text.optional(),
    }),
  }),
});

/* ---------- Online-Termine ---------- */

const minuten = z
  .number()
  .int()
  .positive()
  .multipleOf(15, { error: "Zeiten in Schritten von 15 Minuten angeben." });

/** Prüft MM-TT gegen das Schaltjahr 2028, damit auch der 29. Februar möglich ist. */
const istKalendertag = (tag: string) => {
  const datum = new Date(`2028-${tag}T00:00:00Z`);
  return !Number.isNaN(datum.getTime()) && datum.toISOString().slice(5, 10) === tag;
};

export const termineSchema = z.strictObject({
  titel: text,
  intro: text,
  /**
   * HTTPS-Adresse des Buchungsdienstes. `null` simuliert im Demo-Modus einen Kalender;
   * außerhalb der Demo ist die Terminvergabe dann ausgeblendet.
   */
  endpoint: httpsUrl.nullable(),
  rasterMinuten: minuten,
  vorlaufMinuten: z.number().int().nonnegative(),
  maxTageImVoraus: z.number().int().min(1).max(365),
  /** Zusätzliche Schließtage, jedes Jahr am selben Datum. Feiertage sind bereits berücksichtigt. */
  geschlossen: z.array(
    z.strictObject({
      tag: z
        .string()
        .regex(/^\d{2}-\d{2}$/, { error: "Schließtage im Format MM-TT angeben, z. B. 12-24" })
        .refine(istKalendertag, { error: "Diesen Kalendertag gibt es nicht." }),
      name: text,
    }),
  ),
  gruppen: z
    .array(
      z.strictObject({
        titel: text,
        leistungen: z
          .array(
            z.strictObject({
              id: text,
              titel: text,
              /** Name der Position in der Preisliste, von dort kommt der Preis. Mehrere werden addiert. */
              preisVon: z.union([text, z.array(text).min(2)]),
              /** Minuten, bei Bedarf je Haarlänge. */
              dauer: z.union([minuten, z.record(z.string(), minuten)]),
              /** Fragt bei der Buchung nach einer Wunschfarbe. */
              farbwahl: z.boolean().default(false),
            }),
          )
          .min(1),
      }),
    )
    .min(1)
    .refine((gruppen) => eindeutigeIds(gruppen.flatMap(({ leistungen }) => leistungen)), {
      error: "Jede `id` darf nur einmal vorkommen.",
    }),
  team: z
    .array(
      z.strictObject({
        id: text,
        tage: wochentage,
        pause: zeitspanne.refine(vonVorBis, reihenfolge),
        leistungen: z.array(text).min(1),
      }),
    )
    .min(1)
    .refine(eindeutigeIds, { error: "Jede `id` darf nur einmal vorkommen." }),
});

export type LeistungenDaten = z.infer<typeof leistungenSchema>;
export type SalonDaten = z.infer<typeof salonSchema>;
export type TermineDaten = z.infer<typeof termineSchema>;
export type Oeffnungszeit = SalonDaten["kontakt"]["oeffnungszeiten"][number];
