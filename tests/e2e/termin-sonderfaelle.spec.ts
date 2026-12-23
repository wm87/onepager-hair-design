import { expect, test, type Page } from "@playwright/test";

import salon from "../../src/data/salon.json" with { type: "json" };

test.skip(!salon.demo, "Geprüft wird die Simulation der Demo.");

/** Montag, 28. Dezember 2026, 8 Uhr in Dresden: Der Salon öffnet in einer Stunde. */
const MORGENS = new Date("2026-12-28T07:00:00Z");
const ABENDS = new Date("2026-12-28T16:30:00Z");

const buchung = (page: Page) => page.locator("[data-termin]");
const ueberschrift = (page: Page) => buchung(page).locator("h3:visible");
const zeiten = (page: Page) => buchung(page).locator("[data-zeiten] input");
const weiter = (page: Page) => page.getByRole("button", { name: "Weiter", exact: true }).click();
const gespeicherte = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem("hair-design-dd:termine") ?? "[]") as { id: string }[],
  );

async function bisZurZeit(page: Page, leistung = "Bart und Konturen", person = "Egal") {
  await page.getByRole("radio", { name: new RegExp(`^${leistung}`) }).check();
  await weiter(page);
  await page.getByRole("radio", { name: new RegExp(`^${person}`) }).check();
  await weiter(page);
  await expect(buchung(page).locator("[data-zeitstatus]")).toContainText(/freie Zeit|nichts mehr/);
}

async function bisZumKontakt(page: Page, leistung?: string, person?: string) {
  await bisZurZeit(page, leistung, person);
  await zeiten(page).first().check();
  const zeit = await buchung(page).locator("[data-zeiten] input:checked").inputValue();
  await weiter(page);
  await buchung(page).getByLabel("Name").fill("Ada Beispiel");
  await buchung(page).getByLabel("E-Mail").fill("ada@example.com");
  return zeit;
}

async function buche(page: Page, leistung?: string, person?: string) {
  const zeit = await bisZumKontakt(page, leistung, person);
  await page.getByRole("button", { name: "Termin buchen" }).click();
  await expect(ueberschrift(page)).toHaveText("Ihr Termin steht");
  return zeit;
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.setFixedTime(MORGENS);
});

