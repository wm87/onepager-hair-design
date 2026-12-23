import { withBase } from "@/lib/url";

/** Sektionen der Startseite in Reihenfolge der Navigation. Die `id` ist zugleich der Sprunganker. */
export const SEKTIONEN = [
  { id: "team", label: "Team" },
  { id: "leistungen", label: "Leistungen" },
  { id: "preise", label: "Preise" },
  { id: "galerie", label: "Galerie" },
  { id: "kontakt", label: "Kontakt" },
] as const;

export const RECHTLICHES = [
  { href: withBase("/impressum/"), label: "Impressum" },
  { href: withBase("/datenschutz/"), label: "Datenschutz" },
] as const;
