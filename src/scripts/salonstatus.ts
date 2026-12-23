import { formatTagRelativ, inOrtszeit, plusTage, zuUhrzeit, type Zeitpunkt } from "@/lib/kalender";
import { freieZeiten, oeffnungsstatus } from "@/lib/termine";
import { leseTermindaten, type Termindaten } from "@/scripts/termindaten";
import { alsBelegung, ladeTermine, TERMINE_GEAENDERT } from "@/scripts/terminspeicher";
import { erstelleTerminquelle } from "@/scripts/terminquelle";

const kurzeUhrzeit = (minuten: number) =>
  `${zuUhrzeit(minuten).replace(/^0/, "").replace(/:00$/, "")}\u00a0Uhr`;

/** Zeigt, ob der Salon gerade geöffnet ist, auch mit Blick auf Feiertage. */
function zeigeOeffnung(daten: Termindaten, jetzt: Zeitpunkt): void {
  const status = oeffnungsstatus(jetzt, daten.regeln);
  if (!status) return;
  const { tag, minuten } = status.wechsel;
  const wann = formatTagRelativ(tag, jetzt.tag).replace(/^(?:Heute|Morgen)$/, (wort) =>
    wort.toLowerCase(),
  );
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
  for (let tag = jetzt.tag; tag <= letzter; tag = plusTage(tag, 1)) {
    const [erste] = freieZeiten({
      tag,
      dauer: 60,
      mitglieder: daten.mitglieder,
      belegungen,
      regeln: daten.regeln,
      jetzt,
    });
    if (!erste) continue;
    const zeitpunkt = `${formatTagRelativ(tag, jetzt.tag)}, ${kurzeUhrzeit(erste.beginn)}`;
    const text = anzeige.querySelector("strong");
    if (text) text.textContent = zeitpunkt;
    anzeige.classList.remove("wartet");
    return;
  }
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
