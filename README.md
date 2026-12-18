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
- Langlaufende Aktionen: Buttons, die eine Anfrage starten (Geräteortung, „Position
  bestätigen“, Aktualisieren, Stations korrigieren, Löschen), zeigen während der Anfrage
  einen Spinner und sind deaktiviert, damit sie nicht mehrfach gedrückt werden können.
  Nach dem Ende der Aktion sind Spinner und Deaktivierung wieder weg — auch wenn die
  Anfrage fehlschlägt.
- Pull-to-Refresh: Ziehen nach unten aktualisiert die Daten, nur am Seitenanfang und
  oberhalb einer Schwelle.
- Offline-Betrieb über einen Service Worker mit versioniert App-Shell-Cache.
- Theme folgt automatisch den Systemeinstellungen und reagiert sofort auf Änderungen.
- Sprache folgt automatisch den Browser-Einstellungen; es wird nichts gespeichert.
- Hinweis zur PWA-Installation auf iOS, einmalig ausblendbar.

## Technologie

Skiwetter ist reines HTML, CSS und JavaScript (ES-Module). Es gibt kein Framework, keinen
Bundler und keinen Build-Schritt: Die Dateien im Repository sind genau die Dateien, die im
Browser laufen. Ebenso gibt es kein Backend und zur Laufzeit kein Node oder npm — npm wird
ausschließlich für die Tests verwendet. Alle Funktionen nutzen native Browser-APIs:
`fetch` für Netzrequests, `localStorage` für Favoriten und Cache, Service Worker für den
Offline-Betrieb, `Intl` für lokalisierte Zahlen und Datumsangaben, `matchMedia` für
Systemtheme und Display-Mode, `AbortController` für Timeouts und `navigator.geolocation`
für den Gerätestandort. Die einzige Drittbibliothek ist Leaflet 1.9.4, die unter
`vendor/leaflet/` liegt und dort zusammen mit ihrer Lizenzdatei (`vendor/leaflet/LICENSE`,
BSD-2-Clause) vendored ist.

## Architektur

Die Schichten sind eindeutig gerichtet: Die UI-Module unter `js/ui/` rufen die
Domain-Module unter `js/core/` auf, diese rufen die API-Clients unter `js/api/` auf, und die
API-Clients nutzen den gemeinsamen Fetcher `js/api/fetcher.js`, der als einzige Stelle ins
Netz geht. Jede Netzantwort wird in interne Modelle normalisiert, bevor sie die UI erreicht,
und in `localStorage` mit typabhängiger Lebensdauer zwischengespeichert. Alle URLs sind
relativ geschrieben, damit die App unter beliebigen Unterpfaden (z. B. `/Skiwetter/`) läuft.

```text
.gitignore
.nojekyll
css/app.css
css/base.css
css/components.css
css/tokens.css
fonts/Inter-Black.woff2
fonts/Inter-Bold.woff2
fonts/Inter-ExtraBold.woff2
fonts/Inter-ExtraLight.woff2
fonts/Inter-Light.woff2
fonts/Inter-Medium.woff2
fonts/Inter-Regular.woff2
fonts/Inter-SemiBold.woff2
fonts/Inter-Thin.woff2
fonts/OFL.txt
icons/apple-touch-icon.png
icons/icon-192.png
icons/icon-512.png
icons/icon-maskable-512.png
icons/icon-maskable.svg
icons/icon.svg
index.html
js/api/
js/config.js
js/core/
js/i18n/
js/ui/
manifest.webmanifest
package.json
README.md
sw.js
tests/core.test.js
tests/fixtures/
tests/helpers.js
tests/i18n.test.js
tests/integration.test.js
tests/ui.test.js
vendor/leaflet/
```

