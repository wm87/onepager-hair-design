/**
 * Prüft vor der Veröffentlichung, ob noch Platzhalter in den Inhalten stehen.
 * Aufruf: npm run check:golive – endet mit Fehlercode 1, solange etwas offen ist.
 */
import leistungen from "../src/data/leistungen.json" with { type: "json" };
import salon from "../src/data/salon.json" with { type: "json" };
import termine from "../src/data/termine.json" with { type: "json" };

const PLATZHALTER = /muster(?:stra|frau|mann|text)|platzhalter|123 ?456|deine_/i;

function findePlatzhalter(wert: unknown, pfad: string): string[] {
  if (typeof wert === "string") return PLATZHALTER.test(wert) ? [`${pfad}: „${wert}“`] : [];
  if (typeof wert !== "object" || wert === null) return [];
  return Object.entries(wert).flatMap(([key, kind]) => findePlatzhalter(kind, `${pfad}.${key}`));
}

const offen = [
  ...findePlatzhalter(salon, "salon.json"),
  ...findePlatzhalter(leistungen, "leistungen.json"),
];
if (salon.demo)
  offen.push("Demo-Modus ist aktiv: Suchmaschinen sind ausgesperrt (salon.json: demo).");
if (!process.env["SITE_URL"]) offen.push("SITE_URL ist nicht gesetzt (echte Domain der Website).");

const istLeer = (wert: unknown) => wert === null;
const hinweise: string[] = [];
if (istLeer(salon.kontakt.formular.endpoint)) {
  hinweise.push("Kein Formular-Endpunkt hinterlegt: Anfragen öffnen das E-Mail-Programm.");
}
if (istLeer(termine.endpoint)) {
  hinweise.push("Kein Buchungsdienst hinterlegt: Online-Termine gibt es nur in der Demo.");
}
if (salon.rechtliches.datenschutz.onlineTermine.includes("In dieser Demo")) {
  hinweise.push("Der Datenschutztext zu Online-Terminen beschreibt noch die Demo.");
}
if (istLeer(leistungen.bereich.video.videoId)) {
  hinweise.push("Keine YouTube-ID hinterlegt: Der Videobereich ist ausgeblendet.");
}
if (salon.rechtliches.datenschutz.hosting.text.includes("GitHub Pages")) {
  hinweise.push("Im Datenschutz ist GitHub Pages als Hoster genannt: bei anderem Hoster anpassen.");
}

for (const hinweis of hinweise) console.info(`Hinweis  ${hinweis}`);
for (const punkt of offen) console.error(`Offen    ${punkt}`);

if (offen.length > 0) {
  console.error(`\nNoch nicht bereit für die Veröffentlichung: ${offen.length} offene Punkte.`);
  process.exitCode = 1;
} else {
  console.info("\nKeine Platzhalter gefunden.");
}