test.describe("Zurück-Geste des Browsers", () => {
  test("führt einen Schritt zurück und behält alle Eingaben", async ({ page }) => {
    await page.goto("./#termin");
    const zeit = await bisZumKontakt(page);

    await page.goBack();
    await expect(ueberschrift(page)).toHaveText("Wann passt es Ihnen?");
    await expect(zeiten(page).and(page.locator(":checked"))).toHaveValue(zeit);
    await page.goBack();
    await expect(ueberschrift(page)).toHaveText("Zu wem möchten Sie?");
    await page.goBack();
    await expect(ueberschrift(page)).toHaveText("Was dürfen wir für Sie tun?");
    await expect(page.getByRole("radio", { name: /^Bart und Konturen/ })).toBeChecked();

    await page.goForward();
    await page.goForward();
    await page.goForward();
    await expect(ueberschrift(page)).toHaveText("Wie erreichen wir Sie?");
    await expect(buchung(page).getByLabel("Name")).toHaveValue("Ada Beispiel");
  });

  test("bleibt mit den Schaltflächen der Seite im Takt", async ({ page }) => {
    await page.goto("./impressum/");
    await page.goto("./#termin");
    await bisZurZeit(page);
    await page.getByRole("button", { name: "Zurück", exact: true }).click();
    await expect(ueberschrift(page)).toHaveText("Zu wem möchten Sie?");
    await page.getByRole("button", { name: "Leistung", exact: true }).click();
    await expect(ueberschrift(page)).toHaveText("Was dürfen wir für Sie tun?");
    // Kein Schritt liegt mehr davor: Jetzt verlässt „Zurück“ die Seite wie gewohnt.
    await page.goBack();
    await expect(page).toHaveURL(/impressum/);
  });

  test("führt nach der Buchung nicht in das erledigte Formular", async ({ page }) => {
    await page.goto("./impressum/");
    await page.goto("./#termin");
    await buche(page);
    await expect
      .poll(() => page.evaluate(() => history.state as unknown))
      .toMatchObject({
        terminSchritt: 0,
      });
    await expect(ueberschrift(page)).toHaveText("Ihr Termin steht");
    await page.goBack();
    await expect(page).toHaveURL(/impressum/);
  });

  test("verträgt Sprünge über das Menü zwischendurch", async ({ page, isMobile }) => {
    test.skip(isMobile, "Die Leiste gibt es nur auf breiten Bildschirmen.");
    await page.goto("./#termin");
    await bisZurZeit(page);
    const menue = page.getByRole("navigation", { name: "Hauptnavigation" });
    await menue.getByRole("link", { name: "Team" }).click();
    await menue.getByRole("link", { name: "Termin" }).click();
    await page.getByRole("button", { name: "Zurück", exact: true }).click();
    await expect(ueberschrift(page)).toHaveText("Zu wem möchten Sie?");
    await expect(page).toHaveURL(/#termin$/);
  });
});

test.describe("Verfügbarkeit im letzten Moment", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("./#termin");
  });

  test("bucht nichts, was inzwischen vorbei ist", async ({ page }) => {
    await bisZumKontakt(page);
    await page.clock.setFixedTime(ABENDS);
    await page.getByRole("button", { name: "Termin buchen" }).click();
    await expect(buchung(page).getByRole("alert")).toContainText("nicht mehr frei");
    await expect(ueberschrift(page)).toHaveText("Wann passt es Ihnen?");
    await expect(page.getByRole("radio", { name: /^Montag, 28\. Dezember/ })).toBeDisabled();
    expect(await gespeicherte(page)).toHaveLength(0);

    // Die Kontaktdaten sind noch da, eine neue Zeit genügt.
    await zeiten(page).first().check();
    await weiter(page);
    await expect(buchung(page).getByLabel("Name")).toHaveValue("Ada Beispiel");
    await page.getByRole("button", { name: "Termin buchen" }).click();
    await expect(ueberschrift(page)).toHaveText("Ihr Termin steht");
  });

  test("vergibt dieselbe Zeit nicht in zwei Tabs", async ({ page, context }) => {
    const zweiter = await context.newPage();
    await zweiter.emulateMedia({ reducedMotion: "reduce" });
    await zweiter.clock.setFixedTime(MORGENS);
    await zweiter.goto("./#termin");

    const zeit = await bisZumKontakt(zweiter, "Bart und Konturen", "Lu");
    expect(await buche(page, "Bart und Konturen", "Lu")).toBe(zeit);
    await zweiter.getByRole("button", { name: "Termin buchen" }).click();
    await expect(buchung(zweiter).getByRole("alert")).toContainText("nicht mehr frei");
    await expect(zweiter.locator(`[data-zeiten] input[value="${zeit}"]`)).toHaveCount(0);

    await zeiten(zweiter).first().check();
    await weiter(zweiter);
    await zweiter.getByRole("button", { name: "Termin buchen" }).click();
    await expect(ueberschrift(zweiter)).toHaveText("Ihr Termin steht");
    // Beide Termine sind da, keiner hat den anderen überschrieben – auch im ersten Tab.
    expect(await gespeicherte(page)).toHaveLength(2);
    await expect(buchung(page).locator("[data-eigene] li")).toHaveCount(1);
  });
});

