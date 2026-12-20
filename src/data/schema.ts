import { z } from "zod";

const preisWertSchema = z.union([z.number().nonnegative(), z.string().min(1)]);

const portfolioLeistungSchema = z.object({
  id: z.string().min(1).optional(),
  titel: z.string().min(1),
  kategorie: z.string().min(1).optional(),
});

const laengenSpalteSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  hinweis: z.string().optional(),
});

const damenPositionSchema = z.object({
  leistung: z.string().min(1),
  hinweisText: z.string().optional(),
  preise: z.record(z.string(), preisWertSchema).optional(),
});

const herrenPositionSchema = z.object({
  leistung: z.string().min(1),
  preis: preisWertSchema,
});

export const leistungenDataSchema = z.object({
  salon: z
    .object({
      name: z.string().optional(),
      standort: z.string().optional(),
      preisHinweis: z.string().optional(),
    })
    .optional(),
  leistungenBereich: z
    .object({
      eyebrow: z.string().optional(),
      titel: z.string().optional(),
      trennerSrc: z.string().optional(),
      intro: z.string().optional(),
      listeTitel: z.string().optional(),
      video: z
        .object({
          videoId: z.string().optional(),
          titel: z.string().optional(),
          poster: z.string().optional(),
          eyebrow: z.string().optional(),
          heading: z.string().optional(),
          hinweis: z.string().optional(),
          buttonLabel: z.string().optional(),
        })
        .optional(),
    })
    .optional(),
  portfolioLeistungen: z.array(portfolioLeistungSchema).default([]),
  preise: z
    .object({
      eyebrow: z.string().optional(),
      titel: z.string().optional(),
      trennerSrc: z.string().optional(),
      hinweis: z.string().optional(),
      damen: z
        .object({
          ueberschrift: z.string().optional(),
          ersteSpalteLabel: z.string().optional(),
          laengenSpalten: z.array(laengenSpalteSchema).default([]),
          positionen: z.array(damenPositionSchema).default([]),
        })
        .optional(),
      herren: z
        .object({
          ueberschrift: z.string().optional(),
          positionen: z.array(herrenPositionSchema).default([]),
        })
        .optional(),
    })
    .optional(),
});

const teamMitgliedSchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().min(1),
  rolle: z.string().min(1),
  bildSrc: z.string().min(1),
  bildAlt: z.string().min(1),
});

export const teamBereichSchema = z.object({
  eyebrow: z.string().optional(),
  titel: z.string().optional(),
  trennerSrc: z.string().optional(),
  intro: z.string().optional(),
  mitglieder: z.array(teamMitgliedSchema).default([]),
});

const galerieBildSchema = z.object({
  id: z.string().min(1).optional(),
  src: z.string().min(1),
  alt: z.string().min(1),
  beschriftung: z.string().min(1),
});

export const galerieBereichSchema = z.object({
  eyebrow: z.string().optional(),
  titel: z.string().optional(),
  trennerSrc: z.string().optional(),
  lightboxLabel: z.string().optional(),
  bilder: z.array(galerieBildSchema).default([]),
});

const oeffnungszeitEintragSchema = z.object({
  tage: z.string().min(1),
  zeiten: z.string().min(1),
});

export const kontaktBereichSchema = z.object({
  eyebrow: z.string().optional(),
  titel: z.string().optional(),
  trennerSrc: z.string().optional(),
  adresse: z
    .object({
      label: z.string().optional(),
      strasse: z.string().min(1),
      plz: z.string().min(1),
      ort: z.string().min(1),
    })
    .optional(),
  telefon: z
    .object({
      label: z.string().optional(),
      anzeige: z.string().min(1),
      href: z.string().min(1),
    })
    .optional(),
  oeffnungszeiten: z
    .object({
      label: z.string().optional(),
      eintraege: z.array(oeffnungszeitEintragSchema).default([]),
    })
    .optional(),
  formular: z
    .object({
      einleitung: z.string().optional(),
      action: z.string().optional(),
      method: z.enum(["get", "post"]).optional(),
      nameLabel: z.string().optional(),
      namePlaceholder: z.string().optional(),
      emailLabel: z.string().optional(),
      emailPlaceholder: z.string().optional(),
      betreffLabel: z.string().optional(),
      betreffPlaceholder: z.string().optional(),
      nachrichtLabel: z.string().optional(),
      nachrichtPlaceholder: z.string().optional(),
      submitLabel: z.string().optional(),
    })
    .optional(),
  karte: z
    .object({
      src: z.string().min(1),
      titel: z.string().min(1),
      eyebrow: z.string().optional(),
      heading: z.string().optional(),
      hinweis: z.string().optional(),
      buttonLabel: z.string().optional(),
    })
    .optional(),
});

export const rechtlichesSchema = z.object({
  impressum: z
    .object({
      eyebrow: z.string().optional(),
      titel: z.string().optional(),
      trennerSrc: z.string().optional(),
      anbieter: z.string().min(1),
      inhaber: z.string().min(1),
      strasse: z.string().min(1),
      plz: z.string().min(1),
      ort: z.string().min(1),
      telefonAnzeige: z.string().min(1),
      telefonHref: z.string().min(1),
      email: z.string().min(1),
      berufsbezeichnung: z.string().optional(),
      kammer: z.string().optional(),
      hinweis: z.string().optional(),
    })
    .optional(),
  datenschutz: z
    .object({
      eyebrow: z.string().optional(),
      titel: z.string().optional(),
      trennerSrc: z.string().optional(),
      verantwortlicher: z.string().min(1),
      kontaktEmail: z.string().min(1),
      hostingHinweis: z.string().min(1),
      kontaktformularHinweis: z.string().min(1),
      externeDiensteHinweis: z.string().min(1),
    })
    .optional(),
});

export const salonPageDataSchema = z.object({
  team: teamBereichSchema.optional(),
  galerie: galerieBereichSchema.optional(),
  kontakt: kontaktBereichSchema.optional(),
  rechtliches: rechtlichesSchema.optional(),
});

export type LeistungenData = z.infer<typeof leistungenDataSchema>;
export type TeamBereich = z.infer<typeof teamBereichSchema>;
export type GalerieBereich = z.infer<typeof galerieBereichSchema>;
export type KontaktBereich = z.infer<typeof kontaktBereichSchema>;
export type RechtlichesData = z.infer<typeof rechtlichesSchema>;
