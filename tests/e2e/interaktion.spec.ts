import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import salon from "../../src/data/salon.json" with { type: "json" };

/** Ohne Buchungsdienst gibt es Online-Termine nur in der Demo. */
const TERMIN = salon.demo ? ["termin"] : [];

test.beforeEach(async ({ page }) => {
  // E-Mail-Links abfangen: Sonst öffnet jeder Testlauf das echte Mailprogramm des Rechners.
  await page.addInitScript(() => {
    const klick = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "click")
      ?.value as () => void;
    HTMLAnchorElement.prototype.click = function () {
      if (this.protocol === "mailto:") document.documentElement.dataset["mailto"] = this.href;
      else klick.call(this);
    };
  });
  await page.goto("./");
});

test("Sprunglink führt per Tastatur zum Inhalt", async ({ page }) => {
  await page.keyboard.press("Tab");
  const link = page.getByRole("link", { name: "Zum Inhalt springen" });
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

test.describe("Navigation", () => {
  test("markiert die sichtbare Sektion", async ({ page, isMobile }) => {
    test.skip(isMobile, "Die Leiste ist nur auf breiten Bildschirmen sichtbar.");
    const navigation = page.getByRole("navigation", { name: "Hauptnavigation" });
    await navigation.getByRole("link", { name: "Preise" }).click();
    await expect(page.getByRole("heading", { name: "Preise", exact: true })).toBeInViewport();
    await expect(navigation.locator("[aria-current]")).toHaveText("Preise");
  });

  for (const pfad of ["./", "./impressum/"]) {
    test(`mobiles Menü funktioniert auf ${pfad}`, async ({ page, isMobile }) => {
      test.skip(!isMobile, "Das Menü erscheint nur auf schmalen Bildschirmen.");
      await page.goto(pfad);
      const oeffnen = page.getByRole("button", { name: "Menü öffnen" });
      const menue = page.getByRole("dialog", { name: "Menü" });

      await expect(menue).toBeHidden();
      await oeffnen.click();
      await expect(menue).toBeVisible();
      await expect(page.getByRole("button", { name: "Menü schließen" })).toBeFocused();
      const { violations } = await new AxeBuilder({ page }).include("#mobile-menu").analyze();
      expect(violations).toEqual([]);

      await page.keyboard.press("Escape");
      await expect(menue).toBeHidden();
      await expect(oeffnen).toBeFocused();

      await oeffnen.click();
      await menue.getByRole("link", { name: "Kontakt" }).click();
      await expect(menue).toBeHidden();
      await expect(page).toHaveURL(/\/#kontakt$/);
      await expect(page.getByRole("heading", { name: "Kontakt", exact: true })).toBeInViewport();
    });
  }
});

test("Sprungziele landen ohne Spalt unter der Kopfzeile", async ({ page }) => {
  // Ohne Animation: Ein Adressaufruf mitten im sanften Scrollen ginge sonst verloren.
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const id of ["kontakt", "team", "galerie", ...TERMIN, "atelier", "leistungen", "preise"]) {
    await page.goto(`./#${id}`);
    // Positiv hieße: Unter der Kopfzeile ist noch ein Streifen der vorherigen Sektion zu sehen.
    const spalt = () =>
      page.evaluate((ziel) => {
        const kopf = document.querySelector("header")?.getBoundingClientRect();
        const sektion = document.getElementById(ziel)?.getBoundingClientRect();
        return kopf && sektion ? sektion.top - kopf.bottom : Infinity;
      }, id);
    await expect.poll(spalt, { message: id }).toBeLessThanOrEqual(0);
    expect(await spalt(), id).toBeGreaterThan(-3);
  }
});

test("Preisfilter zeigt nur die gewählte Haarlänge", async ({ page }) => {
  const zeile = page.getByRole("row", { name: /Dauerwelle/ });
  const zellen = zeile.locator("td:visible");
  await expect(zellen).toHaveText(["35,00 €", "39,00 €", "48,00 €", "57,00 €"]);

  // Kein Preis darf rechts aus der Karte herausragen (Fehler der alten Version).
  const [karte, letzte] = await Promise.all([
    page.locator("[data-preisfilter]").boundingBox(),
    zellen.last().boundingBox(),
  ]);
  expect((letzte?.x ?? 0) + (letzte?.width ?? 0)).toBeLessThanOrEqual(
    (karte?.x ?? 0) + (karte?.width ?? 0),
  );

  const lang = page.locator("#preise").getByRole("button", { name: "lang", exact: true });
  await lang.click();
  await expect(lang).toHaveAttribute("aria-pressed", "true");
  await expect(zellen).toHaveText(["48,00 €"]);

  await page.getByRole("button", { name: "Alle Längen" }).click();
  await expect(zellen).toHaveCount(4);
});

test.describe("Galerie", () => {
  test("öffnet, blättert und schließt mit Tastatur und Maus", async ({ page }) => {
    const bild = page.getByRole("link", { name: /Pixie in Kupfer/ });
    const galerie = page.getByRole("dialog", { name: "Bildergalerie" });
    const zaehler = galerie.getByText(/^Bild \d von \d$/);

    await bild.click();
    await expect(zaehler).toHaveText("Bild 3 von 6");
    await expect(galerie.getByRole("img", { name: /Pixie-Cut/ })).toBeInViewport();
    const { violations } = await new AxeBuilder({ page }).include("#lightbox").analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);

    const [foto, text] = await Promise.all([
      galerie.getByRole("img", { name: /Pixie-Cut/ }).boundingBox(),
      galerie.getByText("Pixie in Kupfer", { exact: true }).boundingBox(),
    ]);
    expect((foto?.y ?? 0) + (foto?.height ?? 0)).toBeLessThanOrEqual(text?.y ?? 0);

    await page.keyboard.press("ArrowRight");
    await expect(zaehler).toHaveText("Bild 4 von 6");
    await galerie.getByRole("button", { name: "Vorheriges Bild" }).click();
    await expect(zaehler).toHaveText("Bild 3 von 6");

    await galerie.getByRole("button", { name: "Hochgesteckt anzeigen" }).click();
    await page.keyboard.press("ArrowLeft");
    await expect(zaehler).toHaveText("Bild 6 von 6");
    await expect(galerie.getByRole("img", { name: /Barbier/ })).toBeInViewport();

    await page.keyboard.press("Escape");
    await expect(galerie).toBeHidden();
    await expect(bild).toBeFocused();
  });

  test("das angetippte Bild ist geladen, bevor es zur Großansicht wächst", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.addInitScript(() => {
      const { prototype } = Document;
      const starte = Reflect.get(prototype, "startViewTransition") as (
        rueckruf: () => void,
      ) => ViewTransition;
      prototype.startViewTransition = function (rueckruf) {
        return starte.call(this, () => {
          (rueckruf as () => void)();
          const bild = [
            ...document.querySelectorAll<HTMLImageElement>("#lightbox figure img"),
          ].find(({ style }) => style.viewTransitionName);
          document.documentElement.dataset["gross"] = String(
            bild?.complete && bild.naturalWidth > 0,
          );
        });
      };
    });
    await page.reload();
    await page.getByRole("link", { name: /Hochgesteckt/ }).click();
    await expect(page.getByRole("dialog", { name: "Bildergalerie" })).toBeVisible();
    // Lädt es zu lange, öffnet sich die Ansicht ohne Übergang; mit leerem Bild wächst sie nie.
    expect(await page.locator("html").getAttribute("data-gross")).not.toBe("false");
  });

  test("zeigt das Bild auch bei 400 % Vergrößerung größer als die Vorschau", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    await page.getByRole("link", { name: /Hochgesteckt/ }).click();
    const bild = page.getByRole("dialog", { name: "Bildergalerie" }).locator("figure img").first();
    await expect(bild).toBeInViewport();
    await expect.poll(async () => (await bild.boundingBox())?.height ?? 0).toBeGreaterThan(120);
  });

  for (const { browser, mitScrollend } of [
    { browser: "aktuelle Browser", mitScrollend: true },
    { browser: "Safari vor 26.2 ohne scrollend", mitScrollend: false },
  ]) {
    test(`Wischen aktualisiert den Bildzähler (${browser})`, async ({ page }) => {
      if (!mitScrollend) {
        await page.addInitScript(() => {
          Reflect.deleteProperty(window, "onscrollend");
          window.addEventListener(
            "scrollend",
            (event) => {
              event.stopImmediatePropagation();
            },
            { capture: true },
          );
        });
        await page.reload();
      }
      expect(await page.evaluate(() => "onscrollend" in window)).toBe(mitScrollend);

      await page.getByRole("link", { name: /Hochgesteckt/ }).click();
      const galerie = page.getByRole("dialog", { name: "Bildergalerie" });
      await galerie.getByRole("region", { name: "Bilder" }).evaluate((leiste) => {
        leiste.scrollBy({ left: leiste.clientWidth, behavior: "smooth" });
      });
      await expect(galerie.getByText("Bild 2 von 6")).toBeVisible();
    });
  }
});

