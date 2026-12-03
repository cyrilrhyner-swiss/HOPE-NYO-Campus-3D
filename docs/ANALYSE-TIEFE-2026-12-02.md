# Tiefenanalyse · HOPE NYO Campus 3D · 2. Dezember 2026

Branch `claude/review-2026-12-02` · Basis: V308-Export (`main` @ `5df23f8`)
Ergänzt `docs/REVIEW-2026-12-02.md`. Geometrie, Masse und Ingenieurentscheide wurden nicht verändert.

> **Korrekturen vom 3. Dezember 2026** (Details und Belege in `docs/UMSETZUNG-2026-12-03.md`): Die Sprachkataloge laden **nicht** sofort, sondern erst beim Umschalten (Zeile «Ladeweg»). Die Schattenkarte lässt sich nicht auf ±50 m zuschneiden (Zeile «Schattenkarte», P4). Von den acht Skripten, die zuerst nach 90 s abbrachen, bestehen sechs, wenn der Rechner nicht gleichzeitig anderes tut (W1, S1). Die Zahlen in den Tabellen sind entsprechend angepasst.

## 0. Was diese Analyse belegen kann und was nicht

| Grenze | Folge |
|---|---|
| Das Repository ist ein **Datenschutz-Export**. 815 Rasterdateien (222 MB) fehlen, fotoabgeleitete Materialwerte sind durch Konstanten ersetzt (`site/PRIVACY_EXPORT.json`). Die CAD-Geometrie ist laut Export identisch zur Quelle. | Texturen, Foto-Optik, Baumkronen-Look und die **echte Ladegrösse** sind hier nicht beurteilbar. Grau wirkende Baumkronen in „Full quality“ sind ein Platzhalter-Effekt, kein Fehler der Live-Seite. |
| Die **Live-Seite** war aus der Arbeitsumgebung nicht erreichbar (Tunnelfehler). | Alle Messungen betreffen den lokal gestarteten Export. |
| Gemessen wurde in Chrome **ohne Grafikkarte** (Software-Rendering). Im CPU-Profil entfielen 97 % der Zeit auf nativen, wartenden Code. | **Zeitwerte (ms, FPS) sind nicht auf echte Geräte übertragbar.** Zählwerte (Objekte, Dreiecke, Aufrufe) sind geräteunabhängig. |
| Keine Prüfung gegen DXF-Pläne, Vermessung oder Fotos. | Masse unten stammen aus den Modelldaten, nicht aus Plänen. |

## 1. Kennzahlen

| Bereich | Messwert |
|---|---|
| Basismodell (CAD) | 156 Objekte, 26 589 Dreiecke. Abmessungen aus den Daten: neuer Block 26,2 × 12,0 m Grundfläche, max. 5,12 m hoch. Gelände 87 × 101 m. |
| Szene zur Laufzeit | 1 700 (Startansicht) bis 2 600 (gedrehte Ansicht) sichtbare Objekte. Das korrigiert die frühere Angabe „1 700“. |
| Pro gerendertem Bild (Desktop) | 2 500–3 300 Zeichenaufrufe, 517 000–533 000 Dreiecke, ca. 49 000–56 000 WebGL-Aufrufe (davon ca. 26 000 `uniform`, ca. 15 000 Attribut-Aufrufe). Das ist rund das **20-Fache** des CAD-Basismodells. |
| Redundante Aufrufe | 86–90 % der `uniform`-Aufrufe setzen den bereits gesetzten Wert, 99,9 % der `enable/disableVertexAttribArray`, 84–96 % der `bindTexture`. |
| Schattenkarte | 158 m Ausdehnung. Balanced 1 024 px = 15 cm/Texel, Full 2 048 px = 7,7 cm/Texel. ~~Gebäude und Pflanzen belegen nur ca. 14 % der Fläche~~ **Korrigiert:** Das galt nur für die CAD-Daten (alle Schattenwerfer dort liegen höchstens 45 m vom Kartenmittelpunkt). Zur Laufzeit kommen zusammengefasste Baumobjekte (`V14-TREES-*`) dazu, deren Begrenzungsquader bis 70 m vom Mittelpunkt reichen. Gemessene nötige Halbbreite: 75 m statt 79 m. |
| Standardqualität | **„Fast“**: Pixelverhältnis max. 1,25, keine Schatten, reduzierte Detailstufe. Schatten und volle Auflösung gibt es nur nach manuellem Wechsel. |
| Ladeweg (Export) | `index.html` 2,07 MB (0,61 MB gzip), 143 Dateien, zusammen ca. 1,6 MB gzip. 119 Skriptdateien, davon **48 blockierend**, 14 Stylesheets. ~~Alle drei Sprachkataloge laden sofort.~~ **Korrigiert:** Beim Start (Englisch) wird keine Sprachdatei geladen; beim Umschalten kommt genau die gewählte (im Browser geprüft: 94 Anfragen beim Start, danach `hope-de.js` allein). Die Zahl 143 Dateien zählt alle im HTML genannten Dateien, auch die erst bei Bedarf geladenen. Die frühere Angabe „93 Anfragen“ war für den Start richtig. |
| Codebasis | `index.html` 19 540 Zeilen, Hauptskript 17 974 Zeilen, 982 Funktionsdefinitionen, 82 ungenutzte Asset-Dateien (1,9 MB). |
| Tests | `npm test`: 27 von 27 bestehen (Stand 3. Dezember). `tools/test_*.cjs`: **156 von 226 bestehen sicher**, 1 ist zu langsam, um es zu erzwingen, 69 scheitern (siehe 2.3). Die erste Zählung (151/75) fiel in einem Lauf an, in dem der Rechner zugleich anderes erledigte; dadurch brachen acht langsame Skripte ab. |

