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

/**
 * Stellt eine Grafikkarte nach, die für jedes Bild `kosten` Millisekunden braucht, je weniger Haare,
 * desto weniger; `mindestens` kostet es immer. Gezeichnet wird nichts, damit der Rechner, auf dem
 * die Tests laufen, keine Rolle spielt. `window.haare` zählt die Haare jedes Bildes.
 */
const stelleGrafikkarteNach = (page: Page, tempo: { kosten: number; mindestens: number }) =>
  page.addInitScript(({ kosten, mindestens }) => {
    const original = Reflect.get(HTMLCanvasElement.prototype, "getContext") as (
      this: HTMLCanvasElement,
      typ: string,
      wunsch?: object,
    ) => RenderingContext | null;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      typ: string,
      wunsch?: object,
    ) {
      return original.call(this, typ, { ...wunsch, failIfMajorPerformanceCaveat: false });
    } as typeof HTMLCanvasElement.prototype.getContext;
    const haare: number[] = [];
    Object.assign(window, { haare });
    const { prototype } = WebGL2RenderingContext;
    prototype.getExtension = () => null;
    prototype.drawArraysInstanced = (...[, , , anzahl]) => {
      haare.push(anzahl);
      const dauer = Math.max(mindestens, kosten * (anzahl / Math.max(...haare)));
      const ende = performance.now() + dauer;
      while (performance.now() < ende);
    };
  }, tempo);
const gezeichneteHaare = (page: Page) =>
  page.evaluate(() => (window as unknown as { haare: number[] }).haare);

/** Unter diesem Namen stellt sich die Grafikkarte der Seite vor. */
const nenneGrafikkarte = (page: Page, name: string) =>
  page.addInitScript((name) => {
    const { prototype } = WebGL2RenderingContext;
    const frage = Reflect.get(prototype, "getParameter") as (was: number) => unknown;
    const UNMASKED_RENDERER_WEBGL = 0x9246;
    prototype.getParameter = function (this: WebGL2RenderingContext, was: number): unknown {
      return was === UNMASKED_RENDERER_WEBGL ? name : frage.call(this, was);
    };
  }, name);

const zaehleBilder = (page: Page) =>
  page.addInitScript(() => {
    const zaehler = window as unknown as { gezeichnet: number };
    zaehler.gezeichnet = 0;
    const { prototype } = WebGL2RenderingContext;
    const zeichne = Reflect.get(prototype, "drawArraysInstanced") as (...werte: number[]) => void;
    prototype.drawArraysInstanced = function (this: WebGL2RenderingContext, ...werte) {
      zaehler.gezeichnet++;
      zeichne.apply(this, werte);
    };
  });
const gezeichneteBilder = (page: Page) =>
  page.evaluate(() => (window as unknown as { gezeichnet: number }).gezeichnet);

/** Blendet alles aus, was über dem Haar liegt, oder zeigt es wieder. */
const zeigeNurHaar = (page: Page, nurHaar: boolean) =>
  page.locator("#atelier .atelier__inhalt").evaluate((inhalt, nurHaar) => {
    for (const teil of [inhalt, ...inhalt.querySelectorAll("*")]) {
      const { style } = teil as HTMLElement;
      if (nurHaar) style.visibility = "hidden";
      else style.removeProperty("visibility");
    }
  }, nurHaar);

/**
 * Die Kopfzeile läge bei Bereichen, die höher als das Fenster sind, mit im Bild. Der Sprunglink
 * wartet außerhalb des Fensters und käme ebenfalls hinein.
 */
const blendeKopfAus = (page: Page) =>
  page.locator("header.kopf, .sprunglink").evaluateAll((elemente) => {
    for (const element of elemente) (element as HTMLElement).style.visibility = "hidden";
  });

