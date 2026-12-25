import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import salon from "../../src/data/salon.json" with { type: "json" };

const SEITEN = [
  { pfad: "./", titel: "Hair Design DD | Friseursalon Dresden", status: 200 },
  { pfad: "./impressum/", titel: "Impressum | Hair Design DD", status: 200 },
  { pfad: "./datenschutz/", titel: "Datenschutz | Hair Design DD", status: 200 },
  { pfad: "./gibt-es-nicht/", titel: "Seite nicht gefunden | Hair Design DD", status: 404 },
];

/** Scrollt einmal durch die Seite, damit auch alle Lazy-Loading-Bilder angefordert werden. */
async function ladeAllesNach(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
  });
  await page.waitForLoadState("networkidle");
}

for (const { pfad, titel, status } of SEITEN) {
  test(`${pfad} lädt fehlerfrei und nur von der eigenen Domain`, async ({ page, baseURL }) => {
    const fehler: string[] = [];
    const extern: string[] = [];
    page.on("console", (meldung) => {
      if (meldung.type() === "error") fehler.push(meldung.text());
    });
    page.on("pageerror", (error) => fehler.push(error.message));
    page.on("request", (anfrage) => {
      if (!anfrage.url().startsWith(baseURL ?? "") && !anfrage.url().startsWith("data:")) {
        extern.push(anfrage.url());
      }
    });

    const antwort = await page.goto(pfad);
    expect(antwort?.status()).toBe(status);
    await expect(page).toHaveTitle(titel);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await ladeAllesNach(page);

    const defekt = await page.evaluate(() =>
      [...document.images]
        .filter((bild) => bild.complete && !bild.naturalWidth)
        .map(({ src }) => src),
    );
    expect(defekt).toEqual([]);
    expect(extern).toEqual([]);
    // Bei der Fehlerseite protokolliert der Browser den erwarteten Status 404.
    expect(fehler.filter((text) => status === 200 || !text.includes("404"))).toEqual([]);
  });

  test(`${pfad} ist barrierefrei (WCAG 2.2 AA) und läuft nicht über`, async ({ page }) => {
    await page.goto(pfad);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html ?? ""}`)).toEqual([]);

    const ueberlauf = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(ueberlauf).toBe(0);
  });
}

test("Kontaktkarte steht ab Tabletbreite neben dem Text, auf Handys darunter", async ({
  page,
  viewport,
}) => {
  await page.goto("./");
  const [text, karte] = await Promise.all([
    page.getByRole("heading", { level: 1 }).boundingBox(),
    page.getByRole("complementary", { name: "Termin und Öffnungszeiten" }).boundingBox(),
  ]);
  if (!text || !karte) throw new Error("Hero ist nicht sichtbar.");

  if ((viewport?.width ?? 0) >= 640) expect(karte.x).toBeGreaterThanOrEqual(text.x + text.width);
  else expect(karte.y).toBeGreaterThan(text.y + text.height);
});

test("Öffnungszeiten stehen in der Karte dicht beieinander und bündig", async ({ page }) => {
  await page.goto("./");
  const karte = page.getByRole("complementary", { name: "Termin und Öffnungszeiten" });
  const [tage, zeiten] = await Promise.all(
    ["term", "definition"].map((rolle) =>
      karte.getByRole(rolle as "term" | "definition").evaluateAll((zellen) =>
        zellen.map((zelle) => {
          const bereich = document.createRange();
          bereich.selectNodeContents(zelle);
          const { left, right } = bereich.getBoundingClientRect();
          return { left, right };
        }),
      ),
    ),
  );
  expect(zeiten?.length).toBe(salon.kontakt.oeffnungszeiten.length);
  expect(new Set(zeiten?.map(({ left }) => Math.round(left))).size).toBe(1);
  const abstand = (zeiten?.[0]?.left ?? Infinity) - Math.max(...(tage ?? []).map((t) => t.right));
  expect(abstand).toBeGreaterThan(8);
  expect(abstand).toBeLessThan(32);
});

/** Wie weit der Text der Kontaktangaben höchstens über seine eigene Spalte hinausragt. */
function messeUeberstand(page: Page) {
  return page.locator("#kontakt .angabe").evaluateAll((spalten) =>
    Math.max(
      ...spalten.flatMap((spalte) => {
        const texte = document.createTreeWalker(spalte, NodeFilter.SHOW_TEXT);
        const rechts: number[] = [];
        while (texte.nextNode()) {
          if (texte.currentNode.parentElement?.closest(".nur-vorlesen")) continue;
          const bereich = document.createRange();
          bereich.selectNodeContents(texte.currentNode);
          rechts.push(...[...bereich.getClientRects()].map(({ right }) => right));
        }
        return rechts.map((kante) => kante - spalte.getBoundingClientRect().right);
      }),
    ),
  );
}

test("E-Mail-Adresse und Öffnungszeiten im Kontakt stehen je in einer Zeile", async ({ page }) => {
  await page.goto("./");
  await page.evaluate(() => document.fonts.ready);
  // Dreispaltig wird es ab 768 px, dort ist der Platz am knappsten.
  for (const breite of [360, 480, 767, 768, 800, 820, 834, 895, 1024, 1440]) {
    await page.setViewportSize({ width: breite, height: 900 });
    const zeilen = await page
      .locator("#kontakt .angabe")
      .locator("a[href^='mailto:'], dt, dd")
      .evaluateAll((elemente) =>
        elemente.map((element) => {
          const bereich = document.createRange();
          bereich.selectNodeContents(element);
          const kanten = [...bereich.getClientRects()].map(({ top }) => Math.round(top));
          return `${element.textContent.trim()}: ${new Set(kanten).size}`;
        }),
      );
    expect(zeilen.length).toBeGreaterThan(6);
    expect(
      zeilen.filter((zeile) => !zeile.endsWith(": 1")),
      `${breite}px`,
    ).toEqual([]);
    expect(await messeUeberstand(page), `${breite}px`).toBeLessThan(1);
  }
});

test("Kontaktangaben überlappen auch mit langer E-Mail-Adresse und weitem Text nicht", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate(() => {
    const mail = document.querySelector("#kontakt .angabe a[href^='mailto:']");
    if (mail) mail.textContent = "kontakt@friseursalon-mustermann-dresden.de";
    // Diese Abstände müssen Seiten nach WCAG 1.4.12 aushalten.
    const abstaende = new CSSStyleSheet();
    abstaende.replaceSync(
      "* { letter-spacing: 0.12em !important; word-spacing: 0.16em !important }",
    );
    document.adoptedStyleSheets.push(abstaende);
  });
  for (const breite of [360, 768, 834, 896, 1280]) {
    await page.setViewportSize({ width: breite, height: 900 });
    expect(await messeUeberstand(page), `${breite}px`).toBeLessThan(1);
  }
});

test("Galerie zeigt auf dem Tablet hochkant alle Bilder auf einem Bildschirm", async ({ page }) => {
  await page.goto("./");
  for (const [breite, spalten] of [
    [639, 2],
    [640, 3],
    [768, 3],
    [820, 3],
    [895, 3],
    [896, 4],
  ] as const) {
    await page.setViewportSize({ width: breite, height: 1024 });
    const kacheln = await page.locator("#galerie .kachel").evaluateAll((elemente) =>
      elemente.map((element) => {
        const { left, top, bottom, width } = element.getBoundingClientRect();
        return { left: Math.round(left), top, bottom, width: Math.round(width) };
      }),
    );
    expect(kacheln.length).toBe(salon.galerie.bilder.length);
    expect(new Set(kacheln.map(({ left }) => left)).size, `${breite}px`).toBe(spalten);
    if (spalten !== 3) continue;

    const breiten = kacheln.map(({ width }) => width);
    expect(Math.max(...breiten) - Math.min(...breiten), `${breite}px`).toBeLessThanOrEqual(1);
    const hoehe =
      Math.max(...kacheln.map(({ bottom }) => bottom)) - Math.min(...kacheln.map(({ top }) => top));
    expect(hoehe, `${breite}px`).toBeLessThan(1024 - 68);
  }
});

test("Zierlinien beginnen genau unter dem ersten Buchstaben", async ({ page }) => {
  // Ohne Animation, sonst wäre die Linie noch nicht fertig gezeichnet.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const kanten = await page.locator(".kopfbereich--mit-intro").evaluateAll((koepfe) =>
    koepfe.map((kopf) => {
      const links = (selektor: string) =>
        kopf.querySelector(selektor)?.getBoundingClientRect().left;
      const linie = kopf.querySelector(".ornament");
      return {
        titel: kopf.querySelector("h2")?.textContent.trim(),
        versatz: (links(".ornament") ?? NaN) - (links("h2") ?? NaN),
        ausschnitt: linie?.getAttribute("viewBox"),
      };
    }),
  );
  expect(kanten.length).toBeGreaterThan(4);
  for (const { titel, versatz, ausschnitt } of kanten) {
    expect(Math.abs(versatz), titel).toBeLessThan(1);
    // Der hauchdünne Anfang der Linie ist abgeschnitten, sie beginnt sichtbar an der Kante.
    expect(ausschnitt, titel).toBe("40 0 200 20");
  }
});

test("Kopfzeile passt in jeder Fensterbreite ohne Überlappung", async ({ page }) => {
  await page.goto("./");
  // Rund um jeden Wechsel der Darstellung ist der Platz am knappsten.
  for (const breite of [
    320, 351, 352, 360, 375, 480, 560, 639, 640, 700, 768, 895, 902, 991, 992, 1100, 1247, 1248,
    1440,
  ]) {
    await page.setViewportSize({ width: breite, height: 700 });
    const teile = await page
      .locator("header.kopf")
      .locator(".marke, nav li, .anruf, .buchen, .menue-knopf")
      .evaluateAll((elemente) =>
        elemente
          .map((element) => {
            // Der Inhalt zählt: Ein zusammengedrücktes Element ragt sonst unbemerkt über seinen Rand.
            const { left, width } = element.getBoundingClientRect();
            return { name: element.textContent.trim(), left, width, inhalt: element.scrollWidth };
          })
          .filter(({ width }) => width > 0)
          .map(({ name, left, width, inhalt }) => ({
            name,
            left,
            right: left + Math.max(width, inhalt),
          })),
      );
    expect(teile.length).toBeGreaterThanOrEqual(2);
    // Ein Pixel Spielraum, weil `scrollWidth` auf ganze Pixel rundet.
    teile.forEach(({ name, left }, index) => {
      const davor = teile[index - 1];
      if (davor)
        expect(left, `${breite}px: ${davor.name} | ${name}`).toBeGreaterThanOrEqual(
          davor.right - 1,
        );
    });
    expect(teile.at(-1)?.right, `${breite}px`).toBeLessThanOrEqual(breite);
  }
});

test("Fußzeile sitzt auch auf kurzen Seiten am unteren Rand", async ({ page, viewport }) => {
  const hoehe = 1400;
  await page.setViewportSize({ width: viewport?.width ?? 1280, height: hoehe });
  await page.goto("./gibt-es-nicht/");
  const fusszeile = await page.getByRole("contentinfo").boundingBox();
  expect(Math.round((fusszeile?.y ?? 0) + (fusszeile?.height ?? 0))).toBe(hoehe);
});

test("ein Direktlink landet am Ziel, auch wenn sich die Seite beim Laden noch verschiebt", async ({
  page,
}) => {
  // Die Schrift kommt spät, und erst mit ihr findet die Seite ihre endgültige Höhe.
  await page.route("**/*.woff2", async (route) => {
    await new Promise((weiter) => setTimeout(weiter, 700));
    await route.continue();
  });
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const block = document.createElement("div");
      block.style.height = "300px";
      document.querySelector("main")?.prepend(block);
      void document.fonts.ready.then(() => {
        block.remove();
      });
    });
  });
  await page.goto("./#galerie");
  const stand = () => page.evaluate(() => window.scrollY);
  await expect
    .poll(async () => {
      const vorher = await stand();
      await page.waitForTimeout(300);
      return vorher > 0 && (await stand()) === vorher;
    })
    .toBe(true);
  const spalt = await page.evaluate(() => {
    const unterkante = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    return (document.getElementById("galerie")?.getBoundingClientRect().top ?? 0) - unterkante;
  });
  expect(spalt).toBeLessThanOrEqual(0);
  expect(spalt).toBeGreaterThan(-3);

  // Danach führt das Menü wieder weich durch die Seite.
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "smooth");
});

test("Startseite bleibt im Größenbudget", async ({ page, viewport }) => {
  const groessen = { script: 0, gesamt: 0 };
  page.on("response", async (antwort) => {
    const { length } = await antwort.body().catch(() => Buffer.alloc(0));
    groessen.gesamt += length;
    if (antwort.request().resourceType() === "script") groessen.script += length;
  });
  await page.goto("./", { waitUntil: "networkidle" });
  // Auf dem Tablet ist das Haaratelier gleich zu sehen und lädt sofort mit, sonst erst später.
  const atelierSichtbar = (viewport?.height ?? 0) > 1000;
  expect(groessen.script).toBeLessThan(atelierSichtbar ? 60_000 : 40_000);
  expect(groessen.gesamt).toBeLessThan(700_000);
});

test("Vorschaubild für geteilte Links ist erreichbar", async ({ page, request }) => {
  await page.goto("./");
  const bild = await page.locator("meta[property='og:image']").getAttribute("content");
  expect((await request.get(new URL(bild ?? "").pathname)).ok()).toBe(true);
});

test("alle internen Links und Sprungziele existieren", async ({ page, request }) => {
  for (const { pfad } of SEITEN) {
    await page.goto(pfad);
    const links = await page
      .locator("a[href^='/'], a[href^='#']")
      .evaluateAll((elemente) => elemente.map((a) => (a as HTMLAnchorElement).href));

    for (const link of new Set(links)) {
      const { pathname, hash } = new URL(link);
      const antwort = await request.get(pathname);
      expect(antwort.status(), link).toBe(pathname.endsWith("/gibt-es-nicht/") ? 404 : 200);
      if (hash) expect(await antwort.text(), link).toContain(`id="${hash.slice(1)}"`);
    }
  }
});

test("Demo sperrt Suchmaschinen aus und weist sich als Demo aus", async ({ page, request }) => {
  test.skip(!salon.demo, "Gilt nur im Demo-Modus.");
  for (const { pfad } of SEITEN) {
    await page.goto(pfad);
    await expect(page.locator("meta[name=robots]"), pfad).toHaveAttribute("content", "noindex");
    await expect(page.locator("link[rel=canonical], link[rel=sitemap]"), pfad).toHaveCount(0);
    await expect(page.locator("script[type='application/ld+json']"), pfad).toHaveCount(0);
    await expect(page.getByRole("contentinfo").getByText("Demo-Website"), pfad).toBeVisible();
  }

  // Crawler müssen die Seiten lesen dürfen, sonst sehen sie die noindex-Angabe nicht.
  const robots = await (await request.get("./robots.txt")).text();
  expect(robots).toContain("Allow: /");
  expect(robots).not.toMatch(/Disallow|Sitemap/);
  expect((await request.get("./sitemap-index.xml")).status()).toBe(404);
});

test("Suchmaschinen erhalten Canonical, strukturierte Daten, Sitemap und robots.txt", async ({
  page,
  request,
}) => {
  test.skip(salon.demo, "Im Demo-Modus sind Suchmaschinen ausgesperrt.");
  await expect(page.getByRole("contentinfo").getByText("Demo-Website")).toHaveCount(0);
  await page.goto("./");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", /^https:\/\/\S+\/$/);
  const jsonLd = await page.locator("script[type='application/ld+json']").textContent();
  expect(JSON.parse(jsonLd ?? "")).toMatchObject({ "@type": "HairSalon" });

  expect(await (await request.get("./robots.txt")).text()).toContain("sitemap-index.xml");
  const sitemap = await (await request.get("./sitemap-0.xml")).text();
  expect(sitemap).toContain("/impressum/");
  expect(sitemap).not.toContain("404");
});
