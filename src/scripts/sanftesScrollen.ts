/**
 * Weich gescrollt wird erst, wenn die Seite fertig geladen ist. Vorher kann sich ihre Höhe noch
 * ändern, etwa wenn die Schrift ankommt. Ein Direktlink springt deshalb sofort ans Ziel, und der
 * Browser hält ihn dort; unterwegs käme er am falschen Ort an.
 */
export async function initSanftesScrollen(): Promise<void> {
  if (document.readyState !== "complete") {
    await new Promise((weiter) => {
      window.addEventListener("load", weiter, { once: true });
    });
  }
  await document.fonts.ready;
  document.documentElement.dataset["geladen"] = "";
}