## 2. Befunde

### 2.1 Vertrauen in die Simulationen (höchste Priorität)

**S1 · Evakuierungsmodell verletzt seine eigene Regel.** `tools/test_evacuation_order_v123.cjs` verlangt, dass eine Lehrkraft den Raum erst verlässt, wenn alle Kinder draussen sind. Im ausgelieferten Code (V129, identisch mit `hope-evacuation.js`) scheitert das im Szenario „all48“, Raum 7. Entweder ist der Test veraltet oder das Modell hat sich verschlechtert. Insgesamt scheitern 8 Evakuierungstests mit einer Assertion (u. a. `comparisons`, `auto_compare_scene`, `replay_v127`, `density`); `population_scenarios` scheitert ebenfalls. Die fünf Evakuierungsläufe, die zuerst nach 90 s abbrachen, bestehen bei ungestörtem Lauf nach 30 bis 300 s. **Genauer:** Von den 8 scheiternden Evakuierungsskripten melden 5 nur, dass ihr Prüfaufbau ein Objekt nicht findet (`Cannot read properties of undefined`); das sagt nichts über das Modell. Eine fachliche Aussage trifft nur `evacuation_order_v123` (Lehrkraft vor Kind in Raum 7).
→ Entscheid von HOPE/Fachperson nötig, welche Regel gilt. Bis dahin Evakuierung nur als **Illustration** zeigen. Danach Test und Modell angleichen.

**S2 · CO₂-Erzeugungsrate wirkt niedrig.** Voreinstellung „Normalunterricht“: 0,00118 L/s je Person (Sport: 0,003). Die Seite nennt keine Quelle und sagt selbst „illustrativ“. Meine grobe Überschlagsrechnung über den Stoffwechsel von Schulkindern ergibt 0,002–0,004 L/s. Das ist eine Schätzung, **keine Quelle**. Falls der Wert zu niedrig ist, wirkt die Belüftung besser, als sie ist.
→ Quelle für die Rate benennen oder konservativ ansetzen. Rechenweg (exakte Exponentiallösung, Einheiten) ist korrekt.

**S3 · Sonne und Regenwasser sind solide.** Der Sonnenstand weicht von einer unabhängigen Formel um höchstens 0,27° ab; Auf- und Untergang um 06:03/18:10 am 20. März sind plausibel. Nordrichtung ist als „nicht vermessen, ±2°“ gekennzeichnet. Die Tankbilanz (1 mm auf 1 m² = 1 L) rechnet richtig; ihre Vereinfachungen (kein First-Flush, Regen vor Entnahme) stehen im Code. Standortkoordinaten (−1,54 / 30,24) sind eine Voreinstellung und sollten mit GPS-Werten des Geländes bestätigt werden.

### 2.2 Leistung (Zählwerte gemessen, Wirkung geschätzt)

**P1 · Zu viele Zeichenaufrufe.** 2 500–3 300 Aufrufe und ca. 50 000 WebGL-Befehle pro Bild sind für Mittelklasse-Handys sehr viel. Das ist der wahrscheinlichste Engpass auf echten Geräten, aber **dort nicht gemessen**.
→ Statische Teile je Material zusammenfassen, Bäume, Pfosten, Bänke und Pulte instanziieren (WebGL2 oder `ANGLE_instanced_arrays`), Fernobjekte vereinfachen. Ziel: unter 300 Aufrufe.

