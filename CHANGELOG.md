# Changelog

## 2.0.3 – 25. Dezember 2026

### Geändert

- Hochkant auf dem Tablet zeigt die Galerie alle sechs Bilder auf einem Bildschirm. Vorher füllten zwei davon je einen ganzen.

### Behoben

- Auf schmalen Tablets brachen im Kontakt die E-Mail-Adresse und „So & Feiertage“ um. Jetzt steht jede Angabe in einer Zeile.

## 2.0.2 – 25. Dezember 2026

### Behoben

- Wer mit langsamer Verbindung einen Direktlink wie `#galerie` öffnete, landete manchmal zu tief. Die Seite springt jetzt sofort ans Ziel, statt beim Laden dorthin zu fahren.
- Die Leistungen werden beim Laden der Schrift nicht mehr niedriger.

## 2.0.1 – 25. Dezember 2026

### Behoben

- Manche Browser verschweigen, dass sie ohne Grafikkarte zeichnen. Dort stand die Seite sekundenlang, wenn man am Atelier vorbeifuhr. Die Strähne erkennt das jetzt und bleibt stehen.
- Kommt ein Gerät auch mit den wenigsten Haaren nicht mit, bleibt die Strähne nach wenigen Bildern stehen, statt die Seite aufzuhalten.

## 2.0.0 – 24. Dezember 2026

Aus der Haarsträhne ist ein Haaratelier geworden: Was man mit dem Haar macht, wird zum Look, zum Preis und zum Termin.

### Neu

- Die Strähne lässt sich schneiden: Ein Tipp genügt, die Enden fallen zu Boden, der Rest federt nach. Auf Knopfdruck wächst sie wieder.
- Dieselben Haare gehen fließend von glatt zu gewellt, gelockt und geflochten über. Zum Auftritt öffnet sich ein Zopf.
- Das Atelier nennt sofort Leistung, Preis, Dauer und den nächsten freien Termin. „Diesen Termin nehmen“ führt direkt zu den Kontaktdaten. Der Preis richtet sich nach der Haarlänge von heute, nicht nach dem Schnitt.
- „Farbe, Schneiden, Föhnen“ ist als ein gemeinsamer Termin buchbar.
- Die eigene Strähne begleitet die Buchung und hängt an der Bestätigung. „Als Bild sichern“ macht daraus eine Terminkarte für den Sperrbildschirm.
- Logo und Zierlinien tragen den gewählten Ton. In der Galerie wächst das angetippte Bild zur Großansicht heran.
- Die Haarlänge gilt für die ganze Seite: Atelier, Preisliste und Buchung fragen nur einmal. Look und Haarlänge überstehen auch das Neuladen.
- Auf dem Handy stehen Tag, Uhrzeit, Person und Preis noch einmal über den Kontaktdaten.

### Geändert

- Haarmaschine, Zeichnung und Terminkarte laden erst, wenn sie gebraucht werden. Auf langsamen Geräten passt sich die Strähne an.
- „lang“ heißt jetzt „bis 40 cm“ und „x-lang“ „über 40 cm“. Vorher trafen auf langes Haar beide Angaben zu.
- Auf hochkant gehaltenen Tablets hängt die Strähne groß und schräg im Bild. Auswahl und Preis stehen darunter nebeneinander, alles passt ohne Scrollen auf den Bildschirm.
- Die Startkarte nennt den nächsten freien Termin mit „ab“, weil nicht jede Leistung in die erste Lücke passt.

### Behoben

- Nach dem Neuladen war eine angefangene Buchung weg, und man landete ganz oben auf der Seite.
- Die Zurück-Geste blieb wirkungslos, wenn man zwischendurch woanders auf der Seite war oder einen gebuchten Termin ansah.
- Fehlermeldungen und die Bestätigung einer Absage standen außerhalb des Bildschirms.
- Der eben gewählte Tag war unter dem Zeiger kaum lesbar.
- Nach einem Wechsel der Person oder Leistung blieb der Kalender auf einem späteren Tag stehen, obwohl ein früherer frei war.
- Ein Doppelklick auf „Termin buchen“ öffnete sofort die Frage nach einer Absage.
- „Zurück“ reagierte bei unvollständiger E-Mail-Adresse erst auf den zweiten Klick.
- Die Rückfrage zum Absagen war auf schmalen Handys rechts abgeschnitten.
- „Termin bei …“ öffnete manchmal den Kalender der vorigen Leistung statt der Auswahl.
- Der Hinweis auf zwei Termine zur selben Zeit fehlte im letzten Schritt.
- Im Atelier ließ sich die Seite nicht mit zwei Fingern vergrößern.
- Auf Geräten ohne Grafikkarte stockte das Scrollen, wenn man am Atelier nur vorbeifuhr.
- Bei starker Vergrößerung war das große Bild der Galerie kleiner als seine Vorschau.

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
