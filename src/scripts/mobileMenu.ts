/** Schließt das mobile Menü nach der Auswahl eines Links und beim Wechsel zur Desktop-Ansicht. */
export function initMobileMenu(): void {
  const menu = document.querySelector<HTMLDialogElement>("#mobile-menu");
  if (!menu) return;

  menu.addEventListener("click", ({ target }) => {
    if (target instanceof Element && target.closest("a")) menu.close();
  });

  window.matchMedia("(width >= 62rem)").addEventListener("change", ({ matches }) => {
    if (matches) menu.close();
  });
}
