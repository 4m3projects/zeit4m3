# Hinweise zur Arbeit an Zeit4M3

## Projektstandard und alle Dialoge

- Lies vor jeder Arbeit an Zeit4M3 den verbindlichen [4M3-Projektstandard](https://github.com/4m3projects/4m3projects.github.io/blob/main/docs/4m3-projektstandard.md). Diese Repository-Regeln ergänzen ihn.
- Verwende den gemeinsamen 4M3-Dialogaufbau für alle Pop-ups, nicht nur für die Hilfe: fester Kopf mit Titel und sichtbarem × oben rechts, mindestens 44×44 CSS-Pixel groß, mit „Schließen“/„Close“ beschriftet und sichtbarem Tastaturfokus. Nur der Inhalt scrollt; die Seite dahinter bleibt stehen. Escape und × schließen den Dialog, danach geht der Fokus zum Auslöser zurück oder, wenn dieser nicht mehr verwendbar ist, zum nächsten sinnvollen Bedienelement.
- Prüfe bei Dialogänderungen alle betroffenen Pop-ups auf einem schmalen Handy und Desktop, mit Tastatur und Touch, in hellem und dunklem Modus sowie auf Deutsch, Englisch und in der Offline-Datei. Längere Inhalte müssen allein im Dialogkörper scrollen können.

## Hilfe aktuell halten

- Für jede Ansicht gibt es ein Thema in `docs/help/topics.json`: Weltuhr, Stoppuhr, Timer, Wecker, Kalender und Ferienübersicht. Ergänze bei einer neuen Ansicht auch den passenden Hilfe-Einstieg.
- Schreib auf Deutsch und Englisch, sprich deutsche Leser mit „du“ an und erkläre zuerst, wozu die Ansicht dient. Beschreibe danach wenige konkrete Schritte mit den **tatsächlich sichtbaren Bezeichnungen** der Schaltflächen und Einstellungen. Erkläre Einschränkungen wie den unzuverlässigen Weckton bei gesperrtem Gerät ausdrücklich.
- Wenn sich Bedienung, Beschriftungen oder Einschränkungen ändern, aktualisiere den dazugehörigen Hilfetext im selben Pull Request. Die Hilfe bleibt im Dialog, auch wenn jemand dort das Thema wechselt.
- Halte passende Screenshots unter `docs/help/images/` neben den Themen. Hinterlege sie im passenden Thema als `images: [{file, alt, caption, width, height}]`; `file` ist ein lokaler WebP-Dateiname. Nutze aktuelle Beispieldaten ohne private Angaben.
- Die Website lädt Hilfedaten und kontextbezogene Bilder erst im Hilfedialog vom eigenen Host. Die einzelne Offline-Datei enthält dieselben Texte und Bilder. Füge keine externen Skripte oder automatisch ladenden Medien hinzu. Verweise auf etwaige spätere Videos bleiben optional und dürfen das Verständnis des Texts nicht voraussetzen.
- Prüfe bei Änderungen die „?“-Schaltfläche, Themenwechsel, „Schließen“/Escape und mindestens einen direkten Link wie `?hilfe=1#ferien` auf schmalem und breitem Bildschirm. Prüfe auch die Offline-Kopie ohne Netz.

## Gemeinsamer Projektstandard

- Bei neuen 4M3-Repositories und größeren Änderungen den [4M3-Projektstandard](https://github.com/4m3projects/4m3projects.github.io/blob/main/docs/4m3-projektstandard.md) anwenden: Zweck und Sichtbarkeit klären, README und KI-Anweisungen pflegen, Tests dokumentieren und den vereinbarten Veröffentlichungsweg prüfen.
- Hilfe bei neuen Bedienfunktionen gleich mitliefern und bei Änderungen im selben Pull Request aktualisieren. Nutze aktuelle, lokal gespeicherte Screenshots mit Beispieldaten, wenn sie einen Handgriff klarer machen. Gib Alternativtext und Bildunterschrift an; der Text muss auch ohne Bilder verständlich sein.

## Sprachen

Deutsch bleibt die Standardsprache, Englisch ist unter `?lang=en` wählbar. Bewahre Ansichts- und Teilen-Fragmente und halte `i18n.js`, `docs/help/topics.en.json` und die Offline-Datei aktuell. Teste beide Sprachen, schmale Displays, geteilte Links und Offline-Nutzung. Gesetzliche Feiertage bleiben in der englischen Ansicht sichtbar; deutsche Schulferien und die Ferienübersicht gibt es nur in der deutschen Ansicht. Lade dafür in anderen Sprachen kein Ferienarchiv und ändere keine gespeicherten Ferien-Einstellungen.

Für öffentliche Einstiege und Weiterleitungen gelten die [4M3-Regeln für Vorschaubilder beim Teilen](https://github.com/4m3projects/4m3projects.github.io/blob/main/docs/4m3-projektstandard.md#12-vorschaubilder-beim-teilen).
