import { createMailtoUrl } from "@/lib/mailto";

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
 * Kontaktformular mit zwei Betriebsarten:
 * - `endpoint`: Versand per fetch an den konfigurierten Formulardienst
 * - `mailto`: öffnet das E-Mail-Programm mit vorausgefüllter Nachricht
 */
export function initKontaktformular(): void {
  const form = document.querySelector<HTMLFormElement>("[data-kontaktformular]");
  const status = form?.querySelector<HTMLElement>("[data-status]");
  const button = form?.querySelector<HTMLButtonElement>("[type='submit']");
  if (!form || !status || !button) return;

  // Ohne Endpunkt ist die Schaltfläche gesperrt, bis dieses Skript den Versand übernimmt.
  button.disabled = false;

  const felder = [...form.querySelectorAll<Feld>("[required]")];
  const zeigeStatus = (text: string, art: "erfolg" | "fehler") => {
    status.dataset["art"] = art;
    status.textContent = text;
  };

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
    // Eigene Meldungen statt Browser-Sprechblasen; der Fokus springt zum ersten Fehler.
    feld.addEventListener("invalid", (event) => {
      event.preventDefault();
      status.textContent = "";
      aktualisiereFehler(feld, true);
      if (feld === felder.find(({ validity }) => !validity.valid)) feld.focus();
    });
  }

  const sende = async () => {
    button.disabled = true;
    try {
      const antwort = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
      form.reset();
      zeigeStatus("Vielen Dank! Ihre Nachricht wurde gesendet.", "erfolg");
    } catch {
      zeigeStatus(
        "Ihre Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es erneut oder rufen Sie uns an.",
        "fehler",
      );
    } finally {
      button.disabled = false;
    }
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (form.dataset["kontaktformular"] === "endpoint") {
      void sende();
      return;
    }

    const wert = (name: string) => {
      const eintrag = new FormData(form).get(name);
      return typeof eintrag === "string" ? eintrag.trim() : "";
    };
    const empfaenger = form.dataset["email"] ?? "";
    const link = document.createElement("a");
    link.href = createMailtoUrl(empfaenger, {
      name: wert("name"),
      email: wert("email"),
      betreff: wert("betreff"),
      nachricht: wert("nachricht"),
    });
    link.click();
    zeigeStatus(
      `Ihr E-Mail-Programm öffnet sich mit der vorbereiteten Nachricht – bitte dort noch absenden. Falls sich nichts öffnet, schreiben Sie uns an ${empfaenger}.`,
      "erfolg",
    );
  });
}
