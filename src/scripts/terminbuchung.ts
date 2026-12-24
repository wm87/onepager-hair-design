import { formatDauer, formatTag, inOrtszeit, plusMonate, plusTage, type Tag } from "@/lib/kalender";
import { freieZeiten, type Belegung, type FreieZeit, type Terminanfrage } from "@/lib/termine";
import { initFeldpruefung } from "@/scripts/feldpruefung";
import { beachteHaarlaenge, gemerkteHaarlaenge, meldeHaarlaenge } from "@/scripts/haarlaenge";
import { aktuellerLook, beachteLook, zeichneLocke } from "@/scripts/locke";
import { leseTermindaten } from "@/scripts/termindaten";
import { erstelleFinder, setzeText } from "@/scripts/terminelemente";
import { zeichneMonat, zeichneZeiten } from "@/scripts/terminkalender";
import {
  BuchungAbgelehnt,
  erstelleTerminquelle,
  TerminVergeben,
  type Buchung,
} from "@/scripts/terminquelle";
import { alsBelegung, TERMINE_GEAENDERT } from "@/scripts/terminspeicher";
import { ladeEntwurf, speichereEntwurf } from "@/scripts/terminentwurf";
import { erstelleTerminuebersicht, formatTermin } from "@/scripts/terminuebersicht";
import { erstelleTerminverlauf } from "@/scripts/terminverlauf";

const EGAL = "egal";
const SCHRITT = { leistung: 0, person: 1, zeit: 2, kontakt: 3 } as const;
const ZEIT_VERGEBEN = "Diese Zeit ist nicht mehr frei. Bitte wählen Sie eine andere.";