const nimmWebgl = (page: Page) =>
  page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });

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
  test.slow();
  await oeffne(page);
  await waehle(page, "gelockt");
  await expect(look(page)).toHaveText("Lang, gelockt");
  await expect(angebot(page)).toContainText("Waschen, Föhnen, Locken");

  await waehle(page, "Kupfer");
  await expect(look(page)).toHaveText("Kupfer, lang, gelockt");
  await expect(angebot(page)).toContainText(
    /Farbe und Tönung\s*ab\s33,90\s€,\s1\sStd\.\s30\sMin\.,\sLocken\sextra/,
  );
  // Ein Versuch verpflichtet zu nichts: Zurück zur eigenen Farbe geht es jederzeit.
  await waehle(page, "Meine Farbe");
  await expect(look(page)).toHaveText("Lang, gelockt");
  await expect(angebot(page)).toContainText("Waschen, Föhnen, Locken");
  await expect(angebot(page)).not.toContainText("extra");
  await waehle(page, "Kupfer");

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
  await expect(wuensche).toHaveValue("Mein Look: nur die Spitzen ab, gelockt");

  // „Zurück“ führt zur Zeitwahl. Ein neuer Look ersetzt den alten, nie selbst Geschriebenes.
  await wuensche.fill("Mein Look: nur die Spitzen ab, gelockt. Bitte ohne Parfüm");
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Wann passt es Ihnen?" })).toBeVisible();
  await waehle(page, "Nachtblau");
  await waehle(page, "gewellt");
  await atelier(page).getByRole("link", { name: "Andere Zeit" }).click();
  await expect(page.getByRole("heading", { name: "Zu wem möchten Sie?" })).toBeFocused();
  await expect(auswahl(page)).toContainText("Nachtblau");
  await expect(wuensche).toHaveValue("Mein Look: nur die Spitzen ab, gewellt. Bitte ohne Parfüm");

  // Eine andere Person ändert nichts am Look, eine ganz neue Auswahl schon.
  await page.locator("#team").getByRole("link", { name: "Termin bei Sandy" }).click();
  await expect(page.getByRole("heading", { name: "Was dürfen wir für Sie tun?" })).toBeFocused();
  await expect(wuensche).toHaveValue("Mein Look: nur die Spitzen ab, gewellt. Bitte ohne Parfüm");
  await atelier(page).getByRole("link", { name: "Zur Auswahl" }).click();
  await expect(page.getByRole("heading", { name: "Was dürfen wir für Sie tun?" })).toBeFocused();
  await expect(wuensche).toHaveValue("Bitte ohne Parfüm");
});

test("das Angebot meidet eigene Termine und schweigt nach der Buchung", async ({ page }) => {
  test.skip(!salon.demo, "Geprüft wird die Simulation der Demo.");
  await oeffne(page);
  await waehle(page, "Kupfer");
  const frei = async () => {
    const treffer = /(\d+)\.\sDez\.?, (\d+)(?::(\d+))?\sUhr/.exec(
      (await angebot(page).textContent()) ?? "",
    );
    return {
      tag: Number(treffer?.[1]),
      minuten: Number(treffer?.[2]) * 60 + Number(treffer?.[3] ?? 0),
    };
  };
  await expect(angebot(page)).toContainText("Frei:");
  const erstes = await frei();
  await atelier(page).getByRole("link", { name: "Diesen Termin nehmen" }).click();
  await page.locator("#termin-name").fill("Ada Beispiel");
  await page.locator("#termin-email").fill("ada@example.com");
  await page.getByRole("button", { name: "Termin buchen" }).click();
  await expect(page.getByRole("heading", { name: "Ihr Termin steht" })).toBeFocused();

  // Farbe und Tönung dauert 90 Minuten: So lange kann man auch zu niemand anderem.
  const zweites = await frei();
  expect(zweites.tag > erstes.tag || zweites.minuten >= erstes.minuten + 90).toBe(true);
  // Ein Vorleseprogramm soll jetzt die Bestätigung nennen, nicht das nächste Angebot.
  await expect(atelier(page).locator("[data-ergebnis]")).toHaveAttribute("aria-live", "off");
  await waehle(page, "Platin");
  await expect(atelier(page).locator("[data-ergebnis]")).toHaveAttribute("aria-live", "polite");
});

test("kürzer als kurz geht nicht, und die Schaltfläche sagt es", async ({ page }) => {
  await oeffne(page);
  await waehle(page, "kurz");
  const schneiden = atelier(page).getByRole("button", { name: "Schneiden" });
  for (let i = 0; i < 6; i++) await schneiden.click({ force: true });
  await expect(look(page)).toHaveText("Um die Hälfte kürzer, glatt");
  await expect(schneiden).toBeDisabled();
  await expect(schneiden).toBeFocused();
  await atelier(page).getByRole("button", { name: "Nachwachsen" }).click();
  await expect(schneiden).toBeEnabled();
});

