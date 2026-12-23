/**
 * Öffnen und Schließen von Dialogen läuft deklarativ über `command`/`commandfor`.
 * Ältere Browser ohne Invoker Commands bekommen hier dasselbe Verhalten per Klick-Listener.
 */
export function initDialogCommands(): void {
  if ("commandForElement" in HTMLButtonElement.prototype) return;

  document.addEventListener("click", ({ target }) => {
    if (!(target instanceof Element)) return;
    const button = target.closest("button[commandfor]");
    const dialog = document.getElementById(button?.getAttribute("commandfor") ?? "");
    if (!button || !(dialog instanceof HTMLDialogElement)) return;

    if (button.getAttribute("command") === "show-modal") dialog.showModal();
    else dialog.close();
  });
}
