# Analysiere die Schulwegsicherheit deiner Grundschule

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

## Einblicke

| 3D-isometrische Karte | Bewertung | Statistik-Karte |
| :---: | :---: | :---: |
| ![Vorschau der Karte](https://raw.githubusercontent.com/tursics/schule-speed-limit/refs/heads/main/docs/preview-map.png) | ![Vorschau der Bewertung](https://raw.githubusercontent.com/tursics/schule-speed-limit/refs/heads/main/docs/preview-score.png) | ![Vorschau der Statistik](https://raw.githubusercontent.com/tursics/schule-speed-limit/refs/heads/main/docs/preview-metrics.png) |

## Rechtslage

Die Anordnung von Geschwindigkeitsbegrenzungen im Umfeld von Schulen unterliegt in Deutschland strengen rechtlichen Vorgaben. Maßgeblich ist [§ 45 Abs. 9 StVO (Straßenverkehrs-Ordnung)](https://www.gesetze-im-internet.de/stvo_2013/__45.html). Geschwindigkeitsbeschränkungen von 30 km/h dürfen angeordnet werden u.a. vor hochfrequentierten Schulwegen, allgemeinbildenden Schulen und Förderschulen.

Berlin hat 2025 einige [Tempo 30 auf vielen Hauptstraßen aufgehoben](https://www.berlin.de/aktuelles/9725326-958090-tempo-30-koennte-auf-vielen-hauptstrasse.html) die vorher wegen Luftreinhaltegründen eingerichtet worden waren.

Zur Auszeichnung wird [Zeichen 274 StVO](https://de.wikipedia.org/wiki/Bildtafel_der_Verkehrszeichen_in_der_Bundesrepublik_Deutschland_seit_2017#Geschwindigkeitsbeschr%C3%A4nkungen_und_%C3%9Cberholverbote) verwendet.

## Datenquellen

Dieses Projekt kombiniert offene Geodaten Berlins mit der OpenStreetMap-Community.

### Liste aller Schulen in Berlin

* Liste auf der Webseite der Senatsverwaltung für Bildung, Jugend und Familie: [Schul­verzeichnis](https://www.bildung.berlin.de/Schulverzeichnis/)
  * Schuljahr 2026/27
  * Bezirk (Mitte, Friedrichshain-Kreuzberg, ...)
  * Schulart (Grundschule, Berufsschule, ...)
  * Titel
  * Schul-Nummer
  * Adresse
* Liste auf dem Geoportal bzw. Open Data Portal [Schulen - WFS](https://daten.berlin.de/datensaetze/schulen-wfs-ebc64e18)
  * Schuljahr 2026/27
  * Bezirk (Mitte, Friedrichshain-Kreuzberg, ...)
  * Schulart (Grundschule, Berufsschule, ...)
  * Titel
  * Schul-Nummer
  * Adresse
  * Geoposition als Punkt
* Liste auf Open Street Map welche mittels der Overpass API abgerufen werden kann. `building=school`
  * Bezirk (Mitte, Friedrichshain-Kreuzberg, ...)
  * teilweise Titel
  * selten Schul-Nummer
  * Adresse
  * Geoposition als Punkt oder Gebäude-Umriss

Die Daten auf **Open Street Map** können nicht zuverlässig einer Schule zugeordet werden. Auch ist nicht sichergestellt, dass alle Schulen enthalten sind.

Die sinnvollste Datenquelle scheint der **Geodatensatz von Berlin** zu sein. Er ist sowohl als Open Data verfügbar und enthält alle notwendigen Informationen zu jeder Schule. Das Projekt startete am 11. August 2026 und der erste Schultag war der 24. August. Die Daten wurden allerdings erst am 23. September aktualisert. Das war viel zu spät für eine zuverlässige Datenquelle.

Das **Schulverzeichnis** enthält annähernd die gleiche Datentiefe, hatte zum Projektstart das aktuelle Schuljahr bereits online (das Schuljahr beginnt offiziell immer am 1. August). Das Schulverzeichnis kann keine Daten exportieren und es fehlen Geodaten. Jede Detailseite einer Schule enthält einen Link zu einer Kartenansicht, von der man die Geoposition als Punkt ableiten kann. Leider wurde mein Script nach wenigen automatisierten Abrufen geblockt. Der händische Abruf der über 400 Adressen hat sich über mehrere Tage verteilt - wobei die Karte nach einer Zeit keine Geodaten mehr geliefert hatte und Google Maps zum geokodieren verwendet wurde.

Was keine der drei Datenquell kannte waren **Filialen**. OSM hat einige verzeichnet, diese kann man aber nicht zuverlässig Schulen zuordnen.

Edit: Im November wurden die Scripte für die Datenabfrage angepasst. Es werden erst alle Grundschulen aus den **Geodaten** genommen. Diese Schuldaten werden um **Bild-Link** und **Hinweistexte** aus dem **Schulverzeichnis** ergänzt. Auch können die privaten Grundschulen und Schulen mit Grundschulanteilen (Gemeinschaftsschulen, eingige Gymnasien) im Schulverzeichnis besser erkannt werden.

### Schulgebäude

Ausgehend von den Punktdaten der Schulen wurden alle Schulgebäude in einem 200x200 Meter Quadranten abgerufen. Das ist etwas unsauber, aber führte fast bei jeder Schule zu Ergebnissen. Die meisten Schulen enthielten Gebäudeumringe, einige nur Punktkoordinaten. Einige Schulen wurden in den Gebäudedaten nicht gefunden und werden in der Auswertung als Pin angezeigt.

|             | Berlin | OSM   |
| :---:       | :---:  | :---: |
| Datenquelle | [ALKIS Berlin Gebäude](https://daten.berlin.de/datensaetze/alkis-berlin-gebaude-wfs-728b368a) | [Overpass-Server](https://overpass-api.de/query_form.html) des FOSSGIS e.V. |
| Lizenz      | [dl-zero-de/2.0](https://www.govdata.de/dl-de/zero-2-0) | [OSM](https://www.openstreetmap.org/copyright)-Mitwirkende |
| Pro         | Offizielle Schulgebäude. | Bei Neubauten oftmals schneller. Als Backup sinnvoll. |
| Kontra      | Eine genaue Zuordnung zu einer Schule ist nicht möglich, da nur die Namen der Schulen benutzt werden, diese aber nicht immer in den Metadaten enthalten sind. | Der Vergleich zeigt, dass die Umrisse weniger genau sind und einige Schulgebäude fehlen. |
| Benutzt     | :white_check_mark: | :x: (nur im Debug-Modus) |

### Schulgelände

Nach dem oben beschriebenen Verfahren wurden die Schulgelände abgefragt. Punkte werden ignoriert und nur Flächen in die Datenbasis übernommen. Somit können auch nur alle Schulgelände-Polygone im 200x200 Meter Quadrant angezeigt werden.

|             | Berlin | OSM   |
| :---:       | :---:  | :---: |
| Datenquelle | [Berliner Landesgrundvermögen](https://daten.berlin.de/datensaetze/berliner-landesgrundvermogen-wfs-4e4aeecf) | [Overpass-Server](https://overpass-api.de/query_form.html) des FOSSGIS e.V. |
| Lizenz      | [dl-zero-de/2.0](https://www.govdata.de/dl-de/zero-2-0) | [OSM](https://www.openstreetmap.org/copyright)-Mitwirkende |
| Pro         | Offizielle Schulflächen. Enthällt auch Flächen, die nicht als Schule ersichtlich sind (Potentialflächen). | Bei Neubauten oftmals schneller. Als Backup sinnvoll. |
| Kontra      | Mehrfach-Schulstandorte sind nicht getrennt (Grundschule und Gymnasium können z.B. nicht getrennt erkannt werden). | Die Flächen sind teilweise unsauber gestaltet. Filialen und private Schulen sind seltener erfasst worden. |
| Benutzt     | :white_check_mark: | :x: (nur im Debug-Modus) |

### Straßennetz

Das Straßennetz für ganz Berlin wurde von der **OSM** herunter geladen und anschließend für jeden Schulpunkt im 200x200 Meter Quadrant beschnitten. Zur Typisierung von Straßen gibt es im OSM-Wiki eine eigene Seite. Besonders bei "kleinen" Straßen gibt es unterschiedliche Arten diese auszuzeichnen. Wege, Einfahrten, Parkplätze, Pfade sehen für mich kaum unterscheidbar aus. Vermutlich gibt es hier Probleme bei der korrekten Interpretation.

Das von **Berlin** [Detailnetz Berlin](https://gdi.berlin.de/geonetwork/srv/ger/catalog.search#/metadata/cf374cd3-d0b8-3e6a-92c3-75e18dd595a1) enthält alle Straßen von Berlin. Einfahrten, Parkplätze und Pfade sind nicht enthalten. Diese Datenquelle wird aber nicht verwendet weil sie mit den Tempobeschränkungen aus Berlin nicht kombinierbar sind, siehe nächster Abschnitt.

### Tempobeschränkungen

Eine Erklärung zu den [Tempobeschränkungen](https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/verkehrspolitik/tempobeschraenkungen/) in Berlin sind auf der Seite der Senatsverwaltung für Mobilität. Verkehr, Klimaschutz und Umwelt beschrieben. Es gibt Tempo 30 aus Verkehrssicherheitsgründen, Lärmschutzgründen und Luftreinhaltegründen.

Die Tempobeschränkungen können bei **OSM** über ein zusätzliches Attribut aus dem Straßennetz ausgewertet werden. Sowohl die Geschwindkeit als auch die zeitliche Einschränkungen sind vermerkt.

Die Karte mit den [Tempolimits](https://gdi.berlin.de/viewer/main/?MAPS={%22center%22:%5B389920,5819697%5D,%22zoom%22:2}&LAYERS=%5B{%22id%22:%22hintergrund_default_grau%22,%22visibility%22:true,%22transparency%22:0},{%22id%22:%22tempolimits:strassenabschnitte%22,%22visibility%22:true,%22transparency%22:0},{%22id%22:%22tempolimits:hoechstgeschwindigkeit%22,%22visibility%22:true,%22transparency%22:0}%5D) aus **Berlin** zeigt nehmen den Geschwindigkeit und zeitliche Einschränkung zusätzlich den Grund der Einschränkung an. Für jede Straße werden zwei Linien an den Straßenseiten angezeigt. Somit ist dieser Datensatz nicht mit dem Detailnetz kombiniertbar da dort jede Straße aus einer Linie in der Straßenmitte besteht.

Die Daten aus OSM sind bei der Angabe von Geschwindigkeiten teilweise unsauber. Aber auch die Daten zum Tempolimit aus Berlin enthalten Fehler bei Stichproben.

## Lokale Entwicklung

Keine komplexen Build-Schritte erforderlich! Da das Projekt auf HTML mit Vanilla JavaScript aufbaut, kannst du es direkt mit einem beliebigen lokalen Webserver starten:

```bash
# Mit Python3
python3 -m http.server 8080

# Oder mit Node npx
npx serve .
```

Öffne anschließend `http://localhost:8080` in deinem Browser.

### Daten herunterladen

Ich habe ein paar Skripte vorbereitet. Einfach in einer Bash folgende Befehle eingeben:

```
node script/berlin.js
# calls node script/fetch-berlin-schools-geo.js
# calls node script/fetch-berlin-schools-scrape.js
# calls node script/fetch-berlin-grounds.js
# calls node script/fetch-osm-grounds.js
# calls node script/fetch-berlin-buildings.js
# calls node script/fetch-osm-buildings.js
# calls node script/fetch-osm-speedlimits.js
# calls node script/generate-schoolcards.js
```

Die Daten werden im Ordner `data` abgelegt. Jede Datenquelle wird in ein GeoJSON umgewandelt. Um eine schnelle Vorschau der .geojson-Dateien zu bekommen kann man den Online-Dienst [geojson.io](https://geojson.io/) nutzen, für Vergleiche [geosuite.app](https://geosuite.app/). So soll sichergestellt werden, dass dieses Projekt auch außerhalb von Berlin funktionieren kann.

### Eigene Karten für andere Städte erstellen

Aktuell sind bei den OSM-Abfragen "Berlin" fest verankert. ToDo für mich: das ändern.

## Was fehlt noch?

Wichtige Sicherheitsfaktoren wie Ampeln, Zebrastreifen, Mittelinseln, bauliche Straßeneinengung, baulich getrennte Radwege, Poller und Fanggitter werden nicht berücksichtigt. Daten zur Verkehrszählung gibt es nur an wenigen Stellen in der Stadt. Es gibt noch Daten zur Unfallstatistik (aber verzehrt das nicht den Blick bei "nur" gefährlichen Situationen?). Die offiziellen Schulwegpläne haben ebenfalls viele Daten gesammelt - und mit den Schüler:innen validiert. In der dunklen Jahreszeit ist die Wegbeleuchtung eine mögliche Datenquelle. Verkehrsberuhigte Straßen ohne Bürgersteig fühlen sich gefährlicher an.

Die Datenqualität ist nicht 100%ig gut. Sowohl die behördlichen Daten (verkehrsberuhigte Straßen) als auch die Community Daten haben bei Stichproben Fehler gezeigt.

## Safety-Score

Der Algorithmus bewertet das Verhältnis von verkehrsberuhigten Straßen (≤ 30 km/h) zur Gesamtlänge des Straßennetzes im unmittelbaren 200x200 Meter-Quadrant der Grundschule. Zeitlich geschwindigkeitsbeschränkte Straßenabschnitte werden unterschiedlich dazu addiert. Da Schulen in Berlin von 6 bis 18 Uhr Betreuung anbieten, werden 30 km/h Geschwindigkeiten in diesem Zeitraum (mindestens Montag bis Freitag) voll angerechnet. Straßen, die nur morgens (6 bis 8 Uhr) oder Nachmittags (13:30 bis 18 Uhr) eine geringere Geschwindigkeit anbieten werden zu 50% einberechnet.

## Einsatz von KI

Na klar wurde hier mit KI gearbeitet. Das Standardmodell von Google, Gemini wurde verwendet. Ich wollte "alle meine Erkenntnisse zu jeder Schule optisch sehr gut zusammenfassen. Also Schule, Typ, Karte, Straßensituation, Kennzahlen. All sowas. Nicht langweilig. Modern. Wie wäre es mit einer gekippten 3D-Karte mit dem Schulgebäude oder Schulhof als exonierte (erhobene) Fläche".

| Bild | Beschreibung |
| :---: | :--- |
| ![Vorschau vom KI-Vorschlag](https://raw.githubusercontent.com/tursics/schule-speed-limit/refs/heads/main/docs/preview-ai-simple.png) | Das Ergebnis war typischer KI-Output: bunt, überrachendes und ein Hintergrund der niemals bei einer Datenvisualierung verwendet werden kann. Aber die Spielkarte in der Mitte hat mich abgeholt. |
| ![Vorschau vom KI-Vergleich](https://raw.githubusercontent.com/tursics/schule-speed-limit/refs/heads/main/docs/preview-ai-compare.png) | Ein Vergleich von 2 Schulen sah uninspirierend aus. Auf der rechten Seite wurde eine Spalte hinzugefügt - in einer Darstellung, die eh schwer zu verstehen ist. |
| ![Vorschau vom KI-Spiel](https://raw.githubusercontent.com/tursics/schule-speed-limit/refs/heads/main/docs/preview-ai-game.png) | Ein spielerischer Vergleich von 2 Schulen sieht schon besser aus. Aber hier kann ich keine Kennzahlen bzw. Informationen anzeigen. |
| ![Vorschau vom KI-Dashboard](https://raw.githubusercontent.com/tursics/schule-speed-limit/refs/heads/main/docs/preview-ai-dashboard.png) | Mit dem Dashboard kam ein Vorschlag für die Auswahl von Schulen und erste Auswertungen. Aber es gibt hier jede Menge Quatsch-Auswerungen. Live-Daten von Straßen? Oh jeee. |
| ![Vorschau vom KI-Resultat](https://raw.githubusercontent.com/tursics/schule-speed-limit/refs/heads/main/docs/preview-ai-result.png) | Das ist die Umsetzung der KI als HTML-Datei. Optisch ist nicht viel übrig geblieben von den bunten Vorschlägen. |


## Lizenzen

Der Quelltext der Webseite steht unter MIT-Lizenz. Die Bilder der Schulen stammen aus dem Schulverzeichnis von Berlin. Die Daten von Berlin und der OSM sind Open Data. Entsprechende Lizenzen sind in der Visualisierung ersichtlich (OSM möchte die Angabe in der Nähe ihrer Anzeige).

Typische Lizenzen für die Anzeige von Karten werden nicht benötigt, da die Karte ohne weitere Bibliotheken angezeigt wird.
