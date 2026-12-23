<div align="center">

<img src="public/favicon.svg" width="72" height="72" alt="">

# Hair Design DD

**Muster-Onepager für einen Friseursalon – schnell, barrierearm und ohne externe Dienste beim Seitenaufruf.**

[![CI](https://github.com/wm87/onepager-hair-design/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/wm87/onepager-hair-design/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/website?url=https%3A%2F%2Fwm87.github.io%2Fonepager-hair-design%2F&label=Demo&up_message=online&down_message=offline)](https://wm87.github.io/onepager-hair-design/)
[![Astro](https://img.shields.io/badge/Astro-7-ff5d01?logo=astro&logoColor=white)](https://astro.build)
[![TypeScript](https://img.shields.io/badge/TypeScript-strictest-3178c6?logo=typescript&logoColor=white)](./tsconfig.json)
[![Barrierefreiheit](https://img.shields.io/badge/WCAG_2.2_AA-automatisch_gepr%C3%BCft-15803d)](#qualität)
[![Lizenz](https://img.shields.io/badge/Lizenz-MIT-475569)](./LICENSE)

<a href="https://wm87.github.io/onepager-hair-design/"><img src="docs/live-demo.svg" width="248" height="52" alt="Live-Demo öffnen"></a>

[Bereiche](#die-bereiche) · [Schnellstart](#schnellstart) · [Inhalte pflegen](#inhalte-pflegen) · [Architektur](#architektur) · [Qualität](#qualität) · [Mitwirken](#mitwirken)

<a href="https://wm87.github.io/onepager-hair-design/"><img src="docs/showcase/titelbild.jpg" width="100%" alt="Hair Design DD auf Desktop, Tablet und Handy mit Startseite, Galerie und Preisliste"></a>

</div>

> [!NOTE]
> **Dies ist ein Demo-Projekt.** Der Salon, die Kontaktdaten und die Preise sind frei erfunden, die Personenfotos sind Stockfotos. Suchmaschinen sind ausgesperrt, siehe [Demo-Modus](#demo-modus).

## Warum Hair Design DD?

- **Schnell.** Fertiges HTML, Fotos als AVIF und WebP in passender Größe und nur rund 5 KB JavaScript für die ganze Seite.
- **Privat.** Schriften und Icons liegen auf dem eigenen Server. Google Maps und YouTube laden erst nach einem ausdrücklichen Klick.
- **Für alle bedienbar.** Tastatur, Maus, Touch und Screenreader, vom Handy bis zum großen Bildschirm. Inhalte und Preise funktionieren auch ohne JavaScript.
- **Einfach zu pflegen.** Alle Texte und Preise stehen in zwei Dateien. Ein Tippfehler stoppt den Build und nennt Datei, Feld und Grund.

## Die Bereiche

Jeder Bereich hat einen eigenen Direktlink in die Demo.

| Bereich                                                                   | Was er zeigt                                 | Besonderheit                                                    |
| ------------------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------- |
| [**Start**](https://wm87.github.io/onepager-hair-design/)                 | Angebot, Anruf-Schaltfläche, Öffnungszeiten  | Hauptbild lädt bevorzugt                                        |
| [**Team**](https://wm87.github.io/onepager-hair-design/#team)             | Mitarbeitende mit Foto und Schwerpunkt       | Einheitlicher Zuschnitt                                         |
| [**Leistungen**](https://wm87.github.io/onepager-hair-design/#leistungen) | Überblick über das Portfolio                 | Video optional, erst nach Klick                                 |
| [**Preise**](https://wm87.github.io/onepager-hair-design/#preise)         | Damen nach Haarlänge, Herren als Liste       | Filter; auf dem Handy beschriftete Blöcke statt breiter Tabelle |
| [**Galerie**](https://wm87.github.io/onepager-hair-design/#galerie)       | Arbeiten des Salons                          | Großansicht mit Wischen, Pfeiltasten und Vorschaubildern        |
| [**Kontakt**](https://wm87.github.io/onepager-hair-design/#kontakt)       | Adresse, Telefon, E-Mail, Formular und Karte | Verständliche Fehlermeldungen direkt am Feld                    |

<table>
  <tr>
    <td align="center" width="25%"><a href="https://wm87.github.io/onepager-hair-design/"><img src="docs/showcase/handy-start.jpg" alt="Startseite auf dem Handy mit Überschrift, Anruf-Schaltfläche und Schwerpunkten"></a><br><b>Start</b></td>
    <td align="center" width="25%"><a href="https://wm87.github.io/onepager-hair-design/"><img src="docs/showcase/handy-menue.jpg" alt="Geöffnetes Menü auf dem Handy mit allen Bereichen und Telefonnummer"></a><br><b>Menü</b></td>
    <td align="center" width="25%"><a href="https://wm87.github.io/onepager-hair-design/#preise"><img src="docs/showcase/handy-preise.jpg" alt="Preisliste auf dem Handy mit Filter nach Haarlänge und beschrifteten Preisen"></a><br><b>Preise</b></td>
    <td align="center" width="25%"><a href="https://wm87.github.io/onepager-hair-design/#galerie"><img src="docs/showcase/handy-galerie.jpg" alt="Großansicht eines Galeriebilds auf dem Handy mit Bildzähler und Vorschaubildern"></a><br><b>Galerie</b></td>
  </tr>
</table>

<details>
<summary><b>Desktop-Ansichten:</b> Start, Team, Leistungen, Preise, Galerie und Kontakt</summary>
<br>
<table>
  <tr>
    <td align="center" width="50%"><img src="docs/showcase/00-startseite.jpg" alt="Startseite auf dem Desktop mit Kontaktkarte neben dem Text"><br><b>Start</b></td>
    <td align="center" width="50%"><img src="docs/showcase/01-team.jpg" alt="Drei Teamkarten nebeneinander"><br><b>Team</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/showcase/02-leistungen.jpg" alt="Leistungen in drei Spalten"><br><b>Leistungen</b></td>
    <td align="center"><img src="docs/showcase/03-preise.jpg" alt="Damen- und Herrenpreise nebeneinander"><br><b>Preise</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/showcase/04-galerie.jpg" alt="Galerie mit sechs Bildern in drei Spalten"><br><b>Galerie</b></td>
    <td align="center"><img src="docs/showcase/05-kontakt.jpg" alt="Kontaktdaten, Formular und Kartenhinweis"><br><b>Kontakt</b></td>
  </tr>
</table>
</details>

### Bedienung per Tastatur

| Taste   | Wirkung                                                 |
| ------- | ------------------------------------------------------- |
| `Tab`   | Zuerst erscheint „Zum Inhalt springen“, dann das Menü   |
| `Enter` | Link oder Schaltfläche auslösen, Galeriebild vergrößern |
| `←` `→` | In der Großansicht blättern                             |
| `Esc`   | Menü oder Großansicht schließen, Fokus kehrt zurück     |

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

- [`src/data/salon.json`](./src/data/salon.json): Startbereich, Team, Galerie, Kontakt, Öffnungszeiten, Rechtliches
- [`src/data/leistungen.json`](./src/data/leistungen.json): Leistungen, Preise, Video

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

> [!TIP]
> `robots.txt` erlaubt das Lesen auch im Demo-Modus. Das ist Absicht: Nur wer die Seite lesen darf, sieht die `noindex`-Angabe.

## Architektur

### Vom Inhalt zur fertigen Seite

```mermaid
flowchart LR
    json["Texte, Preise<br>data/*.json"] --> schema{{"Zod-Schema<br>data/schema.ts"}}
    schema -. "Datei, Feld, Grund" .-> stop(["Build bricht ab"])
    schema --> content["Geprüfte Inhalte<br>lib/content.ts"]
    content --> komponenten["Komponenten<br>components/"]
    fotos["Originalfotos<br>assets/images/"] --> bilder["AVIF, WebP, JPEG<br>in vielen Größen"]
    bilder --> komponenten
    skripte["Browser-Code<br>scripts/"] --> komponenten
    komponenten --> html["Statisches HTML<br>mit CSS und CSP"]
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
| `src/lib/`                 | Reine Funktionen: Inhalte laden, formatieren, strukturierte Daten       |
| `src/components/sections/` | Eine Komponente je Bereich der Startseite                               |
| `src/components/layout/`   | Kopfzeile, Menü, Fußzeile, Angaben für Suchmaschinen, Textseiten        |
| `src/components/ui/`       | Wiederverwendbare Bausteine wie die Zwei-Klick-Lösung                   |
| `src/scripts/`             | Browser-Code in TypeScript, eine Datei je Funktion                      |
| `src/styles/`              | Design-Tokens und Grundlagen; alles andere steht bei der Komponente     |
| `src/pages/`               | Startseite, Impressum, Datenschutz, 404 und `robots.txt`                |
| `tests/`                   | Vitest für Daten und Formatierung, Playwright mit axe für echte Browser |

**Entscheidungen**

- **Natives zuerst.** Menü und Großansicht sind `<dialog>`-Elemente, das Wischen übernimmt CSS Scroll Snap. Fokus, `Esc` und Touch kommen damit vom Browser statt aus eigenem Code.
- **Kein UI-Framework.** Die wenigen Interaktionen brauchen keins. Jede Funktion ist ein kleines Modul.
- **Fehler gehören in den Build.** Unbekannte Felder, fehlende Preise oder Bilder fallen vor der Veröffentlichung auf, nicht erst bei Besuchern.
- **Einwilligung vor Verbindung.** Externe Inhalte gibt es nur über einen einzigen Baustein, der das iframe erst nach dem Klick erzeugt.
- **Getestet wird, was live geht.** Die Browser-Tests laufen unter demselben Unterordner wie die Demo, und veröffentlicht wird genau dieser Build.

## Qualität

Jede Änderung durchläuft dieselben Prüfungen. `main` ist geschützt: Ohne zwei grüne Prüfläufe lässt sich nichts zusammenführen.

- **Statisch:** TypeScript in Astros strengster Stufe, typbasierte ESLint-Regeln samt Barrierefreiheit und Prettier
- **Unit-Tests:** Inhalte, Schema, Preis- und Zeitformate, strukturierte Daten
- **Browser-Tests:** Desktop, Tablet und Handy gegen den Produktions-Build; Fehler in der Konsole, fremde Verbindungen und tote Links lassen sie scheitern
- **Barrierefreiheit:** jede Seite in allen drei Größen automatisch gegen WCAG 2.2 AA (axe), Menü und Großansicht auch geöffnet
- **Größenbudget:** Die Startseite muss beim ersten Laden unter 700 KB bleiben
- **Lieferkette:** GitHub Actions auf Commits festgelegt, Dependabot und `npm audit`

### Messwerte

Lighthouse gegen die Live-Demo, Stand 23. Dezember 2026:

|         | Performance | Barrierefreiheit | Best Practices | SEO | Größtes Element sichtbar | Übertragen |
| ------- | :---------: | :--------------: | :------------: | :-: | :----------------------: | :--------: |
| Mobil   |     92      |       100        |      100       | 63  |          1,4 s           |   307 KB   |
| Desktop |     100     |       100        |      100       | 63  |          0,4 s           |   233 KB   |

Bei SEO ist nur eine einzige Prüfung nicht bestanden: Lighthouse wertet die gewollte Sperre für Suchmaschinen als Mangel.

### Sicherheit und Datenschutz

Der Build enthält eine strikte Content Security Policy. Sie erlaubt nur eigene Skripte und Schriften und einzig Google Maps und YouTube als eingebettete Inhalte. Beim Seitenaufruf entsteht keine Verbindung zu Dritten, und es werden keine Cookies gesetzt.

Drei Einstellungen lassen sich nicht im HTML setzen. Empfohlen als HTTP-Header beim Hoster: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff` und `Content-Security-Policy: frame-ancestors 'none'`.

### Unterstützte Browser

Chrome und Edge ab 119, Firefox ab 114, Safari ab 16.5. Diese Grenzen folgen aus den verwendeten Webfunktionen; automatisch getestet wird mit Chromium.

### Bekannte Grenzen

- In Safari vor 26.2 zählt der Bildzähler der Großansicht beim Wischen nicht mit. Tasten und Vorschaubilder funktionieren.
- TypeScript bleibt auf Version 6, weil `astro check` Version 7 noch nicht unterstützt.
- `overrides` in `package.json` hebt `css-select` unter `svgo` an und schließt damit eine Sicherheitslücke. Der Eintrag kann entfallen, sobald `svgo` nachzieht.
- `public/admin/config.yml` ist nur ein Ausgangspunkt für Decap CMS. Oberfläche und Anmeldung sind nicht eingerichtet.

## Für einen echten Salon verwenden

1. In `src/data/salon.json` den Schalter `demo` auf `false` setzen und die eigenen Angaben eintragen.
2. Die Stockfotos in `src/assets/images/` durch eigene Bilder ersetzen.
3. `npm run check:golive` ausführen, bis keine offenen Punkte mehr gemeldet werden.
4. `SITE_URL` auf die eigene Adresse setzen (siehe [`.env.example`](./.env.example)). Ein Unterordner wird automatisch berücksichtigt.
5. `npm run build` ausführen und `dist/` auf einen statischen Webhost legen.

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

Der Code steht unter der [MIT-Lizenz](./LICENSE). Das gilt auch für Logo und Zierlinie, die eigens für dieses Projekt gezeichnet wurden.

**Ausgenommen sind die Bilder:** Die Stockfotos in `src/assets/images/` und die Ansichten in `docs/showcase/`, auf denen sie zu sehen sind, gehören nicht zur MIT-Lizenz. Für sie gelten die Bedingungen des jeweiligen Anbieters. Bei einer Weiterverwendung bitte durch eigene Bilder ersetzen.

Schriften (SIL Open Font License) und Icons von Lucide (ISC-Lizenz) werden als npm-Pakete eingebunden und behalten ihre eigenen Lizenzen.