test("Karte wird erst nach Einwilligung geladen", async ({ page }) => {
  await page.route(/google\.com/, (route) =>
    route.fulfill({ contentType: "text/html", body: "Karte" }),
  );
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: "Karte jetzt laden" }).click();
  await expect(page.locator("iframe")).toHaveAttribute("title", /Standort von Hair Design DD/);
  await expect(page.frameLocator("iframe").getByText("Karte")).toBeVisible();
});

test.describe("Kontaktformular", () => {
  test("zeigt verständliche Fehler und setzt den Fokus", async ({ page }) => {
    const formular = page.getByRole("form", { name: "Schreiben Sie uns" });
    const name = formular.getByLabel("Name");
    const email = formular.getByLabel("E-Mail");

    await formular.getByRole("button", { name: "Nachricht senden" }).click();
    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription("Bitte geben Sie Ihren Namen ein.");
    await expect(name).toHaveAttribute("aria-invalid", "true");

    await name.fill("Ada");
    await expect(name).toHaveAttribute("aria-invalid", "false");
    await email.fill("keine-adresse");
    await email.blur();
    await expect(formular.getByText(/gültige E-Mail-Adresse/)).toBeVisible();
  });

  test("ein Klick auf Senden geht nie ins Leere, auch wenn Meldungen erscheinen", async ({
    page,
  }) => {
    const formular = page.getByRole("form", { name: "Schreiben Sie uns" });
    const name = formular.getByLabel("Name");
    await name.fill("   ");
    await formular.getByLabel("Nachricht").fill("Hallo");
    await formular.getByLabel("E-Mail").fill("ada@");
    // Der Fokus steht im fehlerhaften Feld; seine Meldung darf den Klick nicht verschieben.
    await formular.getByRole("button", { name: "Nachricht senden" }).click();
    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription("Bitte geben Sie Ihren Namen ein.");
  });

  test("bereitet ohne Endpunkt eine E-Mail vor und behauptet keinen Versand", async ({ page }) => {
    const formular = page.getByRole("form", { name: "Schreiben Sie uns" });
    // Ein mailto-Ziel meldet Chrome auf HTTPS-Seiten als unsicheres Formular.
    await expect(formular).not.toHaveAttribute("action");
    await formular.getByLabel("Name").fill("Ada");
    await formular.getByLabel("E-Mail").fill("ada@example.com");
    await formular.getByLabel("Nachricht").fill("Ich hätte gern einen Termin.");
    await formular.getByRole("button", { name: "Nachricht senden" }).click();
    const mail = new URL((await page.locator("html").getAttribute("data-mailto")) ?? "");
    expect(mail.pathname).toBe("kontakt@hair-design-dd.de");
    expect(mail.searchParams.get("subject")).toBe("Anfrage von Ada");
    expect(mail.searchParams.get("body")).toContain("Ich hätte gern einen Termin.");
    await expect(formular.getByRole("status")).toContainText("E-Mail-Programm");
    await expect(formular.getByRole("status")).not.toContainText("Vielen Dank");
  });

  for (const { status, text } of [
    { status: 200, text: "Ihre Nachricht wurde gesendet" },
    { status: 500, text: "konnte nicht gesendet werden" },
  ]) {
    test(`meldet das Ergebnis des Formulardienstes (HTTP ${status})`, async ({ page }) => {
      await page.route("**/test-endpunkt", (route) => route.fulfill({ status, json: {} }));
      const formular = page.getByRole("form", { name: "Schreiben Sie uns" });
      await formular.evaluate((form: HTMLFormElement) => {
        form.action = "/test-endpunkt";
        form.dataset["kontaktformular"] = "endpoint";
      });
      await formular.getByLabel("Name").fill("Ada");
      await formular.getByLabel("E-Mail").fill("ada@example.com");
      await formular.getByLabel("Nachricht").fill("Hallo");
      await formular.getByRole("button", { name: "Nachricht senden" }).click();
      await expect(formular.getByRole("status")).toContainText(text);
      await expect(formular.getByLabel("Name")).toHaveValue(status === 200 ? "" : "Ada");
    });
  }
});

test.describe("ohne JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("bleiben Inhalte, Preise und Galeriebilder erreichbar", async ({ page, request }) => {
    await expect(page.getByRole("button", { name: "Alle Längen" })).toBeHidden();
    await expect(page.getByText("35,00 €").first()).toBeVisible();
    const bild = await page.getByRole("link", { name: /Hochgesteckt/ }).getAttribute("href");
    expect((await request.get(bild ?? "")).headers()["content-type"]).toBe("image/webp");

    const formular = page.getByRole("form", { name: "Schreiben Sie uns" });
    await expect(formular.getByRole("button", { name: "Nachricht senden" })).toBeDisabled();
    await expect(formular.getByRole("link", { name: /@/ })).toHaveAttribute("href", /^mailto:/);

    if (salon.demo) {
      await expect(page.locator("[data-termin]")).toBeHidden();
      await expect(page.locator("#termin").getByRole("link", { name: /0351/ })).toBeVisible();
    }
    await expect(page.locator("#atelier noscript img")).toBeVisible();
  });
});
