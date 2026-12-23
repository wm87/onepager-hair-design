import { describe, expect, it } from "vitest";

import { terminangebot } from "@/lib/content";
import { feiertagInSachsen, plusTage, wochentagVon, zuMinuten } from "@/lib/kalender";
import { demoBelegungen, freieZeiten, type Belegung } from "@/lib/termine";

/**
 * Zweite, bewusst einfache Berechnung der freien Zeiten: Sie markiert jede Minute einzeln,
 * statt mit Zeiträumen zu rechnen. Weichen beide voneinander ab, ist eine davon falsch.
 */
function freiNachMinuten(
  tag: string,
  dauer: number,
  person: (typeof terminangebot.mitglieder)[number],
  belegungen: readonly Belegung[],
  jetzt: { tag: string; minuten: number },
): number[] {
  const { regeln } = terminangebot;
  const arbeit = new Array<boolean>(1440).fill(false);
  const geschlossen =
    feiertagInSachsen(tag) !== undefined || regeln.geschlossen.some((s) => tag.endsWith(s.tag));
  if (!geschlossen && person.tage.includes(wochentagVon(tag))) {
    for (const { tage, von, bis } of regeln.oeffnungszeiten) {
      if (tage.includes(wochentagVon(tag))) arbeit.fill(true, zuMinuten(von), zuMinuten(bis));
    }
  }
  arbeit.fill(false, zuMinuten(person.pause.von), zuMinuten(person.pause.bis));
  for (const belegung of belegungen) {
    if (belegung.tag === tag && belegung.mitglied === person.id) {
      arbeit.fill(false, belegung.beginn, belegung.ende);
    }
  }
  if (tag < jetzt.tag) arbeit.fill(false);

  const beginne: number[] = [];
  const beginnDesTages = Math.min(...regeln.oeffnungszeiten.map(({ von }) => zuMinuten(von)));
  for (let beginn = beginnDesTages; beginn < 1440; beginn += regeln.rasterMinuten) {
    const zuKurzfristig = tag === jetzt.tag && beginn < jetzt.minuten + regeln.vorlaufMinuten;
    const passt = arbeit.slice(beginn, beginn + dauer);
    if (!zuKurzfristig && passt.length === dauer && passt.every(Boolean)) beginne.push(beginn);
  }
  return beginne;
}

describe("Gegenprobe der freien Zeiten", () => {
  const { gruppen, mitglieder, regeln } = terminangebot;
  const leistungen = gruppen.flatMap((gruppe) => gruppe.leistungen);

  // Vor Weihnachten, mitten am Tag, um Ostern und über die Zeitumstellung im Frühjahr.
  it.each([
    { tag: "2026-12-23", minuten: 1110 },
    { tag: "2027-01-05", minuten: 727 },
    { tag: "2027-03-01", minuten: 0 },
    { tag: "2027-04-20", minuten: 541 },
  ])("stimmt für jede Leistung, Person und jeden Tag ab $tag", (jetzt) => {
    let verglichen = 0;
    for (let abstand = -2; abstand <= regeln.maxTageImVoraus; abstand++) {
      const tag = plusTage(jetzt.tag, abstand);
      const belegungen = demoBelegungen(tag, mitglieder, regeln);
      for (const { id, dauer } of leistungen) {
        for (const minuten of typeof dauer === "number" ? [dauer] : Object.values(dauer)) {
          const anbieter = mitglieder.filter((person) => person.leistungen.includes(id));
          const jePerson = anbieter.map((person) => ({
            id: person.id,
            erwartet: freiNachMinuten(tag, minuten, person, belegungen, jetzt),
          }));
          const anfrage = { tag, dauer: minuten, belegungen, regeln, jetzt };

          for (const { id: mitglied, erwartet } of jePerson) {
            const person = anbieter.filter((kandidat) => kandidat.id === mitglied);
            const frei = freieZeiten({ ...anfrage, mitglieder: person });
            expect(
              frei.map(({ beginn }) => beginn),
              `${tag} ${id} ${mitglied}`,
            ).toEqual(erwartet);
            verglichen++;
          }

          // Bei „Egal“: jede Uhrzeit genau einmal, und die zugeteilte Person kann wirklich.
          const egal = freieZeiten({ ...anfrage, mitglieder: anbieter });
          const alle = [...new Set(jePerson.flatMap(({ erwartet }) => erwartet))];
          expect(egal.map(({ beginn }) => beginn)).toEqual(alle.sort((a, b) => a - b));
          for (const { beginn, mitglied } of egal) {
            expect(jePerson.find((person) => person.id === mitglied)?.erwartet).toContain(beginn);
          }
        }
      }
    }
    expect(verglichen).toBeGreaterThan(2000);
  });
});
