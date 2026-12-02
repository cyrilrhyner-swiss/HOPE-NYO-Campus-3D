# Block A · Untere blaue Vordachkante am Durchgang zum Lager

Der Ablaufbogen am äusseren Ende und der Anschluss neben dem grünen Eckpfeiler identifizieren dieselbe kurze Stirnkante in drei Oktoberaufnahmen. Die höher liegende Ecke des Hauptdachs ist ein eigener Bezugspunkt. Abgelesen wurde jeweils die Oberkante der blauen Blende. Beim engen Durchgang verdeckt das graue Rohr ihren Mittelteil, beide Enden sind sichtbar.

| Ansicht und Prüfgrösse | Äusseres Ende am Beet, Foto / Modell (x, y in px) | Inneres Ende an der Wand, Foto / Modell (x, y in px) |
| --- | --- | --- |
| [Hofecke](../../dist/assets/media/privacy-photo-omitted.svg), 600 × 800 | (199, 83) / (264, 130) | (468, 158) / (497, 211) |
| [Durchgang](../../dist/assets/media/privacy-photo-omitted.svg), 600 × 800 | ca. (152, 144) / (185, 163) | ca. (263, 260) / (271, 243) |
| [Weitwinkel mit RT02](../../dist/assets/media/privacy-photo-omitted.svg), 800 × 600 | ca. (229, 219) / (221, 230) | ca. (295, 230) / (298, 244) |

Die Bildkoordinaten beziehen sich auf den vollständigen, proportional verkleinerten Ausschnitt ab oben links. Die Modellkoordinaten ergeben sich aus den zwei Punkten der Gruppe `Low canopy outline` in [Runde 47](round47-block-a-corner.json), den für diese Bilder hinterlegten `candidatePose`-Werten und der Projektion in [review_block_a_corner_round47.py](../../tools/review_block_a_corner_round47.py). Für die aktuellen Kameras ist zuerst `hope-photo-fit-pilots.js`, dann `hope-photo-final-camera.js` zu laden.

**Befund.** In der Hofecke liegen beide modellierten Enden zu tief im Bild. Im Durchgang liegt das innere Ende dagegen etwa 17 px zu hoch. Auch der äussere Endpunkt liegt in den beiden Nahansichten zu weit rechts, in der Weitwinkelansicht rund 8 px zu weit links. Als Gegenprobe würde bei festen Kameras und festem Z die Höhe des inneren Endes in der Hofansicht um ca. 0,39 m steigen, im Durchgang um ca. 0,36 m sinken müssen. Diese Werte zeigen die Unsicherheit der Zuordnung von Bildfehler und Bauteilmass.

**Entscheid.** Die drei Aufnahmen rechtfertigen derzeit keine gemeinsame Höhen- oder Ausladungskorrektur. Für die nächste Anpassung am ersten grünen Verandapfosten die Höhe von der fertigen Verandaplatte bis zur oberen blauen Kante am Beet und den rechtwinkligen Abstand derselben Kante zur Fassadenflucht aufnehmen. Ein zweites Höhenmass am Wandanschluss bestimmt das Gefälle.
