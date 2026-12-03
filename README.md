# Zeit4M3

Uhr, Weltuhr, Stoppuhr, Timer, Browser-Wecker und Kalender. Statische Website im Stil von Rechner4M3, ohne Konto und ohne Zeitserver. Die Uhr verwendet Gerätezeit und die Zeitzonen des Browsers. Städte, Bundesland und Kalenderfilter bleiben lokal gespeichert. Timer und Stoppuhr sind eigene Ansichten. Die zuletzt eingegebene Timerdauer und Weckzeit bleiben beim Neuladen erhalten. Laufende Alarme, Timer und Stoppuhren werden nicht wieder gestartet. Die Timer-Schnellauswahl trägt nur die Dauer ein und startet nichts automatisch.

Der Wecker unterstützt mehrere einmalige Browseralarme mit Restzeit, Datum und einzeln entfernbaren Einträgen. „Jetzt übernehmen“ füllt die Uhrzeit ein, ohne einen Alarm zu stellen. Die Signal-Einstellungen gelten für alle Wecker. Browseralarme sind kein Ersatz für den Systemwecker. Timer und Wecker haben getrennte, lokal gespeicherte Einstellungen für Lautstärke und Signaldauer (einmal kurz oder bis zum Ausschalten). Der Testton spielt immer nur kurz. Ein laufendes Signal lässt sich auch auf einer anderen Ansicht in der Hinweisleiste ausschalten. Der Browser muss die Seite weiterhin ausführen. Absolute Zeitziele vermeiden Zählfehler bei gedrosselten Tabs, garantieren aber keine pünktliche Wiedergabe im Hintergrund.

Zeiteingabe: Zahlen direkt eingeben oder auf Touchscreens nach oben und unten wischen. Nach einem schnellen Wisch läuft der Wert kurz nach und bremst ab. Die Plus- und Minustasten ändern bei kurzem Tippen einen Schritt und wiederholen beim Halten. Die Zeiteinheiten laufen einzeln um (z. B. 59 → 00).

## Stoppuhr und Teilen

Ein Zurücksetzen speichert den fertigen Durchlauf lokal mit seinen Runden. Über „Beschriftung hinzufügen“ lässt sich optional vor oder während der Messung ein Text eintragen. Im aufgeklappten Verlauf kann er geändert oder entfernt werden. Beim Teilen sind Beschriftungen standardmäßig aus und werden nur auf Wunsch in den Link aufgenommen. Der Verlauf kann separat gelöscht werden. „Teilen“ im Kopf der Seite gibt die gewählte Ansicht und ihren Stand als Link weiter, ohne Serverablage oder Verschlüsselung. Der Link ist auf 2.000 Zeichen begrenzt; längere Stände werden nicht gekürzt. Stoppuhr und Timer werden pausiert angezeigt. Geteilte Weckzeiten sind nur eine Vorschau und klingeln nicht. Ein geteilter Stoppuhr-Stand überschreibt nicht den eigenen gespeicherten Verlauf.

## Kalenderdaten

- Schulferien des Schuljahres 2026/27 für alle 16 Länder, aus den landesweisen [KMK-ICS-Dateien](https://www.kmk.org/service/ferienregelung/ferienkalender.html). Das Ende eines ICS-Intervalls ist exklusiv. Bewegliche und örtliche Sondertermine bitte vor Ort prüfen.
- Gesetzliche landesweite Feiertage nach den gegenwärtigen Regeln, berechnet für 2026–2035. Kommunale und einmalige Sonderfeiertage sind nicht enthalten. Bei Gesetzesänderungen die Regeln aktualisieren.
- Keine externen Anfragen beim Benutzen der Website. Ohne Ferientermine für einen Monat zeigt die Anwendung einen Hinweis statt Null Termine vorzutäuschen.

## Lokal testen

`node --test app.test.js`; danach `python3 -m http.server 8000` und `http://localhost:8000/` aufrufen. Für GitHub Pages im Repository unter Settings → Pages als Quelle „GitHub Actions“ wählen.
