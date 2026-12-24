/** Kalenderrechnung mit Ortszeit des Salons. Tage sind Text, damit keine Zeitzone sie verschiebt. */

export const WOCHENTAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"] as const;
export type Wochentag = (typeof WOCHENTAGE)[number];

/** Kalendertag im Format JJJJ-MM-TT. */
export type Tag = string;

/** Zeitpunkt in der Ortszeit des Salons; `minuten` zählt ab Mitternacht. */
export interface Zeitpunkt {
  tag: Tag;
  minuten: number;
}

export const ZEITZONE = "Europe/Berlin";

const alsUtc = (tag: Tag) => new Date(`${tag}T00:00:00Z`);
const alsTag = (datum: Date): Tag => datum.toISOString().slice(0, 10);

export function plusTage(tag: Tag, anzahl: number): Tag {
  const datum = alsUtc(tag);
  datum.setUTCDate(datum.getUTCDate() + anzahl);
  return alsTag(datum);
}

export function wochentagVon(tag: Tag): Wochentag {
  return WOCHENTAGE[(alsUtc(tag).getUTCDay() + 6) % 7] ?? "Mo";
}

/** Alle Tage eines Monats; `monat` im Format JJJJ-MM. */
export function tageImMonat(monat: string): Tag[] {
  const tage: Tag[] = [];
  for (let tag = `${monat}-01`; tag.startsWith(monat); tag = plusTage(tag, 1)) tage.push(tag);
  return tage;
}

/** Verschiebt einen Monat (JJJJ-MM) um `anzahl` Monate. */
export function plusMonate(monat: string, anzahl: number): string {
  const datum = alsUtc(`${monat}-01`);
  datum.setUTCMonth(datum.getUTCMonth() + anzahl);
  return alsTag(datum).slice(0, 7);
}

const ortszeit = new Intl.DateTimeFormat("sv-SE", {
  timeZone: ZEITZONE,
  dateStyle: "short",
  timeStyle: "short",
});

/** Rechnet einen Moment in die Ortszeit des Salons um, egal wo das Gerät steht. */
export function inOrtszeit(moment: Date): Zeitpunkt {
  const [tag = "", uhrzeit = "00:00"] = ortszeit.format(moment).split(" ");
  return { tag, minuten: zuMinuten(uhrzeit) };
}

/** `09:30` wird zu 570. */
export function zuMinuten(uhrzeit: string): number {
  const [stunden = 0, minuten = 0] = uhrzeit.split(":").map(Number);
  return stunden * 60 + minuten;
}

/** 570 wird zu `09:30`. */
export function zuUhrzeit(minuten: number): string {
  const zweistellig = (zahl: number) => String(zahl).padStart(2, "0");
  return `${zweistellig(Math.floor(minuten / 60))}:${zweistellig(minuten % 60)}`;
}

/** 90 wird zu `1 Std. 30 Min.` */
export function formatDauer(minuten: number): string {
  const stunden = Math.floor(minuten / 60);
  const rest = minuten % 60;
  return [stunden && `${stunden} Std.`, rest && `${rest} Min.`].filter(Boolean).join(" ");
}

/** Formatiert einen Kalendertag auf Deutsch, z. B. `Montag, 28. Dezember`, ohne Umbruch im Datum. */
export function formatTag(
  tag: Tag,
  optionen: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" },
): string {
  return new Intl.DateTimeFormat("de-DE", { ...optionen, timeZone: "UTC" })
    .format(alsUtc(tag))
    .replaceAll(". ", ".\u00a0");
}

/** `Heute`, `Morgen` oder das kurze Datum, z. B. `Mo., 28. Dez.` */
export function formatTagRelativ(tag: Tag, heute: Tag): string {
  if (tag === heute) return "Heute";
  if (tag === plusTage(heute, 1)) return "Morgen";
  return formatTag(tag, { weekday: "short", day: "numeric", month: "short" });
}

/** Ostersonntag nach der gregorianischen Osterformel (Meeus/Jones/Butcher). */
function ostersonntag(jahr: number): Tag {
  const a = jahr % 19;
  const b = Math.floor(jahr / 100);
  const c = jahr % 100;
  const d = Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3);
  const e = (19 * a + b - Math.floor(b / 4) - d + 15) % 30;
  const f = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - e - (c % 4)) % 7;
  const g = Math.floor((a + 11 * e + 22 * f) / 451);
  const summe = e + f - 7 * g + 114;
  return alsTag(new Date(Date.UTC(jahr, Math.floor(summe / 31) - 1, (summe % 31) + 1)));
}

/** Gesetzlicher Feiertag in Sachsen an diesem Tag, sonst `undefined`. */
export function feiertagInSachsen(tag: Tag): string | undefined {
  const jahr = Number(tag.slice(0, 4));
  const fest: Record<string, string> = {
    "01-01": "Neujahr",
    "05-01": "Tag der Arbeit",
    "10-03": "Tag der Deutschen Einheit",
    "10-31": "Reformationstag",
    "12-25": "1. Weihnachtstag",
    "12-26": "2. Weihnachtstag",
  };
  const ostern = ostersonntag(jahr);
  const beweglich: Record<Tag, string> = {
    [plusTage(ostern, -2)]: "Karfreitag",
    [plusTage(ostern, 1)]: "Ostermontag",
    [plusTage(ostern, 39)]: "Christi Himmelfahrt",
    [plusTage(ostern, 50)]: "Pfingstmontag",
  };
  // Buß- und Bettag ist der Mittwoch vor dem 23. November.
  const istBussUndBettag = wochentagVon(tag) === "Mi" && /-11-(?:1[6-9]|2[0-2])$/.test(tag);

  return fest[tag.slice(5)] ?? beweglich[tag] ?? (istBussUndBettag ? "Buß- und Bettag" : undefined);
}

/** 540 wird zu `9 Uhr`, 570 zu `9:30 Uhr`. */
export const kurzeUhrzeit = (minuten: number) =>
  `${zuUhrzeit(minuten).replace(/^0/, "").replace(/:00$/, "")}\u00a0Uhr`;

/** Tag und Uhrzeit so kurz wie möglich, z. B. `Morgen, 9 Uhr` oder `Mo., 28. Dez., 9 Uhr`. */
export const formatZeitpunkt = (tag: Tag, minuten: number, heute: Tag) =>
  `${formatTagRelativ(tag, heute)}, ${kurzeUhrzeit(minuten)}`;
