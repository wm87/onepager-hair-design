// @ts-check
import sitemap from "@astrojs/sitemap";
import { defineConfig, fontProviders } from "astro/config";

import salon from "./src/data/salon.json" with { type: "json" };
import termine from "./src/data/termine.json" with { type: "json" };

/**
 * Öffentliche Adresse der Website, beim Deployment über SITE_URL gesetzt. Ein Unterordner
 * (z. B. https://wm87.github.io/onepager-hair-design/) wird automatisch zum Basispfad.
 */
const siteUrl = new URL(process.env.SITE_URL ?? "https://hair-design-dd.de");

const formEndpoint = salon.kontakt.formular.endpoint;
const originVon = (/** @type {string | null} */ adresse) =>
  adresse ? ` ${new URL(adresse).origin}` : "";
const formOrigin = originVon(formEndpoint);
const terminOrigin = originVon(termine.endpoint);
const mapOrigin = new URL(salon.kontakt.karte.src).origin;

/** Der Shader steht als Text im Skript: Seine Kommentare und Einzüge entfernt sonst niemand. */
const kuerzeShader = {
  name: "shader-kuerzen",
  enforce: /** @type {const} */ ("pre"),
  transform: (/** @type {string} */ code, /** @type {string} */ id) =>
    id.includes("/haarshader.ts")
      ? { code: code.replace(/\/\/.*|\/\*[^]*?\*\//g, "").replace(/\n\s+/g, "\n"), map: null }
      : null,
};

export default defineConfig({
  site: siteUrl.origin,
  base: siteUrl.pathname,
  trailingSlash: "ignore",
  // Eine Demo soll nicht gefunden werden und bekommt deshalb keine Sitemap.
  integrations: salon.demo ? [] : [sitemap()],
  // Verlustfrei: Der Astro-Standard "jsx" verschluckt Leerzeichen an Zeilenumbrüchen im Fließtext.
  compressHTML: true,
  // Das gesamte CSS ist klein genug, um den blockierenden Zusatzabruf zu sparen.
  build: { inlineStylesheets: "always" },
  vite: { plugins: [kuerzeShader] },
  // Kein Markdown mit Codeblöcken; Shiki wäre zudem nicht mit der CSP vereinbar.
  markdown: { syntaxHighlight: false },

  // Schriften kommen aus npm-Paketen und werden selbst gehostet: keine Verbindung zu Google.
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Plus Jakarta Sans",
      cssVariable: "--font-sans",
      fallbacks: ["system-ui", "sans-serif"],
      options: {
        variants: [
          {
            src: [
              "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
            ],
            weight: "200 800",
            style: "normal",
            display: "swap",
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: "Cormorant Garamond",
      cssVariable: "--font-serif",
      fallbacks: ["Georgia", "serif"],
      options: {
        variants: [
          {
            src: [
              "@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-normal.woff2",
            ],
            weight: "300 700",
            style: "normal",
            display: "swap",
          },
        ],
      },
    },
  ],

  security: {
    // Astro ergänzt script-src und style-src automatisch um die Hashes des Builds.
    csp: {
      directives: [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "img-src 'self' data:",
        "font-src 'self'",
        `connect-src 'self'${formOrigin}${terminOrigin}`,
        `form-action 'self'${formOrigin}`,
        `frame-src https://www.youtube-nocookie.com https://www.google.com ${mapOrigin}`,
      ],
    },
  },
});
