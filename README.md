<div align="center">

<img src="public/favicon.svg" width="72" height="72" alt="">

# Hair Design DD

**Muster-Onepager für einen Friseursalon mit Online-Terminvergabe – schnell, barrierearm und ohne externe Dienste beim Seitenaufruf.**

[![CI](https://github.com/wm87/onepager-hair-design/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/wm87/onepager-hair-design/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/website?url=https%3A%2F%2Fwm87.github.io%2Fonepager-hair-design%2F&label=Demo&up_message=online&down_message=offline)](https://wm87.github.io/onepager-hair-design/)
[![Astro](https://img.shields.io/badge/Astro-7-ff5d01?logo=astro&logoColor=white)](https://astro.build)
[![TypeScript](https://img.shields.io/badge/TypeScript-strictest-3178c6?logo=typescript&logoColor=white)](./tsconfig.json)
[![Barrierefreiheit](https://img.shields.io/badge/WCAG_2.2_AA-automatisch_gepr%C3%BCft-15803d)](#qualität)
[![Lizenz](https://img.shields.io/badge/Lizenz-MIT-475569)](./LICENSE)

<a href="https://wm87.github.io/onepager-hair-design/"><img src="docs/live-demo.svg" width="248" height="52" alt="Live-Demo öffnen"></a>

[Bereiche](#die-bereiche) · [Online-Termine](#online-termine) · [Schnellstart](#schnellstart) · [Inhalte pflegen](#inhalte-pflegen) · [Architektur](#architektur) · [Qualität](#qualität) · [Mitwirken](#mitwirken)

<a href="https://wm87.github.io/onepager-hair-design/"><img src="docs/showcase/titelbild.jpg" width="100%" alt="Hair Design DD auf Desktop, Tablet und Handy mit Haarsträhne, Galerie und Terminkalender"></a>

</div>

> [!NOTE]
> **Dies ist ein Demo-Projekt.** Der Salon, die Kontaktdaten und die Preise sind frei erfunden, die Personenfotos sind Stockfotos. Suchmaschinen sind ausgesperrt, siehe [Demo-Modus](#demo-modus).

## Warum Hair Design DD?

- **Haar zum Anfassen.** Im Haaratelier hängt eine Strähne aus bis zu 2.200 einzelnen Haaren. Streichen kämmt sie, ein Tipp schneidet sie genau dort ab, und auf Knopfdruck wächst sie nach. Dieselben Haare lassen sich färben, wellen, locken und flechten.
- **Aus dem Look wird ein Termin.** Was man mit der Strähne macht, nennt die Seite sofort beim Namen, mit Leistung, Preis, Dauer und dem nächsten freien Termin. Ein Klick, und es fehlen nur noch die Kontaktdaten.
- **In einer Minute gebucht.** Mit echten Dauern, Feiertagen und Pausen. Zum Schluss gibt es eine Kalenderdatei und eine Terminkarte mit der eigenen Strähne fürs Handy.
- **Schnell.** Fertiges HTML, Fotos als AVIF und WebP in passender Größe und rund 20 KB JavaScript (komprimiert) zum Start, ohne Framework. Die Haarmaschine mit 8 KB lädt erst, wenn man zu ihr scrollt.
- **Privat.** Schriften und Icons werden mit der Website ausgeliefert. Google Maps und YouTube laden erst nach einem ausdrücklichen Klick.
- **Für alle bedienbar.** Tastatur, Maus, Touch und Screenreader, vom Handy bis zum großen Bildschirm. Inhalte und Preise funktionieren auch ohne JavaScript.
- **Einfach zu pflegen.** Alle Texte, Preise und Terminregeln stehen in drei Dateien. Ein Tippfehler stoppt den Build und nennt Datei, Feld und Grund.

## Die Bereiche

Jeder Bereich hat einen eigenen Direktlink in die Demo.

| Bereich                                                                   | Was er zeigt                                    | Besonderheit                                                     |
| ------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------- |
| [**Start**](https://wm87.github.io/onepager-hair-design/)                 | Angebot, nächster freier Termin, Öffnungszeiten | Zeigt live, ob der Salon gerade geöffnet ist                     |
| [**Atelier**](https://wm87.github.io/onepager-hair-design/#atelier)       | Strähne zum Kämmen, Schneiden, Färben, Flechten | WebGL ohne Bibliothek; ruht, sobald sich nichts bewegt           |
| [**Team**](https://wm87.github.io/onepager-hair-design/#team)             | Mitarbeitende mit Foto und Schwerpunkt          | Direkt zum Termin bei der Lieblingsperson                        |
| [**Leistungen**](https://wm87.github.io/onepager-hair-design/#leistungen) | Angebot mit Preis und Dauer                     | Jede Zeile führt in die Buchung; Video optional, erst nach Klick |
| [**Preise**](https://wm87.github.io/onepager-hair-design/#preise)         | Damen nach Haarlänge, Herren als Liste          | Filter; auf dem Handy beschriftete Blöcke statt breiter Tabelle  |
| [**Galerie**](https://wm87.github.io/onepager-hair-design/#galerie)       | Arbeiten des Salons                             | Großansicht mit Wischen, Pfeiltasten und Vorschaubildern         |
| [**Termin**](https://wm87.github.io/onepager-hair-design/#termin)         | Online-Buchung in vier Schritten                | Kalender mit Füllstand, Kalenderdatei und Terminkarte als Bild   |
| [**Kontakt**](https://wm87.github.io/onepager-hair-design/#kontakt)       | Adresse, Telefon, E-Mail, Formular und Karte    | Verständliche Fehlermeldungen direkt am Feld                     |

<table>
  <tr>
    <td align="center" width="25%"><a href="https://wm87.github.io/onepager-hair-design/"><img src="docs/showcase/handy-start.jpg" alt="Startseite auf dem Handy mit Überschrift und Schaltfläche zur Online-Buchung"></a><br><b>Start</b></td>
    <td align="center" width="25%"><a href="https://wm87.github.io/onepager-hair-design/#atelier"><img src="docs/showcase/handy-atelier.jpg" alt="Kupferfarbene Locken auf dem Handy, darunter Preis, Dauer und nächster freier Termin"></a><br><b>Atelier</b></td>
    <td align="center" width="25%"><a href="https://wm87.github.io/onepager-hair-design/#termin"><img src="docs/showcase/handy-termin.jpg" alt="Kalender der Online-Buchung auf dem Handy mit freien Tagen und Uhrzeiten"></a><br><b>Termin</b></td>
    <td align="center" width="25%"><a href="https://wm87.github.io/onepager-hair-design/#galerie"><img src="docs/showcase/handy-galerie.jpg" alt="Großansicht eines Galeriebilds auf dem Handy mit Bildzähler und Vorschaubildern"></a><br><b>Galerie</b></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" width="33%"><a href="https://wm87.github.io/onepager-hair-design/#atelier"><img src="docs/showcase/tablet-atelier-hoch.jpg" alt="Roségoldene Locken groß auf dem hochkant gehaltenen Tablet, darunter Auswahl und Preis nebeneinander"></a><br><b>Atelier, Tablet hochkant</b></td>
    <td align="center" width="67%"><a href="https://wm87.github.io/onepager-hair-design/#atelier"><img src="docs/showcase/tablet-atelier-quer.jpg" alt="Nachtblauer Zopf auf dem quer gehaltenen Tablet, rechts daneben Auswahl, Preis und nächster freier Termin"></a><br><b>Atelier, Tablet quer</b></td>
  </tr>
</table>

<details>
<summary><b>Desktop-Ansichten:</b> Start, Atelier, Team, Leistungen, Preise, Galerie, Termin und Kontakt</summary>
<br>
<table>
  <tr>
    <td align="center" width="50%"><img src="docs/showcase/00-startseite.jpg" alt="Startseite auf dem Desktop mit Kontaktkarte neben dem Text"><br><b>Start</b></td>
    <td align="center" width="50%"><img src="docs/showcase/01-atelier.jpg" alt="Geflochtene Haarsträhne quer über den Bildschirm mit Farben, Formen und Preis"><br><b>Atelier</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/showcase/02-team.jpg" alt="Drei Porträts nebeneinander mit Link zum Termin"><br><b>Team</b></td>
    <td align="center"><img src="docs/showcase/03-leistungen.jpg" alt="Leistungen als Liste mit Preis und Dauer"><br><b>Leistungen</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/showcase/04-preise.jpg" alt="Damen- und Herrenpreise nebeneinander"><br><b>Preise</b></td>
    <td align="center"><img src="docs/showcase/05-galerie.jpg" alt="Galerie mit zwei großen und vier kleineren Bildern"><br><b>Galerie</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/showcase/06-termin.jpg" alt="Online-Buchung mit Kalender, Uhrzeiten und Zusammenfassung"><br><b>Termin</b></td>
    <td align="center"><img src="docs/showcase/07-kontakt.jpg" alt="Kontaktdaten, Formular und Kartenhinweis"><br><b>Kontakt</b></td>
  </tr>
</table>
</details>

### Bedienung per Tastatur

| Taste       | Wirkung                                                                        |
| ----------- | ------------------------------------------------------------------------------ |
| `Tab`       | Zuerst erscheint „Zum Inhalt springen“, dann das Menü                          |
| `Enter`     | Link oder Schaltfläche auslösen, Galeriebild vergrößern, in der Buchung weiter |
| `←` `→`     | In der Großansicht blättern; Farbe, Leistung, Tag oder Uhrzeit wechseln        |
| `Leertaste` | Auswahl in der Buchung treffen                                                 |
| `Esc`       | Menü oder Großansicht schließen, Fokus kehrt zurück                            |

## Online-Termine

Die Buchung führt durch vier Schritte und zeigt nur Zeiten, die wirklich passen.

- **Echte Regeln.** Öffnungszeiten, gesetzliche Feiertage in Sachsen mit Namen im Kalender, eigene Schließtage, Arbeitstage und Pausen je Person, Vorlauf und Buchungszeitraum.
- **Echte Dauer.** Ein Schnitt bei langem Haar dauert länger als bei kurzem. Preis und Dauer stehen schon vor der Buchung fest.
- **Faire Verteilung.** Bei „Egal“ geht jede Uhrzeit an die Person, die am wenigsten zu tun hat.
- **Bis zuletzt geprüft.** Direkt vor dem Buchen wird noch einmal nachgesehen, ob die Zeit frei ist. So entsteht weder ein Termin in der Vergangenheit noch eine Doppelbuchung aus zwei Tabs.
- **Nichts geht verloren.** Die Zurück-Geste führt einen Schritt zurück, Störungen lassen Eingaben stehen, und abgesagt wird erst nach einer Rückfrage.
- **Fürs Handy.** Die Bestätigung liefert eine Kalenderdatei mit Erinnerung, passend zu Sommer- und Winterzeit.

> [!NOTE]
> **In der Demo ist der Kalender simuliert.** Es wird nichts übertragen. Der gebuchte Termin liegt nur im eigenen Browser, ohne Name und Kontaktdaten, und lässt sich dort wieder absagen.

Für den Echtbetrieb genügt ein Dienst mit zwei Aufrufen: Belegungen lesen und Termin anlegen. Die Schnittstelle samt Pflichten des Dienstes steht in [`docs/buchungsdienst.md`](./docs/buchungsdienst.md). Ohne Dienst ist die Terminvergabe außerhalb der Demo ausgeblendet, damit niemand eine Bestätigung bekommt, von der der Salon nichts weiß.

## Schnellstart

Voraussetzung ist Node.js ab 22.23.4, empfohlen ist die Version aus [`.nvmrc`](./.nvmrc).

```sh
git clone https://github.com/wm87/onepager-hair-design.git
cd onepager-hair-design
npm ci
npm run dev
```

Der Entwicklungsserver läuft unter <http://localhost:4321>.

| Befehl                 | Zweck                                                                |
| ---------------------- | -------------------------------------------------------------------- |
| `npm run verify`       | Alles vor einem Commit: Format, Lint, Typen, Unit- und Browser-Tests |
| `npm run build`        | Produktions-Build nach `dist/`                                       |
| `npm run preview`      | Build lokal ansehen; nur hier ist die Content Security Policy aktiv  |
| `npm run test`         | Unit-Tests                                                           |
| `npm run test:e2e`     | Browser- und Barrierefreiheitstests gegen den Produktions-Build      |
| `npm run lint:fix`     | Lint-Fehler automatisch beheben                                      |
| `npm run format`       | Dateien formatieren                                                  |
| `npm run check:golive` | Verbliebene Platzhalter vor einer echten Veröffentlichung auflisten  |

Die Browser-Tests nutzen lokal das installierte Chrome und öffnen keine anderen Programme.

## Inhalte pflegen

Jede Angabe gibt es genau einmal. Kopfzeile, Startbereich, Kontakt, Impressum, Datenschutz und Suchmaschinendaten lesen aus derselben Quelle.

- [`src/data/salon.json`](./src/data/salon.json): Startbereich, Haaratelier, Team, Galerie, Kontakt, Öffnungszeiten, Rechtliches
- [`src/data/leistungen.json`](./src/data/leistungen.json): Leistungen, Preise, Video
- [`src/data/termine.json`](./src/data/termine.json): buchbare Leistungen mit Dauer, Arbeitstage und Pausen, Schließtage

<details>
<summary><b>Galeriebild hinzufügen</b></summary>

Foto in `src/assets/images/galerie/` ablegen und in `salon.json` unter `galerie.bilder` eintragen:

```json
{
  "id": "gal-07",
  "bild": "galerie/galerie-07.jpg",
  "alt": "Beschreibung der Frisur",
  "beschriftung": "Kundin 7"
}
```

Größen und moderne Formate entstehen beim Build automatisch. Fehlt die Datei, bricht der Build ab und listet die vorhandenen Bilder auf.

</details>

<details>
<summary><b>Leistung online buchbar machen</b></summary>

In `termine.json` unter `gruppen` eintragen und bei mindestens einer Person im `team` ergänzen:

```json
{
  "id": "haarkur",
  "titel": "Haarkur",
  "preisVon": "Haarkur",
  "dauer": { "kurz": 15, "mittellang": 15, "lang": 30, "xlang": 30 }
}
```

`preisVon` ist der Name der Position in der Preisliste, der Preis wird nicht wiederholt. Mehrere Positionen in einer Liste werden addiert, so entsteht zum Beispiel „Farbe, Schneiden, Föhnen“ als ein Termin. Zeigt ein Verweis ins Leere oder bietet niemand die Leistung an, bricht der Build mit einer Erklärung ab.

</details>

<details>
<summary><b>Kontaktformular an einen Dienst anschließen</b></summary>

Ohne Endpunkt (`null`) öffnet das Formular das E-Mail-Programm mit vorbereiteter Nachricht. Mit einer HTTPS-Adresse bei `kontakt.formular.endpoint` sendet es per `POST` (`FormData`) an diesen Dienst. Die Content Security Policy passt sich beim Build automatisch an.

</details>

<details>
<summary><b>Salonvideo aktivieren</b></summary>

Die YouTube-ID mit 11 Zeichen bei `bereich.video.videoId` in `leistungen.json` eintragen. Bei `null` ist der Videobereich ausgeblendet.

</details>

### Demo-Modus

Der Schalter `demo` am Anfang von `salon.json` steuert alles gemeinsam:

|                                 | `"demo": true` (Standard)               | `"demo": false`              |
| ------------------------------- | --------------------------------------- | ---------------------------- |
| Suchmaschinen                   | ausgesperrt (`noindex` auf jeder Seite) | erlaubt, mit Canonical-Links |
| Sitemap und strukturierte Daten | keine                                   | vorhanden                    |
| Hinweis in der Fußzeile         | sichtbar                                | keiner                       |
| Online-Termine                  | simulierter Kalender                    | nur mit Buchungsdienst       |

> [!TIP]
> `robots.txt` erlaubt das Lesen auch im Demo-Modus. Das ist Absicht: Nur wer die Seite lesen darf, sieht die `noindex`-Angabe.

## Architektur

### Vom Inhalt zur fertigen Seite

```mermaid
flowchart LR
    json["Texte, Preise,<br>Terminregeln<br>data/*.json"] --> schema{{"Zod-Schema<br>data/schema.ts"}}
    schema -. "Datei, Feld, Grund" .-> stop(["Build bricht ab"])
    schema --> content["Geprüfte Inhalte<br>lib/content.ts"]
    content --> komponenten["Komponenten<br>components/"]
    fotos["Originalfotos<br>assets/images/"] --> bilder["AVIF, WebP, JPEG<br>in vielen Größen"]
    bilder --> komponenten
    skripte["Browser-Code<br>scripts/"] --> komponenten
    komponenten --> html["Statisches HTML<br>mit CSS und CSP"]
```

### Vom Haar zum Termin

```mermaid
flowchart LR
    hand["Streichen, Tippen,<br>Farbe, Form"] --> atelier["Haaratelier<br>scripts/atelier.ts"]
    atelier --> look{{"Look<br>lib/look.ts"}}
    look --> angebot["Leistung, Preis, Dauer,<br>nächster freier Termin"]
    angebot --> buchung["Buchung mit<br>fertiger Auswahl"]
    atelier --> straehne["Bewegung an Federn<br>scripts/haarstraehne.ts"]
    straehne --> zeichner["Grafikkarte zeichnet<br>jedes Haar<br>scripts/haarzeichner.ts"]
    look --> locke["Eigene Locke in Buchung<br>und Terminkarte"]
    zeichner --> locke
```

Glatt, gewellt, gelockt und geflochten sind vier Formeln für dieselben Haare. Der Shader mischt sie an jeder Stelle der Strähne, deshalb wandert eine neue Form sichtbar durchs Haar. Geladen wird das alles erst, wenn man dorthin scrollt, und ohne WebGL steht dort ein Bild: Look, Preis und Termin funktionieren trotzdem.

### Von der Auswahl zum Termin

```mermaid
flowchart LR
    regeln["Öffnungszeiten, Feiertage,<br>Team, Dauer"] --> frei{{"Freie Zeiten<br>lib/termine.ts"}}
    demo["Demo:<br>simulierter Kalender"] --> quelle["Terminquelle<br>scripts/terminquelle.ts"]
    dienst["Echtbetrieb:<br>Buchungsdienst"] -.-> quelle
    quelle -- "Belegungen" --> frei
    frei --> auswahl["Leistung, Person,<br>Zeit, Kontakt"]
    auswahl -- "Buchung" --> quelle
    auswahl --> fertig(["Bestätigung<br>und Kalenderdatei"])
```

### Vom Commit zur Live-Demo

```mermaid
flowchart LR
    pr["Pull Request<br>oder Merge"] --> statisch["Format, Lint<br>und Typen"]
    pr --> unit["Unit-Tests<br>und npm audit"]
    pr --> e2e["Build und<br>Browser-Tests"]
    statisch --> tor{{"Alles grün?"}}
    unit --> tor
    e2e --> tor
    tor -- "auf main" --> pages["GitHub Pages<br>gleicher Build"]
    pages --> live["Prüfung der<br>Live-Seite"]
```

| Verzeichnis                | Inhalt                                                                  |
| -------------------------- | ----------------------------------------------------------------------- |
| `src/data/`                | Inhalte als JSON und das Schema, das sie prüft                          |
| `src/lib/`                 | Reine Funktionen: Inhalte, Kalender, freie Zeiten, Formate              |
| `src/components/sections/` | Eine Komponente je Bereich der Startseite                               |
| `src/components/layout/`   | Kopfzeile, Menü, Fußzeile, Angaben für Suchmaschinen, Textseiten        |
| `src/components/ui/`       | Wiederverwendbare Bausteine wie die Zwei-Klick-Lösung                   |
| `src/scripts/`             | Browser-Code in TypeScript, eine Datei je Funktion                      |
| `src/styles/`              | Design-Tokens und Grundlagen; alles andere steht bei der Komponente     |
| `src/pages/`               | Startseite, Impressum, Datenschutz, 404 und `robots.txt`                |
| `tests/`                   | Vitest für Daten und Formatierung, Playwright mit axe für echte Browser |

**Entscheidungen**

- **Natives zuerst.** Menü und Großansicht sind `<dialog>`-Elemente, das Wischen übernimmt CSS Scroll Snap. Fokus, `Esc` und Touch kommen damit vom Browser statt aus eigenem Code.
- **Kein UI-Framework.** Die Interaktionen brauchen keins. Jede Funktion ist ein kleines Modul.
- **Auswahlfelder bleiben Auswahlfelder.** Karten, Tage und Uhrzeiten der Buchung sind echte Radiobuttons. Pfeiltasten, Screenreader und Formulardaten funktionieren damit von selbst.
- **Rechnen getrennt von Anzeigen.** Freie Zeiten, Feiertage und Kalenderdatei sind reine Funktionen und ohne Browser testbar.
- **Bewegung ist Zugabe.** Inhalte werden nie aus- und eingeblendet, sondern nur verschoben. Bei „Bewegung reduzieren“ steht alles still, ohne WebGL erscheint ein Bild der Strähne. Ihre Shader übersetzt der Browser erst beim Hinscrollen, der Seitenaufruf bleibt davon unberührt. Ohne Grafikkarte steht das Haar still und wird erst gezeichnet, wenn das Scrollen ruht.
- **Fehler gehören in den Build.** Unbekannte Felder, fehlende Preise oder Bilder fallen vor der Veröffentlichung auf, nicht erst bei Besuchern.
- **Einwilligung vor Verbindung.** Externe Inhalte gibt es nur über einen einzigen Baustein, der das iframe erst nach dem Klick erzeugt.
- **Getestet wird, was live geht.** Die Browser-Tests laufen unter demselben Unterordner wie die Demo, und veröffentlicht wird genau dieser Build.

## Qualität

Jede Änderung durchläuft dieselben Prüfungen. `main` ist geschützt: Ohne zwei grüne Prüfläufe lässt sich nichts zusammenführen.

- **Statisch:** TypeScript in Astros strengster Stufe, typbasierte ESLint-Regeln samt Barrierefreiheit und Prettier
- **Unit-Tests:** Inhalte, Schema, Formate, Kalenderdatei, strukturierte Daten; Feiertage gegen eine fremde Quelle, freie Zeiten gegen eine zweite, unabhängige Berechnung
- **Browser-Tests:** Desktop, Tablet und Handy gegen den Produktions-Build; Fehler in der Konsole, fremde Verbindungen und tote Links lassen sie scheitern
- **Barrierefreiheit:** jede Seite in allen drei Größen automatisch gegen WCAG 2.2 AA (axe), dazu Menü, Großansicht, Absage-Rückfrage und jeder Schritt der Buchung
- **Größenbudget:** Die Startseite muss beim ersten Laden unter 700 KB bleiben, das JavaScript zum Start unkomprimiert unter 40 KB. Wo das Atelier gleich zu sehen ist, gelten 60 KB samt Haarmaschine
- **Lieferkette:** GitHub Actions auf Commits festgelegt, Dependabot und `npm audit`

### Messwerte

Lighthouse gegen den Produktions-Build auf einem lokalen Server, Version 2.0.0, 24. Dezember 2026. Angegeben ist jeweils der mittlere von fünf Durchgängen:

|         | Performance | Barrierefreiheit | Best Practices | SEO | Größtes Element sichtbar | Verschiebung | Übertragen |
| ------- | :---------: | :--------------: | :------------: | :-: | :----------------------: | :----------: | :--------: |
| Mobil   |     93      |       100        |      100       | 63  |          1,6 s           |      0       |   340 KB   |
| Desktop |     100     |       100        |      100       | 63  |          0,4 s           |      0       |   344 KB   |

Die mobile Leistung lag zwischen 83 und 99, weil andere Programme den Rechner beim Messen auslasteten. Bei SEO ist nur eine einzige Prüfung nicht bestanden: Lighthouse wertet die gewollte Sperre für Suchmaschinen als Mangel.

### Sicherheit und Datenschutz

Der Build enthält eine strikte Content Security Policy. Sie erlaubt nur eigene Skripte und Schriften und einzig Google Maps und YouTube als eingebettete Inhalte. Beim Seitenaufruf entsteht keine Verbindung zu Dritten, und es werden keine Cookies gesetzt. Nur wer in der Demo einen Termin bucht, findet ihn im lokalen Speicher des eigenen Browsers wieder. Look, Haarlänge und eine angefangene Auswahl merkt sich der Browser ohne Kontaktdaten, bis der Tab geschlossen wird.

Drei Einstellungen lassen sich nicht im HTML setzen. Empfohlen als HTTP-Header beim Hoster: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff` und `Content-Security-Policy: frame-ancestors 'none'`.

### Unterstützte Browser

Chrome und Edge ab 119, Firefox ab 121, Safari ab 16.5. Diese Grenzen folgen aus den verwendeten Webfunktionen; automatisch getestet wird mit Chromium.

### Bekannte Grenzen

- Die Feiertage gelten für Sachsen. Für ein anderes Bundesland `feiertagInSachsen` in `src/lib/kalender.ts` anpassen.
- TypeScript bleibt auf Version 6, weil `astro check` Version 7 noch nicht unterstützt.
- `overrides` in `package.json` hebt `css-select` unter `svgo` an und schließt damit eine Sicherheitslücke. Der Eintrag kann entfallen, sobald `svgo` nachzieht.
- `public/admin/config.yml` ist nur ein Ausgangspunkt für Decap CMS. Oberfläche und Anmeldung sind nicht eingerichtet.

## Für einen echten Salon verwenden

1. In `src/data/salon.json` den Schalter `demo` auf `false` setzen und die eigenen Angaben eintragen.
2. Die Stockfotos in `src/assets/images/` durch eigene Bilder ersetzen.
3. `npm run check:golive` ausführen, bis keine offenen Punkte mehr gemeldet werden.
4. Für Online-Termine einen [Buchungsdienst](./docs/buchungsdienst.md) anschließen.
5. `SITE_URL` auf die eigene Adresse setzen (siehe [`.env.example`](./.env.example)). Ein Unterordner wird automatisch berücksichtigt.
6. `npm run build` ausführen und `dist/` auf einen statischen Webhost legen.

> [!IMPORTANT]
> Impressum und Datenschutzerklärung sind Mustertexte. Ihre rechtliche Vollständigkeit kann kein Test prüfen.

## Mitwirken

Fehlerberichte und Ideen sind als [Issue](https://github.com/wm87/onepager-hair-design/issues/new/choose) willkommen. Für Codebeiträge:

1. Repository forken und einen Branch anlegen
2. Änderung samt Test umsetzen
3. `npm run verify` ausführen
4. Pull Request öffnen

Änderungen stehen im [Changelog](./CHANGELOG.md).

## Lizenz

Der Code steht unter der [MIT-Lizenz](./LICENSE). Das gilt auch für Logo, Zierlinie und Haarsträhne, die eigens für dieses Projekt entstanden sind.

**Ausgenommen sind die Bilder:** Die Stockfotos in `src/assets/images/` und die Ansichten in `docs/showcase/`, auf denen sie zu sehen sind, gehören nicht zur MIT-Lizenz. Für sie gelten die Bedingungen des jeweiligen Anbieters. Bei einer Weiterverwendung bitte durch eigene Bilder ersetzen.

Schriften (SIL Open Font License) und Icons von Lucide (ISC-Lizenz) werden als npm-Pakete eingebunden und behalten ihre eigenen Lizenzen.
