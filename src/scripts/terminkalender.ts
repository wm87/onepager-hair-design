import {
  formatTag,
  plusMonate,
  tageImMonat,
  wochentagVon,
  WOCHENTAGE,
  zuUhrzeit,
  type Tag,
} from "@/lib/kalender";
import {
  fuellstand,
  oeffnungAm,
  schliesstagAm,
  type FreieZeit,
  type Terminanfrage,
  type Terminregeln,
} from "@/lib/termine";
import { ausVorlage, setzeText } from "@/scripts/terminelemente";

interface Monatsansicht {
  monat: string;
  heute: Tag;
  letzterTag: Tag;
  gewaehlt: Tag;
  regeln: Terminregeln;
  frei(tag: Tag): FreieZeit[];
  anfrage(tag: Tag): Terminanfrage | null;
}

/** Zeichnet die Tage eines Monats mit Füllstand und nennt Feier- und Schließtage beim Namen. */
export function zeichneMonat(wurzel: HTMLElement, ansicht: Monatsansicht): void {
  const { monat, heute, letzterTag, gewaehlt, regeln } = ansicht;
  setzeText(wurzel, "[data-monat]", formatTag(`${monat}-01`, { month: "long", year: "numeric" }));
  for (const taste of wurzel.querySelectorAll<HTMLElement>("[data-monat-schritt]")) {
    const ziel = plusMonate(monat, Number(taste.dataset["monatSchritt"]));
    const gesperrt = ziel < heute.slice(0, 7) || ziel > letzterTag.slice(0, 7);
    taste.setAttribute("aria-disabled", String(gesperrt));
  }

  const tage = tageImMonat(monat);
  const grund = (tag: Tag, frei: number): string => {
    if (tag < heute) return "vergangen";
    const feiertag = schliesstagAm(tag, regeln);
    if (feiertag) return `geschlossen, ${feiertag}`;
    if (!oeffnungAm(tag, regeln)) return "geschlossen";
    if (tag > letzterTag) return "noch nicht buchbar";
    return frei === 0 ? "nichts frei" : `${frei} ${frei === 1 ? "Zeit" : "Zeiten"} frei`;
  };

  wurzel.querySelector("[data-tage]")?.replaceChildren(
    ...tage.map((tag) => {
      const frei = ansicht.frei(tag).length;
      const anfrage = ansicht.anfrage(tag);
      const eintrag = ausVorlage(wurzel, "tag");
      const feld = eintrag.querySelector("input");
      if (feld) {
        feld.value = tag;
        feld.disabled = frei === 0;
        feld.checked = frei > 0 && tag === gewaehlt;
      }
      if (tag === heute) eintrag.dataset["heute"] = "";
      if (tag >= heute && schliesstagAm(tag, regeln)) eintrag.dataset["feiertag"] = "";
      eintrag.dataset["frei"] = anfrage ? fuellstand(anfrage, frei) : "nichts";
      eintrag.style.gridColumnStart = String(WOCHENTAGE.indexOf(wochentagVon(tag)) + 1);
      setzeText(eintrag, "[data-zahl]", String(Number(tag.slice(8))));
      setzeText(eintrag, "[data-text]", `${formatTag(tag)}, ${grund(tag, frei)}`);
      return eintrag;
    }),
  );

  // Sichtbare Erklärung unter dem Kalender: Warum ist an diesen Tagen zu?
  const liste = wurzel.querySelector<HTMLElement>("[data-schliesstage]");
  const eintraege = tage
    .filter((tag) => tag >= heute)
    .flatMap((tag) => {
      const name = schliesstagAm(tag, regeln);
      if (!name) return [];
      const eintrag = document.createElement("li");
      eintrag.textContent = `${formatTag(tag, { day: "numeric", month: "short" })}: ${name}`;
      return [eintrag];
    });
  liste?.querySelector("ul")?.replaceChildren(...eintraege);
  if (liste) liste.hidden = eintraege.length === 0;
}

/** Zeichnet die freien Uhrzeiten eines Tages, getrennt nach Vor- und Nachmittag. */
export function zeichneZeiten(
  wurzel: HTMLElement,
  zeiten: HTMLElement,
  frei: readonly FreieZeit[],
): void {
  const bloecke = [
    { titel: "Vormittag", eintraege: frei.filter(({ beginn }) => beginn < 720) },
    { titel: "Nachmittag", eintraege: frei.filter(({ beginn }) => beginn >= 720) },
  ].filter(({ eintraege }) => eintraege.length > 0);

  zeiten.replaceChildren(
    ...bloecke.map(({ titel, eintraege }) => {
      const block = ausVorlage(wurzel, "block");
      setzeText(block, "legend", titel);
      block.querySelector("div")?.append(
        ...eintraege.map(({ beginn, mitglied }) => {
          const eintrag = ausVorlage(wurzel, "zeit");
          const feld = eintrag.querySelector("input");
          if (feld) feld.value = `${beginn}|${mitglied}`;
          setzeText(eintrag, "span", zuUhrzeit(beginn));
          return eintrag;
        }),
      );
      return block;
    }),
  );
}