| Modul | Aufgabe |
| --- | --- |
| `js/config.js` | Endpunkte, Cache-Lebensdauern, Schwellenwerte und App-Konstanten |
| `js/api/fetcher.js` | Timeout, Wiederholungen mit Backoff, Umgang mit 429 und `Retry-After` |
| `js/api/openMeteo.js` | Vorhersage, Höhenmodell und Schneehöhe von Open-Meteo |
| `js/api/geosphere.js` | Messstationen (SYNOP) und SNOWGRID-CL von GeoSphere Austria |
| `js/api/overpass.js` | Stationsknoten und Skigebietsflächen aus OpenStreetMap |
| `js/api/nominatim.js` | Rückwärtsgeocoding für Ortsnamen |
| `js/core/cache.js` | TTL-Cache in `localStorage` |
| `js/core/geo.js` | Skigebiets-Identifikation aus Koordinaten |
| `js/core/stations.js` | Tal-, Mittel- und Gipfelstation aus OSM-Knoten |
| `js/core/forecast.js` | Vorhersage-Aggregation pro Stationshöhe und Zeitfenster |
| `js/core/snow.js` | Auswahl der Schneehöhenquelle und Altersbewertung |
| `js/core/store.js` | Favoriten speichern, umordnen, umbenennen |
| `js/core/refresh.js` | Aktualisierung mehrerer Favoriten nacheinander |
| `js/i18n/` | Übersetzungen (Deutsch, Englisch) und Sprachumschaltung |
| `js/ui/` | Screens, Dialoge, Gesten und Theme |
| `sw.js` | versionierter App-Shell-Cache und Offline-Auslieferung |

## Datenquellen und APIs

| Datenquelle | Zweck | Lizenz | Hinweis |
| --- | --- | --- | --- |
| Open-Meteo (`https://api.open-meteo.com/v1/forecast`, `https://api.open-meteo.com/v1/elevation`) | 7-Tage-Vorhersage pro Stationshöhe, Höhenmodell als Ersatz für fehlende OSM-Höhen | CC BY 4.0 | Kein API-Schlüssel. Modelle werden in der Reihenfolge `best_match`, `icon_d2`, `icon_eu` versucht; die Quelle wird in der About-Sektion als „Open-Meteo“ genannt. |
| GeoSphere Austria SNOWGRID-CL (`https://dataset.api.hub.geosphere.at/v1`) | modelliert analysierte Schneehöhe | CC BY 4.0 | Werte kommen in Metern an und werden in Zentimeter umgerechnet; Attribution „GeoSphere Austria“. |
| GeoSphere Austria SYNOP (`https://dataset.api.hub.geosphere.at/v1`) | gemessene Schneehöhe von Wetterstationen | CC BY 4.0 | Auswahl aus einer kuratierten Liste österreichischer SYNOP-Stationen nach Entfernung und Höhenunterschied. |
| OpenStreetMap / Overpass API (`https://overpass-api.de/api/interpreter`, `https://overpass.kumi.systems/api/interpreter`, `https://overpass.private.coffee/api/interpreter`) | Skigebietsflächen und Stationsknoten | ODbL | Anfragen nur beim Hinzufügen oder erneuten Scannen eines Skigebiets; die Instanzen werden der Reihe nach probiert. In der About-Sektion heißt die Quelle „© OpenStreetMap-Mitwirkende“. |
| Nominatim (`https://nominatim.openstreetmap.org/reverse`) | Rückwärtsgeocoding für den Ortsnamen | ODbL | Nur Rückwärtsgeocoding, höchstens eine Anfrage pro Sekunde, Ergebnisse 30 Tage gecacht. |
| OpenStreetMap-Kartenkacheln (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) | Karte im Koordinatenpicker | ODbL (OpenStreetMap) | Kacheln werden nur solange der Picker geöffnet ist geladen. |
| Leaflet 1.9.4 | Karte im Koordinatenpicker | BSD-2-Clause | Lokal unter `vendor/leaflet/` vendored, inklusive Lizenztext. |
| Inter (Schriftdateien unter `fonts/`) | UI-Schrift | SIL Open Font License 1.1 | Lizenztext in `fonts/OFL.txt`. |

Für keine dieser Datenquellen ist ein API-Schlüssel oder ein Konto nötig.

Die Antworten werden lokal mit festen Lebensdauern zwischengespeichert: Skigebiet und
Stationen 30 Tage, Vorhersage 3 Stunden, gemessene Schneehöhe 1 Stunde, modellierte
Schneehöhe 3 Stunden, Höhenmodell 30 Tage.

## Datenschutz

Die App hat kein Konto und sammelt keine personenbezogenen Daten. Was das Gerät verlässt,
sind ausschließlich Koordinaten und die dafür nötigen Abfragen:

- **Open-Meteo:** Breite und Länge für die Vorhersage; zusätzlich die gerundete Höhe der
  Station, wenn sie bekannt ist. Für Höhenabfragen werden nur Breite und Länge gesendet.
