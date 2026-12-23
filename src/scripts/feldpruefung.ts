type Feld = HTMLInputElement | HTMLTextAreaElement;

const nurLeerzeichen = ({ required, value }: Feld) => required && value !== "" && !value.trim();

const fehlertext = (feld: Feld): string =>
  (feld.validity.valueMissing || nurLeerzeichen(feld)
    ? feld.dataset["fehlt"]
    : feld.dataset["ungueltig"]) ?? "";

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
  const felder = [
    ...bereich.querySelectorAll<Feld>(":is(input, textarea):is([data-fehlt], [data-ungueltig])"),
  ];

  // Eine Meldung, die beim Verlassen des Felds erscheint, schöbe die Schaltfläche unter dem Zeiger
  // weg, und der Klick ginge verloren. Beim Absenden wird ohnehin alles geprüft.
  let sendetGerade = false;
  bereich.addEventListener("pointerdown", ({ target }) => {
    sendetGerade = target instanceof Element && target.closest("[type='submit']") !== null;
  });
  for (const ende of ["pointerup", "pointercancel"]) {
    window.addEventListener(ende, () => {
      sendetGerade = false;
    });
  }

  for (const feld of felder) {
    // Firefox und Safari melden leere Pflichtfelder sonst schon beim Laden als ungültig.
    feld.setAttribute("aria-invalid", "false");
    feld.addEventListener("blur", () => {
      if (sendetGerade) return;
      aktualisiereFehler(feld, feld.matches(":user-invalid"));
    });
    feld.addEventListener("input", () => {
      // Leerzeichen allein gelten dem Browser als ausgefüllt, sind aber keine Angabe.
      feld.setCustomValidity(nurLeerzeichen(feld) ? "leer" : "");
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