test("wer zurückkommt oder neu lädt, findet Look und Haarlänge wieder", async ({ page }) => {
  await oeffne(page);
  await page
    .getByRole("group", { name: "Haarlänge für Damenpreise wählen" })
    .getByRole("button", { name: "x-lang" })
    .click();
  // Die Haarlänge allein ist noch kein Look.
  await page.reload();
  await expect(atelier(page).getByRole("radio", { name: "x-lang" })).toBeChecked();
  await expect(page.locator("#termin input[name='laenge'][value='xlang']")).toBeChecked();
  await expect(look(page)).toBeEmpty();

  await atelier(page).getByRole("button", { name: "Schneiden" }).click();
  await page.goto("./impressum/");
  await page.goBack();
  await expect(look(page)).toHaveText("Nur die Spitzen ab, glatt");
  await expect(atelier(page).getByRole("button", { name: "Nachwachsen" })).toBeVisible();

  await waehle(page, "Kupfer");
  await waehle(page, "gelockt");
  await page.reload();
  await expect(look(page)).toHaveText("Kupfer, nur die Spitzen ab, gelockt");
  await expect(angebot(page)).toContainText(/ab\s89,80/);
});

test("beim Ausprobieren bleibt jede Schaltfläche unter dem Zeiger", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // Hier geht es nur um die Bedienung. Ohne Grafikkarte dauerte jeder Schnitt sonst eine Sekunde.
  await nimmWebgl(page);
  await oeffne(page);
  const schneiden = atelier(page).getByRole("button", { name: "Schneiden" });
  const mitte = async () => {
    const { y = 0, height = 0 } = (await schneiden.boundingBox()) ?? {};
    return Math.round(y + height / 2);
  };
  const lagen = new Set<number>();
  for (const farbe of ["Honigblond", "Nachtblau"]) {
    for (const form of ["glatt", "geflochten"]) {
      await waehle(page, "mittellang");
      await waehle(page, "x-lang");
      await waehle(page, farbe);
      await waehle(page, form);
      for (let i = 0; i < 7; i++) {
        await schneiden.click({ force: true });
        lagen.add(await mitte());
      }
    }
  }
  expect([...lagen]).toHaveLength(1);
});

test("auf dem hochkanten Tablet passt das ganze Atelier ins Bild", async ({ page }) => {
  await nimmWebgl(page);
  for (const [width, height] of [
    [744, 1133],
    [768, 1024],
    [1024, 1366],
  ] as const) {
    await page.setViewportSize({ width, height });
    await oeffne(page);
    await waehle(page, "Nachtblau");
    await waehle(page, "geflochten");
    const [bereich, werkzeuge, ergebnis] = await Promise.all(
      ["#atelier", "[data-werkzeuge]", "[data-ergebnis]"].map((teil) =>
        page.locator(teil).boundingBox(),
      ),
    );
    if (!bereich || !werkzeuge || !ergebnis) throw new Error("Das Atelier fehlt.");
    expect(bereich.height, `${width}×${height}`).toBeLessThanOrEqual(height);
    // Links wird gestaltet, rechts daneben steht, was es kostet.
    expect(ergebnis.x).toBeGreaterThanOrEqual(werkzeuge.x + werkzeuge.width);
    expect(Math.abs(ergebnis.y - werkzeuge.y)).toBeLessThan(2);
  }
});

