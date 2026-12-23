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
  await expect(strahne).toHaveAttribute("data-bereit");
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
