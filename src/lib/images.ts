import type { ImageMetadata } from "astro";

const BASIS = "/src/assets/images/";

const bilder = import.meta.glob<ImageMetadata>("/src/assets/images/**/*.{jpg,jpeg,png,webp,avif}", {
  eager: true,
  import: "default",
});

/** Löst einen Bildpfad aus den JSON-Inhalten auf und meldet fehlende Dateien beim Build. */
export function getBild(pfad: string): ImageMetadata {
  const bild = bilder[`${BASIS}${pfad}`];
  if (!bild) {
    const vorhanden = Object.keys(bilder).map((key) => key.replace(BASIS, "  - "));
    throw new Error(
      `Bild „${pfad}“ wurde nicht in src/assets/images/ gefunden. Vorhanden:\n${vorhanden.join("\n")}`,
    );
  }
  return bild;
}
