# Umsetzung · 3. Dezember 2026

Branch `claude/review-2026-12-02` · Nicht in `main` übernommen, die Live-Seite ist unberührt.
Auftrag: die Vorschläge aus der Tiefenanalyse (`ANALYSE-TIEFE-2026-12-02.md`) umsetzen, soweit das ohne echtes Handy und ohne Entscheide von HOPE sicher geht. Geometrie, Masse und Ingenieurentscheide wurden **nicht** verändert.

## 1. Umgesetzt

| Änderung | Beleg |
|---|---|
| **Testordnung.** `site/tools/run-legacy-tests.cjs` führt die 226 alten Prüfskripte in einer Kopie von `site/` aus (damit sie keine Dateien im Repository überschreiben), vergleicht jedes Ergebnis mit `legacy-tests.manifest.json` und schlägt nur fehl, wenn ein erwartet bestehendes Skript scheitert. | 156 bestehen, 69 sind mit Kategorie und erster Fehlermeldung eingeordnet, 1 (`evacuation_illustration`, 5 bis über 10 Minuten je nach Rechner) wird angezeigt, aber nicht erzwungen. Die GitHub-Aktion hat den ganzen Satz in 12 Minuten durchlaufen und dieselben Ergebnisse geliefert. Anleitung: `docs/TESTS.md`. |
| **GitHub-Aktion** `.github/workflows/tests.yml`: `npm test`, Vergleich mit der Skriptliste, Datenschutz-Schranke (kein Rasterbild, keine neuen Funde gegenüber `scripts/audit_known_findings.txt`). Veröffentlicht nichts. | Lokal nachgespielt; die Aktion selbst läuft erst nach dem Hochladen (siehe 4). |
| **Milde Sicherheitsrichtlinie** (`object-src 'none'; base-uri 'self'; form-action 'self'`). | Im Browser keine Verstösse, kein Seitenfehler, Sprachwechsel funktioniert. |
| **3D-Fläche zugänglich:** `role="application"`, per Tab erreichbar, sichtbarer Fokusrahmen, Kurzanleitung für Screenreader in EN/DE/FR/ES. | Zugänglichkeitsbaum von Chrome zeigt Rolle, Name, Beschreibung. W A S D und Pfeiltasten bewegen die Kamera weiterhin im Modus Gehen und Fliegen. |
| **Qualitätsauswahl im Kopf** 24 statt 18 px hoch. | Kopfzeile bei 390 px (EN, FR) und 1440 px (EN) gleich hoch, kein seitliches Scrollen. |
| **61 nicht geladene Moduldateien archiviert** (`site/archive/unused-assets/`, 1,4 MB, nichts gelöscht). | Start, alle Nachladebereiche, vier Sprachen und vier Nebenseiten laden ohne 404 und ohne Seitenfehler. |
| **Cache-Versionen angehoben** für die drei Sprachkataloge und `hope-simple-viewer-v134.css`. | Sonst behalten wiederkehrende Besucher die alten Dateien und sähen die neuen Texte nicht. |
| **Prüfsummen** in `site/PRIVACY_EXPORT.json` neu erzeugt (`scripts/refresh_export_checksums.py`). | Nur Dateiliste geändert; Zahl der ausgelassenen Fotos und Geometrie-Prüfsumme unverändert. |
| 5 neue Regressionstests (CSP, 3D-Fläche, Auswahlgrösse, «jede genannte Datei existiert», Archiv). | `npm test`: 27 von 27. |

## 2. Geprüft und bewusst nicht umgesetzt

