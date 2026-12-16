/**
 * German dictionary (default language).
 * Flat key→string map; mirrored 1:1 by en.js.
 */
export default {
  // App
  'app.title': 'Skiwetter',
  'app.tagline': 'Schneeverhältnisse und Vorhersage für Skigebiete',

  // Navigation
  'nav.back': 'Zurück',
  'nav.favorites': 'Favoriten',
  'nav.about': 'Über diese App',

  // Favorites screen
  'favorites.title': 'Favoriten',
  'favorites.add': 'Favorit hinzufügen',
  'favorites.empty': 'Noch keine Favoriten. Füge ein Skigebiet hinzu, um Schneeverhältnisse und Vorhersage zu sehen.',
  'favorites.refreshAll': 'Alle aktualisieren',
  'favorites.refreshing': 'Aktualisiiere…',
  'favorites.remove': 'Favorit entfernen',
  'favorites.rename': 'Umbenennen',
  'favorites.moveUp': 'Nach oben',
  'favorites.moveDown': 'Nach unten',
  'favorites.rescan': 'Stationen neu suchen',
  'favorites.lastUpdate': 'Stand: {time}',
  'favorites.neverUpdated': 'Noch nicht aktualisiert',
  'favorites.snow24h': 'Neuschnee 24 h',
  'favorites.snow72h': 'Neuschnee 72 h',
  'favorites.forecastSummary': '{temp} °C · {weather}',

  // Detail screen
  'detail.title': 'Details',
  'detail.currentSnow': 'Aktuelle Schneeverhältnisse',
  'detail.forecast': '7-Tage-Vorhersage',
  'detail.stations': 'Stationen',
  'detail.editStations': 'Stationen bearbeiten',
  'detail.rescanStations': 'Stationen neu suchen',
  'detail.openSlopes': 'Geöffnete Pisten',
  'detail.openLifts': 'Geöffnete Lifte',

  // Coordinate picker
  'picker.title': 'Position auswählen',
  'picker.instructions': 'Tippe auf die Karte, um eine Position im Skigebiet zu wählen.',
  'picker.useLocation': 'Gerätestandort verwenden',
  'picker.confirm': 'Position bestätigen',
  'picker.cancel': 'Abbrechen',
  'picker.searching': 'Suche Skigebiet…',
  'picker.locationDenied': 'Standortzugriff wurde verweigert. Wähle die Position bitte auf der Karte.',
  'picker.locationUnavailable': 'Gerätestandort ist nicht verfügbar.',
  'picker.mapAttribution': 'Kartendaten © OpenStreetMap-Mitwirkende',
  'picker.candidates': 'Mehrere Skigebiete in der Nähe – bitte wählen:',
  'picker.nameLabel': 'Name des Skigebiets',
  'picker.save': 'Speichern',

  // Stations
  'stations.valley': 'Talstation',
  'stations.mid': 'Mittelstation',
  'stations.summit': 'Bergstation',
  'stations.elevation': '{m} m ü. NN',
  'stations.coordinates': '{lat}, {lon}',
  'stations.generatedLabelHint': '* = automatisch erzeugte Bezeichnung',
  'stations.missing': 'Nicht gefunden',
  'stations.uncertain': 'Ungenaue Daten',
  'stations.adjust': 'Station anpassen',
  'stations.lat': 'Breitengrad',
  'stations.lon': 'Längengrad',

  // Snow
  'snow.title': 'Schneehöhe',
  'snow.depth': 'Schneehöhe',
  'snow.depthValue': '{cm} cm',
  'snow.nodata': 'Keine Daten',
  'snow.nodataHint': 'Für diese Station sind aktuell keine Schneehöhen-Daten verfügbar.',
  'snow.kind.measured': 'Gemessen',
  'snow.kind.reported': 'Gemeldet',
  'snow.kind.analysis': 'Analyse',
  'snow.kind.modelled': 'Modelliert',
  'snow.kind.estimated': 'Geschätzt',
  'snow.asOf': 'Stand: {time}',
  'snow.stale': 'Veraltet',
  'snow.source.geosphere': 'GeoSphere Austria',
  'snow.source.snowgrid': 'SNOWGRID-CL',
  'snow.source.openMeteo': 'Open-Meteo',
  'snow.source.synop': 'Messstation',

  // Forecast
  'forecast.title': 'Vorhersage',
  'forecast.day': 'Tag',
  'forecast.minTemp': 'Min',
  'forecast.maxTemp': 'Max',
  'forecast.temp': 'Temperatur',
  'forecast.freshSnow': 'Neuschnee',
  'forecast.snowLine': 'Schneefallgrenze',
  'forecast.freezingLevel': 'Nullgradgrenze',
  'forecast.morning': 'Vormittag',
  'forecast.afternoon': 'Nachmittag',
  'forecast.snowfallValue': '{cm} cm',
  'forecast.snowfallEstimated': '{cm} cm (geschätzt)',
  'forecast.snowLineValue': '{m} m',
  'forecast.noData': 'Keine Daten',
  'forecast.source': 'Vorhersage: {source}',

  // Weather conditions (WMO-derived)
  'weather.sunny': 'Sonnig',
  'weather.mostlySunny': 'Überwiegend sonnig',
  'weather.partlyCloudy': 'Teilweise bewölkt',
  'weather.cloudy': 'Bewölkt',
  'weather.overcast': 'Bedeckt',
  'weather.rain': 'Regen',
  'weather.snow': 'Schnee',
  'weather.sleet': 'Schneeregen',
  'weather.thunderstorm': 'Gewitter',
  'weather.fog': 'Nebel',

  // Pull-to-refresh
  'ptr.pull': 'Zum Aktualisieren ziehen',
  'ptr.release': 'Loslassen zum Aktualisieren',
  'ptr.refreshing': 'Aktualisiere…',
  'ptr.done': 'Aktualisiert',
  'ptr.failed': 'Aktualisierung fehlgeschlagen',

  // iOS install hint
  'ios.hint': 'Als App installieren: Tippe auf {share} und wähle „Zum Home-Bildschirm“. ',
  'ios.hintShare': 'Teilen-Symbol',
  'ios.hintDismiss': 'Hinweis schließen',

  // Theme
  'theme.auto': 'Automatisch',
  'theme.light': 'Hell',
  'theme.dark': 'Dunkel',
  'theme.label': 'Erscheinungsbild',

  // Language
  'lang.label': 'Sprache',
  'lang.de': 'Deutsch',
  'lang.en': 'English',

  // Footer / about
  'footer.attribution': 'Datenschutz',
  'footer.kofi': 'Unterstütze mich auf Ko-fi',
  'footer.dataSources': 'Datenquellen',
  'about.title': 'Über diese App',
  'about.description': 'Skiwetter zeigt aktuelle Schneeverhältnisse und eine 7-Tage-Vorhersage für Skigebiete auf drei Höhenlagen (Tal, Mitte, Berg).',
  'about.dataNote': 'Alle Daten werden direkt von öffentlichen Diensten geladen. Nur die von dir gewählten Koordinaten werden an diese Dienste gesendet.',
  'about.osm': 'Kartendaten und Gebietsdaten: © OpenStreetMap-Mitwirkende, ODbL',
  'about.nominatim': 'Reverse-Geocoding: Nominatim © OpenStreetMap-Mitwirkende',
  'about.overpass': 'Gebietsumfragen: Overpass API',
  'about.openMeteo': 'Wettervorhersage und modellierte Schneehöhen: Open-Meteo',
  'about.geosphere': 'Schneeanalyse und Messstationen: GeoSphere Austria (CC BY 4.0)',
  'about.tiles': 'Kartenkacheln: © OpenStreetMap-Mitwirkende',
  'about.leaflet': 'Karte: Leaflet',
  'about.leafletLicense': 'Lizenz',
  'about.modelledNote': 'Modellierte Schneehöhen sind Schätzungen und können von den tatsächlichen Verhältnissen abweichen.',

  // Dialogs
  'dialog.confirmResort': 'Skigebiet bestätigen',
  'dialog.confirmResortText': 'Erkanntes Skigebiet: {name}. Stimmt der Name?',
  'dialog.editName': 'Name bearbeiten',
  'dialog.namePlaceholder': 'Name des Skigebiets',
  'dialog.removeFavorite': 'Favorit entfernen',
  'dialog.removeFavoriteText': '„{name}“ wirklich entfernen?',
  'dialog.cancel': 'Abbrechen',
  'dialog.ok': 'OK',
  'dialog.save': 'Speichern',
  'dialog.delete': 'Entfernen',
  'dialog.close': 'Schließen',
  'dialog.invalidCoords': 'Ungültige Koordinaten. Bitte Breitengrad -90 bis 90 und Längengrad -180 bis 180 eingeben.',

  // Errors
  'errors.network': 'Netzwerkfehler. Bitte später erneut versuchen.',
  'errors.rateLimited': 'Zu viele Anfragen. Bitte kurz warten.',
  'errors.timeout': 'Zeitüberschreitung. Bitte später erneut versuchen.',
  'errors.unavailable': 'Datenquelle nicht verfügbar.',
  'errors.generic': 'Etwas ist schiefgelaufen.',
  'errors.cachedFallback': 'Zeige zuletzt gespeicherte Daten ({time}).',

  // Loading
  'loading.weather': 'Lade Wetterdaten…',
  'loading.snow': 'Lade Schneedaten…',
  'loading.geo': 'Suche Skigebiet und Stationen…',

  // Empty states
  'empty.noForecast': 'Keine Vorhersage verfügbar.',
  'empty.noSnow': 'Keine Schneedaten verfügbar.',
  'empty.noStations': 'Keine Stationen gefunden. Du kannst die Stationen manuell anpassen.',

  // Accessibility
  'a11y.loading': 'Wird geladen',
  'a11y.refresh': 'Aktualisieren',
  'a11y.menu': 'Menü',
  'a11y.snowDepth': 'Schneehöhe {cm} Zentimeter, {kind}, Stand {time}',
  'a11y.weatherIcon': 'Wetter: {condition}',
  'a11y.map': 'Karte zur Positions Auswahl',
};