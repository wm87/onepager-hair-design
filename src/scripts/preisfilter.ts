/** Blendet in der Damen-Preisliste nur die Spalte der gewählten Haarlänge ein. */
export function initPreisfilter(): void {
  for (const container of document.querySelectorAll<HTMLElement>("[data-preisfilter]")) {
    const filter = container.querySelector<HTMLElement>("[role='group']");
    if (!filter) continue;

    const buttons = [...filter.querySelectorAll<HTMLButtonElement>("[data-laenge]")];
    const zellen = [...container.querySelectorAll<HTMLElement>("[data-spalte]")];
    const hinweise = [...container.querySelectorAll<HTMLTableCellElement>("[data-hinweis]")];
    const spaltenanzahl = container.querySelectorAll("thead [data-spalte]").length;

    for (const button of buttons) {
      button.addEventListener("click", () => {
        const auswahl = button.dataset["laenge"];

        for (const andere of buttons)
          andere.setAttribute("aria-pressed", String(andere === button));
        for (const zelle of zellen) {
          zelle.hidden = Boolean(auswahl) && zelle.dataset["spalte"] !== auswahl;
        }
        for (const hinweis of hinweise) hinweis.colSpan = auswahl ? 1 : spaltenanzahl;
      });
    }

    // Ohne JavaScript wäre der Filter wirkungslos und bleibt deshalb verborgen.
    filter.hidden = false;
  }
}
