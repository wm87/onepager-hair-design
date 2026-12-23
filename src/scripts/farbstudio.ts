import { starteHaarstraehne, type Haarstraehne } from "@/scripts/haarstraehne";

/** Verbindet die Farbauswahl mit der Haarsträhne und dem Weg zur Terminbuchung. */
export function initFarbstudio(): void {
  const studio = document.querySelector<HTMLElement>("[data-farbstudio]");
  const canvas = studio?.querySelector("canvas");
  const auswahl = studio?.querySelector<HTMLFieldSetElement>("[data-toene]");
  const start = auswahl?.querySelector<HTMLInputElement>("input:checked");
  const textblock = studio?.querySelector("[data-studio-text]");
  const wahlblock = studio?.querySelector("[data-studio-wahl]");
  if (!studio || !canvas || !auswahl || !start || !textblock || !wahlblock) return;

  const farbenVon = (feld: HTMLInputElement) =>
    (feld.dataset["farben"] ?? "").split(" ") as [string, string, string, string];
  let gewaehlt = start;
  let straehne: Haarstraehne | null = null;

  const setze = (selektor: string, text: string) => {
    const element = studio.querySelector(selektor);
    if (element) element.textContent = text;
  };
  auswahl.addEventListener("change", ({ target }) => {
    if (!(target instanceof HTMLInputElement)) return;
    gewaehlt = target;
    straehne?.faerbe(farbenVon(target));
    setze("[data-ton-name]", target.value);
    setze("[data-ton-text]", target.dataset["text"] ?? "");
    const link = studio.querySelector<HTMLElement>("[data-buche]");
    if (link) link.dataset["farbe"] = target.value;
  });

  const starte = async () => {
    straehne = await starteHaarstraehne(canvas, farbenVon(start), {
      text: textblock,
      auswahl: wahlblock,
    });
    if (straehne) {
      if (gewaehlt !== start) straehne.faerbe(farbenVon(gewaehlt));
      canvas.dataset["bereit"] = "";
      return;
    }
    // Ohne WebGL steht hier das vorbereitete Bild der Strähne; umfärben lässt es sich nicht.
    canvas.hidden = true;
    auswahl.hidden = true;
    const ersatz = studio.querySelector<HTMLElement>("[data-ersatzbild]");
    if (ersatz) ersatz.hidden = false;
  };

  // Das Übersetzen der Shader kostet Zeit und beginnt deshalb erst beim Scrollen zur Strähne.
  const beobachter = new IntersectionObserver(
    (eintraege) => {
      // Mehrere Meldungen können gebündelt kommen; die erste ist dann oft schon überholt.
      if (!eintraege.some(({ isIntersecting }) => isIntersecting)) return;
      beobachter.disconnect();
      void starte();
    },
    { rootMargin: "0px 0px -1px" },
  );
  beobachter.observe(studio);
  auswahl.hidden = false;
}
