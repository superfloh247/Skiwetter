/**
 * Open-Meteo client: elevation lookup and 7-day forecast with
 * station-specific elevation downscaling and model fallback.
 *
 * Verified API facts (see docs/API-RESEARCH.md):
 * - hourly `snowfall` is in cm; `snowfall_cm` is INVALID.
 * - `freezing_level_height` is hourly-only; daily is INVALID (400).
 * - `elevation` parameter and `timezone=auto` are supported.
 */
import { CONFIG } from '../config.js';
import { fetchJson } from './fetcher.js';
import { cacheGet, cacheGetStale, cacheSet, isOffline } from '../core/cache.js';

const MODELS = ['best_match', 'icon_d2', 'icon_eu'];
const ELEVATION_CACHE_DAYS = CONFIG.ttl.elevationDays;
const FORECAST_CACHE_MS = CONFIG.ttl.forecastHours * 60 * 60 * 1000;

// Cache helpers require `deps.now` as a callable; callers may inject a fixed
// timestamp instead, so normalize once per call.
function cacheDeps(deps) {
  const now = typeof deps.now === 'function'
    ? deps.now
    : () => (typeof deps.now === 'number' ? deps.now : Date.now());
  return { ...deps, now };
}

function forecastCacheKey({ lat, lon, elevation, days }) {
  return `om-forecast-${lat.toFixed(3)}-${lon.toFixed(3)}-${elevation ?? 'na'}-${days}`;
}

/**
 * Look up the elevation for a coordinate (cached 30 days).
 * @param {number} lat
 * @param {number} lon
 * @param {object} [deps] { fetchJson, storage, now }
 * @returns {Promise<number>} metres a.s.l.
 */
export async function fetchElevation(lat, lon, deps = {}) {
  const key = `om-elev-${lat.toFixed(3)}-${lon.toFixed(3)}`;
  const cached = cacheGet(key, deps);
  if (cached && typeof cached.value === 'number') {
    return cached.value;
  }
  const url = `${CONFIG.endpoints.openMeteoElevation}?latitude=${lat}&longitude=${lon}`;
  const doFetch = deps.fetchJson || fetchJson;
  const data = await doFetch(url);
  // The endpoint answers `{"elevation": [<metres>]}`; older shapes returned the
  // array directly and a plain number is accepted too.
  const raw = data && typeof data === 'object' && !Array.isArray(data) ? data.elevation : data;
  const elevation = Array.isArray(raw) ? raw[0] : raw;
  if (typeof elevation !== 'number') {
    throw new Error('Open-Meteo elevation response missing elevation value');
  }
  cacheSet(key, elevation, ELEVATION_CACHE_DAYS * 24 * 60 * 60 * 1000, deps);
  return elevation;
}

/**
 * Fetch and normalize a 7-day forecast for a station position.
 * Fresh cache entries are served first; when every model fails (offline or
 * provider outage) the last cached response is returned so the UI can show it
 * with its own timestamp. Throws only when nothing is cached.
 * @param {object} params { lat, lon, elevation, days }
 * @param {object} [deps] { fetchJson, storage, now }
 * @returns {Promise<object>} normalized forecast model
 */
export async function fetchForecast({ lat, lon, elevation, days = 7 }, deps = {}) {
  const key = forecastCacheKey({ lat, lon, elevation, days });
  if (deps.offline ?? isOffline()) {
    // Offline: no provider is attempted. Any cached response is served and
    // marked with its fetch time so the UI can label it (REQ-NET-03).
    const entry = cacheGetStale(key, cacheDeps(deps));
    if (entry && entry.value) {
      return { ...entry.value, cachedAt: entry.cachedAt };
    }
    throw new Error('Offline and no cached Open-Meteo forecast available');
  }

  const cached = cacheGet(key, cacheDeps(deps));
  if (cached && cached.value) {
    return cached.value;
  }

  const doFetch = deps.fetchJson || fetchJson;
  let lastError = null;

  for (const model of MODELS) {
    try {
      const url = buildForecastUrl({ lat, lon, elevation, days, model });
      const raw = await doFetch(url);
      const normalized = normalizeForecast(raw);
      cacheSet(key, normalized, FORECAST_CACHE_MS, cacheDeps(deps));
      return normalized;
    } catch (err) {
      lastError = err;
    }
  }

  // Provider failure: fall back to the expired entry (SPEC §2.8 REQ-NET-03).
  // `cachedAt` tells the UI the data is not current, so it can label it.
  const stale = cacheGetStale(key, cacheDeps(deps));
  if (stale && stale.value) {
    return { ...stale.value, cachedAt: stale.cachedAt };
  }
  throw lastError;
}

function buildForecastUrl({ lat, lon, elevation, days, model }) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    hourly: 'temperature_2m,snowfall,snowfall_height,freezing_level_height,weather_code,snow_depth',
    daily: 'temperature_2m_min,temperature_2m_max,snowfall_sum',
    timezone: 'auto',
    forecast_days: String(days),
    models: model,
  });
  if (typeof elevation === 'number' && Number.isFinite(elevation)) {
    params.set('elevation', String(Math.round(elevation)));
  }
  return `${CONFIG.endpoints.openMeteoForecast}?${params.toString()}`;
}

/**
 * Normalize a raw Open-Meteo response into the internal model.
 * Snowfall stays in cm (provider unit); snow_depth stays in m and is
 * converted downstream in the snow module. Hourly times are local ISO
 * strings because timezone=auto was requested.
 * @param {object} raw
 * @returns {object} { timezone, hourly, daily }
 */
export function normalizeForecast(raw) {
  const hourlyRaw = raw.hourly || {};
  const dailyRaw = raw.daily || {};
  const hourly = (hourlyRaw.time || []).map((time, i) => ({
    time,
    temperature: pick(hourlyRaw.temperature_2m, i),
    snowfallCm: pick(hourlyRaw.snowfall, i),
    snowfallHeightM: pick(hourlyRaw.snowfall_height, i),
    freezingLevelM: pick(hourlyRaw.freezing_level_height, i),
    weatherCode: pick(hourlyRaw.weather_code, i),
    snowDepthM: pick(hourlyRaw.snow_depth, i),
  }));
  const daily = (dailyRaw.time || []).map((date, i) => ({
    date,
    tMin: pick(dailyRaw.temperature_2m_min, i),
    tMax: pick(dailyRaw.temperature_2m_max, i),
    snowfallSumCm: pick(dailyRaw.snowfall_sum, i),
  }));
  return {
    timezone: raw.timezone || 'auto',
    hourly,
    daily,
  };
}

function pick(arr, i) {
  return Array.isArray(arr) ? arr[i] : undefined;
}