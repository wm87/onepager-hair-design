import type { APIRoute } from "astro";

import { salon } from "@/lib/content";

/**
 * Die Demo wird über `noindex` im Seitenkopf gesperrt. Crawler müssen die Seiten dafür lesen
 * dürfen: Mit `Disallow` sähen sie die Sperre nicht und könnten die Adresse trotzdem listen.
 */
export const GET: APIRoute = ({ site }) => {
  const zeilen = ["User-agent: *", "Allow: /", ""];
  if (!salon.demo) zeilen.push(`Sitemap: ${new URL("sitemap-index.xml", site).href}`, "");
  return new Response(zeilen.join("\n"));
};