test.describe("Gebuchte Termine", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("./#termin");
  });

  test("werden erst nach einer Rückfrage abgesagt", async ({ page }) => {
    await buche(page);
    const absagen = page.getByRole("button", { name: "Termin absagen" });
    const rueckfrage = page.getByRole("dialog", { name: "Termin absagen?" });

    await absagen.click();
    await expect(rueckfrage).toContainText("Bart und Konturen bei Lu");
    await expect(rueckfrage.getByRole("button", { name: "Termin behalten" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(rueckfrage).toBeHidden();
    await absagen.click();
    await rueckfrage.getByRole("button", { name: "Termin behalten" }).click();
    expect(await gespeicherte(page)).toHaveLength(1);

    await absagen.click();
    await rueckfrage.getByRole("button", { name: "Ja, absagen" }).click();
    await expect(buchung(page).locator("[data-meldung]")).toContainText("Abgesagt: Mo");
    await expect(ueberschrift(page)).toHaveText("Was dürfen wir für Sie tun?");
    expect(await gespeicherte(page)).toHaveLength(0);
  });

  test("bleiben beim Buchen eines weiteren erreichbar", async ({ page }) => {
    await buche(page, "Bart und Konturen", "Lu");
    await page.getByRole("button", { name: "Weiteren Termin buchen" }).click();
    const liste = buchung(page).locator("[data-eigene]");
    await expect(liste).toContainText("Ihre Termine");
    await buche(page, "Trockenhaarschnitt", "Lisa");
    await expect(liste).toContainText("Ihre weiteren Termine");
    await liste.getByRole("button", { name: /Bart und Konturen bei Lu/ }).click();
    await expect(ueberschrift(page)).toBeFocused();
    await expect(buchung(page).locator("[data-b-leistung]")).toHaveText("Bart und Konturen");
    await expect(liste).toContainText("Trockenhaarschnitt bei Lisa");
  });

  test("warnen vor einem zweiten Termin zur selben Zeit", async ({ page }) => {
    // Lu und Sandy arbeiten montags: Gleiche Zeit, andere Person.
    await buche(page, "Waschen, Föhnen, Locken", "Sandy");
    await page.getByRole("button", { name: "Weiteren Termin buchen" }).click();
    await bisZurZeit(page, "Waschen, Föhnen, Locken", "Lu");
    const hinweis = buchung(page).locator("[data-doppelt]");
    let gewarnt = 0;
    for (const zeit of await zeiten(page).all()) {
      await zeit.check();
      if ((await hinweis.textContent())?.includes("Waschen, Föhnen, Locken bei Sandy")) gewarnt++;
    }
    expect(gewarnt).toBeGreaterThan(0);
    expect(gewarnt).toBeLessThan(await zeiten(page).count());
  });

  test("aktualisieren den nächsten freien Termin auf der Startkarte", async ({ page }) => {
    const karte = page.locator("[data-naechster-termin] strong");
    const vorher = await karte.textContent();
    // Gebucht wird immer die früheste Zeit, bis zu ihr niemand aus dem Team mehr frei ist.
    for (let i = 0; i < 4 && (await karte.textContent()) === vorher; i++) {
      if (i > 0) await page.getByRole("button", { name: "Weiteren Termin buchen" }).click();
      await buche(page, "Waschen, Föhnen, Locken");
    }
    await expect(karte).not.toHaveText(vorher ?? "");
  });

  test("nennen bei Terminen im neuen Jahr die Jahreszahl", async ({ page }) => {
    await bisZurZeit(page);
    await page.getByRole("button", { name: "Nächster Monat" }).click();
    await buchung(page).locator("[data-tage] input:enabled").first().check();
    await zeiten(page).first().check();
    await weiter(page);
    await buchung(page).getByLabel("Name").fill("Ada Beispiel");
    await buchung(page).getByLabel("E-Mail").fill("ada@example.com");
    await page.getByRole("button", { name: "Termin buchen" }).click();
    await expect(buchung(page).locator("[data-b-tag]")).toHaveText(/Januar 2027$/);
  });
});

test("funktioniert auch mit gesperrtem Speicher", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new DOMException("gesperrt", "SecurityError");
      },
    });
  });
  await page.goto("./#termin");
  const zeit = await buche(page, "Bart und Konturen", "Lu");
  await page.getByRole("button", { name: "Weiteren Termin buchen" }).click();
  await bisZurZeit(page, "Bart und Konturen", "Lu");
  // Ohne Speicher merkt sich die Seite den Termin wenigstens, solange sie offen ist.
  await expect(page.locator(`[data-zeiten] input[value="${zeit}"]`)).toHaveCount(0);
});

test("nimmt keine leeren Namen und unvollständigen Adressen an", async ({ page }) => {
  await page.goto("./#termin");
  await bisZumKontakt(page);
  const name = buchung(page).getByLabel("Name");
  const email = buchung(page).getByLabel("E-Mail");
  await name.fill("   ");
  await page.getByRole("button", { name: "Termin buchen" }).click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription("Bitte geben Sie Ihren Namen ein.");

  await name.fill("Zoë Müller-Lüdenscheidt");
  for (const falsch of ["ada", "ada@b", "ada@example.", "ada @example.com"]) {
    await email.fill(falsch);
    await page.getByRole("button", { name: "Termin buchen" }).click();
    await expect(email, falsch).toHaveAccessibleDescription(/gültige E-Mail-Adresse/);
  }
  await email.fill("ada.beispiel+salon@mail.example.co.uk");
  await page.getByRole("button", { name: "Termin buchen" }).click();
  await expect(ueberschrift(page)).toHaveText("Ihr Termin steht");
});