/** Online-Terminvergabe in vier Schritten: Leistung, Person, Zeit und Kontaktdaten. */
export function initTerminbuchung(): void {
  const wurzel = document.querySelector<HTMLElement>("[data-termin]");
  const daten = leseTermindaten();
  if (!wurzel || !daten) return;

  const { finde, findeAls } = erstelleFinder(wurzel);
  const form = findeAls(HTMLFormElement, "formular");
  const weiter = findeAls(HTMLButtonElement, "weiter");
  const zurueck = findeAls(HTMLButtonElement, "zurueck");
  const fehler = finde("fehler");
  const zeitwahl = finde("zeitwahl");
  const zeiten = finde("zeiten");
  const zeitstatus = finde("zeitstatus");
  const schritte = [...wurzel.querySelectorAll<HTMLElement>("[data-schritt]")];
  const fortschritt = [...wurzel.querySelectorAll<HTMLButtonElement>("[data-gehe-zu]")];

  const quelle = erstelleTerminquelle(daten);
  const leistungen = daten.gruppen.flatMap((gruppe) => gruppe.leistungen);
  const jetzt = () => inOrtszeit(new Date());
  const letzterTag = () => plusTage(jetzt().tag, daten.regeln.maxTageImVoraus);

  let schritt = 0;
  /** Gewünschte Person. Sie gilt weiter, auch wenn eine Leistung zwischendurch nicht zu ihr passt. */
  let wunschperson = EGAL;
  let monat = jetzt().tag.slice(0, 7);
  /** Belegungen des Salons mit dem Tag, an dem sie geladen wurden; `null`, solange sie fehlen. */
  let kalenderstand: { geladenAm: Tag; belegungen: Belegung[] } | null = null;
  let ladevorgang = 0;
  let letzterVersuch: { inhalt: string; id: string } | undefined;

  /** Selbst angetippter Tag. Ein nur vorgeschlagener weicht einem früheren, sobald es einen gibt. */
  let eigenerTag: Tag = "";

  const uebersicht = erstelleTerminuebersicht(wurzel, daten, jetzt, {
    zeige: (fokus) => {
      uebersicht.schliesse();
      void zeigeSchritt(schritt, { fokus });
    },
    istAngefangen: () => Boolean(wert("leistung")),
  });

  /* ---------- Auswahl lesen ---------- */

  const wert = (name: string): string => {
    const eintrag = new FormData(form).get(name);
    return typeof eintrag === "string" ? eintrag.trim() : "";
  };
  const radio = (name: string, auswahl: string) =>
    form.querySelector<HTMLInputElement>(`input[name="${name}"][value="${CSS.escape(auswahl)}"]`);
  /** Wählt eine Option aus; `false`, wenn es sie nicht (mehr) gibt. */
  const waehle = (name: string, auswahl: string | undefined): boolean => {
    const feld = auswahl ? radio(name, auswahl) : null;
    if (feld) feld.checked = true;
    return Boolean(feld);
  };
  const waehleFarbe = (farbe: string) => {
    const feld = form.elements.namedItem("farbe");
    if (farbe && feld instanceof HTMLSelectElement) feld.value = farbe;
  };
  const nameVon = (id: string) => daten.mitglieder.find((person) => person.id === id)?.name ?? "";

  const gewaehlteLeistung = () => {
    const leistung = leistungen.find(({ id }) => id === wert("leistung"));
    if (!leistung) return null;
    const { dauer, preis } = leistung;
    const laenge = typeof dauer === "number" ? null : wert("laenge");
    return {
      ...leistung,
      laenge,
      dauer: typeof dauer === "number" ? dauer : (dauer[laenge ?? ""] ?? 0),
      preis: typeof preis === "string" ? preis : (preis[laenge ?? ""] ?? ""),
      farbe: leistung.farbwahl ? wert("farbe") || null : null,
    };
  };

  const gewaehlteZeit = (): FreieZeit | null => {
    const [beginn, mitglied] = wert("zeit").split("|");
    return beginn && mitglied ? { beginn: Number(beginn), mitglied } : null;
  };

  const anfrageFuer = (tag: Tag, person = wert("mitglied")): Terminanfrage | null => {
    const leistung = gewaehlteLeistung();
    if (!leistung) return null;
    return {
      tag,
      dauer: leistung.dauer,
      mitglieder: daten.mitglieder.filter(
        ({ id, leistungen: angebot }) =>
          angebot.includes(leistung.id) && (person === EGAL || person === id),
      ),
      belegungen: [...(kalenderstand?.belegungen ?? []), ...uebersicht.termine().map(alsBelegung)],
      regeln: daten.regeln,
      jetzt: jetzt(),
    };
  };
  const freiAm = (tag: Tag, person?: string): FreieZeit[] => {
    const anfrage = anfrageFuer(tag, person);
    return anfrage ? freieZeiten(anfrage) : [];
  };

  /** Seit der Auswahl kann Zeit vergangen oder in einem anderen Tab gebucht worden sein. */
  const istNochFrei = (tag: Tag, zeit: FreieZeit) =>
    freiAm(tag, zeit.mitglied).some(({ beginn }) => beginn === zeit.beginn);

  /* ---------- Anzeige ---------- */

  /** Die Meldung steht oben im Formular; wer weiter unten ist, wird zu ihr geholt. */
  const zeigeFehler = (text: string, { hole = true } = {}) => {
    fehler.textContent = text;
    fehler.hidden = !text;
    if (text && hole) fehler.scrollIntoView({ block: "nearest" });
  };
  const zeigeZusammenfassung = () => {
    merkeEntwurf();
    const leistung = gewaehlteLeistung();
    const zeit = gewaehlteZeit();
    const tag = wert("tag");
    const person = zeit?.mitglied ?? wert("mitglied");
    const zeilen: Record<string, string> = {
      leistung: leistung?.titel ?? "",
      farbe: leistung?.farbe ?? "",
      person: person === EGAL ? "Wer zuerst frei ist" : nameVon(person),
      zeit: tag && zeit ? formatTermin({ tag, beginn: zeit.beginn }) : "",
      dauer: leistung ? formatDauer(leistung.dauer) : "",
      preis: leistung?.preis ?? "",
    };
    for (const zeile of wurzel.querySelectorAll<HTMLElement>("[data-zusammenfassung]")) {
      const text = zeilen[zeile.dataset["zusammenfassung"] ?? ""] ?? "";
      zeile.classList.toggle("offen", !text);
      setzeText(zeile, "dd", text || "noch offen");
      if (zeile.dataset["zusammenfassung"] === "farbe") zeile.hidden = !leistung?.farbwahl;
    }
    const kurz = finde("kurz");
    kurz.hidden = !zeilen["zeit"];
    setzeText(kurz, "strong", `${zeilen["zeit"] ?? ""} bei ${zeilen["person"] ?? ""}`);
    setzeText(kurz, "span", `${zeilen["leistung"] ?? ""}, ${zeilen["preis"] ?? ""}`);

    // Kein Verbot, denn man kann auch für andere buchen – aber ein Hinweis vor dem Versehen.
    const doppelt =
      schritt >= SCHRITT.zeit &&
      leistung &&
      zeit &&
      uebersicht
        .termine()
        .find(
          (termin) =>
            termin.tag === tag &&
            termin.beginn < zeit.beginn + leistung.dauer &&
            zeit.beginn < termin.beginn + termin.dauer,
        );
    finde("doppelt").textContent = doppelt
      ? `Zur selben Zeit haben Sie schon einen Termin: ${doppelt.titel} bei ${nameVon(doppelt.mitglied)}.`
      : "";
  };

  const zeigeZeiten = () => {
    const tag = wert("tag");
    const frei = tag ? freiAm(tag) : [];
    // Beim Zurückblättern bleibt die Uhrzeit gewählt, solange sie noch frei ist.
    const bisher = zeiten.dataset["fuer"] === tag ? wert("zeit") : "";
    zeiten.dataset["fuer"] = tag;
    zeichneZeiten(wurzel, zeiten, frei);
    const gewaehlt = bisher && radio("zeit", bisher);
    if (gewaehlt) gewaehlt.checked = true;
    zeitstatus.textContent = tag
      ? `${formatTag(tag)}: ${frei.length} freie ${frei.length === 1 ? "Zeit" : "Zeiten"}`
      : "";
    zeigeZusammenfassung();
  };

  const zeigeMonat = () => {
    zeichneMonat(wurzel, {
      monat,
      heute: jetzt().tag,
      letzterTag: letzterTag(),
      gewaehlt: wert("tag"),
      regeln: daten.regeln,
      frei: (tag) => freiAm(tag),
      anfrage: (tag) => anfrageFuer(tag),
    });
  };

  const ersterFreierTag = (): Tag => {
    for (let tag = jetzt().tag; tag <= letzterTag(); tag = plusTage(tag, 1)) {
      if (freiAm(tag).length > 0) return tag;
    }
    return "";
  };

  const beschrifteWeiter = () => {
    const text =
      schritt === SCHRITT.kontakt
        ? "Termin buchen"
        : schritt === SCHRITT.zeit && !kalenderstand
          ? "Erneut versuchen"
          : "Weiter";
    setzeText(weiter, "span", text);
  };

  /** Lädt bei Bedarf die Belegungen und schlägt den ersten Tag mit freien Zeiten vor. */
  const zeigeKalender = async (neuLaden = false) => {
    const nummer = ++ladevorgang;
    if (neuLaden || kalenderstand?.geladenAm !== jetzt().tag) {
      kalenderstand = null;
      zeitwahl.hidden = false;
      zeitwahl.setAttribute("aria-busy", "true");
      weiter.disabled = true;
      const geladenAm = jetzt().tag;
      const belegungen = await quelle.ladeBelegungen(geladenAm, letzterTag()).catch(() => null);
      // Inzwischen wurde neu geladen oder der Schritt verlassen: Dieses Ergebnis zählt nicht mehr.
      if (nummer !== ladevorgang) return;
      weiter.disabled = false;
      zeitwahl.removeAttribute("aria-busy");
      if (belegungen) kalenderstand = { geladenAm, belegungen };
      zeitwahl.hidden = !belegungen;
      beschrifteWeiter();
      if (!belegungen) {
        zeigeFehler(
          `Die freien Zeiten konnten nicht geladen werden. Bitte versuchen Sie es erneut oder rufen Sie uns an: ${daten.salon.telefon}`,
        );
        return;
      }
    }

    const bisher = wert("tag") || eigenerTag;
    const bleibt = bisher === eigenerTag || gewaehlteZeit();
    const tag = bisher && bleibt && freiAm(bisher).length > 0 ? bisher : ersterFreierTag();
    if (tag) monat = tag.slice(0, 7);
    zeigeMonat();
    const feld = tag ? radio("tag", tag) : null;
    if (feld) feld.checked = true;
    zeigeZeiten();
    if (!tag) {
      zeitstatus.textContent =
        "In den nächsten Wochen ist nichts mehr frei. Wählen Sie eine andere Person oder rufen Sie uns an.";
    }
  };

  const zeigeSchritt = (ziel: number, { fokus = true, neuLaden = false } = {}): Promise<void> => {
    form.dataset["richtung"] = ziel < schritt ? "zurueck" : "weiter";
    schritt = ziel;
    zeigeFehler("");
    schritte.forEach((element, index) => {
      element.hidden = index !== ziel;
    });
    fortschritt.forEach((taste, index) => {
      taste.disabled = index > ziel;
      if (index === ziel) taste.setAttribute("aria-current", "step");
      else taste.removeAttribute("aria-current");
    });
    zurueck.hidden = ziel === 0;
    weiter.disabled = false;
    // Ein noch laufender Ladevorgang gehört zu einem verlassenen Schritt.
    ladevorgang++;
    const fertig = ziel === SCHRITT.zeit ? zeigeKalender(neuLaden) : Promise.resolve();
    beschrifteWeiter();
    if (ziel === SCHRITT.zeit && !kalenderstand) setzeText(weiter, "span", "Weiter");
    zeigeZusammenfassung();
    if (fokus) {
      schritte[ziel]?.querySelector("h3")?.focus({ preventScroll: true });
      if (wurzel.getBoundingClientRect().top < 0) wurzel.scrollIntoView();
    }
    return fertig;
  };

  /** Öffnet den Kalender an einem bestimmten Tag; `true`, wenn auch die Uhrzeit noch frei ist. */
  const waehleZeit = async (tag: Tag, zeit: FreieZeit | null): Promise<boolean> => {
    await zeigeSchritt(SCHRITT.zeit, { fokus: false });
    if (schritt !== SCHRITT.zeit || !kalenderstand || freiAm(tag).length === 0) return false;
    monat = tag.slice(0, 7);
    zeigeMonat();
    waehle("tag", tag);
    zeigeZeiten();
    const steht = zeit !== null && waehle("zeit", `${zeit.beginn}|${zeit.mitglied}`);
    zeigeZusammenfassung();
    return steht;
  };

  /** Zeigt im ersten Schritt, zu wem es geht und was diese Person nicht anbietet. */
  const zeigeWunschperson = (passt: boolean) => {
    const person = daten.mitglieder.find(({ id }) => id === wunschperson);
    finde("wunsch").hidden = !person;
    finde("wunschtext").textContent = !person
      ? ""
      : passt
        ? `Ihr Termin bei ${person.name}`
        : `${person.name} bietet das nicht an. Wer zuerst frei ist, übernimmt.`;
    for (const feld of form.querySelectorAll<HTMLInputElement>("input[name='leistung']")) {
      const hinweis = feld.closest("label")?.querySelector<HTMLElement>("[data-ohne-person]");
      if (!hinweis) continue;
      hinweis.hidden = !person || person.leistungen.includes(feld.value);
      hinweis.textContent = person ? `nicht bei ${person.name}` : "";
    }
  };

  /** Passt Haarlänge, Farbwahl und Team an die gewählte Leistung an. */
  const uebernehmeLeistung = () => {
    const leistung = leistungen.find(({ id }) => id === wert("leistung"));
    finde("laengenwahl").hidden = typeof leistung?.dauer !== "object";
    finde("farbwahl").hidden = !leistung?.farbwahl;
    let passt = true;
    for (const { id, leistungen: angebot } of daten.mitglieder) {
      const feld = radio("mitglied", id);
      const bietetAn = !leistung || angebot.includes(leistung.id);
      if (feld) feld.disabled = !bietetAn;
      if (id === wunschperson) passt = bietetAn;
    }
    const auswahl = radio("mitglied", passt ? wunschperson : EGAL);
    if (auswahl) auswahl.checked = true;
    zeigeWunschperson(passt);
  };

  const verlauf = erstelleTerminverlauf({
    schritt: () => schritt,
    zeige: (ziel) => {
      if (form.hidden) uebersicht.schliesse();
      else if (ziel === schritt) return;
      void zeigeSchritt(ziel);
    },
    erreichbar: () => {
      if (form.inert) return null;
      if (!wert("leistung")) return form.hidden ? null : SCHRITT.leistung;
      return gewaehlteZeit() ? SCHRITT.kontakt : SCHRITT.zeit;
    },
    hole: () => {
      const { top } = wurzel.getBoundingClientRect();
      if (top < 0 || top > window.innerHeight / 2) wurzel.scrollIntoView();
    },
  });

  /* ---------- Wünsche aus dem Atelier ---------- */

  const notiz = form.elements.namedItem("notiz") as HTMLTextAreaElement;
  /** Zuletzt übernommener Wunsch; nur ihn darf ein neuer ersetzen, nie etwas selbst Geschriebenes. */
  let uebernommen = "";
  const uebernehmeWunsch = (wunsch: string) => {
    let text = notiz.value;
    if (!uebernommen || !text.includes(uebernommen)) {
      text = [wunsch, text.trim()].filter(Boolean).join("\n");
    } else if (wunsch) {
      text = text.replace(uebernommen, () => wunsch);
    } else {
      // Ohne den Satz davor bliebe sonst sein Satzzeichen übrig.
      text = text.replace(uebernommen, "").replace(/^[\s.,;:–-]+/, "");
    }
    // Reicht der Platz nicht für beides, geht vor, was jemand selbst geschrieben hat.
    if (text.length > notiz.maxLength) return;
    notiz.value = text;
    uebernommen = wunsch;
  };

  /* ---------- Angefangene Buchung ---------- */

  const merkeEntwurf = () => {
    const leistung = wert("leistung");
    speichereEntwurf(
      leistung
        ? {
            schritt,
            leistung,
            laenge: wert("laenge"),
            farbe: wert("farbe"),
            mitglied: wunschperson,
            tag: wert("tag"),
            eigenerTag,
            zeit: wert("zeit"),
            wunsch: notiz.value.includes(uebernommen) ? uebernommen : "",
          }
        : null,
    );
  };

  /** Setzt eine Buchung nach dem Neuladen dort fort, wo sie stand. */
  const stelleWiederHer = async (): Promise<boolean> => {
    const entwurf = ladeEntwurf();
    if (!entwurf || !waehle("leistung", entwurf.leistung)) return false;
    waehle("laenge", entwurf.laenge);
    waehleFarbe(entwurf.farbe);
    wunschperson = entwurf.mitglied;
    eigenerTag = entwurf.eigenerTag;
    uebernehmeWunsch(entwurf.wunsch);
    uebernehmeLeistung();
    const [beginn, mitglied] = entwurf.zeit.split("|");
    if (entwurf.schritt >= SCHRITT.zeit && entwurf.tag) {
      const zeit = beginn && mitglied ? { beginn: Number(beginn), mitglied } : null;
      const steht = await waehleZeit(entwurf.tag, zeit);
      if (steht && entwurf.schritt === SCHRITT.kontakt) {
        await zeigeSchritt(SCHRITT.kontakt, { fokus: false });
      } else if (zeit && !steht && kalenderstand) {
        zeigeFehler(ZEIT_VERGEBEN, { hole: false });
      }
    } else {
      await zeigeSchritt(entwurf.schritt, { fokus: false });
    }
    return true;
  };

  /* ---------- Buchen ---------- */

  /** Zurück zur Zeitwahl mit frischem Kalender, wenn die gewählte Zeit nicht mehr zu haben ist. */
  const waehleNeueZeit = async (meldung: string) => {
    await zeigeSchritt(SCHRITT.zeit, { neuLaden: true });
    if (!kalenderstand) return;
    zeigeFehler(meldung);
    // Auch das Atelier soll die Zeit nicht länger anbieten.
    document.dispatchEvent(new Event(TERMINE_GEAENDERT));
  };

  const buche = async () => {
    const leistung = gewaehlteLeistung();
    const zeit = gewaehlteZeit();
    const tag = wert("tag");
    if (!leistung || !zeit) return;

    uebersicht.gleicheAb();
    if (!istNochFrei(tag, zeit)) {
      await waehleNeueZeit(
        `Diese Zeit ist bei ${nameVon(zeit.mitglied)} nicht mehr frei. Bitte wählen Sie eine andere.`,
      );
      return;
    }

    const angaben: Omit<Buchung, "id"> = {
      leistung: leistung.id,
      laenge: leistung.laenge,
      farbe: leistung.farbe,
      mitglied: zeit.mitglied,
      tag,
      beginn: zeit.beginn,
      dauer: leistung.dauer,
      name: wert("name"),
      email: wert("email"),
      telefon: wert("telefon"),
      notiz: wert("notiz"),
    };
    // Dieselben Angaben behalten bei einem neuen Versuch ihre Nummer: So wird nie doppelt gebucht.
    const inhalt = JSON.stringify(angaben);
    if (letzterVersuch?.inhalt !== inhalt) letzterVersuch = { inhalt, id: crypto.randomUUID() };
    const buchung: Buchung = { id: letzterVersuch.id, ...angaben };

    // Während der Übertragung bleibt alles stehen, wie es abgeschickt wurde.
    form.inert = true;
    setzeText(weiter, "span", "Wird gebucht …");
    try {
      await quelle.buche(buchung);
    } catch (ursache) {
      form.inert = false;
      beschrifteWeiter();
      weiter.focus({ preventScroll: true });
      if (ursache instanceof TerminVergeben) {
        await waehleNeueZeit(
          "Dieser Termin wurde gerade vergeben. Bitte wählen Sie eine andere Zeit.",
        );
      } else {
        const lage =
          ursache instanceof BuchungAbgelehnt
            ? "Der Termin konnte nicht gebucht werden. Bitte versuchen Sie es erneut"
            : "Wir haben keine Antwort erhalten und wissen nicht, ob der Termin gebucht ist. Bitte versuchen Sie es noch einmal, gebucht wird er dabei höchstens einmal,";
        zeigeFehler(`${lage} oder rufen Sie uns an: ${daten.salon.telefon}`);
      }
      return;
    }

    const { id, mitglied, beginn, dauer } = buchung;
    const { titel, preis, farbe } = leistung;
    const look = aktuellerLook() ?? undefined;
    const termin = { id, titel, preis, farbe, mitglied, tag, beginn, dauer, look };
    uebersicht.fuegeHinzu(termin);
    form.inert = false;
    const haarlaenge = wert("laenge");
    form.reset();
    // Das Haar ist beim nächsten Termin noch genauso lang.
    waehle("laenge", haarlaenge);
    uebernommen = "";
    wunschperson = EGAL;
    eigenerTag = "";
    zeiten.replaceChildren();
    uebernehmeLeistung();
    speichereEntwurf(null);
    uebersicht.zeige(termin, true);
    verlauf.abschliessen();
    schritt = SCHRITT.leistung;
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (form.inert) return;

    if (schritt === SCHRITT.leistung && !wert("leistung")) {
      zeigeFehler("Bitte wählen Sie eine Leistung.");
      schritte[schritt]?.querySelector<HTMLInputElement>("input")?.focus();
    } else if (schritt === SCHRITT.zeit && !kalenderstand) {
      void zeigeSchritt(SCHRITT.zeit, { neuLaden: true });
    } else if (schritt === SCHRITT.zeit && !gewaehlteZeit()) {
      zeigeFehler("Bitte wählen Sie einen Tag und eine Uhrzeit.");
      const naechstes = zeiten.querySelector("input") ?? form.querySelector("[data-tage] :enabled");
      if (naechstes instanceof HTMLElement) naechstes.focus();
    } else if (schritt < SCHRITT.kontakt) {
      verlauf.weiter(schritt + 1);
    } else if (form.checkValidity()) {
      void buche();
    }
  });

  // Beim Tippen, nicht erst bei `change`: Das käme bei Textfeldern mit dem Klick auf die
  // Schaltfläche, die dann unter dem Zeiger wegrutscht.
  form.addEventListener("input", ({ target }) => {
    zeigeFehler("");
    if (target === notiz) merkeEntwurf();
  });

  form.addEventListener("change", ({ target }) => {
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;
    // Textfelder melden sich erst mit dem nächsten Klick. Änderte sich dann etwas an der Seite,
    // rutschte die Schaltfläche unter dem Zeiger weg, und der Klick ginge verloren.
    if (target.closest(".felder")) return;
    if (target.name === "mitglied") wunschperson = target.value;
    if (target.name === "laenge") meldeHaarlaenge(target.value, target);
    if (target.name === "leistung" || target.name === "mitglied") uebernehmeLeistung();
    if (target.name === "tag") {
      eigenerTag = target.value;
      zeigeZeiten();
    } else if (["leistung", "laenge", "mitglied"].includes(target.name)) {
      // Eine andere Dauer oder Person macht die gewählte Uhrzeit ungültig.
      zeiten.replaceChildren();
    }
    zeigeZusammenfassung();
  });

  zurueck.addEventListener("click", () => {
    verlauf.zurueck(schritt - 1);
  });
  finde("wunsch-entfernen").addEventListener("click", () => {
    wunschperson = EGAL;
    uebernehmeLeistung();
    zeiten.replaceChildren();
    zeigeZusammenfassung();
    // Die Schaltfläche verschwindet mit dem Hinweis, der Fokus braucht einen neuen Platz.
    schritte[schritt]?.querySelector("h3")?.focus({ preventScroll: true });
  });
  fortschritt.forEach((taste, index) => {
    taste.addEventListener("click", () => {
      if (index !== schritt) verlauf.zurueck(index);
    });
  });
  for (const taste of wurzel.querySelectorAll<HTMLButtonElement>("[data-monat-schritt]")) {
    taste.addEventListener("click", () => {
      if (taste.getAttribute("aria-disabled") === "true") return;
      monat = plusMonate(monat, Number(taste.dataset["monatSchritt"]));
      const tag = wert("tag");
      zeigeMonat();
      // Der gewählte Tag liegt jetzt außerhalb der Ansicht, seine Uhrzeiten gelten nicht mehr.
      if (tag && !tag.startsWith(monat)) zeigeZeiten();
    });
  }

  /* ---------- Aktuell bleiben ---------- */

  const aktualisiere = () => {
    uebersicht.gleicheAb();
    if (form.hidden || form.inert) return;
    if (schritt !== SCHRITT.zeit) {
      zeigeZusammenfassung();
      return;
    }
    if (kalenderstand?.geladenAm !== jetzt().tag) {
      void zeigeKalender();
      return;
    }
    // Neu gezeichnet wird der sichtbare Monat; Auswahl und Fokus bleiben, wo sie sind.
    const { activeElement } = document;
    zeigeMonat();
    zeigeZeiten();
    if (activeElement instanceof HTMLInputElement && !activeElement.isConnected) {
      radio(activeElement.name, activeElement.value)?.focus({ preventScroll: true });
    }
  };
  window.addEventListener("storage", aktualisiere);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") aktualisiere();
  });

  /* ---------- Einstieg aus anderen Bereichen ---------- */

  beachteHaarlaenge(wurzel, (laenge) => {
    // Mitten in der Buchung ändert sich die Dauer nicht mehr unbemerkt.
    if (schritt !== SCHRITT.leistung || form.inert) return;
    waehle("laenge", laenge);
    zeigeZusammenfassung();
  });

  document.addEventListener("click", (event) => {
    const { target } = event;
    const link = target instanceof Element ? target.closest<HTMLElement>("[data-buche]") : null;
    if (!link || form.inert || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const { leistung = "", mitglied = "", farbe = "", laenge, wunsch = "" } = link.dataset;
    const { tag, beginn, person } = link.dataset;
    const zeit = beginn && person ? { beginn: Number(beginn), mitglied: person } : null;
    event.preventDefault();
    history.pushState(null, "", "#termin");
    uebersicht.schliesse();
    void zeigeSchritt(SCHRITT.leistung, { fokus: false });
    waehle("leistung", leistung);
    waehle("laenge", laenge);
    // Wer nur die Person wechselt, behält seinen Look.
    if (!mitglied) uebernehmeWunsch(wunsch);
    if (mitglied) wunschperson = mitglied;
    else if (zeit) wunschperson = EGAL;
    uebernehmeLeistung();
    zeiten.replaceChildren();
    waehleFarbe(farbe);
    zeigeZusammenfassung();
    if (!leistung) {
      schritte[SCHRITT.leistung]?.querySelector("h3")?.focus({ preventScroll: true });
      wurzel.closest("section")?.scrollIntoView();
      return;
    }

    // Die Leistung steht fest: Weiter geht es bei der ersten Frage, die noch offen ist.
    if (tag && zeit) {
      void waehleZeit(tag, zeit).then((steht) => {
        if (steht) {
          verlauf.weiter(SCHRITT.kontakt);
        } else if (schritt === SCHRITT.zeit && kalenderstand) {
          zeigeFehler(ZEIT_VERGEBEN);
          document.dispatchEvent(new Event(TERMINE_GEAENDERT));
          // Zu sehen sein soll nicht nur die Meldung, sondern auch der Kalender darunter.
          wurzel.scrollIntoView();
        }
      });
      wurzel.scrollIntoView();
      return;
    }
    const laengenwahl = finde("laengenwahl");
    if (laengenwahl.hidden || laenge) {
      void zeigeSchritt(SCHRITT.person);
      wurzel.scrollIntoView();
    } else {
      laengenwahl.querySelector<HTMLInputElement>("input:checked")?.focus({ preventScroll: true });
      laengenwahl.scrollIntoView({ block: "center" });
    }
  });

  /* ---------- Die eigene Locke in der Übersicht ---------- */

  const locke = finde("auswahl").querySelector("canvas");
  const zeigeLocke = () => {
    const look = aktuellerLook();
    if (!look || !locke) return;
    finde("auswahl").dataset["mitLook"] = "";
    void zeichneLocke(locke, look);
  };
  beachteLook(zeigeLocke);

  /* ---------- Start ---------- */

  initFeldpruefung(form);
  waehle("laenge", gemerkteHaarlaenge() ?? "");
  uebernehmeLeistung();
  zeigeLocke();
  void (async () => {
    const [naechster] = uebersicht.termine();
    if (!(await stelleWiederHer())) {
      if (naechster) uebersicht.zeige(naechster, false);
      else await zeigeSchritt(SCHRITT.leistung, { fokus: false });
    } else {
      uebersicht.gleicheAb();
    }
    // Nach dem Neuladen mitten in der Buchung stünde man sonst wieder ganz oben auf der Seite.
    if (verlauf.istOffen()) wurzel.scrollIntoView({ behavior: "instant" });
  })();
}
