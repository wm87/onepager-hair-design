import { plusTage, ZEITZONE, zuUhrzeit, type Tag } from "@/lib/kalender";

export interface Kalendereintrag {
  uid: string;
  titel: string;
  beschreibung: string;
  ort: string;
  tag: Tag;
  beginn: number;
  dauer: number;
  /** Zeitpunkt der Erstellung. */
  erstellt: Date;
}

/** Maskiert Sonderzeichen in Textwerten (RFC 5545, 3.3.11). */
const text = (wert: string) =>
  wert.replace(/[\\;,]/g, (zeichen) => `\\${zeichen}`).replace(/\r?\n/g, "\\n");

/** Bricht Zeilen nach höchstens 75 Bytes um, ohne Umlaute zu zerteilen (RFC 5545, 3.1). */
function falte(zeile: string): string {
  const encoder = new TextEncoder();
  let ergebnis = "";
  let laenge = 0;
  for (const zeichen of zeile) {
    const bytes = encoder.encode(zeichen).length;
    if (laenge + bytes > 75) {
      ergebnis += "\r\n ";
      laenge = 1;
    }
    ergebnis += zeichen;
    laenge += bytes;
  }
  return ergebnis;
}

const ortszeit = (tag: Tag, minuten: number) => {
  const kalendertag = plusTage(tag, Math.floor(minuten / 1440)).replaceAll("-", "");
  return `${kalendertag}T${zuUhrzeit(minuten % 1440).replace(":", "")}00`;
};

/** Erstellt eine Kalenderdatei (.ics) samt Regeln für Sommer- und Winterzeit und Erinnerung. */
export function erstelleKalenderdatei(eintrag: Kalendereintrag): string {
  const { uid, titel, beschreibung, ort, tag, beginn, dauer, erstellt } = eintrag;
  const zeilen = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hair Design DD//Online-Termin//DE",
    "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE",
    `TZID:${ZEITZONE}`,
    "BEGIN:DAYLIGHT",
    "DTSTART:19810329T020000",
    "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
    "TZOFFSETFROM:+0100",
    "TZOFFSETTO:+0200",
    "TZNAME:CEST",
    "END:DAYLIGHT",
    "BEGIN:STANDARD",
    "DTSTART:19961027T030000",
    "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
    "TZOFFSETFROM:+0200",
    "TZOFFSETTO:+0100",
    "TZNAME:CET",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${erstellt.toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    `DTSTART;TZID=${ZEITZONE}:${ortszeit(tag, beginn)}`,
    `DTEND;TZID=${ZEITZONE}:${ortszeit(tag, beginn + dauer)}`,
    `SUMMARY:${text(titel)}`,
    `DESCRIPTION:${text(beschreibung)}`,
    `LOCATION:${text(ort)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${text(titel)}`,
    "TRIGGER:-PT2H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return zeilen.map(falte).join("\r\n") + "\r\n";
}
