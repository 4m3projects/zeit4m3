# Zeit4M3

Uhr, Weltuhr, Stoppuhr, Timer, Browser-Wecker und Kalender. Statische Website im Stil von Rechner4M3, ohne Konto und ohne Zeitserver. Die Uhr verwendet Gerätezeit und die Zeitzonen des Browsers. Städte, Bundesland und Kalenderfilter bleiben lokal gespeichert. Timer und Stoppuhr sind eigene Ansichten. Die zuletzt eingegebene Timerdauer und Weckzeit bleiben beim Neuladen erhalten. Gestellte Wecker bleiben nach dem Neuladen im selben Tab erhalten und behalten ihre ursprüngliche Zielzeit. Ein Browser kann nach dem Neuladen einen Tipp zur Tonfreigabe verlangen. Timer und laufende Stoppuhren werden beim gewöhnlichen Neuladen nicht wieder gestartet; beim Sprachwechsel im gleichen Tab laufen sie nach Möglichkeit weiter. Die Timer-Schnellauswahl trägt nur die Dauer ein und startet nichts automatisch.

Der Wecker unterstützt mehrere einmalige Browseralarme mit Restzeit, Datum und einzeln entfernbaren Einträgen. „Jetzt übernehmen“ füllt die Uhrzeit ein, ohne einen Alarm zu stellen. Die Signal-Einstellungen gelten für alle Wecker. Browseralarme sind kein Ersatz für den Systemwecker. Timer und Wecker haben getrennte, lokal gespeicherte Einstellungen für Lautstärke und Signaldauer (einmal kurz oder bis zum Ausschalten). Der Testton spielt immer nur kurz. Ein laufendes Signal lässt sich auch auf einer anderen Ansicht in der Hinweisleiste ausschalten. Der Browser muss die Seite weiterhin ausführen. Absolute Zeitziele vermeiden Zählfehler bei gedrosselten Tabs, garantieren aber keine pünktliche Wiedergabe im Hintergrund.

Zeiteingabe: Zahlen direkt eingeben oder auf Touchscreens nach oben und unten wischen. Nach einem schnellen Wisch läuft der Wert kurz nach und bremst ab. Die Plus- und Minustasten ändern bei kurzem Tippen einen Schritt und wiederholen beim Halten. Die Zeiteinheiten laufen einzeln um (z. B. 59 → 00).

## Stoppuhr und Teilen

Ein Zurücksetzen speichert den fertigen Durchlauf lokal mit seinen Runden. Über „Beschriftung hinzufügen“ lässt sich optional vor oder während der Messung ein Text eintragen. Im aufgeklappten Verlauf kann er geändert oder entfernt werden. Beim Teilen sind Beschriftungen standardmäßig aus und werden nur auf Wunsch in den Link aufgenommen. Der Verlauf kann separat gelöscht werden. „Teilen“ im Kopf der Seite gibt die gewählte Ansicht und ihren Stand als Link weiter, ohne Serverablage oder Verschlüsselung. Der Link ist auf 2.000 Zeichen begrenzt; längere Stände werden nicht gekürzt. Stoppuhr und Timer werden pausiert angezeigt. Geteilte Weckzeiten sind nur eine Vorschau und klingeln nicht. Ein geteilter Stoppuhr-Stand überschreibt nicht den eigenen gespeicherten Verlauf.

## Zeitzonenkarte

Die beim Aufruf der Weltuhr geladene Karte bietet eine visuelle Auswahl geografischer IANA-Zeitzonen. Die Grenzen sind vereinfacht; sie eignen sich nicht für Grenzentscheidungen einzelner Orte. Die Uhrzeiten und der UTC-Versatz kommen aus dem Browser, einschließlich Sommerzeit. Ein UTC-Abstand in der Legende hebt alle momentan passenden Regionen hervor. Auf Touchscreens lässt sich die Karte mit zwei Fingern vergrößern.

Daten: [Timezone Boundary Builder 2026f](https://github.com/evansiroky/timezone-boundary-builder/releases/tag/2026f) und [© OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright). Die vereinfachte abgeleitete Datenbank `world-time-zones.json` steht unter [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Mit dem Release-Archiv `timezones.geojson.zip` und installiertem Shapely lässt sie sich über `python scripts/build-zone-map.py <ZIP>` erzeugen.

## Kalenderdaten

Mondphasen und Sonnenzeiten sind standardmäßig ausgeblendet. Die Berechnung läuft lokal mit [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT, unverändert aus Commit `865d3da7d8112bbc7911238052c6af4aaf877181`). Uhrzeiten gelten für `Europe/Berlin`; bei Sonnenzeiten wird der gewählte Stadtmittelpunkt verwendet. Ohne aktivierte Astronomie-Optionen wird die Bibliothek nicht geladen.

- Kalender und Ferienübersicht verwenden die in `ferien-archiv.json` hinterlegten amtlichen PDF-Übersichten für 2021/22 bis 2027/28 (alle 16 Länder). Pro Schuljahr stehen Quelle und Dokumentstand in den Daten. Die konkreten Daten für bewegliche Ferientage und Insel-Sonderregeln bleiben bei den Schulen bzw. Ländern. Einzeltage aus der KMK-Tabelle sind enthalten.
- Datenformat: ISO-Datum, exklusiver Endtag, KMK-Feriengruppe. Für die Übersicht wird der letzte Ferientag inklusiv gezeigt. Der einmalige Import aus den offiziellen PDFs lässt sich mit `python scripts/import-kmk.py <PDF-Ordner>` und installiertem PyMuPDF wiederholen. Die amtliche PDF-Tabelle 2026/27 stimmt für alle Ferienintervalle mit dem bisherigen iCal-Datensatz `ferien.json` überein.
- Gesetzliche landesweite Feiertage nach den gegenwärtigen Regeln, berechnet für 2026–2035. Kommunale und einmalige Sonderfeiertage sind nicht enthalten. Bei Gesetzesänderungen die Regeln aktualisieren.
- Keine externen Anfragen beim Benutzen der Website. Ohne Ferientermine für einen Monat zeigt die Anwendung einen Hinweis statt Null Termine vorzutäuschen.

## Lokal testen

`node --test app.test.js`; danach `python3 -m http.server 8000` und `http://localhost:8000/` aufrufen. Für GitHub Pages im Repository unter Settings → Pages als Quelle „GitHub Actions“ wählen.

## Offline-Version

In der fest sichtbaren unteren Werkzeugleiste lädt **Offline speichern** eine eigenständige HTML-Datei herunter. Sie enthält Weltuhr, Zeitzonenkarte, Stoppuhr, Timer, Wecker und Kalender samt Ferien- und Astronomiedaten. Sie übernimmt keine persönlichen Einstellungen, Verläufe oder Weckzeiten aus der Online-Version. Links zu Quellen und die geteilten Ansichten verweisen weiterhin ins Internet. Die Datei wird in GitHub Pages automatisch erstellt; lokal: `node scripts/build-offline.js`.

## Deutsch / English

Das Sprachmenü neben der Hilfe bietet Deutsch und Englisch. [Englische Ansicht](https://4m3projects.github.io/zeit4m3/?lang=en). Geteilte Links behalten die Sprache, und beide Sprachen sind in der Offline-Datei enthalten. Feiertage und Ferien sind weiterhin auf Deutschland bezogen; die amtlichen Quellen sind auf Deutsch.
