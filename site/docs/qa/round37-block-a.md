# Block A · Oktoberaufnahmen aus dem Garten

## Büro und RT03

Die Vergleichskamera für [das Büro am Tank](../../dist/assets/media/ebd03b483ac24446e65895051df0b70318aa29f205d61a437194a1ab97347c98.jpg) steht nun rund 6 cm neben dem bisherigen Modellstandpunkt. Originalkamera und persönlich gespeicherte Ansichten bleiben verfügbar. Die Abstände in der Tabelle sind Bildfehler im vollständigen Original von 1200 × 1600 px. Die Öffnungsmasse im Modell sind Schätzungen.

| Bezug im Foto | v297 | Überarbeitete Kamera |
| --- | ---: | ---: |
| Fuss des grünen Eckpfeilers | 6,6 px | 2,1 px |
| Blaues Fenster, rechte obere Ecke | 24,6 px | 17,5 px |
| Blaues Fenster, rechte untere Ecke | 27,2 px | 23,4 px |
| Linker Türpfosten oben | 33,9 px | 25,1 px |
| Rechter Türpfosten oben, zusätzlicher Kontrollpunkt | 25,8 px | 14,1 px |
| Hohe Dachecke | 50,7 px | 49,7 px |
| Mittelpunkt der Wandleuchte | 9,8 px | 17,8 px |

Im Original fällt die obere Blechkante von links nach rechts um etwa 13 px. Im Modell steigt sie weiterhin. Die seitlichen Tankkanten in Bildzeile 538 einer 660 px breiten Kopie liegen im Foto bei 156 und 288 px. Die detaillierte Tankhaut ergab vorher 139,9 und 295,2 px, neu 139,6 und 295,6 px. Der Mittelpunkt liegt in beiden Fällen rund 4,4 px links vom Original. Der Modellmantel wirkt zu breit. Deshalb bleibt die Kamera vorläufig. Für eine belastbare bauliche Korrektur wären die Traufhöhe am grünen Pfeiler und die tatsächliche Tankbreite hilfreicher als ein weiterer Kamerawechsel.

## Blick über den Garten zur Büroveranda

Im [Original WA0025 vom Oktober](../../dist/assets/media/23f96cfae56dc6ca2b2dca9f869bafe1b8b49c5ee61831078c0225356512c35d.jpg) liegen zwischen hoher Dachecke und Sockel am hofseitigen Eckpfeiler rund 101 px in der Vertikalen. Der bisherige freie Blick von Modell-X/Z = 44,80/39,00 zeigt Fenster und Tür, bildet denselben Höhenunterschied aber mit 274 px ab. Eine nahe, ebenfalls freie Versuchskamera am östlichen Rand der zentralen Toilette ergab 253 px.

Ein weiter entfernter rechnerischer Standpunkt bei X/Z = 16,60/60,12 ergab 127 px. Im gerenderten Bild verdeckt dort die zentrale Toilette einen Teil der Veranda der Vorschulklassen. Zusätzlich durchquert die Sichtlinie zum Bürofenster die bestehende Büro-Stirnwand bei X = 53,91 m. Deren Aussenkante beginnt bei X = 52,53 m. Die sichtbare Gebäudefolge im Foto geht dadurch verloren.

Die zugängliche Näherungsansicht bleibt erhalten und ist in der Vergleichsansicht ausdrücklich als vorläufig gekennzeichnet. Ein auf dem Lageplan markierter Fotostandpunkt oder ein weiterer Gartenblick mit gleichzeitig sichtbarer Toilette und Büro-Stirnwand würde die Lagefrage eingrenzen.

Die Kameraprüfung läuft mit `node tools/test_photo_camera_reviewed.cjs`. `node tools/test_rt03_v56.cjs` kontrolliert die projizierte Tankhaut, die Dachkante und die Profilteilung anhand der bestehenden Referenzen.