- **GeoSphere Austria:** Breite und Länge für die SNOWGRID-CL-Abfrage. Für SYNOP wird nur die
  Kennung der passend ausgewählten Station aus der kuratierten Stationsliste gesendet
  (`station_ids`), keine Koordinaten und keine Umgebungsabfrage.
- **Overpass / OpenStreetMap:** Breite, Länge und ein Suchradius; diese Anfrage läuft nur,
  wenn ein Skigebiet hinzugefügt oder erneut gescannt wird.
- **Nominatim:** Breite und Länge für Rückwärtsgeocoding, höchstens eine Anfrage pro Sekunde,
  Ergebnisse 30 Tage lokal gecacht. Nie wird eine Vorwärtssuche durchgeführt.
- **Kartendaten:** Kartenkacheln von `tile.openstreetmap.org` werden nur geladen, solange der
  Koordinatenpicker geöffnet ist.

Vom App-Code selbst werden kein Name, keine E-Mail-Adresse, keine IP-Adresse und keine
Kontodaten erhoben. Es gibt weder Analysen noch Tracking und keine Drittanbieter-Skripte
außer der lokal vendoreden Karte.

Die Ortung des Geräts wird nur angefragt, wenn der Nutzer die Standort-Schaltfläche im
Koordinatenpicker drückt — nie beim Start der App.

Die Content Security Policy in `index.html` (`default-src 'self'`) beschränkt
Netzzugriffe auf die eigene Herkunft sowie die oben genannten API-Hosts und den
OSM-Kachelhost.

### Lokale Speicherung

Die App schreibt folgende Einträge in `localStorage`:

- `ski-favorites`: Favoriten mit Koordinaten, Skigebiet, Stationsdaten und manuell
  geändertem Namen oder Höhe.
- `ski-cache-…`: gecachte API-Antworten mit ihrer Lebensdauer; `ski-cache-version` hält die
  Cache-Version und verwirft bei einer neuen App-Version die alten Einträge.
- `ski-ios-hint-dismissed`: Merker, dass der iOS-Hinweis ausgeblendet wurde.

Auf iOS gilt: Safari und die als Home-Screen-App installierte Version haben getrennte
`localStorage`, Favoriten wandern also nicht von einer zur anderen. iOS kann den Speicher
nach etwa einer Woche ohne Nutzung wieder entfernen; die App baut dann aus den verbleibenden
Daten erneut auf und verliert nur die Favoritenliste.

## Lokale Entwicklung

Ein Build-Schritt ist nicht nötig: Die Dateien im Repository sind die Dateien, die im Browser
laufen. Zum Ausprobieren genügt jeder statische Datei-Server, zum Beispiel

```bash
python3 -m http.server 8000
```

und danach die Adresse `http://localhost:8000/`. Node.js wird nur für die Tests gebraucht,
nicht für die App. Für den Kartenpicker und die Ortung ist HTTPS bzw. `localhost` erforderlich;
über ein einfaches `http://` in einem anderen Netz blockiert der Browser beides.

## Tests

Die App hat keine Laufzeit-Abhängigkeiten. `npm ci` installiert deshalb nichts außer dem
leeren Dependency-Set; `package.json` kennt die beiden Skripte `test` und `check-assets`.

```bash
npm ci                      # prüft das Lockfile, installiert keine Pakete
npm test                    # node --test tests/*.test.js
npm run check-assets        # jeder lokale Verweis aus index.html, Manifest und Service Worker
                            # muss im Repository existieren
SKI_LIVE_TESTS=1 npm test   # zusätzlich die echten API-Abfragen
```

`npm test` führt die vier Suites mit dem eingebauten Node-Testrunner aus:
`tests/core.test.js` (Domain und API-Clients), `tests/i18n.test.js` (Übersetzungen und
Modulgrenzen), `tests/ui.test.js` (Theme, Pull-to-Refresh, Standalone, Sprache, Formatierung,
relative URLs) und `tests/integration.test.js` (ganze Datenstrecke über aufgezeichnete
Antworten). Die reguläre Suite berührt keine öffentlichen APIs: Alle Netzantworten stammen aus
den aufgezeichneten Antworten in `tests/fixtures/`, und ein Test stellt sicher, dass während
der Suite kein einziges `fetch` ausgeführt wird.

