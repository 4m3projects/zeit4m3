# Zeit4M3

Uhr, Weltuhr, Stoppuhr, Timer, Browser-Wecker und Kalender. Statische Website im Stil von Rechner4M3, ohne Konto und ohne Zeitserver. Die Uhr verwendet Gerätezeit und die Zeitzonen des Browsers. Städte, Bundesland und Kalenderfilter bleiben lokal gespeichert. Laufende Alarme werden beim Schließen oder Neuladen nicht gespeichert.

Der Wecker ist ein einmaliger Browseralarm, kein Ersatz für den Systemwecker. Ton lässt sich testen; der Browser muss die Seite weiterhin ausführen. Absolute Zeitziele vermeiden Zählfehler bei gedrosselten Tabs, garantieren aber keine pünktliche Wiedergabe im Hintergrund.

## Kalenderdaten

- Schulferien des Schuljahres 2026/27 für alle 16 Länder, aus den landesweisen [KMK-ICS-Dateien](https://www.kmk.org/service/ferienregelung/ferienkalender.html). Das Ende eines ICS-Intervalls ist exklusiv. Bewegliche und örtliche Sondertermine bitte vor Ort prüfen.
- Gesetzliche landesweite Feiertage nach den gegenwärtigen Regeln, berechnet für 2026–2035. Kommunale und einmalige Sonderfeiertage sind nicht enthalten. Bei Gesetzesänderungen die Regeln aktualisieren.
- Keine externen Anfragen beim Benutzen der Website. Ohne Ferientermine für einen Monat zeigt die Anwendung einen Hinweis statt Null Termine vorzutäuschen.

## Lokal testen

`node --test app.test.js`; danach `python3 -m http.server 8000` und `http://localhost:8000/` aufrufen. Für GitHub Pages im Repository unter Settings → Pages als Quelle „GitHub Actions“ wählen.
