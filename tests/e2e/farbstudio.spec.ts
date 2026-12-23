import { expect, test } from "@playwright/test";

import salon from "../../src/data/salon.json" with { type: "json" };

test("Strähne färbt um und nimmt die Farbe mit zum Termin", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./#farbe");
  const studio = page.getByRole("region", { name: "Welche Farbe tragen Sie morgen?" });
  const farben = studio.getByRole("group", { name: "Haarfarbe der Strähne" });
  const mitWebgl = await page.evaluate(() =>
    Boolean(document.createElement("canvas").getContext("webgl2")),
  );
  test.skip(!mitWebgl, "Diese Umgebung hat kein WebGL 2; den Ersatz prüft der nächste Test.");

  const strahne = studio.locator("canvas");
  await expect(strahne).toHaveAttribute("data-bereit", { timeout: 15_000 });
  const vorher = await strahne.screenshot();
  await farben.getByRole("radio", { name: "Nachtblau" }).check();
  await expect(studio.getByText("Schwarz, das im Licht blau schimmert.")).toBeVisible();
  expect((await strahne.screenshot()).equals(vorher)).toBe(false);

  if (!salon.demo) return;
  await studio.getByRole("link", { name: "Mit dieser Farbe zum Termin" }).click();
  const auswahl = page.getByRole("complementary", { name: "Ihre Auswahl" });
  await expect(auswahl).toContainText("Farbe und Tönung");
  await expect(auswahl).toContainText("Nachtblau");
});

test("ohne WebGL erscheint ein Bild der Strähne", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("./#farbe");
  const studio = page.locator("#farbe");
  await expect(studio.locator("[data-ersatzbild] img")).toBeVisible();
  await expect(studio.locator("canvas")).toBeHidden();
  await expect(studio.getByRole("radio")).toHaveCount(0);
  await expect(studio.getByRole("link", { name: "Mit dieser Farbe zum Termin" })).toHaveCount(
    salon.demo ? 1 : 0,
  );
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
  await page.goto("./#farbe");
  const mitWebgl = await page.evaluate(() =>
    Boolean(document.createElement("canvas").getContext("webgl2")),
  );
  test.skip(!mitWebgl, "Diese Umgebung hat kein WebGL 2.");
  await expect(page.locator("#farbe canvas")).toHaveAttribute("data-bereit", { timeout: 15_000 });
});

test("die Strähne kommt zur Ruhe und verbraucht dann keine Rechenzeit", async ({ page }) => {
  await page.addInitScript(() => {
    const anfordern = window.requestAnimationFrame.bind(window);
    document.documentElement.dataset["bilder"] = "0";
    window.requestAnimationFrame = (rueckruf) => {
      const { dataset } = document.documentElement;
      dataset["bilder"] = String(Number(dataset["bilder"]) + 1);
      return anfordern(rueckruf);
    };
  });
  await page.goto("./#farbe");
  const bilder = async () => Number(await page.locator("html").getAttribute("data-bilder"));
  await expect
    .poll(
      async () => {
        const vorher = await bilder();
        await page.waitForTimeout(400);
        return (await bilder()) - vorher;
      },
      { timeout: 15_000 },
    )
    .toBe(0);
});

test("die Überschrift steht auf dem Tablet in zwei Zeilen", async ({ page }) => {
  // Ohne Grafikkarte bremst die laufende Strähne die Seite aus. Für den Umbruch zählt nur das Layout.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [768, 1024],
    [834, 1194],
    [902, 859],
    [1024, 1366],
  ] as const) {
    await page.setViewportSize({ width, height });
    const zeilen = () =>
      page.locator("#farbe h2").evaluate((titel) => {
        const bereich = document.createRange();
        bereich.selectNodeContents(titel);
        return new Set([...bereich.getClientRects()].map(({ top }) => Math.round(top))).size;
      });
    await expect.poll(zeilen, { message: `${width}×${height}` }).toBe(2);
  }
});

test("kein Text liegt auf der Strähne", async ({ page }) => {
  // Viele Größen, und ohne Grafikkarte dauert jedes Bild.
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const groessen = [
    [320, 640],
    [360, 740],
    [375, 667],
    [375, 812],
    [412, 915],
    [600, 900],
    [740, 360],
    [768, 1024],
    [800, 360],
    [834, 1194],
    [844, 390],
    [902, 859],
    [960, 600],
    [1024, 768],
    [1024, 1366],
    [1366, 620],
    [1366, 680],
    [1440, 900],
  ] as const;
  await page.goto("./#farbe");
  const mitWebgl = await page.evaluate(() =>
    Boolean(document.createElement("canvas").getContext("webgl2")),
  );
  test.skip(!mitWebgl, "Diese Umgebung hat kein WebGL 2.");
  await expect(page.locator("#farbe canvas")).toHaveAttribute("data-bereit", { timeout: 15_000 });
  // Die Kopfzeile läge bei Bereichen, die höher als das Fenster sind, mit im Bild.
  await page.locator("header.kopf").evaluate((kopf) => (kopf.style.visibility = "hidden"));

  for (const [width, height] of groessen) {
    await page.setViewportSize({ width, height });
    // Drei Bilder abwarten, bis die Strähne für die neue Größe gezeichnet und zu sehen ist.
    await page.evaluate(async () => {
      for (let i = 0; i < 3; i++) await new Promise((weiter) => requestAnimationFrame(weiter));
    });
    // Alle Textzeilen vermessen, dann den Text ausblenden: Übrig bleiben Hintergrund und Haare.
    const zeilen = await page.locator("#farbe").evaluate((studio) => {
      const rand = studio.getBoundingClientRect();
      const texte = studio.querySelectorAll(
        "h2, .studio__text p, [data-ton-name], [data-ton-text]",
      );
      return [...texte].flatMap((element) => {
        const bereich = document.createRange();
        bereich.selectNodeContents(element);
        return [...bereich.getClientRects()].map(({ left, top, width, height }) => ({
          text: element.textContent,
          x: Math.round(left - rand.left),
          y: Math.round(top - rand.top),
          breite: Math.round(width),
          hoehe: Math.round(height),
        }));
      });
    });
    await page.locator("#farbe .studio__inhalt").evaluate((inhalt) => {
      inhalt.style.visibility = "hidden";
      for (const kind of inhalt.querySelectorAll<HTMLElement>("*"))
        kind.style.visibility = "hidden";
    });
    const foto = (await page.locator("#farbe").screenshot({ scale: "css" })).toString("base64");
    await page.locator("#farbe .studio__inhalt").evaluate((inhalt) => {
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
      expect.soft(anteil, `${width}×${height}: ${text}`).toBeLessThan(0.04);
    }
  }
});