`SKI_LIVE_TESTS=1 npm test` aktiviert zusätzlich die Opt-In-Tests gegen die echten APIs. Sie
arbeiten mit der festen Testkoordinate **47.14550, 9.75989**. Diese Koordinate liegt in einem
realen Skigebiet mit dünnen OpenStreetMap-Daten, wodurch die schwierigen Fälle geprüft werden:
wenige Stationsknoten, fehlende Höhenangaben und mehrere mögliche Skigebiete. Ohne die
Umgebungsvariable werden diese Tests übersprungen, damit `npm test` offline und reproduzierbar
bleibt. Bei der Live-Absuche können einzelne Tests übersprungen statt fehlschlagen, wenn alle
Overpass-Instanzen gerade überlastet sind — das ist Providerinstabilität, kein App-Fehler.

Syntaxprüfungen laufen mit Node direkt, ohne eigenes Skript:

```bash
for f in $(find js -name '*.js') sw.js; do node --check "$f"; done
```

## Deployment auf GitHub Pages

Die App liegt im Wurzelverzeichnis des Repositorys und wird von GitHub Pages unter
dem Unterpfad `/Skiwetter/` ausgeliefert. Da alle Verweise relativ geschrieben sind
(`index.html`, `manifest.webmanifest`, `sw.js` und die Module unter `js/`), funktioniert die
App auf jedem anderen statischen Host ebenso — der Unterpfad muss nirgends eingetragen werden.

Die leere Datei `.nojekyll` im Wurzelverzeichnis verhindert, dass GitHub Pages den Ordner
mit Jekyll verarbeitet. Ohne sie fallen Dateien und Ordner mit unterstrichenen Namen weg, und
die Auslieferung wäre unvollständig.

Zwei Workflows unter `.github/workflows/` absichern und ausliefern:

* **`ci.yml`** läuft bei jedem Push und Pull Request auf `main` und prüft in dieser Reihenfolge
  `npm ci`, `npm test`, `node --check` über alle Module unter `js/` und `sw.js`,
  `npm run check-assets` und `test -f .nojekyll`. Der Job `deploy` greift nur auf `main` und nur
  nach einem grünen Build: er lädt das Wurzelverzeichnis mit
  `actions/upload-pages-artifact@v3` hoch und veröffentlicht es mit
  `actions/deploy-pages@v4` auf der Umgebung `github-pages`. Konfigurierte Zugangsdaten gibt es
  nicht — der Deploy-Job verwendet den eingebauten `GITHUB_TOKEN` mit der Berechtigung
  `pages: write`.
* **`live-tests.yml`** läuft ausschließlich manuell über „Run workflow“ und setzt
  `SKI_LIVE_TESTS=1 npm test`. Automatische Läufe bleiben damit vollständig mockiert.

Damit der Deploy-Job veröffentlicht, muss der Repository-Inhalt in den Einstellungen unter
**Pages** als Quelle **„GitHub Actions"** gewählt werden. Diese Einstellung liegt außerhalb der
Workflows und ist einmalig von Hand zu setzen.

Ausgeliefert wird der reine Repository-Inhalt: kein Build, kein `node_modules`. Die Ordner
`tests/` und `docs/` sind auf Pages wirkungslos — sie werden nie geladen, weil kein Code sie
referenziert.

Der Service Worker (`sw.js`) legt eine versionierte App-Shell-Cache an
(`CACHE_NAME` = `skiwetter-v1`, erhöht mit `VERSION`). Navigationen laufen network-first mit
der gecachten Shell als Ersatz, statische Dateien der eigenen Herkunft cache-first.
API-Antworten und Kartenkacheln werden vom Service Worker bewusst nicht gecacht — dafür ist
die TTL-Cache der App zuständig. Ist eine neue Version installiert, meldet der Service Worker
`update-ready` und die App zeigt einen lokalisierten Hinweis zum Neuladen.

GitHub Pages kann HTML-Dateien lange cachen. Deshalb gibt es die versionierte Cache
plus den Neulade-Hinweis: nach einem Update läuft nicht unbemerkt eine alte App-Version weiter.

## Als App installieren

Skiwetter ist eine Progressive Web App: `manifest.webmanifest` erklärt `display: standalone`,
`start_url` und `scope` relativ und liefert Icons in 192 px, 512 px und als maskable Variante.

