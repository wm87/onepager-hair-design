/**
 * Stellt einem internen Pfad den Basispfad der Website voran.
 * Nötig, weil die Demo auf GitHub Pages in einem Unterordner läuft.
 */
export function withBase(pfad: `/${string}`, basis: string = import.meta.env.BASE_URL): string {
  return basis.replace(/\/$/, "") + pfad;
}
