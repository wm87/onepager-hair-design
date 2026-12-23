/** Ersetzt den Einwilligungshinweis nach dem Klick durch das eigentliche iframe. */
export function initConsentEmbeds(): void {
  for (const embed of document.querySelectorAll<HTMLElement>("[data-embed]")) {
    embed.querySelector("[data-embed-laden]")?.addEventListener("click", () => {
      const { src, titel, allow } = embed.dataset;
      if (!src) return;

      const iframe = document.createElement("iframe");
      iframe.src = src;
      iframe.title = titel ?? "";
      iframe.allow = allow ?? "";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";

      embed.replaceChildren(iframe);
      iframe.focus();
    });
  }
}
