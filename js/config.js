/**
 * Central configuration: endpoints, cache TTLs, thresholds and
 * app-level constants. Values are per the verified API research and
 * the specification; nothing here is invented at runtime.
 */
export const CONFIG = Object.freeze({
  appVersion: '1',
  timeoutMs: 8000,
  maxRetries: 2,
  // Reused from Segelwetter (REQ-ATTR-02); never invent or replace.
  kofiUrl: 'https://ko-fi.com/florian500',
  // Attribution links shown in the footer (REQ-ATTR-01). These are reference
  // pages for licences and providers, not API endpoints.
  links: Object.freeze({
    osmCopyright: 'https://www.openstreetmap.org/copyright',
    leafletSite: 'https://leafletjs.com/',
    openMeteoSite: 'https://open-meteo.com/',
    geosphereSite: 'https://www.geosphere.at/',
  }),
  endpoints: Object.freeze({
    openMeteoForecast: 'https://api.open-meteo.com/v1/forecast',
    openMeteoElevation: 'https://api.open-meteo.com/v1/elevation',
    geosphereBase: 'https://dataset.api.hub.geosphere.at/v1',
    // Tried in order; the client falls back on failure/overload.
    overpassInstances: Object.freeze([
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter',
      'https://overpass.private.coffee/api/interpreter',
    ]),
    nominatimReverse: 'https://nominatim.openstreetmap.org/reverse',
    tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  }),
  ttl: Object.freeze({
    geoDays: 30,
    forecastHours: 3,
    snowHours: 1,
    snowModelHours: 3,
    elevationDays: 30,
  }),
  thresholds: Object.freeze({
    // Staleness limits per source kind.
    synopMaxAgeHours: 3,
    snowgridMaxAgeHours: 36,
    omSnowDepthMaxAgeHours: 24,
    // Station matching for SYNOP measurement stations.
    synopMaxDistanceKm: 15,
    synopMaxElevationDiffM: 300,
    // Geo discovery radii.
    overpassRadiusM: 2500,
    resortRadiusM: 3000,
    // Minimum score gap to prefer one resort candidate over another.
    candidateScoreGap: 0.2,
  }),
});