**P2 · Negativer Test: Zustands-Cache bringt nichts.** Ich habe ausserhalb des Repos einen Cache getestet, der die redundanten Aufrufe unterdrückt. Das Bild blieb pixelgleich (0 abweichende Pixel), aber die gemessene Zeit änderte sich nicht (Median 14,6–15,8 ms ohne, 15,9–16,4 ms mit Cache). Das spricht dafür, das Problem über **weniger Objekte** zu lösen, nicht über Aufruf-Filter. Auf echter Hardware nachprüfen.

**P3 · „Fast“ als Standard verbirgt die Qualität.** Besucher sehen zunächst weder Schatten noch volle Auflösung. Der Automatikmodus misst nur die JavaScript-Zeit, nicht die Grafikkarte, und befördert nie auf „Full“.
→ Gerätecheck beim Start (Grafik-Kennung, Arbeitsspeicher, kurzer Testlauf) und „Balanced“ als Standard auf geeigneten Geräten. Automatik an echten Bildabständen (`requestAnimationFrame`) ausrichten.

**P4 · Schattenkarte schlecht ausgenutzt.** ~~Zuschnitt von ±79 m auf ±50 m ergäbe etwa doppelte Auflösung.~~ **Widerlegt am 3. Dezember:** Ich habe den Zuschnitt umgesetzt und im Browser die nötige Breite aus den tatsächlich sichtbaren Schattenwerfern berechnet. Ergebnis ±75 m statt ±79 m, also rund 5 % schärfer; der Aufwand (neuer Shader-Parameter, Schlüssel für das Neuzeichnen) lohnt nicht, die Änderung wurde **nicht übernommen**. Echte Gewinne brauchen eine Karte, die dem Kamerabereich folgt (kaskadierte Schatten) und damit ein grösseres Vorhaben, das nur mit Messung auf echten Geräten sinnvoll ist. Tiefe wird in 8-Bit-RGBA gepackt; mit `WEBGL_depth_texture` wäre das genauer, falls verfügbar.

**P5 · Ladeweg.** 48 blockierende Skripte bündeln und mit `defer` laden (bewusst nicht angefasst: die Reihenfolge der Inline- und externen Skripte ist ungeprüft verflochten), ~~nur die gewählte Sprache laden~~ (**geschieht bereits**), ~~82 tote Dateien entfernen~~ (61 archiviert, 21 bleiben, weil bestehende Tests sie laden), wiederholte Besuche über einen Service Worker aus dem Cache bedienen (relevant bei knappem Datenvolumen). Die echte Ladegrösse mit Fotos (Export: 222 MB Raster entfernt) ist unbekannt und gehört zuerst gemessen.

### 2.3 Wartbarkeit und Tests

**W1 · 69 von 226 Prüfskripten scheitern** (zuerst 75, siehe Korrektur oben). Einordnung nach dem Lauf vom 3. Dezember, die Kategorien sind Arbeitshypothesen (`docs/TESTS.md`):

| Ursache (Kategorie in `legacy-tests.manifest.json`) | Anzahl |
|---|---|
| Prüfaufbau findet erwartete Objekte nicht oder prüft eine ältere Dateikopie (`harness-outdated`, darunter 7 mit „Render core instrumentation installed“ für V44–V48) | 30 |
| Braucht Originalfotos oder fotoabgeleitete Pixelwerte, im Export ersetzt (`needs-original-photos`) | 16 |
| Aussage trifft heute nicht mehr zu, einzeln zu prüfen (`assertion-differs`, darunter 2 zur Schulalltag-Simulation) | 14 |
| Liest alte Git-Stände, die im Export fehlen (`needs-git-history`) | 4 |
| Playwright an festem Pfad der früheren Umgebung (`needs-playwright`) | 2 |
| Fachliche Regel, Entscheid von HOPE nötig (`needs-hope-decision`: `evacuation_order_v123`) | 1 |
| Braucht Umgebungsvariable (`needs-input`) / fehlende Eingabedatei (`missing-input-file`) | 1 + 1 |
| **Summe** | **69** |

Die Zuordnung folgt der ersten Fehlermeldung und ist nicht in jedem Fall eindeutig.
Ausserdem überschreibt mindestens ein Prüfskript beim Lauf eine versionierte Datei (`site/tools/pass9_garden_path_runtime_check.json`). Der neue Läufer `site/tools/run-legacy-tests.cjs` arbeitet deshalb in einer Kopie.

→ Einordnung und GitHub-Aktion sind umgesetzt (`docs/TESTS.md`). Offen: jeden Ausfall **reparieren**, **auf den ausgelieferten Code umstellen** oder **ausmustern**. Ein Teil der Tests prüft zudem ältere Dateikopien statt der geladenen Versionen (siehe Review-Bericht, A1).

