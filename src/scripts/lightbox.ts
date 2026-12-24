/** Lässt das Vorschaubild zur Großansicht heranwachsen, wo der Browser das kann. */
function wachseZu(vorschaubild: HTMLElement, oeffne: () => HTMLElement | null): void {
  const { startViewTransition } = document as { startViewTransition?: unknown };
  if (!startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    oeffne();
    return;
  }
  const seite = document.documentElement;
  const NAME = "galeriebild";
  let gross: HTMLElement | null = null;
  seite.dataset["uebergang"] = "galerie";
  vorschaubild.style.viewTransitionName = NAME;
  const uebergang = document.startViewTransition(() => {
    vorschaubild.style.viewTransitionName = "";
    gross = oeffne();
    if (gross) gross.style.viewTransitionName = NAME;
  });
  void uebergang.finished.finally(() => {
    if (gross) gross.style.viewTransitionName = "";
    delete seite.dataset["uebergang"];
  });
}

/** Wartet kurz auf die Großansicht; `true`, wenn sie beim Öffnen schon zu sehen wäre. */
async function ladeVor(bild: HTMLImageElement): Promise<boolean> {
  // Im geschlossenen Dialog lädt der Browser sonst nichts.
  bild.loading = "eager";
  await Promise.race([
    bild.decode().catch(() => undefined),
    new Promise((weiter) => setTimeout(weiter, 300)),
  ]);
  return bild.complete && bild.naturalWidth > 0;
}

/** Bildergalerie als nativer Dialog: Öffnen, Blättern, Tastatursteuerung und Bildzähler. */
export function initLightbox(): void {
  const dialog = document.querySelector<HTMLDialogElement>("#lightbox");
  const leiste = dialog?.querySelector<HTMLElement>("[data-lightbox-folien]");
  const zaehler = dialog?.querySelector<HTMLElement>("[data-lightbox-zaehler]");
  if (!dialog || !leiste || !zaehler) return;

  const folien = [...leiste.querySelectorAll<HTMLElement>("[data-lightbox-folie]")];
  const vorschau = [...dialog.querySelectorAll<HTMLButtonElement>("[data-lightbox-ziel]")];
  let aktuell = 0;

  const markiere = (index: number) => {
    aktuell = index;
    zaehler.textContent = `Bild ${index + 1} von ${folien.length}`;
    vorschau.forEach((button, position) => {
      if (position === index) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
    vorschau[index]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const zeige = (index: number, behavior: ScrollBehavior = "auto") => {
    const ziel = (index + folien.length) % folien.length;
    leiste.scrollTo({ left: ziel * leiste.clientWidth, behavior });
    markiere(ziel);
  };

  // Hält Zähler und Vorschau auch beim Wischen aktuell.
  const uebernehmeScrollposition = () => {
    const index = Math.round(leiste.scrollLeft / leiste.clientWidth);
    if (dialog.open && index !== aktuell) markiere(index);
  };

  if ("onscrollend" in window) {
    leiste.addEventListener("scrollend", uebernehmeScrollposition);
  } else {
    // Safari vor 26.2 kennt `scrollend` nicht: Dort gilt eine kurze Pause als Ende des Wischens.
    let pause: ReturnType<typeof setTimeout> | undefined;
    leiste.addEventListener(
      "scroll",
      () => {
        clearTimeout(pause);
        pause = setTimeout(uebernehmeScrollposition, 120);
      },
      { passive: true },
    );
  }

  window.addEventListener("resize", () => {
    if (dialog.open) zeige(aktuell, "instant");
  });

  let oeffnetGerade = false;
  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-lightbox-index]")) {
    link.addEventListener("click", (event) => {
      // Neuer Tab, Download usw. sollen wie bei jedem normalen Link funktionieren.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const index = Number(link.dataset["lightboxIndex"]);
      const gross = folien[index]?.querySelector("img");
      if (!gross || oeffnetGerade) return;
      const oeffne = () => {
        oeffnetGerade = false;
        dialog.showModal();
        zeige(index, "instant");
        return gross;
      };
      oeffnetGerade = true;
      void ladeVor(gross).then((bereit) => {
        // Ein Bild, das noch lädt, kann nicht heranwachsen: Dann öffnet sich die Ansicht ohne Übergang.
        if (bereit) wachseZu(link.querySelector("img") ?? link, oeffne);
        else oeffne();
      });
    });
  }

  dialog.addEventListener("click", ({ target }) => {
    if (!(target instanceof Element)) return;

    const button = target.closest<HTMLButtonElement>("button");
    if (button?.dataset["lightboxSchritt"]) {
      zeige(aktuell + Number(button.dataset["lightboxSchritt"]));
    } else if (button?.dataset["lightboxZiel"]) {
      zeige(Number(button.dataset["lightboxZiel"]));
    } else if (!button && !target.closest("img, figcaption")) {
      dialog.close();
    }
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    zeige(aktuell + (event.key === "ArrowRight" ? 1 : -1));
  });
}
