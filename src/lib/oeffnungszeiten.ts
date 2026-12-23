import type { Oeffnungszeit } from "@/data/schema";
import { WOCHENTAGE, type Wochentag } from "@/lib/kalender";

/** Fasst zusammenhängende Tage zusammen: `Mo, Di, Mi, Fr` wird zu `Mo–Mi, Fr`. */
export function formatTage(tage: readonly Wochentag[]): string {
  const indizes = [...new Set(tage)].map((tag) => WOCHENTAGE.indexOf(tag)).sort((a, b) => a - b);
  const bloecke: number[][] = [];

  for (const index of indizes) {
    const letzterBlock = bloecke.at(-1);
    if (letzterBlock?.at(-1) === index - 1) letzterBlock.push(index);
    else bloecke.push([index]);
  }

  return bloecke
    .map((block) => {
      const namen = block.flatMap((index) => WOCHENTAGE[index] ?? []);
      return namen.length > 2 ? `${namen[0]}–${namen.at(-1)}` : namen.join(", ");
    })
    .join(", ");
}

const kurzeUhrzeit = (uhrzeit: string) => uhrzeit.replace(/^0/, "").replace(/:00$/, "");

/** Formatiert einen Zeitraum, z. B. `9–18 Uhr` oder `9:30–18 Uhr`. */
export function formatZeitraum({ von, bis }: Pick<Oeffnungszeit, "von" | "bis">): string {
  return `${kurzeUhrzeit(von)}–${kurzeUhrzeit(bis)} Uhr`;
}

/** Alle Tage ohne Öffnungszeit samt Feiertagen, z. B. `So & Feiertage`. */
export function formatRuhetage(oeffnungszeiten: readonly Pick<Oeffnungszeit, "tage">[]): string {
  const offen = new Set(oeffnungszeiten.flatMap(({ tage }) => tage));
  const ruhetage = formatTage(WOCHENTAGE.filter((tag) => !offen.has(tag)));
  return ruhetage ? `${ruhetage} & Feiertage` : "Feiertage";
}
