import {
  formatTagRelativ,
  formatZeitpunkt,
  inOrtszeit,
  kurzeUhrzeit,
  plusTage,
  type Zeitpunkt,
} from "@/lib/kalender";
import { ersterFreierTermin, oeffnungsstatus } from "@/lib/termine";
import { leseTermindaten, type Termindaten } from "@/scripts/termindaten";
import { alsBelegung, ladeTermine, TERMINE_GEAENDERT } from "@/scripts/terminspeicher";
import { erstelleTerminquelle } from "@/scripts/terminquelle";

const kleingeschrieben = (wort: string) => wort.toLowerCase();

/** Zeigt, ob der Salon gerade geöffnet ist, auch mit Blick auf Feiertage. */
function zeigeOeffnung(daten: Termindaten, jetzt: Zeitpunkt): void {
  const status = oeffnungsstatus(jetzt, daten.regeln);
  if (!status) return;
  const { tag, minuten } = status.wechsel;
  const wann = formatTagRelativ(tag, jetzt.tag).replace(/^(?:Heute|Morgen)$/, kleingeschrieben);
  // Dass sonntags und an Feiertagen zu ist, steht schon bei den Öffnungszeiten darüber.
  const zeilen = status.offen
    ? [
        `Jetzt geöffnet bis ${kurzeUhrzeit(minuten)}`,
        status.morgenGeschlossen ? "Morgen haben wir zu" : "",
      ]
    : [`Öffnet ${wann} um ${kurzeUhrzeit(minuten)}`, ""];
  for (const element of document.querySelectorAll<HTMLElement>("[data-oeffnungsstatus]")) {
    element.querySelectorAll("span").forEach((zeile, index) => {
      zeile.textContent = zeilen[index] ?? "";
      zeile.hidden = !zeilen[index];
    });
    element.dataset["offen"] = String(status.offen);
    element.classList.remove("wartet");
  }
}

/** Nennt den nächsten freien Termin im simulierten Kalender. */
async function zeigeNaechstenTermin(daten: Termindaten, jetzt: Zeitpunkt): Promise<void> {
  const anzeige = document.querySelector<HTMLElement>("[data-naechster-termin]");
  if (!anzeige) return;
  const letzter = plusTage(jetzt.tag, daten.regeln.maxTageImVoraus);
  const belegungen = [
    ...(await erstelleTerminquelle(daten).ladeBelegungen(jetzt.tag, letzter)),
    ...(ladeTermine(jetzt) ?? []).map(alsBelegung),
  ];
  const { mitglieder, regeln } = daten;
  const erster = ersterFreierTermin({ dauer: 60, mitglieder, belegungen, regeln, jetzt });
  if (!erster) return;
  const text = anzeige.querySelector("strong");
  // „ab“, weil nicht jede Leistung in die erste Lücke passt.
  const zeitpunkt = formatZeitpunkt(erster.tag, erster.beginn, jetzt.tag);
  if (text) text.textContent = `ab ${zeitpunkt.replace(/^(?:Heute|Morgen)/, kleingeschrieben)}`;
  anzeige.classList.remove("wartet");
}

/** Hält die Angaben zum Salon aktuell, auch wenn die Seite lange offen bleibt. */
export function initSalonstatus(): void {
  const daten = leseTermindaten();
  if (!daten) return;
  const aktualisiere = () => {
    if (document.visibilityState !== "visible") return;
    const jetzt = inOrtszeit(new Date());
    zeigeOeffnung(daten, jetzt);
    void zeigeNaechstenTermin(daten, jetzt);
  };
  aktualisiere();
  setInterval(aktualisiere, 60_000);
  document.addEventListener("visibilitychange", aktualisiere);
  document.addEventListener(TERMINE_GEAENDERT, aktualisiere);
}
