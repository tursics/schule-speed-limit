# 🚗⏱️ Analysiere die Schulwegsicherheit deiner Grundschule

Interaktives Dashboard zur Analyse der Höchstgeschwindigkeit auf dem Schulweg an Berliner Grundschulen.

- [Repository](https://github.com/tursics/schule-speed-limit)
- [Ausprobieren](https://tursics.github.io/schule-speed-limit/)

![Schulwegsicherheit-Dashboard](https://raw.githubusercontent.com/tursics/schule-speed-limit/refs/heads/main/docs/preview-dashboard.png)

## Übersicht

Das Dashboard zur **Schulweg-Sicherheit** ist ein webbasiertes, interaktives Visualisierungs-Tool im Tactical Futuristic User Interface-Design. Es analysiert die direkte Umgebung (200×200 m Ausschnitt) von Berliner Grundschulen und ermittelt basierend auf Straßentypen, Tempolimits und zeitlich begrenzten Geschwindigkeitszonen einen **Sicherheits-Score**.

### Key Features

- **3D-Isometrie-Engine:** 2.5D-Darstellung mit interaktiver Kartenrotation und Tiefensortierung von 3D-Gebäudekomplexen.
- **Präzises Clipping:** Straßennetz-Längen werden exakt auf ein 200×200m Gebiet beschnitten.
- **Geschwindigkeits-Parsing:** Berücksichtigung von zeitlich eingeschränkten Tempo-30-Straßenabschnitten.
- **Sicherheits-Score:** Berechnung eines Score-Wertes pro Schule basierend auf der Länge verkehrsberuhigter Straßen.
- **URL-basiertes Zustandsmanagement:** Direktes Verlinken und Teilen von spezifischen Schul-Analysen möglich.
- **Zero-Dependency:** Reines HTML, Vanilla JavaScript und CSS.

---

## Einblicke

| 3D-isometrische Karte | Bewertung | Statistik-Karte |
| :---: | :---: | :---: |
| ![Vorschau der Karte](https://raw.githubusercontent.com/tursics/schule-speed-limit/refs/heads/main/docs/preview-map.png) | ![Vorschau der Bewertung](https://raw.githubusercontent.com/tursics/schule-speed-limit/refs/heads/main/docs/preview-score.png) | ![Vorschau der Statistik](https://raw.githubusercontent.com/tursics/schule-speed-limit/refs/heads/main/docs/preview-metrics.png) |

---

## Rechtslage

Die Anordnung von Geschwindigkeitsbegrenzungen im Umfeld von Schulen unterliegt in Deutschland strengen rechtlichen Vorgaben. Maßgeblich ist [§ 45 Abs. 9 StVO (Straßenverkehrs-Ordnung)](https://www.gesetze-im-internet.de/stvo_2013/__45.html). Geschwindigkeitsbeschränkungen von 30 km/h dürfen angeordnet werden u.a. vor hochfrequentierten Schulwegen, allgemeinbildenden Schulen und Förderschulen.

Berlin hat 2025 einige [Tempo 30 auf vielen Hauptstraßen aufgehoben](https://www.berlin.de/aktuelles/9725326-958090-tempo-30-koennte-auf-vielen-hauptstrasse.html) die vorher wegen Luftreinhaltegründen eingerichtet worden waren.

Zur Auszeichnung wird [Zeichen 274 StVO](https://de.wikipedia.org/wiki/Bildtafel_der_Verkehrszeichen_in_der_Bundesrepublik_Deutschland_seit_2017#Geschwindigkeitsbeschr%C3%A4nkungen_und_%C3%9Cberholverbote) verwendet.

---

## Daten finden

### Liste aller Schulen in Berlin

* Liste auf der Webseite der Senatsverwaltung für Bildung, Jugend und Familie: [Schul­verzeichnis](https://www.bildung.berlin.de/Schulverzeichnis/)
  * Schuljahr 2026/27
  * Bezirk (Mitte, Friedrichshain-Kreuzberg, ...)
  * Schulart (Grundschule, Berufsschule, ...)
  * Titel
  * Schul-Nummer
  * Adresse
* Liste auf dem Geoportal
* Liste auf OSM
  * Mit Overpass API kann man mit der Kategorie `amenity=school` und `entrance=main` (Haupteingang) oder `entrance=yes` die genauen Eingänge an den Grundstücksgrenzen filtern.
* Liste der Filialen ?
* Umrisse der Schulgelände

### Tempobeschränkungen

Eine Erklärung zu den [Tempobeschränkungen](https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/verkehrspolitik/tempobeschraenkungen/) in Berlin sind auf der Seite der Senatsverwaltung für Mobilität. Verkehr, Klimaschutz und Umwelt beschrieben. Es gibt Tempo 30 aus Verkehrssicherheitsgründen, Lärmschutzgründen und Luftreinhaltegründen.

* [Karte Tempolimits im Geoportal Berlin](https://gdi.berlin.de/viewer/main/?MAPS={%22center%22:%5B389920,5819697%5D,%22zoom%22:2}&LAYERS=%5B{%22id%22:%22hintergrund_default_grau%22,%22visibility%22:true,%22transparency%22:0},{%22id%22:%22tempolimits:strassenabschnitte%22,%22visibility%22:true,%22transparency%22:0},{%22id%22:%22tempolimits:hoechstgeschwindigkeit%22,%22visibility%22:true,%22transparency%22:0}%5D)
  * Straßenabschnitt
  * Geschwindigkeit (5, 10, 20, 30, ...)
  * Zeitliche Einschränkung ("07:00 - 18:00", ...)
  * Wochentag ("Montag bis Freitag", ...)
  * Grund ("angeordnete Verkehrseinschränkung", "Schulwegsicherung", ...)
  * Gültigkeit ("Zeitangabe", ...)
* Karte auf OSM

### Straßenklassifizierung

Die Straßenklassifizierung erfolgt gemäß StEP (Stadtentwicklungsplan Verkehr). Hier können Hauptverkehrsstraßen erkannt werden.

* [Karte Detailnetz Berlin im Geoportal Berlin](https://gdi.berlin.de/viewer/main/?LAYERS=[{%22id%22:%22hintergrund_default_grau%22},{%22id%22:%22detailnetz:c_strassenabschnitte%22},{%22id%22:%22detailnetz:b_bauwerke%22},{%22id%22:%22detailnetz:a_verbindungspunkte%22}])
  * Straßenabschnitt
  * Straßenname
  * StEP Klasse (I, II, III, IV, ...)
* Die Open Street Map hat eine Infoseite für die [Attribuierung von Straßen in Deutschland
](https://wiki.openstreetmap.org/wiki/Attribuierung_von_Stra%C3%9Fen_in_Deutschland)

## Daten herunterladen

Ich habe ein paar Skripte vorbereitet. Einfach in einer Bash folgende Befehle eingeben:

```
node script/fetch-bln-schools.js

node script/fetch-osm-grounds.js
node script/fetch-osm-buildings.js
node script/fetch-osm-speedlimits.js
node script/generate-osm-schoolcards.js

node script/fetch-bln-speedlimits.js

node script/fetch-alkis-buildings.js # create data/gebaeude_alkis.geojson
node script/generate-school-cards.js # create dist/schools_cards_db.json

node fetch-alkis-flurstueck.js
```

Die Daten werden im Ordner `data` abgelegt. Um eine schnelle Vorschau der .geojson-Dateien zu bekommen kann man den Online-Dienst [geojson.io](https://geojson.io/) nutzen.

Mist. Das erste Script holt die aktuelle Liste aller Schulen von der Webseite berlin.de. Beim übersetzen der Adresse zu einem Punkt auf der Karte (über die offiziellen Wege) wird die Verarbeitung blockiert. Die IP-Adresse wird für Tage gesperrt. Daher wird aktuell immer der Fernsehturm als Punkt für jede Schule genommen.

### foo bar

https://daten.berlin.de/datensaetze/tempolimits-wms-e7b13688

https://daten.berlin.de/datensaetze/schulen-wfs-ebc64e18
