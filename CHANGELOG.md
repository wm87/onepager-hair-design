# Changelog

## 1.2.0 – 23. Dezember 2026

Die Online-Terminvergabe wurde von Anfang bis Ende geprüft. Freie Zeiten und Feiertage stimmten mit unabhängigen Gegenproben überein, der Ablauf drumherum hatte Lücken.

### Neu

- Feiertage und Schließtage stehen mit Namen im Kalender. Startkarte, Kontakt und Fußzeile nennen „So & Feiertage geschlossen“, und am Tag davor steht dort „Morgen haben wir zu“.
- Gebuchte Termine bleiben beim Buchen eines weiteren erreichbar. Überschneiden sich zwei, gibt es einen Hinweis.
- Die Zurück-Geste des Browsers führt in der Buchung einen Schritt zurück.
- Nach „Termin bei …“ steht die Wunschperson gleich über den Leistungen. Was sie nicht anbietet, ist gekennzeichnet.
- Die Auswahl ist auch im Kontrastmodus des Betriebssystems erkennbar.

### Behoben

- Bei lange offener Seite ließ sich eine bereits vergangene Uhrzeit buchen.
- Zwei offene Tabs konnten dieselbe Zeit buchen, und der erste Termin ging dabei verloren.
- Die Zurück-Geste verließ die Seite und verwarf alle Eingaben.
- „Termin absagen“ löschte ohne Rückfrage.
- Ein Klick auf „Termin buchen“ oder „Nachricht senden“ ging ins Leere, wenn im selben Moment eine Fehlermeldung erschien.
- Ein Name aus Leerzeichen und Adressen wie `a@b` wurden angenommen.
- Lange Behandlungen galten an jedem Tag als „fast voll“.
- Die Startkarte zeigte nach dem Buchen weiter die eben vergebene Zeit.
- Über den Direktlink `#farbe` blieb die Haarsträhne manchmal unsichtbar.
- Die Zierlinie unter den Überschriften begann auf dem Handy links vom Text.
- Die Überschrift über der Haarsträhne brach auf dem Tablet in vier kurze Zeilen um.
- In flachen Fenstern und auf quer gehaltenen Handys lag Text auf den Haaren. Die Strähne sucht sich jetzt den freien Platz.
- Unlesbare Antworten eines Buchungsdienstes hätten als „frei“ gegolten. Ausfälle lassen sich jetzt mit einem Klick erneut versuchen.

## 1.1.0 – 23. Dezember 2026

### Neu

- Online-Terminvergabe in vier Schritten mit Kalender, Feiertagen, Pausen, Dauer je Haarlänge und Kalenderdatei. In der Demo simuliert, für den Echtbetrieb gibt es eine beschriebene Schnittstelle.
- Farbbereich mit einer beweglichen Haarsträhne zum Kämmen und Umfärben. Die Wunschfarbe geht mit in die Buchung.
- Der Startbereich nennt den nächsten freien Termin und ob der Salon gerade geöffnet ist. Das Startbild ist unverändert.
- Team, Leistungen und Farben führen direkt in den passenden Schritt der Buchung.

### Geändert

- Große Überschriften mit Einleitung daneben, Leistungen als Liste mit Preis und Dauer, Galerie über die ganze Breite, neue Fußzeile.
- Bildunterschriften der Galerie nennen die Frisur statt „Kundin 1“.
- Inhalte gleiten beim Scrollen an ihren Platz, außer bei „Bewegung reduzieren“.
- Firefox wird ab Version 121 unterstützt (vorher 114).

### Behoben

- Auf kurzen Seiten wie der Fehlerseite endete die Fußzeile mitten im Fenster.
- Bei Fensterbreiten um 900 Pixel und auf sehr schmalen Handys überlappten sich Teile der Kopfzeile.
- Im letzten Schritt der Buchung rutschte „Termin buchen“ auf dem Handy in eine zweite Zeile.
- Auf dem Handy lag das Ende der Einleitung im Farbbereich auf der Haarsträhne. Sie richtet sich jetzt nach dem freien Platz.
- Der Hinweis, wann der Salon wieder öffnet, brach mitten im Satz um.
- In der Karte auf dem Startbild standen Tag und Uhrzeit der Öffnungszeiten weit auseinander.

## 1.0.0 – 23. Dezember 2026

Die Website wurde technisch von Grund auf neu aufgebaut. Der Look blieb erhalten.

### Neu

- Live-Demo unter <https://wm87.github.io/onepager-hair-design/>, veröffentlicht nach jedem erfolgreichen Prüflauf auf `main`.
- Demo-Modus: ein Schalter für Suchmaschinen-Sperre und Hinweis in der Fußzeile.
- Großansicht der Galerie mit Wischen, Pfeiltasten, Bildzähler und Vorschaubildern.
- Eigene Fehlerseite, strukturierte Daten, Sitemap und Vorschaubild für geteilte Links.
- Link „Route planen“ und E-Mail-Adresse im Kontaktbereich.
- Unit- und Browser-Tests, Barrierefreiheitsprüfung, CI und Dependabot.
- MIT-Lizenz für den Code; Stockfotos sind ausgenommen.

### Behoben

- Auf dem Handy waren die Preise für „lang“ und „x-lang“ abgeschnitten.
- Impressum und Datenschutz hatten auf dem Handy keine Navigation.
- Das Kontaktformular bedankte sich für Nachrichten, die nie verschickt wurden.
- Schriften und Icons kamen bei jedem Aufruf von fremden Servern, obwohl der Datenschutztext etwas anderes sagte.
- Auf Tablets verdeckte die Kontaktkarte das Gesicht auf dem Startfoto.
- Beim Sprung zu einem Bereich blieb ein Streifen des vorherigen sichtbar.
- Das Browser-Symbol zeigte noch das Logo von Astro.
- In Safari vor 26.2 zählte der Bildzähler der Galerie beim Wischen nicht mit.

### Geändert

- Alle Inhalte stehen in zwei Dateien und werden beim Build streng geprüft.
- Fotos werden als AVIF und WebP in passenden Größen ausgeliefert. Die Startseite wiegt auf dem Handy rund 0,3 statt 2,5 MB.
- Logo und Zierlinie wurden eigens für dieses Projekt neu gezeichnet.
- Sprungziele heißen kürzer, zum Beispiel `#team` statt `#teamAnker`.
- Menü und Großansicht nutzen native Dialoge.