test("ein Tipp ins Haar schneidet genau dort, und es wächst nach", async ({ page }) => {
  test.slow();
  await oeffne(page);
  await wartAufHaar(page);
  const nachwachsen = atelier(page).getByRole("button", { name: "Nachwachsen" });

  /** Rückt das Haar unter die Kopfzeile und nennt, wo es zwischen Text und Auswahl hängt. */
  const messe = () =>
    atelier(page).evaluate((bereich) => {
      const kasten = (selektor: string) => {
        const element = bereich.querySelector(selektor);
        if (!element) throw new Error(`${selektor} fehlt.`);
        return element.getBoundingClientRect();
      };
      const einspaltig = () =>
        kasten("[data-atelier-wahl]").top > kasten("[data-atelier-text]").bottom;
      const oben = einspaltig() ? kasten("[data-atelier-text]").bottom : kasten("canvas").top + 60;
      window.scrollBy({ top: oben - 120, behavior: "instant" });
      const { left, width, bottom } = kasten("canvas");
      const text = kasten("[data-atelier-text]").bottom;
      return {
        einspaltig: einspaltig(),
        left,
        width,
        text,
        von: 128,
        bis: einspaltig() ? kasten("[data-atelier-wahl]").top - 8 : bottom - 20,
      };
    });

  // Links oben hängt kein Haar, dort schneidet auch nichts.
  const { left, width, text, einspaltig } = await messe();
  await page.mouse.click(left + width * 0.04, text + 12);
  await expect(nachwachsen).toBeHidden();

  // Die Strähne läuft schräg durchs Bild: Von oben nach unten trifft jede Spalte sie irgendwo.
  const STUFEN = ["Spitzen", "Viertel", "Drittel", "Hälfte", "ichtig kurz"];
  const schneideInSpalte = async (anteil: number) => {
    const { von, bis } = await messe();
    for (let y = von; y < bis && (await nachwachsen.isHidden()); y += 20) {
      await page.mouse.click(left + width * anteil, y);
    }
    const zeile = (await look(page).textContent()) ?? "";
    return STUFEN.findIndex((stufe) => zeile.includes(stufe));
  };
  const nahAnDenSpitzen = await schneideInSpalte(einspaltig ? 0.36 : 0.4);
  expect(nahAnDenSpitzen).toBeGreaterThanOrEqual(0);

  await nachwachsen.click();
  await expect(look(page)).toHaveText("Lang, glatt");
  await expect(nachwachsen).toBeHidden();
  await expect(atelier(page).getByRole("button", { name: "Schneiden" })).toBeFocused();

  // Weiter rechts oben ist der Ansatz näher, also kommt mehr ab.
  expect(await schneideInSpalte(einspaltig ? 0.7 : 0.66)).toBeGreaterThan(nahAnDenSpitzen);
  await nachwachsen.click();

  // Wer streicht, kämmt nur.
  const { von, bis } = await messe();
  const mitte = { x: left + width * 0.5, y: (von + bis) / 2 };
  await page.mouse.move(mitte.x - 60, mitte.y);
  await page.mouse.down();
  await page.mouse.move(mitte.x + 60, mitte.y, { steps: 5 });
  await page.mouse.up();
  await expect(look(page)).toHaveText("Lang, glatt");

  // Mit zwei Fingern lässt sich trotzdem alles vergrößern.
  await expect(atelier(page)).toHaveCSS("touch-action", "pan-y pinch-zoom");
});