| Vorschlag | Ergebnis |
|---|---|
| **Schattenkarte auf das Gelände zuschneiden** | Ich habe den Zuschnitt gebaut und im Browser gemessen. Die Schattenwerfer reichen zur Laufzeit bis 70 m vom Mittelpunkt (zusammengefasste Baumobjekte), nötig sind ±75 m statt ±79 m: rund 5 % schärfer. Das rechtfertigt weder den neuen Shader-Parameter noch das Risiko. **Zurückgenommen.** Die Schätzung «14 % der Fläche» in der Analyse galt nur für die CAD-Daten. Echte Gewinne brächte eine dem Kamerabereich folgende Schattenkarte, aber erst mit Messung auf echten Geräten. |
| **Sprachkataloge bei Bedarf laden** | Das geschieht schon. Beim Start wird keine Sprachdatei geladen, beim Umschalten genau die gewählte. Meine Aussage in der Analyse war falsch und ist korrigiert. |
| **Strenge Content-Security-Policy** (`script-src 'self'`) | Auf dem eigenen Server läuft die Seite damit fehlerfrei. Sie blockiert aber die `data:`-Skripte der Offline-Ausgabe (im Browser bestätigt) und könnte Skripte blockieren, die die Hosting-Plattform einfügt. Das lässt sich ohne Zugriff auf die Live-Umgebung nicht prüfen. **Nicht aktiviert.** Mit Zugriff auf die Live-Seite wäre der nächste Schritt, die Richtlinie dort zuerst nur zu melden (`Content-Security-Policy-Report-Only`). |
| **`defer`/Bündelung der 48 blockierenden Skripte** | 48 Skripte und mehrere Inline-Blöcke hängen in einer ungeprüften Reihenfolge voneinander ab. Eine Umstellung ohne vollständige Tests der Oberfläche kann die Seite stillschweigend brechen. Gewinn nur auf echten Geräten messbar. **Nicht angefasst.** |
| **Alle Bedienelemente auf 44 px** | Behoben ist der einzige Verstoss gegen die Mindestgrösse 24 px (WCAG 2.2 AA). Zwölf Elemente auf dem Handy liegen zwischen 24 und 44 px und neun bis zehn Texte unter 12 px. Das zu ändern verschiebt das Layout der Kopfzeile und der Leisten; das ist ein Gestaltungsentscheid für HOPE und gehört mit Screenshots auf echten Geräten abgenommen. |
| **Restliche 21 ungenutzte Dateien** | 20 undatierte Kopien laden bestehende Prüfskripte noch (Befund A1), eine Datei ist in `scripts/sanitise_work_export.py` genannt. |

## 3. Was weiterhin blockiert ist

| Thema | Was fehlt |
|---|---|
| **Zeichenaufrufe senken** (Zusammenfassen und Instanzieren, Ziel unter 300 statt 2 500–3 300 pro Bild) | Messung auf echten Geräten **vorher**. Ohne sie weiss ich nicht, ob der Engpass bei den Zeichenaufrufen, bei der Grafikkarte oder beim Speicher liegt. Meine Messungen laufen ohne Grafikkarte. Ein Zustands-Cache brachte nichts (P2), das spricht für weniger Objekte, ist aber kein Beweis. Benötigt: ein Mittelklasse-Android, ein älteres iPhone, ein Laptop. |
| **Standardqualität** («Fast» → «Balanced» auf geeigneten Geräten) | Folgt aus der Messung oben. |
| **Evakuierung: verlässt die Lehrkraft den Raum zuletzt?** | Entscheid von HOPE. Der Test `evacuation_order_v123` verlangt es; laut diesem Test verlässt in Raum 7 (Szenario 48 Kinder) die Lehrkraft vor einem Kind den Raum. Bis zur Klärung als Illustration kennzeichnen. |
| **CO₂-Rate je Kind** (0,00118 L/s im Normalunterricht) | Quelle von HOPE oder konservativer Wert. Die Rechenmethode ist korrekt; der Eingangswert wirkt niedrig. |
| **30 veraltete Prüfaufbauten und 14 Aussagen, die heute nicht mehr zutreffen** | Arbeit pro Skript (Befund A1). Erst danach lassen sich die 21 restlichen Altdateien entfernen. Der Ausfall eines Skripts der Kategorie `harness-outdated` sagt nichts über das Modell. |
| **Aussagen über Texturen, Baumkronen, Ladegrösse mit Fotos** | Originalfotos oder Zugriff auf die Live-Version in einer geschützten Testumgebung. |

## 4. Was Sie jetzt tun können

1. Auf GitHub den Reiter **Actions** öffnen. Die Aktion «tests» läuft bei jedem Hochladen. Wird sie nicht angezeigt, fehlt der verbundenen GitHub-App die Berechtigung für Workflow-Dateien; die Datei liegt dann im Branch, wird aber nicht ausgeführt.
2. Den Branch auf einem Telefon und einem Laptop ansehen (Anleitung in `REVIEW-2026-12-02.md`). Ich habe nur ohne Grafikkarte getestet.
3. Erst danach über eine Übernahme in `main` entscheiden. Die Änderungen dieser Runde sind in fünf Commits getrennt und einzeln zurücknehmbar.

## 5. Grenzen dieser Prüfung

- Screenreader (NVDA, JAWS, VoiceOver) nicht getestet, nur der Zugänglichkeitsbaum von Chrome.
- Die Live-Seite und ihre Hosting-Umgebung waren nicht erreichbar. Header, Cache-Einstellungen und eingefügte Skripte der Plattform sind unbekannt.
- Alle Bildzeiten stammen aus Software-Rendering und gelten nicht für echte Geräte.
- `dist/assets/hope-icon.svg` ist von mir erstellt (grünes Quadrat mit «H», kein Foto). Das Datenschutz-Audit verlangt für jede SVG-Datei eine Sichtprüfung; sie ist damit erfolgt, trotzdem bitte gegenlesen.
