# Block A · Büroende und RT03 · Fotoabgleich zum Modellabschluss

Die Oktoberaufnahmen `oct26_office_tank` und `wa27_0028` zeigen das Büroende, den schmalen Betonrand, den freistehenden Tank und den abgewinkelten Zulauf. Die Mai-Aufnahmen WA0061 und WA0066 zeigen dieselbe Leitung von der anderen Gebäudeseite. Die Platzierung eignet sich für das visuelle Campusmodell. Die aufgeführten Modellmasse sind Schätzwerte für den Bestand.

## Dachkante

In der Büroaufnahme lässt sich das Profil des Blechs gegen den Himmel ablesen. Im 1200 × 1600 Pixel grossen Original liegen zehn aufeinanderfolgende Scheitel bei x ≈ 623, 684, 743, 809, 867, 926, 990, 1044, 1106 und 1161 Pixeln. Der mittlere Bildabstand beträgt rund 60 Pixel. Die Scheitel heben sich um etwa 3–7 Pixel von den flachen Zwischenstücken ab. Mit der angenäherten Bürokamera entspricht das etwa 0,19–0,20 m Teilung und 0,02 m Höhe. Im Modell folgen die erhabenen Faltungen dem Hauptdach über der Bürobucht bis zur gegenüberliegenden Traufe. Die Täler liegen auf dem bestehenden Dach. Die Ecken, der Dachüberstand, die Durchgänge und die Regenrinne behalten ihre Bezugspunkte.

| Bezug | Im visuellen Modell |
| --- | ---: |
| Höhe der ebenen Blechoberseite auf der Hofseite ab Modellebene Y = 0 | 4,46 m |
| Höhe derselben Blechoberseite auf der Rückseite ab Y = 0 | 3,58 m |
| Waagrechter Abstand der beiden Dachkanten, entsprechend rund 6,9° Gefälle | 7,30 m |
| Waagrechter Überstand am Gartenende von der fertigen Stirnwandflucht bis zur äusseren Dachkante | 0,45 m |
| Breite einer Wiederholung des Büroblechprofils / Höhe eines Scheitels über dem Tal | 0,195 m / 0,020 m |

Die tiefe Ecke der bestehenden Blechfläche beim Rinnenauslauf projiziert in WA0028 auf (1091, 771), im Foto liegt sie bei (1088, 766). Die Abweichung beträgt 5,8 px im Originalformat 1200 × 1600. In der Büroaufnahme projiziert die hohe hofseitige Ecke auf (560, 174) gegenüber (550, 124) im Original, ein Abstand von rund 51 px. Der lange obere Rand hat im Bild einen anderen Fluchtwinkel. Die Mai-Fotos WA0061 und WA0066 bestätigen die Richtung des Ablaufs und den Anschluss an der tiefen Gebäudekante. Diese Anhaltspunkte tragen die visuelle Zuordnung der beiden Dachkanten. Der R24-Unterlagensatz beschreibt den äusseren Dachzulauf schematisch.

Der historische Schulentwurf zeigt ein zur Veranda ansteigendes Pultdach, etwa 5° Neigung und einen Überstand von 0,50 m. Die Zeichnung bezeichnet den Block nicht eindeutig. Die Höhen und die Ausladung des heutigen Bürodachs bleiben vor Ort nachzumessen. Das gilt besonders für die Rückseite, da die Mai-Aufnahmen auch einen höheren Ansatz zulassen.

## Tanklage

Die Modellmittellinie von RT03 liegt bei X = 55,734 m und Z = 39,900 m. Der rechtwinklige Abstand von der gartenseitigen Stirnwandflucht bei Z = 37,500 m zum nominellen Tankmantel mit 2,20 m Durchmesser beträgt rund **1,30 m**. Entlang der Stirnwand liegen rund **3,20 m** zwischen der hofseitigen grünen Gebäudeecke und der Tankmittelachse. Vom äusseren Betonrand bis zum Tanksockel verbleiben im Modell rund 0,34 m. Die 2,80 m aus der Notiz zum Lager betreffen RT02.

Zur Bildprüfung wurde die sichtbare Tanksilhouette aus den Dreiecken der detaillierten Tankhaut auf eine horizontale Linie durch die mittleren Rippen projiziert. Die Tabelle nennt x-Koordinaten in proportional skalierten Originalen. Die Position der Bildmitte des Tanks ist der Mittelwert der beiden Silhouettenkanten.

| Foto · Bildbreite | Bildzeile | Foto, links / rechts | Modell, links / rechts | Abweichung der Tankmitte |
| --- | ---: | ---: | ---: | ---: |
| Oktober, Büro und RT03 · 660 px | 538 | 156 / 288 | 139,9 / 295,2 | 4,4 px nach links |
| Oktober, WA0028 · 660 px | 531 | 417 / 565 | 420,6 / 555,8 | 2,8 px nach links |

Die mittlere Bildlage stimmt in beiden Aufnahmen auf weniger als 1 % der Bildbreite überein. Die Breite der projizierten Silhouette weicht um 23 bzw. 13 px ab. In den beschnittenen Mai-Bildern liegt die linke Tankkante bei WA0066 rund 62 px zu weit links (Bildbreite 1160 px) und bei WA0061 rund 64 px zu weit rechts (1280 px). Die Kamera- und Formabweichungen reichen für eine Vermessung der Tanklage nicht aus. Die Oktoberfotos tragen die jetzige geschätzte Platzierung. Die genaue Lage bleibt als Messpunkt dokumentiert.

## Prüfung

- `node tools/test_rt03_v56.cjs` prüft die beiden Oktober-Silhouetten, die Dachfläche und ihre Faltungen, Dach ein/aus, Tankauswahl, Kollision, den freien Betonrand und den Anschluss des Einlaufs an der Tankschulter.
- `node tools/test_photo_office_landings.cjs` prüft die Verbindung zwischen Büroeckpfeiler und Dach sowie die angrenzenden Gehflächen.
- `node tools/test_tank_profile_quality.cjs`, `node tools/test_rain_existing_flow.cjs` und `node tools/test_rain_routes_v124.cjs` prüfen beide Qualitätsstufen, die Position der Tankprofile und die durchgehende animierte Verbindung von den Dachrinnen in die drei Tanks.
