interface Eintrag {
  terminSchritt: number;
  /** Erster Schritt der zusammenhängenden Folge; bis hierhin lässt sich im Verlauf zurückgehen. */
  basis: number;
}

export interface Terminverlauf {
  weiter(ziel: number): void;
  zurueck(ziel: number): void;
  /** Stammt der aktuelle Eintrag im Verlauf aus einer Buchung? Dann wurde die Seite neu geladen. */
  istOffen(): boolean;
  /** Räumt nach der Buchung auf, damit „Zurück“ nicht in das erledigte Formular führt. */
  abschliessen(): void;
}

const aktuellerEintrag = (): Eintrag | null => {
  const zustand = history.state as Partial<Eintrag> | null;
  return typeof zustand?.terminSchritt === "number" ? (zustand as Eintrag) : null;
};

/**
 * Macht jeden Buchungsschritt zu einem Eintrag im Browserverlauf. Die Zurück-Geste auf dem Handy
 * führt dadurch einen Schritt zurück, statt die Seite mit allen Eingaben zu verlassen.
 */
export function erstelleTerminverlauf(formular: {
  schritt(): number;
  /** Zeigt einen Schritt an, ohne den Verlauf zu ändern. */
  zeige(ziel: number): void;
  /** Bis zu welchem Schritt die Angaben schon reichen; `null`, wenn keine Buchung offen ist. */
  erreichbar(): number | null;
  /** Holt die Buchung ins Bild, falls inzwischen woandershin gescrollt wurde. */
  hole(): void;
}): Terminverlauf {
  const passenderEintrag = () => {
    const eintrag = aktuellerEintrag();
    return eintrag?.terminSchritt === formular.schritt() ? eintrag : null;
  };

  window.addEventListener("popstate", () => {
    const ziel = aktuellerEintrag()?.terminSchritt;
    const grenze = formular.erreichbar();
    if (ziel === undefined || grenze === null) return;
    formular.zeige(Math.min(ziel, grenze));
    formular.hole();
  });

  return {
    istOffen: () => aktuellerEintrag() !== null,
    weiter: (ziel) => {
      const schritt = formular.schritt();
      const basis = passenderEintrag()?.basis ?? schritt;
      history.replaceState({ terminSchritt: schritt, basis } satisfies Eintrag, "");
      // Beim Blättern bestimmt das Formular die Position, nicht der Browser.
      history.scrollRestoration = "manual";
      history.pushState({ terminSchritt: ziel, basis } satisfies Eintrag, "");
      formular.zeige(ziel);
    },
    zurueck: (ziel) => {
      const eintrag = passenderEintrag();
      if (eintrag && ziel >= eintrag.basis) history.go(ziel - eintrag.terminSchritt);
      else formular.zeige(ziel);
    },
    abschliessen: () => {
      const eintrag = passenderEintrag();
      if (eintrag && eintrag.basis < eintrag.terminSchritt) {
        history.go(eintrag.basis - eintrag.terminSchritt);
      }
    },
  };
}