**Android und Chromium:** über das Browsermenü „Installieren“ bzw. „App hinzufügen“ wird die App
als eigene Instanz mit eigenem Startbildschirm-Eintrag angelegt.

**iOS Safari:** es gibt keinen automatischen Installationshinweis, weil iOS das Ereignis
`beforeinstallprompt` nicht unterstützt. Die Installation läuft manuell über das
Teilen-Symbol und „Zum Home-Bildschirm“. Für genau diesen Fall zeigt die App einen einmaligen
Hinweisbanner unten am Bildschirm, der sich mit einem Schließen-Knopf entfernen lässt; der
Status wird in `localStorage` unter `ski-ios-hint-dismissed` gespeichert und erscheint danach
nicht wieder. Der Banner wird nur auf iOS Safari im Nicht-Standalone-Modus angezeigt.

Auf iOS sind Safari und die installierte App zwei getrennte Umgebungen mit **getrenntem
`localStorage`**. Favoriten, die im Safari gespeichert wurden, sind in der installierten App
nicht vorhanden — und umgekehrt.

### iOS: nicht verifizierbares Verhalten

Die folgenden iOS-Eigenschaften sind dokumentiertes Plattformverhalten. Sie wurden in diesem
Projekt **nicht auf einem iOS-Gerät getestet**, weil bei der Entwicklung kein iOS-Gerät und
kein iOS-Simulator verfügbar war; geprüft wurden nur die zugehörigen Einstellungen im
Manifest, in `index.html` und in den Stylesheets.

- **Icon und Startbildschirm:** `icons/apple-touch-icon.png` ist referenziert, wie iOS das
  App-Icon für „Zum Home-Bildschirm“ zeichnet. Die tatsächliche Darstellung des Icons und der
  Startvorgang der installierten App sind auf iOS nicht verifiziert.
- **Kein `beforeinstallprompt`:** iOS feuert dieses Ereignis nicht; der manuelle Hinweisbanner
  ersetzt den automatischen Installationsdialog.
- **Getrennte Speicher:** Safari und die installierte App teilen kein `localStorage`.
- **Speicherverwurf:** WebKit kann Skript-Speicher nach etwa einer Woche Nicht-Benutzung
  entfernen; die Favoritenliste geht dann verloren.
- **Kein natives Pull-to-refresh:** in der Standalone-Ansicht gibt es keines, deshalb ist der
  eigene Zieh-Gestus am Seitenanfang umgesetzt.
- **Safe-Area-Insets:** der Viewport nutzt `viewport-fit=cover`. Die Insets werden als Tokens
  (`--safe-top`, `--safe-right`, `--safe-bottom`, `--safe-left`) aus
  `env(safe-area-inset-*)` gelesen und am Rumpf, im Kopfbereich, im Fuß, in Dialogen und im
  iOS-Hinweisbanner verwendet; der Pull-to-refresh-Bereich liegt innerhalb des gerumpften
  Inhalts. Auf Geräten mit Notch oder Home-Indicator ist die Wirkung nicht verifiziert; in
  Desktop-Browsern sind diese Werte `0`.
- **Status-Bar:** `apple-mobile-web-app-status-bar-style` ist auf `default` gesetzt. Das
  Verhalten der Status-Bar in der installierten App (Farbe, Transparenz) ist auf iOS nicht
  verifiziert.

## Sprachen

Der Browser entscheidet: Die App liest die Liste der bevorzugten Sprachen
(`navigator.languages`, sonst `navigator.language`) und wählt Deutsch, wenn eine
davon mit `de` beginnt (z. B. `de-AT`, `de-DE`), sonst Englisch. Es gibt keinen
Sprach-Schalter im UI und keine Speicherung der Sprache — ein `ski-lang`-Wert aus
einer älteren Version wird beim Start entfernt. Ändert der Nutzer die
Browser-Einstellung, gilt sie ab dem nächsten Laden. Alle Texte stammen aus zwei
Wörterbüchern unter `js/i18n/`, und die Testsuite prüft, dass beide Wörterbücher
exakt die gleichen Schlüssel enthalten.

## Themes

