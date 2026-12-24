import { formatTag, zuUhrzeit, type Zeitpunkt } from "@/lib/kalender";
import { erstelleKalenderdatei } from "@/lib/kalenderdatei";
import type { Termindaten } from "@/scripts/termindaten";
import { ausVorlage, erstelleFinder, setzeText } from "@/scripts/terminelemente";
import { zeichneLocke, type Lockenlook } from "@/scripts/locke";
import { ladeTermine, speichereTermine, type GespeicherterTermin } from "@/scripts/terminspeicher";

/** Tag und Uhrzeit in Kurzform, z. B. `Mo., 28. Dezember, 10:00 Uhr`. */
export const formatTermin = ({ tag, beginn }: Pick<GespeicherterTermin, "tag" | "beginn">) =>
  `${formatTag(tag, { weekday: "short", day: "numeric", month: "long" })}, ${zuUhrzeit(beginn)}\u00a0Uhr`;

export interface Terminuebersicht {
  /** Alle kommenden eigenen Termine in zeitlicher Reihenfolge. */
  termine(): readonly GespeicherterTermin[];
  /** Übernimmt Buchungen und Absagen aus anderen Tabs. */
  gleicheAb(): void;
  fuegeHinzu(termin: GespeicherterTermin): void;
  /** Zeigt die Bestätigung eines Termins anstelle des Formulars. */
  zeige(termin: GespeicherterTermin, fokus: boolean): void;
  /** Schließt die Bestätigung; die Liste der gebuchten Termine bleibt sichtbar. */
  schliesse(): void;
}