test.describe("Feiertage", () => {
  test("stehen mit Namen im Kalender und erklären, warum zu ist", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-23T17:30:00Z"));
    await page.goto("./#termin");
    await bisZurZeit(page, "Waschen, Schneiden, Stylen");
    const tag = (name: RegExp) => page.getByRole("radio", { name });
    await expect(tag(/^Donnerstag, 24\. Dezember, geschlossen, Heiligabend$/)).toBeDisabled();
    await expect(tag(/^Freitag, 25\. Dezember, geschlossen, 1\. Weihnachtstag$/)).toBeDisabled();
    await expect(tag(/^Sonntag, 27\. Dezember, geschlossen$/)).toBeDisabled();
    await expect(tag(/^Dienstag, 1\. Dezember, vergangen$/)).toBeDisabled();
    const liste = buchung(page).locator("[data-schliesstage]");
    await expect(liste.getByRole("listitem")).toHaveText([
      /^24\.\sDez\.?: Heiligabend$/,
      /^25\.\sDez\.?: 1\. Weihnachtstag$/,
      /^26\.\sDez\.?: 2\. Weihnachtstag$/,
      /^31\.\sDez\.?: Silvester$/,
    ]);

    await page.getByRole("button", { name: "Nächster Monat" }).click();
    await expect(liste.getByRole("listitem")).toHaveText([/^1\.\sJan\.?: Neujahr$/]);
    await page.getByRole("button", { name: "Nächster Monat" }).click();
    await expect(liste).toBeHidden();
    await expect(tag(/^Montag, 22\. Februar, noch nicht buchbar$/)).toBeDisabled();
  });

  test("stehen auf der Startkarte, im Kontakt und in der Fußzeile", async ({ page }) => {
    const karte = page.getByRole("complementary", { name: "Termin und Öffnungszeiten" });
    const status = karte.locator("[data-oeffnungsstatus]");
    const faelle = [
      ["2026-12-23T09:00:00Z", /Jetzt geöffnet\s*bis 18\sUhr, morgen geschlossen/],
      ["2026-12-23T17:30:00Z", /Feiertags geschlossen\s*Öffnet Mo\.?, 28\.\sDez\.? um 9\sUhr/],
      ["2026-12-25T10:00:00Z", /Feiertags geschlossen/],
      ["2026-12-28T17:30:00Z", /Zurzeit geschlossen\s*Öffnet morgen um 9\sUhr/],
      ["2027-05-05T20:00:00Z", /Feiertags geschlossen\s*Öffnet Fr\.?, 7\.\sMai um 9\sUhr/],
    ] as const;
    for (const [zeitpunkt, text] of faelle) {
      await page.clock.setFixedTime(new Date(zeitpunkt));
      await page.goto("./");
      await expect(status, zeitpunkt).toContainText(text);
    }
    for (const bereich of [karte, page.locator("#kontakt"), page.getByRole("contentinfo")]) {
      await expect(bereich).toContainText(/So & Feiertage\s*geschlossen/);
    }
  });
});

test("Füllstand unterscheidet auch bei langen Behandlungen", async ({ page }) => {
  await page.goto("./#termin");
  await bisZurZeit(page, "Balayage");
  const stufen = new Set<string | null>();
  for (let monat = 0; monat < 2; monat++) {
    await page.getByRole("button", { name: "Nächster Monat" }).click();
    for (const tag of await buchung(page).locator("[data-tage] .tag").all()) {
      stufen.add(await tag.getAttribute("data-frei"));
    }
  }
  expect([...stufen].sort()).toEqual(expect.arrayContaining(["mittel", "nichts", "wenig"]));
});

test("Auswahl bleibt im Kontrastmodus erkennbar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
  await page.goto("./#termin");
  await page.getByRole("radio", { name: /^Bart und Konturen/ }).check();
  const rahmen = (name: RegExp) =>
    page
      .locator(".karte", { has: page.getByRole("radio", { name }) })
      .evaluate((karte) => getComputedStyle(karte).borderTopWidth);
  expect(await rahmen(/^Bart und Konturen/)).toBe("3px");
  expect(await rahmen(/^Trockenhaarschnitt/)).toBe("1px");
});

