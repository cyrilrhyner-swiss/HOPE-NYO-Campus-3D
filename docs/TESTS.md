# Tests · Überblick und Bedienung

Stand: 3. Dezember 2026 · Branch `claude/review-2026-12-02`

Das Projekt hat zwei Arten von Prüfungen. Beide laufen bei jedem Push automatisch in GitHub (Reiter «Actions», Datei `.github/workflows/tests.yml`). Die Aktion veröffentlicht nichts.

## 1. Regressionstests: `site/tests/*.cjs`

Schnell (unter 2 Sekunden), ohne Browser, ohne Netz.

```
cd site
npm test
```

Sie prüfen die ausgelieferte Seite (`site/dist`): Sprachumschaltung, Tageslicht und Schatten, Gebäudeinfo, Rundgangskarte, die Besucher-Texte, den WebGL-Kontext, das Favicon, die Sicherheitsrichtlinie, die Zugänglichkeit der 3D-Fläche, die Grösse der Kopfzeilen-Auswahl und dass jede von einer Seite genannte Datei existiert. **Alle müssen bestehen.**

## 2. Historische Prüfskripte: `site/tools/test_*.cjs`

226 Skripte aus der Entwicklungszeit (Geometrie, Simulationen, Fotos, Evakuierung …). Sie laden den Code in einer simulierten Umgebung und dauern zusammen ca. 15 bis 25 Minuten auf zwei Prozessorkernen. Stand 3. Dezember 2026: **156 bestehen, 69 nicht, 1 ist zu langsam, um es zu erzwingen** (Liste: `site/tools/legacy-tests.manifest.json`).

```
cd site
node tools/run-legacy-tests.cjs              # alle, mit Vergleich gegen die Liste
node tools/run-legacy-tests.cjs --only evacuation --timeout 300
```

Der Lauf arbeitet in einer **Kopie** von `site/` im temporären Ordner und räumt sie danach weg, damit Skripte, die Ergebnisdateien schreiben (siehe `ANALYSE-TIEFE-2026-12-02.md`, W1), das Repository nicht verändern. Die Datei `site/tools/legacy-tests.manifest.json` hält für jedes Skript fest, ob es bestehen soll (`expect: "pass"`) oder warum es nicht bestehen kann (`category`). Der Lauf schlägt nur fehl, wenn

- ein Skript, das bestehen soll, nicht mehr besteht, oder
- ein neues Skript nicht in der Liste steht.

Bestehende Ausfälle werden angezeigt, aber nicht als Fehler gezählt. Besteht ein bisher fehlschlagendes Skript plötzlich, erscheint ein Hinweis: dann Liste mit `--update` neu schreiben und die Kategorie prüfen.

### Kategorien der nicht bestehenden Skripte

| Kategorie | Bedeutung | Behebbar? |
|---|---|---|
| `needs-original-photos` | Braucht Originalfotos, die im bereinigten Export fehlen (`assets/media/…`) oder prüft fotoabgeleitete Werte. | Nur mit den Originaldaten von HOPE. |
| `needs-git-history` | Ruft `git show <alter Stand>` auf. Diese Stände sind im bereinigten Export nicht enthalten. | Nur mit dem vollständigen Original-Repository. |
| `needs-playwright` | Verweist fest auf eine Playwright-Installation im alten Entwicklungsumfeld. | Pfad anpassen, Browser nötig. |
| `missing-input-file` | Eingabedatei fehlt im Export. | Datei von HOPE. |
| `needs-input` | Braucht eine Umgebungsvariable. | Wert von HOPE. |
| `harness-outdated` | Das Skript findet die erwarteten Objekte nicht mehr (z. B. `MutationObserver`, interne Schnittstellen früherer Versionen) oder prüft eine ältere Dateikopie statt der geladenen Datei. | Skript auf die ausgelieferte Version umschreiben (Plan A1). Bis dahin sagt der Ausfall **nichts** über das Modell. |
| `assertion-differs` | Eine Aussage im Skript trifft auf den heutigen Stand nicht mehr zu. Kann ein veralteter Test oder eine echte Abweichung sein. | **Einzeln prüfen**, bevor man etwas ändert. Nicht automatisch «anpassen». |
| `needs-hope-decision` | Das Skript prüft eine fachliche Regel, über die HOPE entscheiden muss (heute: Lehrkraft verlässt den Raum zuletzt, `evacuation_order_v123`). | Entscheid von HOPE, danach Test oder Modell angleichen. |

Ein Skript, dessen Laufzeit je nach Rechner stark schwankt, steht in der Liste als `expect: "slow"`: Sein Ergebnis wird angezeigt, aber nicht erzwungen (heute: `evacuation_illustration`, ca. 5 Minuten auf zwei Kernen, auf einem GitHub-Rechner über 10). Ein Skript, das bestehen soll und länger als `--timeout` braucht, kann `timeoutSeconds` tragen.

Die Kategorie wird beim Schreiben der Liste automatisch aus der Fehlermeldung vorgeschlagen. Sie ist eine **Arbeitshypothese**, kein Befund.

## Was die Tests nicht abdecken

- Echte Grafikkarten und Telefone: Alle Läufe verwenden Software-Rendering. Bildraten und Ladezeiten daraus sind nicht auf echte Geräte übertragbar.
- Die Live-Seite selbst und ihre Hosting-Umgebung.
- Alles, was die entfernten Originalfotos voraussetzt.
- Screenreader: Die Zugänglichkeit der 3D-Fläche wurde über den Zugänglichkeitsbaum des Browsers geprüft, nicht mit NVDA, JAWS oder VoiceOver.
