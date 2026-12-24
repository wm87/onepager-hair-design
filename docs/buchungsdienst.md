# Buchungsdienst anschließen

Die Online-Terminvergabe arbeitet mit zwei Quellen:

| `endpoint` in `src/data/termine.json` | `"demo": true`                                     | `"demo": false`                |
| ------------------------------------- | -------------------------------------------------- | ------------------------------ |
| `null`                                | Simulierter Kalender im Browser, nichts übertragen | Terminvergabe ist ausgeblendet |
| HTTPS-Adresse                         | Echter Dienst                                      | Echter Dienst                  |

Ohne Dienst bestätigt die Website außerhalb der Demo also keine Termine, von denen der Salon nichts erfährt.

Freie Zeiten berechnet die Website selbst aus Öffnungszeiten, sächsischen Feiertagen, Arbeitstagen, Pausen, Dauer der Leistung und den Belegungen, die der Dienst liefert. Der Dienst braucht dafür zwei Aufrufe.

## Belegungen lesen

```http
GET {endpoint}/belegungen?von=2026-12-23&bis=2027-02-21
```

```json
{
  "belegt": [{ "mitglied": "sandy", "tag": "2026-12-28", "beginn": "10:00", "ende": "11:15" }]
}
```

`mitglied` ist die `id` aus `termine.json`. Alle Zeiten gelten in der Ortszeit des Salons (`Europe/Berlin`). Die Antwort enthält bewusst keine Angaben zu Kundinnen und Kunden.

Abgerufen wird erst, wenn jemand im Atelier einen Look wählt oder die Zeitauswahl öffnet, nicht schon beim Seitenaufruf. Uhrzeiten haben immer die Form `HH:MM`. Fehlt etwas, ist eine Uhrzeit unlesbar oder dauert die Antwort länger als 15 Sekunden, zeigt die Website keine Zeiten, sondern eine Meldung mit Telefonnummer und „Erneut versuchen“.

## Termin buchen

```http
POST {endpoint}/termine
Content-Type: application/json
```

```json
{
  "id": "7b0f6a52-3f0e-4a55-9d0c-2f6f0c1f9a11",
  "leistung": "farbe",
  "laenge": null,
  "farbe": "Kupfer",
  "mitglied": "sandy",
  "tag": "2026-12-28",
  "beginn": "11:30",
  "dauer": 90,
  "name": "Ada Beispiel",
  "email": "ada@example.com",
  "telefon": "",
  "notiz": ""
}
```

| Antwort | Verhalten der Website                                                    |
| ------- | ------------------------------------------------------------------------ |
| `2xx`   | Bestätigung mit Kalenderdatei                                            |
| `409`   | „Dieser Termin wurde gerade vergeben“, Belegungen werden neu geladen     |
| sonst   | Fehlermeldung mit Telefonnummer; alle Eingaben bleiben erhalten          |
| keine   | Hinweis, dass der Stand offen ist; ein neuer Versuch trägt dieselbe `id` |

## Pflichten des Dienstes

- **Jede Buchung selbst prüfen.** Die Berechnung im Browser ist Komfort, keine Sicherheit: Leistung, Dauer, Person und Verfügbarkeit müssen serverseitig stimmen, und gleichzeitige Buchungen dürfen sich nicht überschneiden.
- **Wiederholungen erkennen.** Bleibt eine Antwort aus, kann dieselbe Buchung noch einmal kommen. Sie trägt dann dieselbe `id`. Ist diese schon gebucht, mit `200` antworten, nicht mit `409`, und nichts neu anlegen.
- **CORS** für die Adresse der Website erlauben, für `GET` und `POST` mit `Content-Type: application/json`.
- **Missbrauch begrenzen**, zum Beispiel mit einer Obergrenze je IP-Adresse und einer Bestätigung per E-Mail.
- **Absagen** laufen über den Dienst oder per Telefon. Die Schaltfläche „Termin absagen“ gibt es nur in der Demo.

Die Content Security Policy nimmt die Adresse beim Build automatisch auf. Den Abschnitt „Online-Termine“ der Datenschutzerklärung (`rechtliches.datenschutz.onlineTermine` in `salon.json`) an den Dienst anpassen.