test.describe("Störungen des Buchungsdienstes", () => {
  const DIENST = "/buchungsdienst";
  const belegt = (beginn: string, ende: string) => ({
    json: {
      belegt: ["sandy", "lisa", "lu"].map((mitglied) => ({
        mitglied,
        tag: "2026-12-28",
        beginn,
        ende,
      })),
    },
  });

  test.beforeEach(async ({ page }) => {
    await page.route("**/onepager-hair-design/", async (route) => {
      const antwort = await route.fetch();
      const html = (await antwort.text()).replace('"endpoint":null', `"endpoint":"${DIENST}"`);
      await route.fulfill({ response: antwort, body: html });
    });
  });

  /** Bis zur Zeitwahl, ohne auf freie Zeiten zu warten. */
  const zurZeitwahl = async (page: Page) => {
    await page.goto("./#termin");
    await page.getByRole("radio", { name: /^Bart und Konturen/ }).check();
    await weiter(page);
    await weiter(page);
  };

  test("lassen sich mit einem Klick erneut versuchen", async ({ page }) => {
    let gesund = false;
    await page.route(`**${DIENST}/belegungen?*`, (route) =>
      gesund ? route.fulfill(belegt("09:00", "12:00")) : route.fulfill({ status: 503 }),
    );
    await zurZeitwahl(page);
    const alarm = buchung(page).getByRole("alert");
    await expect(alarm).toContainText("konnten nicht geladen werden");
    await expect(buchung(page).locator("[data-zeitwahl]")).toBeHidden();

    gesund = true;
    await page.getByRole("button", { name: "Erneut versuchen" }).click();
    await expect(alarm).toBeHidden();
    await expect(zeiten(page).first()).toHaveValue("720|lu");
    await expect(page.getByRole("button", { name: "Weiter", exact: true })).toBeEnabled();
  });

  for (const [was, antwort] of [
    ["unlesbaren Uhrzeiten", belegt("9 Uhr", "12:00")],
    ["fehlenden Angaben", { json: {} }],
    ["einer Fehlerseite statt Daten", { contentType: "text/html", body: "<h1>Fehler</h1>" }],
  ] as const) {
    test(`zeigen bei ${was} nie falsche freie Zeiten`, async ({ page }) => {
      await page.route(`**${DIENST}/belegungen?*`, (route) => route.fulfill(antwort));
      await zurZeitwahl(page);
      await expect(buchung(page).getByRole("alert")).toContainText("konnten nicht geladen werden");
      await expect(zeiten(page)).toHaveCount(0);
    });
  }

  test("verspätete Antworten stören keinen anderen Schritt", async ({ page }) => {
    const { promise: freigabe, resolve: antworte } = Promise.withResolvers<undefined>();
    await page.route(`**${DIENST}/belegungen?*`, async (route) => {
      await freigabe;
      await route.fulfill({ status: 503 });
    });
    await zurZeitwahl(page);
    await page.getByRole("button", { name: "Zurück", exact: true }).click();
    await expect(ueberschrift(page)).toHaveText("Zu wem möchten Sie?");
    const fertig = page.waitForResponse(`**${DIENST}/belegungen?*`);
    antworte(undefined);
    await fertig;
    await expect(buchung(page).getByRole("alert")).toBeHidden();
    await expect(page.getByRole("button", { name: "Weiter", exact: true })).toBeEnabled();
  });

  test("eine ausgebliebene Antwort führt nie zu zwei Buchungen", async ({ page }) => {
    const nummern: string[] = [];
    await page.route(`**${DIENST}/belegungen?*`, (route) =>
      route.fulfill(belegt("09:00", "12:00")),
    );
    await page.route(`**${DIENST}/termine`, async (route) => {
      nummern.push((route.request().postDataJSON() as { id: string }).id);
      if (nummern.length < 3) await route.abort("connectionreset");
      else await route.fulfill({ status: 201, json: {} });
    });
    await page.goto("./#termin");
    await bisZumKontakt(page);
    const buchen = page.getByRole("button", { name: "Termin buchen" });
    await buchen.click();
    await expect(buchung(page).getByRole("alert")).toContainText("wissen nicht, ob der Termin");
    await expect(buchen).toBeFocused();
    await buchen.click();
    await expect.poll(() => nummern.length).toBe(2);
    expect(nummern[1]).toBe(nummern[0]);

    // Geänderte Angaben sind eine neue Buchung und bekommen eine neue Nummer.
    await buchung(page).getByLabel("Telefon").fill("0351 987654");
    await buchen.click();
    await expect(ueberschrift(page)).toHaveText("Ihr Termin steht");
    expect(nummern[2]).not.toBe(nummern[0]);
    expect(await gespeicherte(page)).toEqual([expect.objectContaining({ id: nummern[2] })]);
  });

  test("ein Doppelklick bucht nur einmal", async ({ page }) => {
    let anfragen = 0;
    await page.route(`**${DIENST}/belegungen?*`, (route) =>
      route.fulfill(belegt("09:00", "12:00")),
    );
    await page.route(`**${DIENST}/termine`, async (route) => {
      anfragen++;
      await new Promise((weiter) => setTimeout(weiter, 300));
      await route.fulfill({ status: 201, json: {} });
    });
    await page.goto("./#termin");
    await bisZumKontakt(page);
    await page.getByRole("button", { name: "Termin buchen" }).dblclick();
    await expect(buchung(page).getByText("Wird gebucht …")).toBeVisible();
    await expect(ueberschrift(page)).toHaveText("Ihr Termin steht");
    expect(anfragen).toBe(1);
  });
});