Das Betriebssystem entscheidet: Die App folgt `prefers-color-scheme`. Light ist der
CSS-Standard, `data-theme="dark"` auf `<html>` aktiviert die dunkle Palette. Es gibt
keinen Theme-Knopf im UI und keine Speicherung des Themes — ein `ski-theme`-Wert aus
einer älteren Version wird beim Start entfernt. Die App reagiert sofort auf eine
Änderung der Systemeinstellung, ohne Neuladen. Ein Inline-Skript in `index.html` setzt
das Theme **vor dem ersten Paint**, damit beim Start kein falsches Theme kurz aufblinkt.

Zum Aktualisieren genügt auf Touch-Geräten Pull-to-refresh: Ziehen am Listenanfang
(`scrollTop` = 0) löst über die Schwelle von 80 px eine vollständige Aktualisierung aus. Unter
`prefers-reduced-motion: reduce` werden die Zug-Animationen reduziert.

## Lizenzen und Quellenangaben

Die App nennt ihre Quellen in derselben Reihenfolge wie die About-Sektion:

- **Karten- und Gebietsdaten:** © OpenStreetMap-Mitwirkende, ODbL
- **Reverse-Geocoding:** Nominatim, © OpenStreetMap-Mitwirkende, ODbL
- **Gebietsumfragen:** Overpass API, ODbL-Daten aus OpenStreetMap
- **Wettervorhersage und modellierte Schneehöhen:** Open-Meteo.com, CC BY 4.0
- **Schneeanalyse und Messstationen:** GeoSphere Austria, CC BY 4.0
- **Kartenkacheln:** © OpenStreetMap-Mitwirkende
- **Karte:** Leaflet 1.9.4, BSD-2-Clause; der vollständige Lizenztext liegt im
  Repository unter `vendor/leaflet/LICENSE`
- **Schrift:** Inter, SIL Open Font License 1.1; der Lizenztext liegt unter `fonts/OFL.txt`

Diese Hinweise zeigt die App im Footer als Attribution-Panel — zentrierte Absätze mit
Inline-Links zu Lizenz bzw. Anbieter (Ko-fi, ODbL, Leaflet, Open-Meteo, GeoSphere Austria) —
und in der About-Sektion, die über den Link „Datenschutz“ im Footer geöffnet wird, sowie im
Kartenpicker als „Kartendaten © OpenStreetMap-Mitwirkende“ — jeweils in beiden Sprachen.
Der Ko-fi-Link führt zu `https://ko-fi.com/florian500`, übernommen aus Segelwetter; die
Link-Ziele stehen in `CONFIG.links`. Die Bedingungen der Open-Meteo-Free-Tier erlauben für
nicht-kommerzielle Apps ausdrücklich Trinkgeld- bzw. Spenden-Einnahmen, etwa über Ko-fi.

## Bekannte Einschränkungen

Diese Punkte sind dokumentiertes Plattform- bzw. Anbieterverhalten, keine Fehler der App:

- Die Datenvollständigkeit von OpenStreetMap schwankt. In dünn erfassten Gebieten zeigt die
  App gekennzeichnete Lücken statt erfundener Daten.
- Die Haupt-Instanz von Overpass ist zeitweise überlastet (HTTP 502). Backoff, mehrere
  Spiegel-Instanzen und gecachte Gebietsdaten federn das ab; im ungünstigsten Fall wird ein
  Favorit mit gecachten oder unvollständigen Daten angelegt.
- SYNOP deckt nur die kuratierte Liste österreichischer Messstationen ab. Stationen außerhalb
  Österreichs wären eine Erweiterung der Liste.
- Die Nullgradgrenze ist keine Schneelinie; die Oberfläche kennzeichnet sie entsprechend.
- Modellierte Schneehöhen (SNOWGRID, Open-Meteo) sind Schätzungen und können von der
  tatsächlichen Lage abweichen.
- Auf iOS sind Safari und die installierte App getrennte Speicherumgebungen; WebKit kann
  Skript-Speicher nach etwa einer Woche Nicht-Benutzung verwerfen, wodurch Favoriten verloren
  gehen können.
- iOS kennt kein `beforeinstallprompt` und in der Standalone-Ansicht kein natives
  Pull-to-refresh; beides ist in der App selbst umgesetzt.
- GitHub Pages kann HTML-Dateien lange cachen. Dagegen wirkt die versionierte
  Service-Worker-Cache mit Neulade-Hinweis.
- Vorübergehende Anbieterfehler (zum Beispiel HTTP 503 bei Open-Meteo) werden wiederholt und
  fallen auf gecachte Daten zurück.
