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
import { cacheGet, cacheSet } from '../core/cache.js';

const MODELS = ['best_match', 'icon_d2', 'icon_eu'];
const ELEVATION_CACHE_DAYS = CONFIG.ttl.elevationDays;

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
 * Tries models in order (best_match, icon_d2, icon_eu); throws only
 * when all fail (caller falls back to cache).
 * @param {object} params { lat, lon, elevation, days }
 * @param {object} [deps] { fetchJson }
 * @returns {Promise<object>} normalized forecast model
 */
export async function fetchForecast({ lat, lon, elevation, days = 7 }, deps = {}) {
  const doFetch = deps.fetchJson || fetchJson;
  let lastError = null;

  for (const model of MODELS) {
    try {
      const url = buildForecastUrl({ lat, lon, elevation, days, model });
      const raw = await doFetch(url);
      return normalizeForecast(raw);
    } catch (err) {
      lastError = err;
    }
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