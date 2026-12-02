# RT02 im Hofschwenk

Das Originalvideo vom 26. Oktober zeigt, wie die Kamera von Block A über Lager, RT02 und die Bäume schwenkt. Bei 6,25 s sind der Anschluss an Block A und die bemalten Wände des Lagers zusammen sichtbar. Die grüne Linie unmittelbar links vom Tank ist ein Wandstreifen. Dahinter läuft das Mauerwerk weiter. Frühere Kameraversuche behandelten diesen Streifen als hintere Gebäudeecke und verwendeten damit einen 2,55 m weiter hinten liegenden Modellpunkt.

[Originalbild und zwei Modellansichten in gleicher Projektion](round37-rt02.jpg)

## Unabhängiger Bildwinkel

Quelle ist das 1024 × 576 Pixel grosse Video `WhatsApp Video 2026-10-26 at 12.23.55.mp4` mit 30 Bildern pro Sekunde, SHA-256 `71fc9bd4cffb4710b700d21db73f31ae1e1eb54fb659956714f293e7c1d9d855`. Das vorhandene Vergleichsbild bei 8,72 s misst 768 × 432 Pixel, SHA-256 `23564451a6c452adf6d3db7d856ff81dea41e59e18f9e2bc0d36491da0386da2`.

Für jedes benachbarte Bildpaar wurden kontrastreiche Stellen im Originalvideo über normalisierte Patch-Korrelation zugeordnet. An die Punktpaare wurde eine räumliche Drehung mit gemeinsamer Brennweite, quadratischen Pixeln und mittigem Hauptpunkt angepasst. Der robuste Fit schloss grössere Abweichungen schrittweise aus. Der folgende Bildwinkel stammt aus den Videobildern allein.

| Zeitfenster (s) | Vertikaler Bildwinkel | Verbleibende Korrespondenzen mit Fehler unter 1,75 px |
| --- | ---: | ---: |
| 6,25–7,50 | 35,09° | 101 |
| 7,50–8,25 | 35,07° | 124 |
| 8,25–8,72 | 35,03° | 181 |
| 8,72–9,20 | 34,82° | 177 |
| 9,20–9,60 | 34,70° | 190 |

Die Rundung auf 35° berücksichtigt kleine Kamerabewegungen und mögliche Stabilisierung. Die Drehung von 6,25 s bis 8,72 s bringt den in der früheren Aufnahme erkennbaren oberen Schnittpunkt der vorderen Lagerstütze auf (71, 136). Im direkt ausgewerteten Standbild liegt er bei ungefähr (74, 134).

## Kontrolle im Modell

Die aktuelle Vergleichskamera benutzt einen geschätzten Standort in 1,35 m Höhe. Die Tabelle bezieht sich auf dasselbe Bildfeld von 768 × 432 Pixeln. Die sichtbaren Tankpixel wurden durch Tiefentest der detaillierten Modellgeometrie bei eingeschalteten Bäumen und Dächern bestimmt. Die Abbildung verwendet vereinfachte Farben.

| Bezug | Original | Vorher | Neue Kamera |
| --- | --- | --- | --- |
| Fuss des Vordergrundbaums TR07 (x, y) | (478, 415) | (479, 412) | (478, 416) |
| Grüne Zwischenstütze am Dach (x, y) | (197, 162) | (157, 180) | (191, 169) |
| Untere vordere Lagerecke (x, y) | (74, 279) | (61, 272) | (84, 282) |
| Waagrechte Mitte des modellierten Tankumrisses | ca. x = 234 | x = 191 | x = 228 |
| Rechtes Ende des Tankumrisses | ca. x = 270 | x = 231 | x = 274 |
| Sichtbarer Tank im Fotostreifen x = 198–270, y = 240 | 73 von 73 px | 25 von 73 px | 59 von 73 px |
| Oberkante der modellierten Tankhaut mit Deckel | ca. y = 198 | y = 184 | y = 169 |

Der zweite Stamm verdeckt links weiterhin einen Teil des modellierten Tanks. Der Deckel erscheint 29 Pixel zu hoch, und das vordere Lagerdach sitzt zu tief. Tank, Bäume und Gebäude behalten ihre Positionen. Die Ansicht bleibt als Näherung gekennzeichnet.

Eine zweite Aufnahme mit seitlich versetztem und auf dem Lageplan markiertem Aufnahmeort würde die Tiefe dieser Anordnung klären. Im selben Querbild sollten beide Baumfüsse, Tanksockel und Deckel, die grüne Lagerecke und die Dachkante erscheinen.
