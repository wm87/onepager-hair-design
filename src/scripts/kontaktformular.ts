import { createMailtoUrl } from "@/lib/mailto";
import { initFeldpruefung } from "@/scripts/feldpruefung";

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

  const zeigeStatus = (text: string, art: "erfolg" | "fehler") => {
    status.dataset["art"] = art;
    status.textContent = text;
  };

  initFeldpruefung(form, () => {
    status.textContent = "";
  });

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
