type Feld = HTMLInputElement | HTMLTextAreaElement;

const fehlertext = ({ validity, dataset }: Feld): string =>
  (validity.valueMissing ? dataset["fehlt"] : dataset["ungueltig"]) ?? "";

/** Zeigt den Fehler am Feld an und verknüpft ihn für Screenreader – oder räumt beides wieder ab. */
function aktualisiereFehler(feld: Feld, ungueltig: boolean): void {
  const meldung = document.getElementById(`${feld.id}-fehler`);
  if (!meldung) return;

  meldung.textContent = ungueltig ? fehlertext(feld) : "";
  meldung.hidden = !ungueltig;
  feld.setAttribute("aria-invalid", String(ungueltig));
  if (ungueltig) feld.setAttribute("aria-describedby", meldung.id);
  else feld.removeAttribute("aria-describedby");
}

/**
 * Eigene Fehlermeldungen statt Browser-Sprechblasen: geprüft wird beim Verlassen eines Feldes
 * und beim Absenden, der Fokus springt zum ersten Fehler.
 */
export function initFeldpruefung(bereich: HTMLElement, beiFehler?: () => void): void {
  const felder = [...bereich.querySelectorAll<Feld>("[data-fehlt], [data-ungueltig]")];

  for (const feld of felder) {
    // Firefox und Safari melden leere Pflichtfelder sonst schon beim Laden als ungültig.
    feld.setAttribute("aria-invalid", "false");
    feld.addEventListener("blur", () => {
      aktualisiereFehler(feld, feld.matches(":user-invalid"));
    });
    feld.addEventListener("input", () => {
      if (feld.getAttribute("aria-invalid") === "true") {
        aktualisiereFehler(feld, !feld.validity.valid);
      }
    });
    feld.addEventListener("invalid", (event) => {
      event.preventDefault();
      beiFehler?.();
      aktualisiereFehler(feld, true);
      if (feld === felder.find(({ validity }) => !validity.valid)) feld.focus();
    });
  }
}
