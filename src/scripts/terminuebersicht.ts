import { formatTag, zuUhrzeit, type Zeitpunkt } from "@/lib/kalender";
import { erstelleKalenderdatei } from "@/lib/kalenderdatei";
import type { Termindaten } from "@/scripts/termindaten";
import { ausVorlage, erstelleFinder, setzeText } from "@/scripts/terminelemente";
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

/** Verwaltet gebuchte Termine: Bestätigung, Liste, Kalenderdatei und Absage. */
export function erstelleTerminuebersicht(
  wurzel: HTMLElement,
  daten: Termindaten,
  jetzt: () => Zeitpunkt,
  zeigeFormular: (fokus: boolean) => void,
): Terminuebersicht {
  const { finde } = erstelleFinder(wurzel);
  const form = finde("formular");
  const bestaetigung = finde("bestaetigung");
  const liste = finde("eigene");
  let eigene = ladeTermine(jetzt()) ?? [];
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
    form.hidden = true;
    bestaetigung.hidden = false;
    melde("");
    zeigeListe();
    if (fokus) {
      bestaetigung.querySelector("h3")?.focus({ preventScroll: true });
      wurzel.scrollIntoView();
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
    eigene = ladeTermine(jetzt()) ?? eigene;
    // Der gezeigte Termin wurde in einem anderen Tab abgesagt oder ist vorbei.
    if (angezeigt && !eigene.some(({ id }) => id === angezeigt?.id)) zeigeFormular(false);
    else zeigeListe();
  };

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
    const url = URL.createObjectURL(new Blob([inhalt], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `termin-${tag}.ics`;
    link.click();
    // Manche Browser lesen die Datei erst nach dem Klick; sofort freigegeben käme sie leer an.
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 60_000);
  });

  finde("weiterer").addEventListener("click", () => {
    zeigeFormular(true);
  });

  // Absagen gibt es nur in der Demo, und immer erst nach einer Rückfrage.
  const rueckfrage = wurzel.querySelector<HTMLDialogElement>("[data-rueckfrage]");
  wurzel.querySelector("[data-absagen]")?.addEventListener("click", () => {
    if (!angezeigt || !rueckfrage) return;
    setzeText(rueckfrage, "[data-rueckfrage-termin]", beschreibe(angezeigt));
    rueckfrage.returnValue = "";
    rueckfrage.showModal();
  });
  rueckfrage?.addEventListener("close", () => {
    const termin = angezeigt;
    if (rueckfrage.returnValue !== "absagen" || !termin) return;
    eigene = (ladeTermine(jetzt()) ?? eigene).filter(({ id }) => id !== termin.id);
    speichereTermine(eigene);
    const [naechster] = eigene;
    if (naechster) zeige(naechster, true);
    else zeigeFormular(true);
    melde(`Abgesagt: ${beschreibe(termin)}`);
  });

  return {
    termine: () => eigene,
    gleicheAb,
    fuegeHinzu: (termin) => {
      eigene = [...(ladeTermine(jetzt()) ?? eigene), termin].sort(
        (a, b) => a.tag.localeCompare(b.tag) || a.beginn - b.beginn,
      );
      speichereTermine(eigene);
    },
    zeige,
    schliesse,
  };
}