**W2 · Versionsschichten.** Funktions- und Variablennamen mit Präfixen von `v8` bis `v162`, viele Hundert Treffer je Präfix, späte Schichten überschreiben frühere zur Laufzeit. Das erschwert jede Änderung. Schrittweise in Module zerlegen, Modul für Modul mit Tests.

### 2.4 Sicherheit

Positiv: keine externen Anfragen, kein `eval`, kein `new Function`, die vier `target="_blank"`-Links tragen `rel="noopener"`, kein `window.open`. Der JSON-Import prüft Foto-Schlüssel gegen eine Liste, vergleicht Prüfsummen, begrenzt Wertebereiche, nutzt `Object.create(null)` und hat Grössenlimits (2 MiB Datei, 1 MiB eingebettet).
Lücken: ~~keine Content-Security-Policy~~ (seit 3. Dezember eine milde: `object-src 'none'; base-uri 'self'; form-action 'self'`; eine strenge blockiert den Offline-Export). 254 Zuweisungen an `innerHTML`; bei 22 davon fliessen dynamische Werte ohne erkennbares Escaping ein. Die gefundenen Werte stammen aus internen Konstanten, nicht aus Nutzereingaben, das Risiko ist daher niedrig (heuristische Prüfung, kein Beweis). Nicht geprüft: der Parser für Share-Links.
→ CSP mit `default-src 'self'` einführen (zunächst mit `unsafe-inline`, später Nonces), eine zentrale Escape-Funktion, vorhandene Muster nach und nach auf `textContent` umstellen.

### 2.5 Bedienung und Barrierefreiheit (Stichprobe der Startansicht)

Positiv: alle sichtbaren Bedienelemente (26 am Desktop, 19 am Handy) haben einen Namen. Textkontrast bestand an allen 25 geprüften Textknoten die Stufe AA. Kein seitliches Scrollen auf Handy-Breite. Der Sprachwechsel setzt `lang` (`de-CH`, `fr`, `es`), Seitentitel und Beschriftung der 3D-Fläche korrekt. Es gibt 36 Stellen mit `prefers-reduced-motion`.
Verbesserbar: ~~Die 3D-Fläche hat `role="img"` und ist nicht fokussierbar~~ (seit 3. Dezember `role="application"`, fokussierbar, mit Kurzanleitung). Auf dem Handy liegen 12 von 19 Bedienelementen unter 44 px, ~~ein Element unter 24 px (Qualitätsauswahl im Kopf, 18 px hoch)~~ (jetzt 24 px). 9–10 sichtbare Texte sind kleiner als 12 px. Das war keine vollständige Prüfung mit Screenreader oder Axe.
→ Fläche als fokussierbaren Bereich mit Kurzanleitung und Textalternative (Liste der Gebäude) auszeichnen, Zielgrössen auf mindestens 44 px, kleinste Schrift auf 12 px.

## 3. Vorgeschlagene Reihenfolge

1. **Entscheide von HOPE** (siehe 4) und Zugriff auf die echte Live-Version bzw. die Originalfotos für Messungen.
2. **Tests ordnen** (W1) und Automatik einrichten. Ohne sie ist jede weitere Änderung riskant.
3. **Evakuierungs-Regel und CO₂-Rate klären** (S1, S2). Das betrifft die Glaubwürdigkeit gegenüber Spendern und Ingenieuren.
4. **Messung auf echten Geräten** (ein Mittelklasse-Android, ein älteres iPhone, ein Laptop): Bildrate, Ladezeit, Speicher.
5. **Zeichenaufrufe senken** (P1) und danach Standardqualität anpassen (P3).
6. **Schatten, Ladeweg, CSP, Bedienung** (P4, P5, 2.4, 2.5).
7. **Ideen mit Mehrwert:** Nachweisstatus je Bauteil (gemessen · aus Foto geschätzt · Konzept) einheitlich anzeigen, Massübersicht Bestand und Erweiterung direkt aus den CAD-Daten, Daten-Sparmodus für langsame Verbindungen, Kinyarwanda (nur mit Prüfung durch Muttersprachler), 3D-Export (glTF) für Ingenieure.

## 4. Offene Fragen an HOPE

- Soll die Lehrkraft in der Evakuierung grundsätzlich **zuletzt** den Raum verlassen? Wer legt das fest?
- Gibt es eine **Quelle** für die CO₂-Rate je Kind, oder soll ein konservativer Wert gelten?
- Welche **Zielgeräte** und Verbindungen haben Spender und Partner vor Ort?
- Dürfen für Messungen die **Originalfotos** und die Live-Version einer geschützten Testumgebung bereitgestellt werden?
- Sind die **Standortkoordinaten** (−1,54 / 30,24) bestätigt?
