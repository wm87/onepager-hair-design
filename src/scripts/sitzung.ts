const PRAEFIX = "hair-design-dd:";

/** Merkt sich etwas bis zum Schließen des Tabs, damit es ein Neuladen übersteht; `null` löscht. */
export function merke(name: string, wert: unknown): void {
  try {
    if (wert === null) sessionStorage.removeItem(PRAEFIX + name);
    else sessionStorage.setItem(PRAEFIX + name, JSON.stringify(wert));
  } catch {
    // Speicher gesperrt: Alles funktioniert, nur ein Neuladen beginnt von vorn.
  }
}

export function erinnere(name: string): unknown {
  try {
    return JSON.parse(sessionStorage.getItem(PRAEFIX + name) ?? "null");
  } catch {
    return null;
  }
}
