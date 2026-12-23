# Hair Design DD

[![CI](https://github.com/wm87/onepager-hair-design/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/wm87/onepager-hair-design/actions/workflows/ci.yml)

**[→ Live-Demo ansehen](https://wm87.github.io/onepager-hair-design/)**

Muster-Onepager für einen Friseursalon, gebaut mit **Astro 7** als vollständig statische Website: schnell, barrierearm, ohne externe Dienste beim Seitenaufruf.

> [!NOTE]
> **Dies ist ein Demo-Projekt.** Der Salon, die Kontaktdaten und die Preise sind frei erfunden, die Personenfotos sind Stockfotos. Suchmaschinen sind ausgesperrt, siehe [Demo-Modus](#demo-modus).

[![Startseite von Hair Design DD, Klick öffnet die Live-Demo](./docs/showcase/00-startseite.jpg)](https://wm87.github.io/onepager-hair-design/)

| Team                                                                | Leistungen                                                                            | Preise                                                                    |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [![Team](./docs/showcase/01-team.jpg)](./docs/showcase/01-team.jpg) | [![Leistungen](./docs/showcase/02-leistungen.jpg)](./docs/showcase/02-leistungen.jpg) | [![Preise](./docs/showcase/03-preise.jpg)](./docs/showcase/03-preise.jpg) |

| Galerie                                                                      | Kontakt                                                                      |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [![Galerie](./docs/showcase/04-galerie.jpg)](./docs/showcase/04-galerie.jpg) | [![Kontakt](./docs/showcase/05-kontakt.jpg)](./docs/showcase/05-kontakt.jpg) |

## Schnellstart

Voraussetzung: Node.js ≥ 22.23.4 (empfohlen: Version aus `.nvmrc`).

```bash
npm ci
npm run dev
```

Die Website läuft dann unter <http://localhost:4321>.

## Befehle

| Befehl                            | Zweck                                                           |
| --------------------------------- | --------------------------------------------------------------- |
| `npm run dev`                     | Entwicklungsserver                                              |
| `npm run build`                   | Produktions-Build nach `dist/`                                  |
| `npm run preview`                 | Build lokal ansehen (nur hier ist die CSP aktiv)                |
| `npm run verify`                  | Alle Prüfungen: Format, Lint, Typen, Unit- und Browser-Tests    |
| `npm run lint` / `lint:fix`       | ESLint inklusive Barrierefreiheits-Regeln                       |
| `npm run format` / `format:check` | Prettier                                                        |
| `npm run check`                   | Astro- und TypeScript-Diagnose                                  |
| `npm run test`                    | Unit-Tests (Vitest)                                             |
| `npm run test:e2e`                | Browser-Tests (Playwright, nutzt lokal das installierte Chrome) |
| `npm run check:golive`            | Listet verbliebene Platzhalter vor der Veröffentlichung         |

## Inhalte pflegen

Alle Texte, Preise und Kontaktdaten stehen in zwei Dateien. Jede Angabe gibt es genau einmal; Kopfzeile, Hero, Kontakt, Impressum, Datenschutz und Suchmaschinendaten lesen aus derselben Quelle.

- `src/data/salon.json` – Hero, Team, Galerie, Kontakt, Öffnungszeiten, Rechtliches
- `src/data/leistungen.json` – Leistungen, Preise, Video

Die Daten werden beim Build gegen `src/data/schema.ts` geprüft. Fehlt etwas oder ist ein Feld falsch geschrieben, bricht der Build mit Datei, Feld und Grund ab.

**Neues Galeriebild:** Foto in `src/assets/images/galerie/` ablegen und in `salon.json` unter `galerie.bilder` eintragen:

```json
{
  "id": "gal-07",
  "bild": "galerie/galerie-07.jpg",
  "alt": "Beschreibung der Frisur",
  "beschriftung": "Kundin 7"
}
```

Größen und moderne Formate (AVIF, WebP) entstehen beim Build automatisch.

**Video aktivieren:** YouTube-ID (11 Zeichen) bei `bereich.video.videoId` eintragen. Bei `null` ist der Videobereich ausgeblendet.

**Kontaktformular:** Ohne Endpunkt (`null`) öffnet das Formular das E-Mail-Programm mit vorbereiteter Nachricht. Mit einer HTTPS-Adresse bei `kontakt.formular.endpoint` sendet es per `POST` (`FormData`) an diesen Dienst; die CSP wird automatisch angepasst.

## Architektur

```text
src/
├── assets/        Logo, Ornament und Originalfotos (werden beim Build optimiert)
├── components/
│   ├── layout/    Kopfzeile, Menü, Fußzeile, SEO, Textseiten
│   ├── sections/  Sektionen der Startseite
│   └── ui/        Wiederverwendbare Bausteine
├── config/        Navigation
├── data/          Inhalte (JSON) und Zod-Schema
├── layouts/       HTML-Grundgerüst
├── lib/           Reine Funktionen: Inhalte laden, Formatierung, strukturierte Daten
├── pages/         Routen, inklusive 404 und robots.txt
├── scripts/       Browser-Code (TypeScript, je Funktion eine Datei)
└── styles/        Design-Tokens und globale Grundlagen
tests/
├── unit/          Schema, Formatierung, strukturierte Daten
└── e2e/           Seiten, Barrierefreiheit, Interaktionen, Größenbudget
```

Grundsätze:

- **Natives zuerst:** Menü und Galerie nutzen `<dialog>`, Wischen läuft über CSS Scroll Snap. Es gibt kein UI-Framework.
- **Funktioniert auch ohne JavaScript:** Inhalte, Preise und Galeriebilder bleiben erreichbar.
- **Styles bei der Komponente:** `global.css` enthält nur Tokens, Reset und geteilte Bausteine.

## Datenschutz und Sicherheit

- Schriften und Icons liegen auf dem eigenen Server; beim Seitenaufruf wird keine Verbindung zu Dritten aufgebaut. Ein Browser-Test stellt das sicher.
- Google Maps und YouTube werden erst nach ausdrücklichem Klick geladen.
- Eine strikte Content Security Policy wird beim Build als `<meta>`-Element erzeugt.
- Empfohlen als HTTP-Header beim Hoster, weil sie sich nicht im HTML setzen lassen: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff` und `Content-Security-Policy: frame-ancestors 'none'`.

## Demo-Modus

Der Schalter `demo` am Anfang von `src/data/salon.json` steuert alles gemeinsam:

|                                 | `"demo": true` (Standard)               | `"demo": false`              |
| ------------------------------- | --------------------------------------- | ---------------------------- |
| Suchmaschinen                   | ausgesperrt (`noindex` auf jeder Seite) | erlaubt, mit Canonical-Links |
| Sitemap und strukturierte Daten | keine                                   | vorhanden                    |
| Hinweis in der Fußzeile         | sichtbar                                | keiner                       |

`robots.txt` erlaubt das Lesen auch im Demo-Modus. Das ist Absicht: Nur wenn Suchmaschinen die Seite lesen dürfen, sehen sie die `noindex`-Angabe.

## Bereitstellung der Demo

Die Demo läuft auf GitHub Pages. Jeder Merge nach `main` veröffentlicht sie automatisch, gesteuert von `.github/workflows/ci.yml`:

1. Format, Lint, Typen, Unit-Tests und Sicherheitsprüfung laufen parallel zum Build mit Browser-Tests.
2. Nur wenn beides besteht, wird genau der getestete Build veröffentlicht.
3. Zum Schluss wird geprüft, ob die Live-Seite erreichbar und für Suchmaschinen gesperrt ist.

Die Adresse steht dort in `SITE_URL`. Der Unterordner daraus wird automatisch zum Basispfad der Website, und die Browser-Tests laufen unter demselben Pfad.

## Veröffentlichung für einen echten Salon

1. In `src/data/salon.json` den Schalter `demo` auf `false` setzen.
2. `npm run check:golive` ausführen und alle offenen Punkte erledigen.
3. `SITE_URL` in der Build-Umgebung setzen (siehe `.env.example`).
4. `npm run build` ausführen und `dist/` auf einen statischen Webhost legen.

Nicht automatisch prüfbar sind die rechtliche Vollständigkeit von Impressum und Datenschutzerklärung, die Bildrechte sowie die fachliche Richtigkeit der Preise.

## Hinweise zu Abhängigkeiten

- **TypeScript 6:** `astro check` unterstützt TypeScript 7 noch nicht.
- **`overrides` in `package.json`:** hebt `css-select` unter `svgo` an und schließt damit eine Sicherheitslücke in `domutils`. Kann entfallen, sobald `svgo` nachzieht.
- **`public/admin/config.yml`:** Ausgangspunkt für Decap CMS. Ein Admin-Frontend und eine Anmeldung sind nicht eingerichtet.

## Lizenz

Der Code steht unter der [MIT-Lizenz](./LICENSE) und darf frei verwendet, verändert und weitergegeben werden. Das gilt auch für Logo und Zierlinie, die eigens für dieses Projekt gezeichnet wurden.

**Ausgenommen sind die Bilder:** Die Stockfotos in `src/assets/images/` und die Screenshots in `docs/showcase/`, auf denen sie zu sehen sind, gehören nicht zur MIT-Lizenz. Für sie gelten die Bedingungen des jeweiligen Anbieters. Bei einer Weiterverwendung bitte durch eigene Bilder ersetzen.

Schriften (SIL Open Font License) und Icons von Lucide (ISC-Lizenz) werden als npm-Pakete eingebunden und behalten ihre eigenen Lizenzen.
