import { readFile } from "node:fs/promises";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import salon from "../../src/data/salon.json" with { type: "json" };

test.skip(!salon.demo, "Geprüft wird die Simulation der Demo.");

/** Mittwoch, 23. Dezember 2026, 18:30 Uhr in Dresden: kurz nach Ladenschluss vor den Feiertagen. */
const JETZT = new Date("2026-12-23T17:30:00Z");

const buchung = (page: Page) => page.locator("[data-termin]");
const weiter = (page: Page) => page.getByRole("button", { name: "Weiter", exact: true }).click();
const auswahl = (page: Page) => page.getByRole("complementary", { name: "Ihre Auswahl" });

async function pruefeBarrierefreiheit(page: Page) {
  // Die Übergänge verschieben nur; gemessen wird trotzdem erst der ruhende Zustand.
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))),
  );
  const { violations } = await new AxeBuilder({ page }).include("[data-termin]").analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html ?? ""}`)).toEqual([]);
}

/** Geht mit Haarschnitt für langes Haar bis zur Zeitauswahl. */
async function bisZurZeit(page: Page, person = "Egal") {
  await page.getByRole("radio", { name: /^Waschen, Schneiden, Föhnen/ }).check();
  await buchung(page).getByRole("radio", { name: /^lang/ }).check();
  await weiter(page);
  await page.getByRole("radio", { name: new RegExp(`^${person}`) }).check();
  await weiter(page);
}

async function bisZurBuchung(page: Page) {
  await bisZurZeit(page);
  await buchung(page).locator("[data-zeiten]").getByRole("radio").first().check();
  await weiter(page);
  await buchung(page).getByLabel("Name").fill("Ada Beispiel");
  await buchung(page).getByLabel("E-Mail").fill("ada@example.com");
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.setFixedTime(JETZT);
  await page.goto("./#termin");
});

test("Termin buchen, wiederfinden und absagen", async ({ page }) => {
  await pruefeBarrierefreiheit(page);
  await bisZurZeit(page);

  // Heiligabend, Feiertage und Sonntag sind zu, der erste freie Tag ist vorgewählt.
  await expect(
    page.getByRole("radio", { name: "Donnerstag, 24. Dezember, geschlossen" }),
  ).toBeDisabled();
  await expect(
    page.getByRole("radio", { name: /^Freitag, 25\. Dezember, geschlossen/ }),
  ).toBeDisabled();
  await expect(
    page.getByRole("radio", { name: /^Montag, 28\. Dezember, \d+ Zeiten frei/ }),
  ).toBeChecked();
  await expect(buchung(page).locator("[data-zeitstatus]")).toHaveText(
    /^Montag, 28\.\sDezember: \d+ freie Zeiten$/,
  );
  await expect(auswahl(page)).toContainText("45,90 €");
  await expect(auswahl(page)).toContainText("1 Std. 15 Min.");
  await pruefeBarrierefreiheit(page);

  const ersteZeit = buchung(page).locator("[data-zeiten]").getByRole("radio").first();
  const wert = await ersteZeit.inputValue();
  await ersteZeit.check();
  await weiter(page);
  await pruefeBarrierefreiheit(page);
  await buchung(page).getByLabel("Name").fill("Ada Beispiel");
  await buchung(page).getByLabel("E-Mail").fill("ada@example.com");
  await page.getByRole("button", { name: "Termin buchen" }).click();

  const bestaetigung = page.getByRole("heading", { name: "Ihr Termin steht" });
  await expect(bestaetigung).toBeFocused();
  await expect(buchung(page)).toContainText("Montag, 28. Dezember");
  await expect(buchung(page)).toContainText("Es wurde nichts übertragen");
  await pruefeBarrierefreiheit(page);

  // Gespeichert wird nur der Termin, nichts zur Person.
  const gespeichert = await page.evaluate(() => JSON.stringify(localStorage));
  expect(gespeichert).toContain("2026-12-28");
  expect(gespeichert).not.toMatch(/Ada|example\.com/);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "In den Kalender" }).click();
  const datei = await download;
  expect(datei.suggestedFilename()).toBe("termin-2026-12-28.ics");
  const inhalt = await readFile(await datei.path(), "utf8");
  expect(inhalt).toMatch(/DTSTART;TZID=Europe\/Berlin:20261228T\d{4}00\r\n/);
  expect(inhalt).toContain("SUMMARY:Demo: Waschen\\, Schneiden\\, Föhnen");

  await page.reload();
  await expect(bestaetigung).toBeVisible();

  // Die gebuchte Zeit ist für dieselbe Person nicht mehr frei …
  await page.getByRole("button", { name: "Weiteren Termin buchen" }).click();
  await bisZurZeit(page);
  await expect(page.locator(`input[name="zeit"][value="${wert}"]`)).toHaveCount(0);

  // … bis der Termin abgesagt ist. Die angefangene Buchung wartet so lange.
  await buchung(page)
    .locator("[data-eigene]")
    .getByRole("button", { name: /Waschen, Schneiden, Föhnen/ })
    .click();
  await expect(page.getByRole("button", { name: "Buchung fortsetzen" })).toBeVisible();
  await page.getByRole("button", { name: "Termin absagen" }).click();
  const rueckfrage = page.getByRole("dialog", { name: "Termin absagen?" });
  await expect(rueckfrage).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include("[data-rueckfrage]").analyze();
  expect(violations).toEqual([]);
  await rueckfrage.getByRole("button", { name: "Ja, absagen" }).click();
  await expect(page.getByRole("heading", { name: "Wann passt es Ihnen?" })).toBeFocused();
  await expect(page.locator(`input[name="zeit"][value="${wert}"]`)).toHaveCount(1);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test("führt per Tastatur durch alle Schritte und nennt, was fehlt", async ({ page }) => {
  const meldung = buchung(page).getByRole("alert");
  await page.getByRole("button", { name: "Weiter", exact: true }).press("Enter");
  await expect(meldung).toHaveText("Bitte wählen Sie eine Leistung.");
  await expect(page.getByRole("radio", { name: /^Waschen, Schneiden, Föhnen/ })).toBeFocused();

  await page.keyboard.press("Space");
  await expect(meldung).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Zu wem möchten Sie?" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /^Sandy/ })).toBeChecked();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Wann passt es Ihnen?" })).toBeFocused();

  await expect(buchung(page).locator("[data-zeitstatus]")).toContainText("freie Zeiten");
  await weiter(page);
  await expect(meldung).toHaveText("Bitte wählen Sie einen Tag und eine Uhrzeit.");
  await buchung(page).locator("[data-zeiten]").getByRole("radio").first().check();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Termin buchen" }).click();
  const name = buchung(page).getByLabel("Name");
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription("Bitte geben Sie Ihren Namen ein.");

  // Zurück geht ohne Datenverlust.
  await name.fill("Ada");
  await page.getByRole("button", { name: "Person", exact: true }).click();
  await expect(page.getByRole("radio", { name: /^Sandy/ })).toBeChecked();
  await weiter(page);
  await expect(buchung(page).locator("[data-zeiten] input:checked")).toHaveCount(1);
  await weiter(page);
  await expect(name).toHaveValue("Ada");
});

test("„Zurück“ und „Termin buchen“ stehen auf jedem Handy in einer Zeile", async ({ page }) => {
  await bisZurBuchung(page);
  await expect(page.getByRole("button", { name: "Zurück" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Termin buchen" })).toBeVisible();
  for (const breite of [320, 360, 367, 368, 375, 390, 412, 479, 480]) {
    await page.setViewportSize({ width: breite, height: 800 });
    // In einem Zug gemessen: Gleich nach dem Größenwechsel stammte sonst ein Kasten noch aus dem
    // vorigen Bild.
    const { zurueck, buchen, formular } = await buchung(page)
      .locator("[data-formular]")
      .evaluate((element) => {
        const kasten = (auswahl: string) => {
          const treffer = element.querySelector(auswahl);
          if (!treffer) throw new Error(`${auswahl} fehlt.`);
          const { left, right, top } = treffer.getBoundingClientRect();
          return { left, right, top };
        };
        return {
          zurueck: kasten("[data-zurueck]"),
          buchen: kasten("[data-weiter]"),
          formular: { right: element.getBoundingClientRect().right },
        };
      });
    expect(buchen.top, `${breite}px`).toBe(zurueck.top);
    expect(buchen.left, `${breite}px`).toBeGreaterThanOrEqual(zurueck.right);
    expect(buchen.right, `${breite}px`).toBeLessThan(formular.right);
  }
});

test("Kalender blättert nur im buchbaren Zeitraum", async ({ page }) => {
  await bisZurZeit(page);
  const zurueck = page.getByRole("button", { name: "Vorheriger Monat" });
  const vor = page.getByRole("button", { name: "Nächster Monat" });
  await expect(zurueck).toHaveAttribute("aria-disabled", "true");
  await vor.click();
  await expect(page.getByText("Januar 2027")).toBeVisible();
  await expect(page.getByRole("radio", { name: "Freitag, 1. Januar, geschlossen" })).toBeDisabled();
  // Der Tag aus dem Vormonat ist nicht mehr zu sehen, seine Uhrzeiten dürfen nicht stehen bleiben.
  await expect(buchung(page).locator("[data-zeiten] input")).toHaveCount(0);
  await vor.click();
  await expect(page.getByText("Februar 2027")).toBeVisible();
  await expect(vor).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByRole("radio", { name: /^Montag, 22\. Februar/ })).toBeDisabled();
});

test("Einstiege übernehmen Leistung, Person und Wunschfarbe", async ({ page }) => {
  await page.locator("#team").getByRole("link", { name: "Termin bei Sandy" }).click();
  await expect(auswahl(page)).toContainText("Sandy");

  // Sandy macht keine Bärte: Die Wahl fällt zurück auf „Egal“, und die Karte sagt warum.
  await page
    .locator("#leistungen")
    .getByRole("link", { name: /Bart & Konturen/ })
    .click();
  await expect(page.getByRole("heading", { name: "Zu wem möchten Sie?" })).toBeFocused();
  await expect(page.getByRole("radio", { name: /Sandy.*Bietet das nicht an/ })).toBeDisabled();
  await expect(auswahl(page)).toContainText("17,00 €");

  // Bei längenabhängigen Leistungen geht es mit der Haarlänge weiter.
  await page
    .locator("#leistungen")
    .getByRole("link", { name: /Schneiden & Föhnen/ })
    .click();
  await expect(page.getByRole("group", { name: "Wie lang ist Ihr Haar?" })).toBeInViewport();
  await expect(buchung(page).getByRole("radio", { name: /^mittellang/ })).toBeFocused();
});

test("Wunschperson ist sofort sichtbar und gilt über mehrere Leistungen", async ({ page }) => {
  await page.locator("#team").getByRole("link", { name: "Termin bei Lu" }).click();
  const hinweis = buchung(page).locator("[data-wunschtext]");
  await expect(hinweis).toHaveText("Ihr Termin bei Lu");
  await expect(hinweis).toBeInViewport();
  await pruefeBarrierefreiheit(page);

  // Nur die Balayage bietet Lu nicht an. Wählbar bleibt sie, aber mit klarer Ansage.
  await expect(page.getByRole("radio", { name: /nicht bei Lu/ })).toHaveCount(1);
  await page.getByRole("radio", { name: /^Balayage.*nicht bei Lu$/ }).check();
  await expect(hinweis).toHaveText(/^Lu bietet das nicht an\. Wer zuerst frei ist, übernimmt\.$/);
  await expect(auswahl(page)).toContainText("Wer zuerst frei ist");
  await weiter(page);
  await expect(page.getByRole("radio", { name: /^Egal/ })).toBeChecked();
  await expect(page.getByRole("radio", { name: /^Lu/ })).toBeDisabled();

  await page.getByRole("button", { name: "Zurück", exact: true }).click();
  await page.getByRole("radio", { name: /^Bart und Konturen/ }).check();
  await expect(hinweis).toHaveText("Ihr Termin bei Lu");
  await weiter(page);
  await expect(page.getByRole("radio", { name: /^Lu/ })).toBeChecked();

  // Eine andere Wahl im zweiten Schritt ersetzt den Wunsch, „Entfernen“ hebt ihn auf.
  await page.getByRole("radio", { name: /^Egal/ }).check();
  await page.getByRole("button", { name: "Zurück", exact: true }).click();
  await expect(hinweis).toBeHidden();
  await page.locator("#team").getByRole("link", { name: "Termin bei Sandy" }).click();
  await expect(hinweis).toHaveText(/^Sandy bietet das nicht an/);
  await page.getByRole("button", { name: "Entfernen der Wunschperson" }).click();
  await expect(hinweis).toBeHidden();
  await expect(page.getByRole("heading", { name: "Was dürfen wir für Sie tun?" })).toBeFocused();
  await expect(page.getByRole("radio", { name: /nicht bei/ })).toHaveCount(0);
});

test("schlägt im Startbereich den nächsten freien Termin vor und zeigt die Öffnung", async ({
  page,
}) => {
  const karte = page.getByRole("complementary", { name: "Termin und Öffnungszeiten" });
  await expect(karte).toContainText(
    /Nächster freier Termin\s*ab Mo\.?, 28\.\sDez\.?, \d+(:30)?\sUhr/,
  );
  await expect(karte).toContainText(/Öffnet Mo\.?, 28\.\sDez\.? um 9\sUhr/);

  // Der Hinweis passt auf allen Größen in eine Zeile und wiederholt nicht, was darüber steht.
  for (const width of [320, 375, 640, 768, 902, 989, 1280]) {
    await page.setViewportSize({ width, height: 860 });
    const zeilen = () =>
      karte.locator("[data-oeffnungsstatus] span:visible").evaluateAll((spans) =>
        spans.map((span) => {
          const bereich = document.createRange();
          bereich.selectNodeContents(span);
          return new Set([...bereich.getClientRects()].map(({ top }) => Math.round(top))).size;
        }),
      );
    await expect.poll(zeilen, { message: `${width}px` }).toEqual([1]);
  }

  expect((await karte.innerText()).match(/geschlossen|Feiertag/gi)).toHaveLength(2);

  await page.clock.setFixedTime(new Date("2026-12-28T10:00:00Z"));
  await page.reload();
  await expect(karte).toContainText(/Jetzt geöffnet\s*bis 18\sUhr/);
});

test.describe("mit Buchungsdienst", () => {
  const DIENST = "/buchungsdienst";

  test.beforeEach(async ({ page }) => {
    // Dieselbe Seite, aber mit konfiguriertem Endpunkt auf der eigenen Domain.
    await page.route("**/onepager-hair-design/", async (route) => {
      const antwort = await route.fetch();
      const html = (await antwort.text()).replace('"endpoint":null', `"endpoint":"${DIENST}"`);
      await route.fulfill({ response: antwort, body: html });
    });
    await page.route(`**${DIENST}/belegungen?*`, (route) =>
      route.fulfill({
        json: {
          belegt: ["sandy", "lisa", "lu"].map((mitglied) => ({
            mitglied,
            tag: "2026-12-28",
            beginn: "09:00",
            ende: "15:00",
          })),
        },
      }),
    );
    await page.goto("./?dienst#termin");
    await page.goto("./#termin");
  });

  test("zeigt echte Belegungen und überträgt die Buchung", async ({ page }) => {
    const anfrage = page.waitForRequest(`**${DIENST}/termine`);
    await page.route(`**${DIENST}/termine`, (route) => route.fulfill({ status: 201, json: {} }));
    await bisZurBuchung(page);
    await page.getByRole("button", { name: "Termin buchen" }).click();
    expect((await anfrage).postDataJSON()).toMatchObject({
      leistung: "schnitt-damen",
      laenge: "lang",
      tag: "2026-12-28",
      beginn: "15:00",
      dauer: 75,
      name: "Ada Beispiel",
      email: "ada@example.com",
    });
    await expect(page.getByRole("heading", { name: "Ihr Termin steht" })).toBeVisible();
  });

  test("meldet vergebene Termine und Störungen, ohne Eingaben zu verlieren", async ({ page }) => {
    let status = 409;
    await page.route(`**${DIENST}/termine`, (route) => route.fulfill({ status, json: {} }));
    await bisZurBuchung(page);
    await page.getByRole("button", { name: "Termin buchen" }).click();
    await expect(buchung(page).getByRole("alert")).toContainText("wurde gerade vergeben");
    await expect(page.getByRole("heading", { name: "Wann passt es Ihnen?" })).toBeVisible();

    status = 500;
    await buchung(page).locator("[data-zeiten]").getByRole("radio").nth(1).check();
    await weiter(page);
    await expect(buchung(page).getByLabel("Name")).toHaveValue("Ada Beispiel");
    await page.getByRole("button", { name: "Termin buchen" }).click();
    await expect(buchung(page).getByRole("alert")).toContainText("konnte nicht gebucht werden");
    await expect(page.getByRole("heading", { name: "Ihr Termin steht" })).toBeHidden();
  });
});