test("Farbe und Form verändern das Bild", async ({ page }) => {
  await zaehleBilder(page);
  await oeffne(page);
  await wartAufHaar(page);
  const haar = atelier(page).locator("canvas");
  await expect.poll(() => gezeichneteBilder(page), { timeout: 20_000 }).toBeGreaterThan(0);
  await blendeKopfAus(page);
  // Text und Schaltflächen ändern sich mit jeder Wahl; verglichen wird nur das Haar.
  const fotografiere = async () => {
    await zeigeNurHaar(page, true);
    const foto = await haar.screenshot();
    await zeigeNurHaar(page, false);
    return foto;
  };
  const bilder = [await fotografiere()];
  for (const name of ["Nachtblau", "gewellt", "gelockt", "geflochten"]) {
    await waehle(page, name);
    const neu = await fotografiere();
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
  // Nachtblau wäre auf dem dunklen Logo nicht zu sehen, dort leuchtet sein Glanz.
  expect(ton).toBe(salon.atelier.toene.find(({ name }) => name === "Nachtblau")?.farben[3]);
});

test("ohne WebGL bleiben Look, Preis und Termin nutzbar", async ({ page }) => {
  await nimmWebgl(page);
  await oeffne(page);
  await expect(atelier(page).locator("[data-ersatzbild] img")).toBeVisible();
  await expect(atelier(page).locator("canvas")).toBeHidden();
  await waehle(page, "Platin");
  await atelier(page).getByRole("button", { name: "Schneiden" }).click();
  await expect(look(page)).toHaveText("Platin, nur die Spitzen ab, glatt");
  await expect(angebot(page)).toContainText("Farbe, Schneiden, Föhnen");
});

test("fällt die Strähne aus, steht ein Bild an ihrer Stelle", async ({ page }) => {
  const ersatz = atelier(page).locator("[data-ersatzbild] img");
  await oeffne(page);
  await wartAufHaar(page);
  // So meldet sich ein Browser, der im Hintergrund den Grafikspeicher freigeräumt hat.
  await atelier(page)
    .locator("canvas")
    .evaluate((canvas: HTMLCanvasElement) => {
      canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
    });
  await expect(ersatz).toBeVisible();
  await expect(atelier(page).locator("canvas")).toBeHidden();

  await page.route("**/haarstraehne*.js", (route) => route.abort());
  await page.reload();
  await expect(ersatz).toBeVisible();
});

test("auf langsamen Geräten werden es weniger Haare", async ({ page }) => {
  await stelleGrafikkarteNach(page, { kosten: 45, mindestens: 0 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./#atelier");
  await wartAufHaar(page);
  await expect
    .poll(
      async () => {
        const haare = await gezeichneteHaare(page);
        return (haare.at(-1) ?? 1) / Math.max(...haare, 1);
      },
      { timeout: 30_000 },
    )
    .toBeLessThan(0.6);
});

test("kommt ein Gerät gar nicht mit, bleibt die Strähne stehen", async ({ page }) => {
  await stelleGrafikkarteNach(page, { kosten: 400, mindestens: 400 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./#atelier");
  await wartAufHaar(page);
  const haltAn = async () => {
    let vorher: number;
    do {
      vorher = (await gezeichneteHaare(page)).length;
      await page.waitForTimeout(900);
    } while ((await gezeichneteHaare(page)).length !== vorher);
    return vorher;
  };
  // Zwei Versuche mit allen Haaren, zwei mit den wenigsten, dann das Standbild.
  const bisZurRuhe = await haltAn();
  expect(bisZurRuhe).toBeGreaterThan(1);
  expect(bisZurRuhe).toBeLessThan(11);

  // Bedienen lässt sich alles weiterhin, jede Änderung kostet genau ein Bild.
  await waehle(page, "gelockt");
  await expect(look(page)).toHaveText("Lang, gelockt");
  expect(await haltAn()).toBe(bisZurRuhe + 1);
});

test("im Hintergrund wird das Tempo nicht gemessen", async ({ page }) => {
  await stelleGrafikkarteNach(page, { kosten: 0, mindestens: 0 });
  await page.addInitScript(() => {
    // Firefox zeichnet in verdeckten Tabs weiter, aber nur noch etwa jede Sekunde.
    const anfordern = window.requestAnimationFrame.bind(window);
    const verdeckt = () => "verdeckt" in window;
    Object.defineProperty(document, "hidden", { get: verdeckt });
    window.requestAnimationFrame = (rueckruf) =>
      verdeckt()
        ? window.setTimeout(() => {
            rueckruf(performance.now());
          }, 300)
        : anfordern(rueckruf);
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./#atelier");
  await wartAufHaar(page);
  const anzahl = async () => (await gezeichneteHaare(page)).length;
  await expect.poll(anzahl).toBeGreaterThan(2);
  await page.evaluate(() => {
    Object.assign(window, { verdeckt: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const vorher = await anzahl();
  await expect.poll(anzahl, { timeout: 15_000 }).toBeGreaterThan(vorher + 7);
  await page.evaluate(() => {
    Reflect.deleteProperty(window, "verdeckt");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  // Danach geht es mit allen Haaren und voller Geschwindigkeit weiter.
  const danach = await anzahl();
  await expect.poll(anzahl).toBeGreaterThan(danach + 10);
  const haare = await gezeichneteHaare(page);
  expect(haare.at(-1)).toBe(Math.max(...haare));
});

test("hält das Haar mitten in der Bewegung an, bleibt nichts in der Luft hängen", async ({
  page,
}) => {
  await stelleGrafikkarteNach(page, { kosten: 0, mindestens: 0 });
  await page.addInitScript(() => {
    // Merkt sich, was die Shader über die Lichtlinie und das fallende Haar erfahren.
    const { prototype } = WebGL2RenderingContext;
    const orte = new Map<unknown, string>();
    const suche = Reflect.get(prototype, "getUniformLocation");
    prototype.getUniformLocation = function (this: WebGL2RenderingContext, programm, name) {
      const ort = suche.call(this, programm, name);
      orte.set(ort, name);
      return ort;
    };
    const werte = { schnitt: -1, fall: 0 };
    Object.assign(window, { werte });
    prototype.uniform1f = (ort, wert) => {
      if (orte.get(ort) === "schnitt") werte.schnitt = wert;
    };
    prototype.uniform4f = (ort, _von, _bis, seit) => {
      if (orte.get(ort) === "fall") werte.fall = seit;
    };
  });
  const werte = () =>
    page.evaluate(() => (window as unknown as { werte: { schnitt: number; fall: number } }).werte);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./#atelier");
  await wartAufHaar(page);

  await expect.poll(async () => (await werte()).schnitt, { timeout: 15_000 }).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(async () => (await werte()).schnitt).toBe(-1);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await atelier(page).getByRole("button", { name: "Schneiden" }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(async () => (await werte()).fall).toBe(1.6);
});

for (const [browser, gibtEsZu] of [
  ["der es selbst meldet", true],
  ["der es verschweigt", false],
] as const) {
  test(`wer ohne Grafikkarte nur vorbeiscrollt, wird nicht aufgehalten: Browser, ${browser}`, async ({
    page,
  }) => {
    await page.addInitScript((gibtEsZu) => {
      const original = Reflect.get(HTMLCanvasElement.prototype, "getContext") as (
        this: HTMLCanvasElement,
        typ: string,
        wunsch?: WebGLContextAttributes,
      ) => RenderingContext | null;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        typ: string,
        wunsch?: WebGLContextAttributes,
      ) {
        if (gibtEsZu && wunsch?.failIfMajorPerformanceCaveat) return null;
        return original.call(this, typ, { ...wunsch, failIfMajorPerformanceCaveat: false });
      } as typeof HTMLCanvasElement.prototype.getContext;
    }, gibtEsZu);
    // So nennt sich Chrome, wenn es auf dem Prozessor zeichnet.
    await nenneGrafikkarte(page, "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))");
    await zaehleBilder(page);
    const bilder = () => gezeichneteBilder(page);
    await page.goto("./");
    test.skip(!(await hatWebgl(page)), "Diese Umgebung hat kein WebGL 2.");

    const springeZu = (id: string) =>
      page.evaluate((ziel) => {
        location.hash = ziel;
      }, id);
    await springeZu("preise");
    await expect(page.getByRole("heading", { name: "Preise", exact: true })).toBeInViewport();
    await page.waitForTimeout(800);
    expect(await bilder()).toBe(0);

    await springeZu("atelier");
    await expect.poll(bilder, { timeout: 20_000 }).toBeGreaterThan(0);
    await expect(atelier(page).locator("canvas")).toHaveAttribute("data-bereit");

    // Auch später, wenn die Strähne schon einmal da war.
    await springeZu("preise");
    await expect(page.getByRole("heading", { name: "Preise", exact: true })).toBeInViewport();
    await page.waitForTimeout(400);
    const vorher = await bilder();
    await page.evaluate(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await page.waitForTimeout(800);
    expect(await bilder()).toBe(vorher);
  });
}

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
  await page.setViewportSize({ width: 375, height: 667 });
  await stelleGrafikkarteNach(page, { kosten: 0, mindestens: 0 });
  await page.addInitScript(() => {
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

  await waehle(page, "Kupfer");
  await filter.getByRole("button", { name: "kurz" }).click();
  await expect(atelier(page).getByRole("radio", { name: "kurz", exact: true })).toBeChecked();
  await expect(look(page)).toHaveText("Kupfer, kurz, glatt");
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
  // Auch ein Neuladen mitten in der Buchung nimmt der Strähne nichts.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Wie erreichen wir Sie?" })).toBeVisible();
  await expect(auswahl(page)).toHaveAttribute("data-mit-look", "");
  await expect(page.locator("#termin-notiz")).toHaveValue("Mein Look: geflochten");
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
  test.setTimeout(240_000);
  // Vermessen wird immer das volle Haar, nicht das gelichtete ohne Grafikkarte.
  await nenneGrafikkarte(page, "Grafikkarte");
  await oeffne(page);
  await wartAufHaar(page);
  await blendeKopfAus(page);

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
    await zeigeNurHaar(page, true);
    const foto = (await page.locator("#atelier").screenshot({ scale: "css" })).toString("base64");
    await zeigeNurHaar(page, false);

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
    [744, 1133],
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
