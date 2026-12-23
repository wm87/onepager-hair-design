import { formatTagRelativ, inOrtszeit, plusTage, zuUhrzeit } from "@/lib/kalender";
import { freieZeiten, oeffnungsstatus } from "@/lib/termine";
import { leseTermindaten } from "@/scripts/termindaten";
import { alsBelegung, ladeTermine } from "@/scripts/terminspeicher";
import { erstelleTerminquelle } from "@/scripts/terminquelle";

const kurzeUhrzeit = (minuten: number) =>
  `${zuUhrzeit(minuten).replace(/^0/, "").replace(/:00$/, "")}\u00a0Uhr`;

/** Zeigt, ob der Salon gerade geöffnet ist und wann der nächste Termin frei wird. */
export async function initSalonstatus(): Promise<void> {
  const daten = leseTermindaten();
  if (!daten) return;
  const jetzt = inOrtszeit(new Date());

  const status = oeffnungsstatus(jetzt, daten.regeln);
  if (status) {
    const { tag, minuten } = status.wechsel;
    const wann = formatTagRelativ(tag, jetzt.tag).replace(/^(?:Heute|Morgen)$/, (wort) =>
      wort.toLowerCase(),
    );
    const zeilen = status.offen
      ? ["Jetzt geöffnet", `bis ${kurzeUhrzeit(minuten)}`]
      : ["Zurzeit geschlossen", `Öffnet ${wann} um ${kurzeUhrzeit(minuten)}`];
    for (const element of document.querySelectorAll<HTMLElement>("[data-oeffnungsstatus]")) {
      element.querySelectorAll("span").forEach((zeile, index) => {
        zeile.textContent = zeilen[index] ?? "";
      });
      element.dataset["offen"] = String(status.offen);
      element.classList.remove("wartet");
    }
  }

  const anzeige = document.querySelector<HTMLElement>("[data-naechster-termin]");
  if (!anzeige) return;
  const letzter = plusTage(jetzt.tag, daten.regeln.maxTageImVoraus);
  const belegungen = [
    ...(await erstelleTerminquelle(daten).ladeBelegungen(jetzt.tag, letzter)),
    ...ladeTermine(jetzt).map(alsBelegung),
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
    const text = anzeige.querySelector("strong");
    if (text)
      text.textContent = `${formatTagRelativ(tag, jetzt.tag)}, ${kurzeUhrzeit(erste.beginn)}`;
    anzeige.classList.remove("wartet");
    return;
  }
}
