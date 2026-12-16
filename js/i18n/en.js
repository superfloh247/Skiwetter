/**
 * English dictionary.
 * Flat key→string map; mirrored 1:1 by de.js.
 */
export default {
  // App
  'app.title': 'Skiwetter',
  'app.tagline': 'Snow conditions and forecast for ski resorts',

  // Navigation
  'nav.back': 'Back',
  'nav.favorites': 'Favorites',
  'nav.about': 'About this app',

  // Favorites screen
  'favorites.title': 'Favorites',
  'favorites.add': 'Add favorite',
  'favorites.empty': 'No favorites yet. Add a ski resort to see snow conditions and forecast.',
  'favorites.refreshAll': 'Refresh all',
  'favorites.refreshing': 'Refreshing…',
  'favorites.remove': 'Remove favorite',
  'favorites.rename': 'Rename',
  'favorites.moveUp': 'Move up',
  'favorites.moveDown': 'Move down',
  'favorites.rescan': 'Rescan stations',
  'favorites.lastUpdate': 'As of: {time}',
  'favorites.neverUpdated': 'Not updated yet',
  'favorites.snow24h': 'Fresh snow 24 h',
  'favorites.snow72h': 'Fresh snow 72 h',
  'favorites.forecastSummary': '{temp} °C · {weather}',

  // Detail screen
  'detail.title': 'Details',
  'detail.currentSnow': 'Current snow conditions',
  'detail.forecast': '7-day forecast',
  'detail.stations': 'Stations',
  'detail.editStations': 'Edit stations',
  'detail.rescanStations': 'Rescan stations',
  'detail.openSlopes': 'Open slopes',
  'detail.openLifts': 'Open lifts',

  // Coordinate picker
  'picker.title': 'Select location',
  'picker.instructions': 'Tap the map to choose a position inside the ski resort.',
  'picker.useLocation': 'Use device location',
  'picker.confirm': 'Confirm position',
  'picker.cancel': 'Cancel',
  'picker.searching': 'Searching for ski resort…',
  'picker.locationDenied': 'Location access was denied. Please pick the position on the map.',
  'picker.locationUnavailable': 'Device location is unavailable.',
  'picker.mapAttribution': 'Map data © OpenStreetMap contributors',
  'picker.candidates': 'Several ski resorts nearby – please choose:',
  'picker.nameLabel': 'Ski resort name',
  'picker.save': 'Save',

  // Stations
  'stations.valley': 'Valley station',
  'stations.mid': 'Mid station',
  'stations.summit': 'Summit station',
  'stations.elevation': '{m} m a.s.l.',
  'stations.coordinates': '{lat}, {lon}',
  'stations.generatedLabelHint': '* = automatically generated label',
  'stations.missing': 'Not found',
  'stations.uncertain': 'Uncertain data',
  'stations.adjust': 'Adjust station',
  'stations.lat': 'Latitude',
  'stations.lon': 'Longitude',

  // Snow
  'snow.title': 'Snow depth',
  'snow.depth': 'Snow depth',
  'snow.depthValue': '{cm} cm',
  'snow.nodata': 'No data',
  'snow.nodataHint': 'No snow depth data is currently available for this station.',
  'snow.kind.measured': 'Measured',
  'snow.kind.reported': 'Reported',
  'snow.kind.analysis': 'Analysis',
  'snow.kind.modelled': 'Modelled',
  'snow.kind.estimated': 'Estimated',
  'snow.asOf': 'As of: {time}',
  'snow.stale': 'Stale',
  'snow.source.geosphere': 'GeoSphere Austria',
  'snow.source.snowgrid': 'SNOWGRID-CL',
  'snow.source.openMeteo': 'Open-Meteo',
  'snow.source.synop': 'Measurement station',

  // Forecast
  'forecast.title': 'Forecast',
  'forecast.day': 'Day',
  'forecast.minTemp': 'Min',
  'forecast.maxTemp': 'Max',
  'forecast.temp': 'Temperature',
  'forecast.freshSnow': 'Fresh snow',
  'forecast.snowLine': 'Snow line',
  'forecast.freezingLevel': 'Freezing level',
  'forecast.morning': 'Morning',
  'forecast.afternoon': 'Afternoon',
  'forecast.snowfallValue': '{cm} cm',
  'forecast.snowfallEstimated': '{cm} cm (estimated)',
  'forecast.snowLineValue': '{m} m',
  'forecast.noData': 'No data',
  'forecast.source': 'Forecast: {source}',

  // Weather conditions (WMO-derived)
  'weather.sunny': 'Sunny',
  'weather.mostlySunny': 'Mostly sunny',
  'weather.partlyCloudy': 'Partly cloudy',
  'weather.cloudy': 'Cloudy',
  'weather.overcast': 'Overcast',
  'weather.rain': 'Rain',
  'weather.snow': 'Snow',
  'weather.sleet': 'Sleet',
  'weather.thunderstorm': 'Thunderstorm',
  'weather.fog': 'Fog',

  // Pull-to-refresh
  'ptr.pull': 'Pull to refresh',
  'ptr.release': 'Release to refresh',
  'ptr.refreshing': 'Refreshing…',
  'ptr.done': 'Updated',
  'ptr.failed': 'Refresh failed',

  // iOS install hint
  'ios.hint': 'Install as app: Tap {share} and choose "Add to Home Screen". ',
  'ios.hintShare': 'Share icon',
  'ios.hintDismiss': 'Dismiss hint',

  // Theme
  'theme.auto': 'Automatic',
  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'theme.label': 'Appearance',

  // Language
  'lang.label': 'Language',
  'lang.de': 'Deutsch',
  'lang.en': 'English',

  // Footer / about
  'footer.attribution': 'Privacy',
  'footer.kofi': 'Support me on Ko-fi',
  'footer.dataSources': 'Data sources',
  'about.title': 'About this app',
  'about.description': 'Skiwetter shows current snow conditions and a 7-day forecast for ski resorts at three elevations (valley, mid, summit).',
  'about.dataNote': 'All data is loaded directly from public services. Only the coordinates you choose are sent to these services.',
  'about.osm': 'Map and area data: © OpenStreetMap contributors, ODbL',
  'about.nominatim': 'Reverse geocoding: Nominatim © OpenStreetMap contributors',
  'about.overpass': 'Area queries: Overpass API',
  'about.openMeteo': 'Weather forecast and modelled snow depth: Open-Meteo',
  'about.geosphere': 'Snow analysis and measurement stations: GeoSphere Austria (CC BY 4.0)',
  'about.tiles': 'Map tiles: © OpenStreetMap contributors',
  'about.leaflet': 'Map: Leaflet',
  'about.leafletLicense': 'License',
  'about.modelledNote': 'Modelled snow depths are estimates and may differ from actual conditions.',

  // Dialogs
  'dialog.confirmResort': 'Confirm ski resort',
  'dialog.confirmResortText': 'Detected ski resort: {name}. Is this correct?',
  'dialog.editName': 'Edit name',
  'dialog.namePlaceholder': 'Ski resort name',
  'dialog.removeFavorite': 'Remove favorite',
  'dialog.removeFavoriteText': 'Really remove "{name}"?',
  'dialog.cancel': 'Cancel',
  'dialog.ok': 'OK',
  'dialog.save': 'Save',
  'dialog.delete': 'Remove',
  'dialog.close': 'Close',
  'dialog.invalidCoords': 'Invalid coordinates. Please enter latitude -90 to 90 and longitude -180 to 180.',

  // Errors
  'errors.network': 'Network error. Please try again later.',
  'errors.rateLimited': 'Too many requests. Please wait a moment.',
  'errors.timeout': 'Timeout. Please try again later.',
  'errors.unavailable': 'Data source unavailable.',
  'errors.generic': 'Something went wrong.',
  'errors.cachedFallback': 'Showing last cached data ({time}).',

  // Loading
  'loading.weather': 'Loading weather data…',
  'loading.snow': 'Loading snow data…',
  'loading.geo': 'Searching for ski resort and stations…',

  // Empty states
  'empty.noForecast': 'No forecast available.',
  'empty.noSnow': 'No snow data available.',
  'empty.noStations': 'No stations found. You can adjust the stations manually.',

  // Accessibility
  'a11y.loading': 'Loading',
  'a11y.refresh': 'Refresh',
  'a11y.menu': 'Menu',
  'a11y.snowDepth': 'Snow depth {cm} centimetres, {kind}, as of {time}',
  'a11y.weatherIcon': 'Weather: {condition}',
  'a11y.map': 'Map for position selection',
};