import { readFile } from "node:fs/promises";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import salon from "../../src/data/salon.json" with { type: "json" };

/** Mittwoch, 23. Dezember 2026, 18:30 Uhr in Dresden. */
const JETZT = new Date("2026-12-23T17:30:00Z");

const atelier = (page: Page) => page.getByRole("region", { name: "Trauen Sie sich." });
const look = (page: Page) => atelier(page).locator("[data-look]");
const angebot = (page: Page) => atelier(page).locator("[data-angebot]");
const auswahl = (page: Page) => page.getByRole("complementary", { name: "Ihre Auswahl" });
const waehle = (page: Page, name: string) =>
  atelier(page).getByRole("radio", { name, exact: true }).check();

const hatWebgl = (page: Page) =>
  page.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl2")));

async function oeffne(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.setFixedTime(JETZT);
  await page.goto("./#atelier");
}

async function wartAufHaar(page: Page) {
  test.skip(!(await hatWebgl(page)), "Diese Umgebung hat kein WebGL 2.");
  await expect(atelier(page).locator("canvas")).toHaveAttribute("data-bereit", {
    timeout: 20_000,
  });
}

test("aus Farbe, Form und Schnitt werden Leistung, Preis und Termin", async ({ page }) => {
  test.skip(!salon.demo, "Geprüft wird die Simulation der Demo.");
  await oeffne(page);
  await waehle(page, "gelockt");
  await expect(look(page)).toHaveText("Lang, gelockt");
  await expect(angebot(page)).toContainText("Waschen, Föhnen, Locken");

  await waehle(page, "Kupfer");
  await expect(look(page)).toHaveText("Kupfer, lang, gelockt");
  await expect(angebot(page)).toContainText(
    /Farbe und Tönung\s*ab\s33,90\s€,\s1\sStd\.\s30\sMin\./,
  );

  await atelier(page).getByRole("button", { name: "Schneiden" }).click();
  await expect(look(page)).toHaveText("Kupfer, nur die Spitzen ab, gelockt");
  await atelier(page).getByRole("button", { name: "Schneiden" }).click();
  await expect(look(page)).toHaveText("Kupfer, ein Viertel kürzer, gelockt");
  await expect(angebot(page)).toContainText("Farbe, Schneiden, Föhnen");
  await expect(angebot(page)).toContainText(/79,80/);

  // Der Preis richtet sich nach dem Haar von heute, nicht nach der Länge nach dem Schnitt.
  await waehle(page, "x-lang");
  await atelier(page).getByRole("button", { name: "Schneiden" }).click();
  await expect(angebot(page)).toContainText(/89,80/);
  await waehle(page, "lang");
  await atelier(page).getByRole("button", { name: "Schneiden" }).click();
  await expect(angebot(page)).toContainText(/Frei: Mo\.?, 28\.\sDez\.?, \d+(:30)?\sUhr bei \w+/);

  const { violations } = await new AxeBuilder({ page }).include("#atelier").analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html ?? ""}`)).toEqual([]);

  // Ein Tipp, und es fehlen nur noch die Kontaktdaten.
  const frei = /28\.\sDez\.?, (\d+)/.exec((await angebot(page).textContent()) ?? "")?.[1] ?? "";
  await atelier(page).getByRole("link", { name: "Diesen Termin nehmen" }).click();
  await expect(page.getByRole("heading", { name: "Wie erreichen wir Sie?" })).toBeFocused();
  await expect(auswahl(page)).toContainText("Farbe, Schneiden, Föhnen");
  await expect(auswahl(page)).toContainText("Kupfer");
  await expect(auswahl(page)).toContainText("ab 79,80 €");
  await expect(auswahl(page)).toContainText(
    new RegExp(`Mo\\.?, 28\\.\\sDezember, ${frei.padStart(2, "0")}:`),
  );
  const wuensche = page.locator("#termin-notiz");
  await expect(wuensche).toHaveValue("Mein Look: Kupfer, nur die Spitzen ab, gelockt");

  // „Zurück“ führt zur Zeitwahl, und selbst Geschriebenes wird nie überschrieben.
  await wuensche.fill("Bitte ohne Parfüm");
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Wann passt es Ihnen?" })).toBeVisible();
  await waehle(page, "Nachtblau");
  await atelier(page).getByRole("link", { name: "Andere Zeit" }).click();
  await expect(page.getByRole("heading", { name: "Zu wem möchten Sie?" })).toBeFocused();
  await expect(auswahl(page)).toContainText("Nachtblau");
  await expect(wuensche).toHaveValue("Bitte ohne Parfüm");
});

test("ein Tipp ins Haar schneidet genau dort, und es wächst nach", async ({ page }) => {
  await oeffne(page);
  await wartAufHaar(page);
  const flaeche = await atelier(page).locator("canvas").boundingBox();
  const wahl = await atelier(page).locator("[data-atelier-wahl]").boundingBox();
  const text = await atelier(page).locator("[data-atelier-text]").boundingBox();
  if (!flaeche || !wahl || !text) throw new Error("Das Atelier fehlt.");

  // Die Strähne läuft schräg durchs Bild: Von oben nach unten trifft jede Spalte sie irgendwo.
  const einspaltig = wahl.y > text.y + text.height;
  const x = flaeche.x + flaeche.width * (einspaltig ? 0.5 : 0.45);
  const [von, bis] = einspaltig
    ? [text.y + text.height + 8, wahl.y - 8]
    : [flaeche.y + 80, flaeche.y + flaeche.height - 20];
  await page.evaluate((y) => {
    window.scrollBy({ top: y, behavior: "instant" });
  }, von - 120);
  const versatz = von - 120;
  for (let y = von; y < bis; y += 20) {
    await page.mouse.click(x, y - versatz);
    if (/kürzer|kurz|Spitzen/.test((await look(page).textContent()) ?? "")) break;
  }
  await expect(look(page)).toHaveText(/kürzer|richtig kurz|Spitzen/);

  const nachwachsen = atelier(page).getByRole("button", { name: "Nachwachsen" });
  await nachwachsen.click();
  await expect(look(page)).toHaveText("Lang, glatt");
  await expect(nachwachsen).toBeHidden();
  await expect(atelier(page).getByRole("button", { name: "Schneiden" })).toBeFocused();

  // Wer streicht, kämmt nur.
  await page.mouse.move(x - 60, (von + bis) / 2 - versatz);
  await page.mouse.down();
  await page.mouse.move(x + 60, (von + bis) / 2 - versatz, { steps: 5 });
  await page.mouse.up();
  await expect(look(page)).toHaveText("Lang, glatt");
});

test("Farbe und Form verändern das Bild", async ({ page }) => {
  await oeffne(page);
  await wartAufHaar(page);
  const haar = atelier(page).locator("canvas");
  const bilder = [await haar.screenshot()];
  for (const name of ["Nachtblau", "gewellt", "gelockt", "geflochten"]) {
    await waehle(page, name);
    const neu = await haar.screenshot();
    expect(
      bilder.some((bild) => bild.equals(neu)),
      name,
    ).toBe(false);
    bilder.push(neu);
  }
  // Der Ton gilt für die ganze Seite, vom Logo bis zur Zierlinie.
  const ton = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--haarton"),
  );
  expect(ton).toBe(salon.atelier.toene.find(({ name }) => name === "Nachtblau")?.farben[2]);
});

test("ohne WebGL bleiben Look, Preis und Termin nutzbar", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await oeffne(page);
  await expect(atelier(page).locator("[data-ersatzbild] img")).toBeVisible();
  await expect(atelier(page).locator("canvas")).toBeHidden();
  await waehle(page, "Platin");
  await atelier(page).getByRole("button", { name: "Schneiden" }).click();
  await expect(look(page)).toHaveText("Platin, nur die Spitzen ab, glatt");
  await expect(angebot(page)).toContainText("Farbe, Schneiden, Föhnen");
});

test("die Strähne erscheint auch, wenn der Browser Sichtbarkeit gebündelt meldet", async ({
  page,
}) => {
  await page.addInitScript(() => {
    // Beim Sprung zum Bereich kommen „noch nicht“ und „jetzt sichtbar“ mitunter in einer Meldung.
    const Original = window.IntersectionObserver;
    window.IntersectionObserver = class extends Original {
      constructor(rueckruf: IntersectionObserverCallback, optionen?: IntersectionObserverInit) {
        super((eintraege, beobachter) => {
          const [erster] = eintraege;
          if (!erster) return;
          const vorher = { target: erster.target, isIntersecting: false };
          rueckruf([vorher as IntersectionObserverEntry, ...eintraege], beobachter);
        }, optionen);
      }
    };
  });
  await page.goto("./#atelier");
  await wartAufHaar(page);
});

test("die Strähne kommt zur Ruhe und verbraucht dann keine Rechenzeit", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript(() => {
    // Ohne Grafikkarte stünde die Strähne still. Für diesen Test soll sie sich trotzdem bewegen.
    const original = Reflect.get(HTMLCanvasElement.prototype, "getContext") as (
      this: HTMLCanvasElement,
      typ: string,
      wunsch?: WebGLContextAttributes,
    ) => RenderingContext | null;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      typ: string,
      wunsch?: object,
    ) {
      return original.call(this, typ, { ...wunsch, failIfMajorPerformanceCaveat: false });
    } as typeof HTMLCanvasElement.prototype.getContext;
    const anfordern = window.requestAnimationFrame.bind(window);
    const zaehler = window as unknown as { bilder: number };
    zaehler.bilder = 0;
    window.requestAnimationFrame = (rueckruf) => {
      zaehler.bilder++;
      return anfordern(rueckruf);
    };
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./#atelier");
  await wartAufHaar(page);
  const bilder = () => page.evaluate(() => (window as unknown as { bilder: number }).bilder);
  // Erst der Auftritt, sonst wäre die Ruhe danach kein Beweis.
  await expect.poll(bilder, { timeout: 30_000 }).toBeGreaterThan(20);
  await expect
    .poll(
      async () => {
        const vorher = await bilder();
        await page.waitForTimeout(400);
        return (await bilder()) - vorher;
      },
      { timeout: 60_000 },
    )
    .toBe(0);
});

test("die eigene Haarlänge gilt für die ganze Seite", async ({ page }) => {
  test.skip(!salon.demo, "Geprüft wird die Simulation der Demo.");
  await oeffne(page);
  await waehle(page, "x-lang");
  const filter = page.getByRole("group", { name: "Haarlänge für Damenpreise wählen" });
  await expect(filter.getByRole("button", { name: "x-lang" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("#termin input[name='laenge'][value='xlang']")).toBeChecked();

  await filter.getByRole("button", { name: "kurz" }).click();
  await page.locator("#preise").getByRole("link", { name: "Termin online buchen" }).click();
  await page.getByRole("radio", { name: /^Waschen, Schneiden, Föhnen/ }).check();
  await expect(auswahl(page)).toContainText("35,90 €");
});

test("die eigene Strähne begleitet die Buchung bis zur Terminkarte", async ({ page }) => {
  test.skip(!salon.demo, "Geprüft wird die Simulation der Demo.");
  test.slow();
  await oeffne(page);
  await waehle(page, "Roségold");
  await waehle(page, "geflochten");
  await atelier(page).getByRole("link", { name: "Diesen Termin nehmen" }).click();
  await expect(page.getByRole("heading", { name: "Wie erreichen wir Sie?" })).toBeVisible();
  const mitWebgl = await hatWebgl(page);
  if (mitWebgl) {
    await auswahl(page).scrollIntoViewIfNeeded();
    await expect(auswahl(page).locator("canvas")).toHaveAttribute("data-bereit", {
      timeout: 20_000,
    });
  }
  await page.locator("#termin-name").fill("Ada Beispiel");
  await page.locator("#termin-email").fill("ada@example.com");
  await page.getByRole("button", { name: "Termin buchen" }).click();
  await expect(page.getByRole("heading", { name: "Ihr Termin steht" })).toBeFocused();

  const bild = page.locator("[data-bestaetigung] .bestaetigung__bild");
  if (mitWebgl) {
    await expect(bild.locator("canvas")).toHaveAttribute("data-bereit", { timeout: 20_000 });
    await expect(bild.locator("svg")).toBeHidden();
  } else {
    await expect(bild.locator("svg")).toBeVisible();
  }

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Als Bild sichern" }).click();
  const datei = await download;
  expect(datei.suggestedFilename()).toBe("termin-2026-12-28.png");
  const inhalt = await readFile(await datei.path());
  expect(inhalt.subarray(1, 4).toString()).toBe("PNG");
  // Breite und Höhe stehen im PNG-Kopf: das Format eines Sperrbildschirms.
  expect([inhalt.readUInt32BE(16), inhalt.readUInt32BE(20)]).toEqual([1080, 1920]);

  // Beim nächsten Besuch hängt dieselbe Strähne an der Karte.
  const gespeichert = await page.evaluate(() => localStorage.getItem("hair-design-dd:termine"));
  expect(JSON.parse(gespeichert ?? "[]")).toMatchObject([{ look: { form: "zopf" } }]);
  expect(gespeichert).not.toMatch(/Ada|example\.com/);
});

test("kein Text liegt auf der Strähne", async ({ page }) => {
  // Viele Größen, und ohne Grafikkarte dauert jedes Bild.
  test.slow();
  await oeffne(page);
  await wartAufHaar(page);
  // Die Kopfzeile läge bei Bereichen, die höher als das Fenster sind, mit im Bild.
  // Der Sprunglink wartet außerhalb des Fensters und käme ebenfalls ins Bild.
  await page.locator("header.kopf, .sprunglink").evaluateAll((elemente) => {
    for (const element of elemente) (element as HTMLElement).style.visibility = "hidden";
  });

  const pruefe = async (width: number, height: number, form: string) => {
    await page.setViewportSize({ width, height });
    // Drei Bilder abwarten, bis die Strähne für die neue Größe gezeichnet und zu sehen ist.
    await page.evaluate(async () => {
      for (let i = 0; i < 3; i++) await new Promise((weiter) => requestAnimationFrame(weiter));
    });
    // Alle Textzeilen vermessen, dann den Text ausblenden: Übrig bleiben Hintergrund und Haare.
    const zeilen = await page.locator("#atelier").evaluate((studio) => {
      const rand = studio.getBoundingClientRect();
      const texte = studio.querySelectorAll(
        "h2, .atelier__text p, legend:not(.nur-vorlesen), [data-look], [data-angebot] span, .herren",
      );
      return [...texte].flatMap((element) => {
        const bereich = document.createRange();
        bereich.selectNodeContents(element);
        return [...bereich.getClientRects()]
          .filter(({ width, height }) => width > 2 && height > 2)
          .map(({ left, top, width, height }) => ({
            text: element.textContent.trim(),
            x: Math.round(left - rand.left),
            y: Math.round(top - rand.top),
            breite: Math.round(width),
            hoehe: Math.round(height),
          }));
      });
    });
    await page.locator("#atelier .atelier__inhalt").evaluate((inhalt) => {
      for (const teil of [inhalt, ...inhalt.querySelectorAll<HTMLElement>("*")]) {
        (teil as HTMLElement).style.visibility = "hidden";
      }
    });
    const foto = (await page.locator("#atelier").screenshot({ scale: "css" })).toString("base64");
    await page.locator("#atelier .atelier__inhalt").evaluate((inhalt) => {
      for (const teil of [inhalt, ...inhalt.querySelectorAll<HTMLElement>("*")]) {
        (teil as HTMLElement).style.removeProperty("visibility");
      }
    });

    const anteile = await page.evaluate(
      async ({ foto, zeilen }) => {
        const bild = new Image();
        bild.src = `data:image/png;base64,${foto}`;
        await bild.decode();
        const flaeche = document.createElement("canvas");
        flaeche.width = bild.width;
        flaeche.height = bild.height;
        const stift = flaeche.getContext("2d");
        stift?.drawImage(bild, 0, 0);
        return zeilen.map(({ text, x, y, breite, hoehe }) => {
          const punkte = stift?.getImageData(x, y, breite, hoehe).data ?? [];
          let haar = 0;
          for (let i = 0; i < punkte.length; i += 4) if ((punkte[i] ?? 0) > 90) haar++;
          return { text, anteil: haar / (breite * hoehe) };
        });
      },
      { foto, zeilen },
    );
    expect(anteile.length).toBeGreaterThan(4);
    for (const { text, anteil } of anteile) {
      // Einzelne abstehende Haare dürfen kreuzen, die Strähne selbst nicht.
      expect.soft(anteil, `${width}×${height}, ${form}: ${text}`).toBeLessThan(0.05);
    }
  };

  for (const [width, height] of [
    [320, 640],
    [375, 812],
    [412, 915],
    [600, 900],
    [740, 360],
    [768, 1024],
    [834, 1194],
    [844, 390],
    [960, 600],
    [1024, 768],
    [1024, 1366],
    [1366, 620],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    await pruefe(width, height, "glatt");
  }
  for (const form of ["gewellt", "gelockt", "geflochten"]) {
    await waehle(page, form);
    for (const [width, height] of [
      [375, 812],
      [768, 1024],
      [1366, 620],
      [1440, 900],
    ] as const) {
      await pruefe(width, height, form);
    }
  }
});
