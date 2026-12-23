const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

/** Formatiert einen Betrag in deutscher Schreibweise, z. B. `35,90 €`. */
export function formatPreis(betrag: number): string {
  return euro.format(betrag);
}
