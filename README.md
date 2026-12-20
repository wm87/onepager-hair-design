# Hair Design DD

### Eine digitale Salon-Präsenz mit Astro

Ein klar strukturierter Onepager für einen Friseursalon in Dresden: mit redaktionell pflegbaren Inhalten, interaktiver Preisliste, Bildergalerie und datensparsamen Medien-Facades. Die Website wird mit **Astro** als statische Website ausgeliefert – ohne clientseitiges UI-Framework.

| Framework | Ausgabe | Sprache | Laufzeit |
| --- | --- | --- | --- |
| Astro 7 | Statisches HTML, CSS und JavaScript | Deutsch | Node.js ≥ 22.23.4 |

---

## Überblick

- [Showcase](#showcase)
- [Aufbau der Website](#aufbau-der-website)
- [Technologie und Architektur](#technologie-und-architektur)
- [Warum Astro](#warum-astro)
- [Inhalte pflegen](#inhalte-pflegen)
- [Lokal entwickeln und bauen](#lokal-entwickeln-und-bauen)
- [Veröffentlichung und Go-live](#veröffentlichung-und-go-live)
- [Projektstruktur](#projektstruktur)

## Showcase

Die Seite führt Interessierte vom ersten Eindruck bis zur Kontaktaufnahme. Inhalte und Funktionen sind in eigenständige Astro-Komponenten gegliedert; wiederkehrende Daten liegen zentral in JSON-Dateien.

Die folgenden **Originalansichten der laufenden Website** zeigen den Hero-Teaser und alle zentralen Startseitenbereiche – nicht nur einzelne Inhaltsbilder. Screenshots sind direkt aus der lokalen Astro-Vorschau erstellt; die Inhalte entsprechen dem derzeitigen Datenstand des Projekts.

### Startseite und Teaser

[![Startseite von Hair Design DD mit Navigation, Hero-Teaser und Termin-Call-to-Action](./docs/showcase/00-startseite.jpg)](./docs/showcase/00-startseite.jpg)

### Die Bereiche im Detail

<table>
  <thead>
    <tr>
      <th scope="col">01 · Team</th>
      <th scope="col">02 · Leistungen</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><a href="./docs/showcase/01-team.jpg"><img src="./docs/showcase/01-team.jpg" alt="Team-Sektion mit drei Teamkarten" width="100%"></a></td>
      <td><a href="./docs/showcase/02-leistungen.jpg"><img src="./docs/showcase/02-leistungen.jpg" alt="Leistungsbereich mit Video-Facade und Angebotsliste" width="100%"></a></td>
    </tr>
    <tr>
      <th scope="col">03 · Preisliste</th>
      <th scope="col">04 · Galerie</th>
    </tr>
    <tr>
      <td><a href="./docs/showcase/03-preise.jpg"><img src="./docs/showcase/03-preise.jpg" alt="Interaktive Preisliste für Damen- und Herrenleistungen" width="100%"></a></td>
      <td><a href="./docs/showcase/04-galerie.jpg"><img src="./docs/showcase/04-galerie.jpg" alt="Galerie mit sechs Vorschaubildern in einem responsiven Raster" width="100%"></a></td>
    </tr>
    <tr>
      <th scope="col" colspan="2">05 · Kontakt und Anfahrt</th>
    </tr>
    <tr>
      <td colspan="2"><a href="./docs/showcase/05-kontakt.jpg"><img src="./docs/showcase/05-kontakt.jpg" alt="Kontaktbereich mit Adresse, Öffnungszeiten, Formular und Karten-Facade" width="100%"></a></td>
    </tr>
  </tbody>
</table>

| Bereich | Erlebnis und Funktion |
| --- | --- |
| **Einstieg** | Prägnante Positionierung, kurze Leistungsbeschreibung und direkte Aktionen für Anruf und Preisliste. |
| **Team** | Mitarbeitende mit Bild, Name und Rolle – aus strukturierten Daten aufgebaut. |
| **Leistungen** | Kompakter Überblick über das Portfolio und ein optionales Salonvideo. |
| **Preise** | Semantische Tabellen für Damen- und Herrenleistungen; Damenpreise lassen sich nach Haarlänge filtern. |
| **Galerie** | Bildraster mit bedienbarer Lightbox, Bildnavigation, Tastatursteuerung und Vorschau-Bildern. |
| **Kontakt** | Adresse, Telefonnummer, Öffnungszeiten, Kontaktformular und eine Karte, die erst nach Interaktion geladen wird. |
| **Rechtliches** | Separate Seiten für Impressum und Datenschutzhinweise mit gemeinsamem Layout. |

**Gestaltungsprinzip:** warme, helle Flächen treffen auf dunkle Kontrastbereiche; eine Serifenschrift für Überschriften ergänzt die sachliche Sans-Serif-Lauftextschrift. Die Gestaltung bleibt über Komponenten, Design-Tokens und responsive Styles konsistent.

## Aufbau der Website

### Navigation und Einstieg

Die globale Navigation bietet Anker zu den zentralen Onepager-Sektionen und einen direkten Telefon-Call-to-Action. Für kleinere Displays steht eine separate mobile Navigation bereit. Der Hero-Bereich stellt Salon, Angebot und nächste Schritte in den Vordergrund.

### Team

Die Teamkarten werden aus `team.mitglieder` in `src/data/salon.json` erzeugt. Bildpfad, Alternativtext, Name und Rollenbeschreibung bleiben dadurch unabhängig vom Markup pflegbar.

### Leistungen und Video

`src/data/leistungen.json` enthält die Leistungsübersicht und die konfigurierbaren Texte des Bereichs. Das YouTube-Video wird nicht automatisch eingebettet: Erst nach einem Klick wird der Player von `youtube-nocookie.com` angefordert.

### Preisliste

Die Preise für Damen und Herren werden aus strukturierten Daten zu Tabellen aufgebaut. Ein kleiner, direkt an der Komponente gebündelter Browser-Script-Teil filtert die Damenpreise nach Haarlänge. Geldbeträge werden mit `Intl.NumberFormat` im deutschen Euro-Format ausgegeben.

### Galerie

Die Bilder, Alternativtexte und Beschriftungen stammen aus `src/data/salon.json`. Die Lightbox unterstützt Vor-/Zurück-Navigation, Vorschaubilder, Escape- und Pfeiltasten sowie die Rückgabe des Fokus an das zuvor ausgewählte Bild.

### Kontakt und externe Dienste

Kontaktdaten und Öffnungszeiten werden aus den Salon-Daten übernommen. Die Karte wird erst nach einer bewussten Aktion in ein iframe geladen. Das Kontaktformular enthält clientseitige Eingabeprüfungen; ein Versand erfolgt erst, wenn ein funktionsfähiger Formular-Endpunkt konfiguriert wurde.

### Impressum und Datenschutz

`/impressum` und `/datenschutz` sind eigenständige Astro-Routen. Die Texte werden aus `src/data/salon.json` gelesen und beim Build strukturell validiert. Eine Schema-Prüfung ersetzt keine fachliche oder rechtliche Prüfung der Inhalte.

## Technologie und Architektur

| Technologie | Einsatz im Projekt |
| --- | --- |
| **Astro 7** | Seitenrouting, Komponenten, Layouts und statischer Produktions-Build. |
| **Vite** | Von Astro integrierte Entwicklungs- und Build-Infrastruktur. |
| **TypeScript 6** | Typisierung der Datenmodelle, Preisformatierung und interaktiver Komponenten-Scripts. |
| **Zod 4** | Laufzeitvalidierung der JSON-Inhalte während der Seitengenerierung. |
| **JSON** | Zentrale Datenquelle für Leistungen, Preise, Team, Galerie, Kontakt und Rechtstexte. |
| **CSS** | Responsives Styling, Design-Tokens und getrennte Styles für Galerie, Rechtstexte und Medien-Facades. |
| **Vanilla JavaScript** | Kleine, gezielte Interaktionen ohne zusätzliches UI-Framework. |
| **`@astrojs/check`** | Astro- und TypeScript-Diagnostik über `npm run check`. |

### Datenfluss

1. Seiten importieren die benötigten JSON-Dateien aus `src/data/`.
2. `src/data/schema.ts` beschreibt und validiert die erwartete Datenstruktur mit Zod.
3. Astro-Komponenten erhalten typisierte Daten und erzeugen daraus HTML.
4. `npm run build` schreibt die fertigen Seiten und Assets in `dist/`.

So bleiben Inhaltsänderungen weitgehend von Layout- und Komponentenänderungen getrennt. Fehlerhafte Pflichtfelder werden beim Build sichtbar, statt unbemerkt in der veröffentlichten Ausgabe zu landen.

## Warum Astro

Astro passt zu einer überwiegend inhaltsorientierten Salon-Website: Die Seiten können vorab als HTML erzeugt und ohne dauerhaften Server ausgeliefert werden.

- **Schnelle Auslieferung:** Vorgerendertes HTML reduziert die Arbeit im Browser und vermeidet ein clientseitig gerendertes App-Shell als Voraussetzung für den Seiteninhalt.
- **Wenig JavaScript:** Interaktivität wird dort ergänzt, wo sie gebraucht wird – etwa beim Preisfilter oder in der Lightbox.
- **Komponenten statt Monolith:** Navigation, Layout und Inhaltsbereiche sind getrennt und gezielt wiederverwendbar.
- **Einfaches Hosting:** Der Produktionsordner `dist/` kann auf einem statischen Webhost bereitgestellt werden.
- **Build-Zeit-Prüfungen:** Astro Diagnostics und Zod-Validierung helfen, technische Fehler und fehlerhafte Inhaltsdaten früh zu erkennen.
- **Kein unnötiger Framework-Overhead:** Für die vorhandenen Interaktionen wird kein zusätzliches React-, Vue- oder Svelte-Runtime-Bundle benötigt.

Astro garantiert allein weder eine bestimmte Lighthouse-Bewertung noch rechtliche Konformität. Ladezeit, Barrierefreiheit und Datenschutz hängen auch von Inhalten, Medien, Hosting und Konfiguration ab.

## Inhalte pflegen

### Datenquellen

- **`src/data/leistungen.json`** – Leistungen, Kategorien, Preise und Texte des Leistungsbereichs.
- **`src/data/salon.json`** – Team, Galerie, Kontakt, Öffnungszeiten, Impressum und Datenschutz.
- **`src/data/schema.ts`** – Zod-Schemas und daraus abgeleitete TypeScript-Typen.
- **`public/img/`** – Direkt ausgelieferte Bilder, Logos und Grafiken.

### Neuen Galerieeintrag ergänzen

1. Bilddatei in `public/img/galerie/` ablegen.
2. Ein Objekt mit `src`, aussagekräftigem `alt` und `beschriftung` in `galerie.bilder` in `src/data/salon.json` hinzufügen.
3. `npm run check` und `npm run build` ausführen.

Für Teammitglieder und Preise gilt dasselbe Prinzip: Daten im passenden JSON-Bereich ergänzen; die Komponenten übernehmen die Darstellung.

### CMS-Konfiguration

Unter `public/admin/config.yml` liegt eine Decap-CMS-Konfiguration als Ausgangspunkt. Sie enthält derzeit einen Platzhalter für das GitHub-Repository. Ein vollständig einsatzbereites CMS setzt zusätzlich ein korrekt konfiguriertes Repository, Authentifizierung und das passende Admin-Frontend voraus; die Konfiguration allein aktiviert keinen redaktionellen Zugang.

## Lokal entwickeln und bauen

### Voraussetzungen

- Node.js **22.23.4 oder neuer** (siehe `engines` in `package.json`)
- npm

### Installation

Im Projektverzeichnis:

```bash
npm ci
```

`npm ci` installiert die im Lockfile festgehaltenen Versionen reproduzierbar.

### Entwicklungsserver

```bash
npm run dev
```

Astro stellt die Website standardmäßig unter `http://localhost:4321/` bereit.

### Qualitätssicherung und Build

```bash
npm run check
npm run build
npm run preview
```

- `npm run check` führt die Astro- und TypeScript-Diagnostik aus.
- `npm run build` validiert die beim Build verwendeten Daten und erzeugt die statische Ausgabe in `dist/`.
- `npm run preview` startet eine lokale Vorschau des Produktions-Builds.

## Veröffentlichung und Go-live

Eine Veröffentlichung ist erst sinnvoll, wenn alle projektspezifischen Angaben geprüft und die Integrationen eingerichtet wurden.

- [ ] Musterangaben in `src/data/salon.json` durch echte und freigegebene Kontakt-, Team- und Rechtsdaten ersetzen.
- [ ] Leistungen, Preise und Gültigkeitshinweise in `src/data/leistungen.json` fachlich bestätigen.
- [ ] `DEINE_VIDEO_ID` durch eine gültige YouTube-ID ersetzen oder den Video-Bereich entfernen.
- [ ] Für das Kontaktformular einen erreichbaren Endpunkt konfigurieren und den tatsächlichen Versand testen. Ohne Endpunkt wird keine Nachricht zugestellt.
- [ ] Karten-URL, Datenschutzhinweise und die Einbindung externer Ressourcen überprüfen.
- [ ] Nutzungsrechte und passende Alternativtexte für alle Bilder prüfen.
- [ ] `npm run check` und `npm run build` vor der Veröffentlichung erfolgreich ausführen.

**Datenschutz-Hinweis:** Karte und YouTube-Player werden erst nach Nutzerinteraktion eingebunden. Google Fonts und Font Awesome werden dagegen über externe Anbieter geladen; diese Verbindungen sollten bei der Datenschutz- und Hosting-Konfiguration berücksichtigt werden.

## Projektstruktur

```text
.
├── public/
│   ├── admin/                 # CMS-Konfiguration (noch nicht vollständig aktiviert)
│   └── img/                   # Statische Bilder und Grafiken
├── src/
│   ├── components/            # Navigation, Sektionen, Facades und wiederverwendbare Blöcke
│   ├── data/                  # JSON-Inhalte und Zod-Schemas
│   ├── layouts/               # Gemeinsame Seitenlayouts
│   ├── lib/                   # Hilfsfunktionen, z. B. Preisformatierung
│   ├── pages/                 # /, /impressum und /datenschutz
│   └── styles/                # Globale und bereichsspezifische Stylesheets
├── astro.config.mjs
├── package.json
├── package-lock.json
└── tsconfig.json
```

`dist/` wird beim Build erzeugt und ist kein Quellcode-Verzeichnis.

## Lizenz

Im aktuellen Projektstand liegt keine `LICENSE`-Datei vor. Vor einer Veröffentlichung oder Weitergabe sollte die gewünschte Lizenz festgelegt und im Repository ergänzt werden.
