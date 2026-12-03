# Archivierte, nicht geladene Dateien

Diese Dateien lagen bis zum 3. Dezember 2026 in `site/dist/assets/`, wurden aber von keiner Seite, keinem Skript und keinem Stylesheet der ausgelieferten Website geladen. Sie sind ältere Versionen von Modulen, die heute unter einer neueren Versionsnummer geladen werden (zum Beispiel `hope-evacuation-v129.js` statt `hope-evacuation-v121.js`).

Kein bestehendes Prüfskript, das heute besteht, verwendet sie (`site/tools/legacy-tests.manifest.json`). Einige alte Bauskripte in `site/tools/` (`prepare-v1xx-assets.cjs`) nennen sie noch; diese Skripte beschreiben frühere Versionsstände und werden nicht mehr ausgeführt.

Wiederherstellen: `git mv site/archive/unused-assets/<datei> site/dist/assets/`.

Nicht verschoben wurden die 20 undatierten Kopien (zum Beispiel `hope-evacuation.js`), die bestehende Prüfskripte noch laden. Dass diese Skripte ältere Kopien statt der ausgelieferten Dateien prüfen, ist Befund A1 in `docs/REVIEW-2026-12-02.md`.
