/** Markiert in der Navigation die Sektion, die gerade in der Bildschirmmitte liegt. */
export function initScrollspy(): void {
  const links = [...document.querySelectorAll<HTMLAnchorElement>("[data-scrollspy]")];
  const sections = links.flatMap((link) => {
    const section = document.getElementById(link.dataset["scrollspy"] ?? "");
    return section ? [section] : [];
  });
  if (sections.length === 0) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const link = links.find(({ dataset }) => dataset["scrollspy"] === target.id);
        if (isIntersecting) link?.setAttribute("aria-current", "true");
        else link?.removeAttribute("aria-current");
      }
    },
    { rootMargin: "-50% 0px -50% 0px" },
  );

  for (const section of sections) observer.observe(section);
}
