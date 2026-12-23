import {
  formatDauer,
  formatTag,
  inOrtszeit,
  plusMonate,
  plusTage,
  tageImMonat,
  wochentagVon,
  WOCHENTAGE,
  zuUhrzeit,
  type Tag,
} from "@/lib/kalender";
import { erstelleKalenderdatei } from "@/lib/kalenderdatei";
import { freieZeiten, oeffnungAm, type Belegung, type FreieZeit } from "@/lib/termine";
import { initFeldpruefung } from "@/scripts/feldpruefung";
import { leseTermindaten } from "@/scripts/termindaten";
import { erstelleTerminquelle, TerminVergeben, type Buchung } from "@/scripts/terminquelle";
import {
  alsBelegung,
  ladeTermine,
  speichereTermine,
  type GespeicherterTermin,
} from "@/scripts/terminspeicher";

const EGAL = "egal";
const SCHRITT = { leistung: 0, person: 1, zeit: 2, kontakt: 3 } as const;

/** Online-Terminvergabe in vier Schritten: Leistung, Person, Zeit und Kontaktdaten. */
export function initTerminbuchung(): void {
  const wurzel = document.querySelector<HTMLElement>("[data-termin]");
  const daten = leseTermindaten();
  if (!wurzel || !daten) return;

  const findeAls = <T extends HTMLElement>(typ: new () => T, name: string): T => {
    const element = wurzel.querySelector(`[data-${name}]`);
    if (!(element instanceof typ)) throw new Error(`Terminbuchung: [data-${name}] fehlt.`);
    return element;
  };
  const finde = (name: string) => findeAls(HTMLElement, name);
  const form = findeAls(HTMLFormElement, "formular");
  const bestaetigung = finde("bestaetigung");
  const weiter = findeAls(HTMLButtonElement, "weiter");
  const zurueck = findeAls(HTMLButtonElement, "zurueck");
  const fehler = finde("fehler");
  const kalender = finde("kalender");
  const zeiten = finde("zeiten");
  const zeitstatus = finde("zeitstatus");
  const schritte = [...wurzel.querySelectorAll<HTMLElement>("[data-schritt]")];
  const fortschritt = [...wurzel.querySelectorAll<HTMLButtonElement>("[data-gehe-zu]")];

  const quelle = erstelleTerminquelle(daten);
  const leistungen = daten.gruppen.flatMap((gruppe) => gruppe.leistungen);
  const jetzt = () => inOrtszeit(new Date());
  const letzterTag = () => plusTage(jetzt().tag, daten.regeln.maxTageImVoraus);

  let schritt = 0;
  let monat = jetzt().tag.slice(0, 7);
  let belegungen: Belegung[] | null = null;
  let eigene = ladeTermine(jetzt());
  let angezeigt: GespeicherterTermin | undefined;

  /* ---------- Auswahl lesen ---------- */

  const wert = (name: string): string => {
    const eintrag = new FormData(form).get(name);
    return typeof eintrag === "string" ? eintrag.trim() : "";
  };
  const radio = (name: string, auswahl: string) =>
    form.querySelector<HTMLInputElement>(`input[name="${name}"][value="${CSS.escape(auswahl)}"]`);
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

  const freiAm = (tag: Tag): FreieZeit[] => {
    const leistung = gewaehlteLeistung();
    if (!leistung) return [];
    const person = wert("mitglied");
    return freieZeiten({
      tag,
      dauer: leistung.dauer,
      mitglieder: daten.mitglieder.filter(
        ({ id, leistungen: angebot }) =>
          angebot.includes(leistung.id) && (person === EGAL || person === id),
      ),
      belegungen: [...(belegungen ?? []), ...eigene.map(alsBelegung)],
      regeln: daten.regeln,
      jetzt: jetzt(),
    });
  };

  /* ---------- Anzeige ---------- */

  const vorlage = (name: string): HTMLElement => {
    const inhalt = findeAls(HTMLTemplateElement, `vorlage-${name}`).content.firstElementChild;
    return inhalt?.cloneNode(true) as HTMLElement;
  };
  const setze = (element: ParentNode, selektor: string, text: string) => {
    const ziel = element.querySelector(selektor);
    if (ziel) ziel.textContent = text;
  };

  const zeigeZusammenfassung = () => {
    const leistung = gewaehlteLeistung();
    const zeit = gewaehlteZeit();
    const tag = wert("tag");
    const person = zeit?.mitglied ?? wert("mitglied");
    const zeilen: Record<string, string> = {
      leistung: leistung?.titel ?? "",
      farbe: leistung?.farbe ?? "",
      person: person === EGAL ? "Wer zuerst frei ist" : nameVon(person),
      zeit:
        tag && zeit
          ? `${formatTag(tag, { weekday: "short", day: "numeric", month: "long" })}, ${zuUhrzeit(zeit.beginn)}\u00a0Uhr`
          : "",
      dauer: leistung ? formatDauer(leistung.dauer) : "",
      preis: leistung?.preis ?? "",
    };
    for (const zeile of wurzel.querySelectorAll<HTMLElement>("[data-zusammenfassung]")) {
      const text = zeilen[zeile.dataset["zusammenfassung"] ?? ""] ?? "";
      zeile.classList.toggle("offen", !text);
      setze(zeile, "dd", text || "noch offen");
      if (zeile.dataset["zusammenfassung"] === "farbe") zeile.hidden = !leistung?.farbwahl;
    }
  };

  const zeigeZeiten = () => {
    const tag = wert("tag");
    const frei = tag ? freiAm(tag) : [];
    // Beim Zurückblättern bleibt die Uhrzeit gewählt, solange sie noch frei ist.
    const bisher = zeiten.dataset["fuer"] === tag ? wert("zeit") : "";
    zeiten.dataset["fuer"] = tag;
    const bloecke = [
      { titel: "Vormittag", eintraege: frei.filter(({ beginn }) => beginn < 720) },
      { titel: "Nachmittag", eintraege: frei.filter(({ beginn }) => beginn >= 720) },
    ].filter(({ eintraege }) => eintraege.length > 0);

    zeiten.replaceChildren(
      ...bloecke.map(({ titel, eintraege }) => {
        const block = vorlage("block");
        setze(block, "legend", titel);
        block.querySelector("div")?.append(
          ...eintraege.map(({ beginn, mitglied }) => {
            const eintrag = vorlage("zeit");
            const feld = eintrag.querySelector("input");
            if (feld) feld.value = `${beginn}|${mitglied}`;
            setze(eintrag, "span", zuUhrzeit(beginn));
            return eintrag;
          }),
        );
        return block;
      }),
    );
    const gewaehlt = bisher && radio("zeit", bisher);
    if (gewaehlt) gewaehlt.checked = true;
    zeitstatus.textContent = tag
      ? `${formatTag(tag)}: ${frei.length} freie ${frei.length === 1 ? "Zeit" : "Zeiten"}`
      : "";
    zeigeZusammenfassung();
  };

  const zeigeMonat = () => {
    const heute = jetzt().tag;
    const gewaehlt = wert("tag");
    setze(kalender, "[data-monat]", formatTag(`${monat}-01`, { month: "long", year: "numeric" }));
    for (const taste of kalender.querySelectorAll<HTMLElement>("[data-monat-schritt]")) {
      const ziel = plusMonate(monat, Number(taste.dataset["monatSchritt"]));
      const gesperrt = ziel < heute.slice(0, 7) || ziel > letzterTag().slice(0, 7);
      taste.setAttribute("aria-disabled", String(gesperrt));
    }

    finde("tage").replaceChildren(
      ...tageImMonat(monat).map((tag) => {
        const frei = freiAm(tag).length;
        const oeffnung = oeffnungAm(tag, daten.regeln);
        const moeglich = oeffnung
          ? (oeffnung.ende - oeffnung.beginn) / daten.regeln.rasterMinuten
          : 0;
        const eintrag = vorlage("tag");
        const feld = eintrag.querySelector("input");
        if (feld) {
          feld.value = tag;
          feld.disabled = frei === 0;
          feld.checked = frei > 0 && tag === gewaehlt;
        }
        if (tag === heute) eintrag.dataset["heute"] = "";
        eintrag.dataset["frei"] =
          frei === 0
            ? "nichts"
            : frei < moeglich * 0.3
              ? "wenig"
              : frei < moeglich * 0.6
                ? "mittel"
                : "viel";
        eintrag.style.gridColumnStart = String(WOCHENTAGE.indexOf(wochentagVon(tag)) + 1);
        setze(eintrag, "[data-zahl]", String(Number(tag.slice(8))));
        setze(
          eintrag,
          "[data-text]",
          `${formatTag(tag)}, ${frei > 0 ? `${frei} frei` : oeffnung ? "nichts frei" : "geschlossen"}`,
        );
        return eintrag;
      }),
    );
  };

  /** Lädt die Belegungen und schlägt den ersten Tag mit freien Zeiten vor. */
  const zeigeKalender = async (neuLaden = false) => {
    if (!belegungen || neuLaden) {
      kalender.setAttribute("aria-busy", "true");
      try {
        belegungen = await quelle.ladeBelegungen(jetzt().tag, letzterTag());
      } catch {
        belegungen = null;
        zeigeFehler(
          `Die freien Zeiten konnten nicht geladen werden. Bitte versuchen Sie es erneut oder rufen Sie uns an: ${daten.salon.telefon}`,
        );
        return;
      } finally {
        kalender.removeAttribute("aria-busy");
      }
    }

    let tag = wert("tag");
    if (!tag || freiAm(tag).length === 0) {
      tag = "";
      for (
        let tagImBlick = jetzt().tag;
        tagImBlick <= letzterTag();
        tagImBlick = plusTage(tagImBlick, 1)
      ) {
        if (freiAm(tagImBlick).length === 0) continue;
        tag = tagImBlick;
        break;
      }
    }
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

  const zeigeFehler = (text: string) => {
    fehler.textContent = text;
    fehler.hidden = !text;
  };

  const geheZu = (ziel: number, fokus = true) => {
    const richtung = ziel < schritt ? "zurueck" : "weiter";
    schritt = ziel;
    zeigeFehler("");
    form.dataset["richtung"] = richtung;
    schritte.forEach((element, index) => {
      element.hidden = index !== ziel;
    });
    fortschritt.forEach((taste, index) => {
      taste.disabled = index > ziel;
      if (index === ziel) taste.setAttribute("aria-current", "step");
      else taste.removeAttribute("aria-current");
    });
    zurueck.hidden = ziel === 0;
    setze(weiter, "span", ziel === SCHRITT.kontakt ? "Termin buchen" : "Weiter");
    if (ziel === SCHRITT.zeit) void zeigeKalender();
    zeigeZusammenfassung();
    if (fokus) {
      schritte[ziel]?.querySelector("h3")?.focus({ preventScroll: true });
      if (wurzel.getBoundingClientRect().top < 0) wurzel.scrollIntoView();
    }
  };

  /** Passt Haarlänge, Farbwahl und Team an die gewählte Leistung an. */
  const uebernehmeLeistung = () => {
    const leistung = leistungen.find(({ id }) => id === wert("leistung"));
    finde("laengenwahl").hidden = typeof leistung?.dauer !== "object";
    finde("farbwahl").hidden = !leistung?.farbwahl;
    for (const { id, leistungen: angebot } of daten.mitglieder) {
      const feld = radio("mitglied", id);
      if (!feld) continue;
      feld.disabled = Boolean(leistung) && !angebot.includes(leistung?.id ?? "");
      if (feld.disabled && feld.checked) {
        const egal = radio("mitglied", EGAL);
        if (egal) egal.checked = true;
      }
    }
  };

  const zeigeBestaetigung = (termin: GespeicherterTermin, fokus: boolean) => {
    angezeigt = termin;
    setze(bestaetigung, "[data-b-tag]", formatTag(termin.tag));
    setze(
      bestaetigung,
      "[data-b-zeit]",
      `${zuUhrzeit(termin.beginn)} bis ${zuUhrzeit(termin.beginn + termin.dauer)} Uhr`,
    );
    setze(
      bestaetigung,
      "[data-b-leistung]",
      [termin.titel, termin.farbe].filter(Boolean).join(" · "),
    );
    setze(bestaetigung, "[data-b-person]", `bei ${nameVon(termin.mitglied)}`);
    setze(bestaetigung, "[data-b-preis]", termin.preis);
    form.hidden = true;
    bestaetigung.hidden = false;
    if (fokus) {
      bestaetigung.querySelector("h3")?.focus({ preventScroll: true });
      wurzel.scrollIntoView();
    }
  };

  const zeigeFormular = (fokus = true) => {
    angezeigt = undefined;
    bestaetigung.hidden = true;
    form.hidden = false;
    geheZu(SCHRITT.leistung, fokus);
  };

  /* ---------- Buchen ---------- */

  const buche = async () => {
    const leistung = gewaehlteLeistung();
    const zeit = gewaehlteZeit();
    if (!leistung || !zeit) return;

    const buchung: Buchung = {
      leistung: leistung.id,
      laenge: leistung.laenge,
      farbe: leistung.farbe,
      mitglied: zeit.mitglied,
      tag: wert("tag"),
      beginn: zeit.beginn,
      dauer: leistung.dauer,
      name: wert("name"),
      email: wert("email"),
      telefon: wert("telefon"),
      notiz: wert("notiz"),
    };
    weiter.disabled = true;
    try {
      await quelle.buche(buchung);
    } catch (ursache) {
      if (ursache instanceof TerminVergeben) {
        geheZu(SCHRITT.zeit);
        await zeigeKalender(true);
        zeigeFehler("Dieser Termin wurde gerade vergeben. Bitte wählen Sie eine andere Zeit.");
      } else {
        zeigeFehler(
          `Der Termin konnte nicht gebucht werden. Bitte versuchen Sie es erneut oder rufen Sie uns an: ${daten.salon.telefon}`,
        );
      }
      return;
    } finally {
      weiter.disabled = false;
    }

    const { mitglied, tag, beginn, dauer } = buchung;
    const { titel, preis, farbe } = leistung;
    const termin = { id: crypto.randomUUID(), titel, preis, farbe, mitglied, tag, beginn, dauer };
    eigene = [...eigene, termin];
    speichereTermine(eigene);
    form.reset();
    uebernehmeLeistung();
    zeigeBestaetigung(termin, true);
  };

  /** Prüft den aktuellen Schritt; liefert eine Meldung, wenn noch etwas fehlt. */
  const fehlendeAngabe = (): string => {
    if (schritt === SCHRITT.leistung && !wert("leistung")) return "Bitte wählen Sie eine Leistung.";
    if (schritt === SCHRITT.zeit && !gewaehlteZeit()) return "Bitte wählen Sie eine Uhrzeit.";
    return "";
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const meldung = fehlendeAngabe();
    if (meldung) {
      zeigeFehler(meldung);
      schritte[schritt]?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus();
    } else if (schritt < SCHRITT.kontakt) {
      geheZu(schritt + 1);
    } else if (form.checkValidity()) {
      void buche();
    }
  });

  form.addEventListener("change", ({ target }) => {
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;
    zeigeFehler("");
    if (target.name === "leistung") uebernehmeLeistung();
    if (target.name === "tag") zeigeZeiten();
    else if (["leistung", "laenge", "mitglied"].includes(target.name)) {
      // Eine andere Dauer oder Person macht die gewählte Uhrzeit ungültig.
      zeiten.replaceChildren();
    }
    zeigeZusammenfassung();
  });

  zurueck.addEventListener("click", () => {
    geheZu(schritt - 1);
  });
  fortschritt.forEach((taste, index) => {
    taste.addEventListener("click", () => {
      if (index !== schritt) geheZu(index);
    });
  });
  for (const taste of kalender.querySelectorAll<HTMLButtonElement>("[data-monat-schritt]")) {
    taste.addEventListener("click", () => {
      if (taste.getAttribute("aria-disabled") === "true") return;
      monat = plusMonate(monat, Number(taste.dataset["monatSchritt"]));
      const tag = wert("tag");
      zeigeMonat();
      // Der gewählte Tag liegt jetzt außerhalb der Ansicht, seine Uhrzeiten gelten nicht mehr.
      if (tag && !tag.startsWith(monat)) zeigeZeiten();
    });
  }

  /* ---------- Bestätigung ---------- */

  finde("kalenderdatei").addEventListener("click", () => {
    if (!angezeigt) return;
    const { id, titel, preis, farbe, mitglied, tag, beginn, dauer } = angezeigt;
    const { name, adresse, telefon } = daten.salon;
    const datei = erstelleKalenderdatei({
      uid: id,
      titel: `${daten.demo ? "Demo: " : ""}${titel} bei ${name}`,
      beschreibung: [
        `Bei ${nameVon(mitglied)}, ${preis}`,
        farbe && `Wunschfarbe: ${farbe}`,
        `Telefon: ${telefon}`,
        daten.demo && "Demo-Termin: Der Salon ist frei erfunden.",
      ]
        .filter(Boolean)
        .join("\n"),
      ort: adresse,
      tag,
      beginn,
      dauer,
      erstellt: new Date(),
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([datei], { type: "text/calendar;charset=utf-8" }));
    link.download = `termin-${tag}.ics`;
    link.click();
    URL.revokeObjectURL(link.href);
  });

  wurzel.querySelector("[data-absagen]")?.addEventListener("click", () => {
    eigene = eigene.filter(({ id }) => id !== angezeigt?.id);
    speichereTermine(eigene);
    const [naechster] = eigene;
    if (naechster) zeigeBestaetigung(naechster, true);
    else zeigeFormular();
  });
  finde("weiterer").addEventListener("click", () => {
    zeigeFormular();
  });

  /* ---------- Einstieg aus anderen Bereichen ---------- */

  document.addEventListener("click", (event) => {
    const { target } = event;
    const link = target instanceof Element ? target.closest<HTMLElement>("[data-buche]") : null;
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const { leistung = "", mitglied = "", farbe = "" } = link.dataset;
    zeigeFormular(false);
    for (const feld of [radio("leistung", leistung), radio("mitglied", mitglied)]) {
      if (feld) feld.checked = true;
    }
    uebernehmeLeistung();
    const farbfeld = form.elements.namedItem("farbe");
    if (farbe && farbfeld instanceof HTMLSelectElement) farbfeld.value = farbe;
    zeigeZusammenfassung();
    if (!leistung) return;

    // Die Leistung steht fest: Weiter geht es bei der Haarlänge oder gleich bei der Person.
    event.preventDefault();
    history.pushState(null, "", "#termin");
    const laengenwahl = finde("laengenwahl");
    if (laengenwahl.hidden) {
      geheZu(SCHRITT.person);
      wurzel.scrollIntoView();
    } else {
      laengenwahl.querySelector<HTMLInputElement>("input:checked")?.focus({ preventScroll: true });
      laengenwahl.scrollIntoView({ block: "center" });
    }
  });

  initFeldpruefung(form);
  uebernehmeLeistung();
  const [naechster] = eigene;
  if (naechster) zeigeBestaetigung(naechster, false);
  else geheZu(SCHRITT.leistung, false);
}
