import { onlineTermine } from "@/lib/content";
import { withBase } from "@/lib/url";

/** Sektionen der Startseite in Reihenfolge der Navigation. Die `id` ist zugleich der Sprunganker. */
export const SEKTIONEN = [
  { id: "team", label: "Team" },
  { id: "leistungen", label: "Leistungen" },
  { id: "preise", label: "Preise" },
  { id: "galerie", label: "Galerie" },
  ...(onlineTermine ? [{ id: "termin", label: "Termin" }] : []),
  { id: "kontakt", label: "Kontakt" },
];

export const RECHTLICHES = [
  { href: withBase("/impressum/"), label: "Impressum" },
  { href: withBase("/datenschutz/"), label: "Datenschutz" },
] as const;