/** Bietet eine Datei zum Speichern an. */
function sichere(inhalt: Blob, name: string): void {
  const url = URL.createObjectURL(inhalt);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  // Manche Browser lesen die Datei erst nach dem Klick; sofort freigegeben käme sie leer an.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}

/** Verwaltet gebuchte Termine: Bestätigung, Liste, Kalenderdatei und Absage. */
export function erstelleTerminuebersicht(
  wurzel: HTMLElement,
  daten: Termindaten,
  jetzt: () => Zeitpunkt,
  formular: {
    /** Öffnet das Formular; eine angefangene Buchung geht dort weiter, wo sie stand. */
    zeige(fokus: boolean): void;
    istAngefangen(): boolean;
  },
): Terminuebersicht {
  const { finde } = erstelleFinder(wurzel);
  const form = finde("formular");
  const bestaetigung = finde("bestaetigung");
  const locke = bestaetigung.querySelector("canvas");
  const liste = finde("eigene");
  let eigene = ladeTermine(jetzt());
  let angezeigt: GespeicherterTermin | undefined;

  /** Wer den Salon verlassen hat, steht nicht mehr in den Daten, sein Termin aber schon noch. */
  const nameVon = (id: string) =>
    daten.mitglieder.find((person) => person.id === id)?.name ?? "unserem Team";
  const beschreibe = (termin: GespeicherterTermin) =>
    `${formatTermin(termin)}: ${termin.titel} bei ${nameVon(termin.mitglied)}`;
  const melde = (text: string) => {
    finde("meldung").textContent = text;
  };

  /** Gebuchte Termine bleiben erreichbar, auch während man einen weiteren bucht. */
  const zeigeListe = () => {
    const weitere = eigene.filter(({ id }) => id !== angezeigt?.id);
    liste.hidden = weitere.length === 0;
    setzeText(liste, "p", angezeigt ? "Ihre weiteren Termine" : "Ihre Termine");
    liste.querySelector("ul")?.replaceChildren(
      ...weitere.map((termin) => {
        const eintrag = ausVorlage(wurzel, "termin");
        setzeText(eintrag, "span", beschreibe(termin));
        eintrag.querySelector("button")?.addEventListener("click", () => {
          zeige(termin, true);
        });
        return eintrag;
      }),
    );
  };

  /** Ohne eigenen Look hängt ein Zopf an der Karte. Die gebuchte Farbe gilt in jedem Fall. */
  const lookVon = ({ look, farbe }: GespeicherterTermin): Lockenlook => {
    const { toene, startton } = daten.atelier;
    const eigener = look?.farben.length === 4 ? look : null;
    return {
      form: "zopf",
      laenge: 0.9,
      ...eigener,
      farben: toene[farbe ?? ""] ?? eigener?.farben ?? startton,
    };
  };

  const zeige = (termin: GespeicherterTermin, fokus: boolean) => {
    angezeigt = termin;
    const { tag, beginn, dauer, titel, farbe, mitglied, preis } = termin;
    const jahr = tag.slice(0, 4);
    const inDiesemJahr = jahr === jetzt().tag.slice(0, 4);
    setzeText(bestaetigung, "[data-b-tag]", `${formatTag(tag)}${inDiesemJahr ? "" : ` ${jahr}`}`);
    setzeText(
      bestaetigung,
      "[data-b-zeit]",
      `${zuUhrzeit(beginn)} bis ${zuUhrzeit(beginn + dauer)}\u00a0Uhr`,
    );
    setzeText(bestaetigung, "[data-b-leistung]", [titel, farbe].filter(Boolean).join(" · "));
    setzeText(bestaetigung, "[data-b-person]", `bei ${nameVon(mitglied)}`);
    setzeText(bestaetigung, "[data-b-preis]", preis);
    setzeText(
      finde("weiterer"),
      "span",
      formular.istAngefangen() ? "Buchung fortsetzen" : "Weiteren Termin buchen",
    );
    form.hidden = true;
    bestaetigung.hidden = false;
    if (locke) void zeichneLocke(locke, lookVon(termin), { waechst: fokus });
    melde("");
    zeigeListe();
    if (fokus) {
      const titel = finde("b-titel");
      titel.focus({ preventScroll: true });
      // In sehr niedrigen Fenstern stünde über der Nachricht nur das Bild.
      const { bottom } = titel.getBoundingClientRect();
      const passt = bottom - wurzel.getBoundingClientRect().top < window.innerHeight * 0.75;
      (passt ? wurzel : titel).scrollIntoView();
    }
  };

  const schliesse = () => {
    angezeigt = undefined;
    bestaetigung.hidden = true;
    form.hidden = false;
    melde("");
    zeigeListe();
  };

  const gleicheAb = () => {
    eigene = ladeTermine(jetzt());
    // Der gezeigte Termin wurde in einem anderen Tab abgesagt oder ist vorbei.
    if (angezeigt && !eigene.some(({ id }) => id === angezeigt?.id)) formular.zeige(false);
    else zeigeListe();
  };

  // Der zweite Klick eines Doppelklicks auf „Termin buchen“ landet manchmal schon hier.
  bestaetigung.addEventListener(
    "click",
    (event) => {
      if (event.detail > 1) event.stopPropagation();
    },
    { capture: true },
  );

  finde("kalenderdatei").addEventListener("click", () => {
    if (!angezeigt) return;
    const { id, titel, preis, farbe, mitglied, tag, beginn, dauer } = angezeigt;
    const { name, adresse, telefon } = daten.salon;
    const inhalt = erstelleKalenderdatei({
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
    sichere(new Blob([inhalt], { type: "text/calendar;charset=utf-8" }), `termin-${tag}.ics`);
  });

  const bildtaste = finde("terminkarte");
  bildtaste.addEventListener("click", () => {
    const termin = angezeigt;
    if (!termin || bildtaste.ariaBusy === "true") return;
    bildtaste.ariaBusy = "true";
    void (async () => {
      const { erstelleTerminkarte } = await import("@/scripts/terminkarte");
      const { tag, beginn, dauer, titel, farbe, mitglied } = termin;
      const bild = await erstelleTerminkarte(
        {
          salon: daten.salon.name,
          tag: formatTag(tag),
          zeit: `${zuUhrzeit(beginn)} bis ${zuUhrzeit(beginn + dauer)} Uhr`,
          zeilen: [
            `${[titel, farbe].filter(Boolean).join(", ")} bei ${nameVon(mitglied)}`,
            daten.demo ? "Demo-Termin, keine echte Buchung" : daten.salon.adresse,
          ],
        },
        lookVon(termin),
        {
          serif: getComputedStyle(finde("b-tag")).fontFamily,
          sans: getComputedStyle(bildtaste).fontFamily,
        },
      );
      if (bild) sichere(bild, `termin-${tag}.png`);
    })().finally(() => {
      bildtaste.ariaBusy = null;
    });
  });

  finde("weiterer").addEventListener("click", () => {
    formular.zeige(true);
  });

  // Absagen gibt es nur in der Demo, und immer erst nach einer Rückfrage.
  const rueckfrage = wurzel.querySelector<HTMLDialogElement>("[data-rueckfrage]");
  wurzel.querySelector<HTMLElement>("[data-absagen]")?.addEventListener("click", () => {
    if (!angezeigt || !rueckfrage) return;
    setzeText(rueckfrage, "[data-rueckfrage-termin]", beschreibe(angezeigt));
    rueckfrage.returnValue = "";
    rueckfrage.showModal();
  });
  rueckfrage?.addEventListener("close", () => {
    const termin = angezeigt;
    if (rueckfrage.returnValue !== "absagen" || !termin) return;
    eigene = ladeTermine(jetzt()).filter(({ id }) => id !== termin.id);
    speichereTermine(eigene);
    const [naechster] = eigene;
    if (naechster) zeige(naechster, true);
    else formular.zeige(true);
    melde(`Abgesagt: ${beschreibe(termin)}`);
    // Die Meldung steht über dem Formular und schöbe sich sonst hinter die Kopfzeile.
    wurzel.scrollIntoView();
  });

  return {
    termine: () => eigene,
    gleicheAb,
    fuegeHinzu: (termin) => {
      eigene = [...ladeTermine(jetzt()), termin].sort(
        (a, b) => a.tag.localeCompare(b.tag) || a.beginn - b.beginn,
      );
      speichereTermine(eigene);
    },
    zeige,
    schliesse,
  };
}
