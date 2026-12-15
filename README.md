# Skiwetter

Skiwetter ist eine statische Skiwetter-Web-App für das Handy. Sie erwartet keine Anmeldung,
keinen Server und keine API-Schlüssel: Der Standort wird als Koordinatenpunkt gesetzt, aus
OpenStreetMap das nächstgelegene Skigebiet ermittelt und daraus Tal-, Mittel- und
Gipfelstation abgeleitet. Für diese Stationen zeigt die App die aktuelle Schneehöhe mit
Datenquelle, einen 7-Tage-Vorhersageverlauf pro Stationshöhe sowie Neuschnee über 24 und 72
Stunden. Favoriten bleiben im Browser erhalten, die Oberfläche ist auf Deutsch und Englisch
verfügbar, hell und dunkel, und die App lässt sich als installierbare PWA nutzen; gehostet
wird sie auf GitHub Pages.

## Projektübersicht

Skiwetter ist bewusst ohne Framework, ohne Build-Schritt und ohne Backend gebaut. Die Dateien
laufen unverändert im Browser, es gibt keine Konten, keine Analysen und kein Tracking. Es
werden ausschließlich frei lizenzierte Datenquellen verwendet, und es werden keine Daten
erfunden: Wenn eine Quelle nichts liefert, zeigt die App „Keine Daten“ statt eines
geschätzten Wertes. Alle Netzantworten werden lokal zwischengespeichert, damit die App
offline weiter funktioniert.

## Funktionen

- Koordinaten auswählen: per Karte (Leaflet) mit Tipp-Marker oder über die Geräteortung.
- Skigebiet erkennen: Kandidaten aus OpenStreetMap werden bewertet; bei mehreren möglichen
  Skigebieten fragt ein Bestätigungsdialog nach.
- Stations erkennen: Tal-, Mittel- und Gipfelstation nach Höhe und Entfernung, mit
  manueller Korrektur der Koordinaten einer Station.
- Aktuelle Schneehöhe mit Quellenangabe — gemessen (Messstation), analysiert
  (SNOWGRID-CL) oder modelliert (Open-Meteo) — und Altersangabe „Stand“.
- Neuschnee über 24 Stunden und über 72 Stunden.
- 7-Tage-Vorhersage für jede Stationshöhe mit Temperatur, Neuschnee und Bedingungen für
  Vormittag und Nachmittag.
- Nullgradgrenze wird ausdrücklich als Nullgradgrenze beschriftet, nicht als Schneefallgrenze.
- Favoritenliste mit manuell umordenbarer Reihenfolge und umbenennbaren Namen.
- Pull-to-Refresh: Ziehen nach unten aktualisiert die Daten, nur am Seitenanfang und
  oberhalb einer Schwelle.
- Offline-Betrieb über einen Service Worker mit versioniert App-Shell-Cache.
- Theme-Umschaltung zwischen Auto, Hell und Dunkel, inklusive Reaktion auf das Systemtheme.
- Sprachumschaltung zwischen Deutsch und Englisch; die Sprache wird gespeichert.
- Hinweis zur PWA-Installation auf iOS, einmalig ausblendbar.
