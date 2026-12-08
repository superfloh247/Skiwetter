/**
 * GeoSphere Austria client: SNOWGRID-CL modelled snow depth analysis and
 * SYNOP station observations, plus the curated SYNOP station list.
 *
 * Verified API facts (see docs/API-RESEARCH.md):
 * - SNOWGRID dataset `snowgrid_cl-v2-1d-1km` via the timeseries endpoint;
 *   `snow_depth` is in metres (converted here to cm, exact x100).
 * - SYNOP dataset `synop-v1-1h` via the station endpoint; requires
 *   `station_ids` (no bbox queries). `schnee`/`nschnee` are WMO code-table
 *   values in cm (Table 3889 / Table 3870); `T` is in degrees Celsius.
 * - Rate limiting: HTTP 429 observed after ~5 rapid requests, so all
 *   requests are serialized through a module-level queue.
 * - Licence: CC BY 4.0 (GeoSphere Austria). Attribution required.
 */
import { CONFIG } from '../config.js';
import { fetchJson } from './fetcher.js';

const SNOWGRID_DATASET = 'snowgrid_cl-v2-1d-1km';
const SYNOP_DATASET = 'synop-v1-1h';

/**
 * Curated list of Austrian SYNOP stations relevant for ski areas.
 * Source: GeoSphere Austria station catalog
 * (https://dataset.api.hub.geosphere.at/v1/station/historical/synop-v1-1h/filter),
 * retrieved 2026-12-08. Every entry was verified to be active and to return
 * data via the station endpoint (no "not allowed" HTTP 400).
 * List version: 2026-12-08. Extend when new countries are added.
 */
export const SYNOP_STATIONS = Object.freeze([
  { id: '11099', name: 'BLUDENZ', lat: 47.147778, lon: 9.829444, elevation: 571 },
  { id: '11304', name: 'BRAND', lat: 47.103056, lon: 9.738333, elevation: 1029 },
  { id: '11112', name: 'LANDECK', lat: 47.140278, lon: 10.563611, elevation: 796 },
  { id: '11307', name: 'LANGEN/ARLBERG', lat: 47.131667, lon: 10.123333, elevation: 1221 },
  { id: '11306', name: 'SCHROECKEN', lat: 47.261667, lon: 10.086111, elevation: 1244 },
  { id: '11308', name: 'WARTH', lat: 47.255833, lon: 10.186111, elevation: 1478 },
  { id: '11312', name: 'GALTUER', lat: 46.968056, lon: 10.185556, elevation: 1587 },
  { id: '11127', name: 'OBERGURGL', lat: 46.866944, lon: 11.024444, elevation: 1941 },
  { id: '11316', name: 'PITZTALER GLETSCHER', lat: 46.926944, lon: 10.879167, elevation: 2864 },
  { id: '11318', name: 'BRUNNENKOGEL / OETZTALER ALPEN', lat: 46.912778, lon: 10.861667, elevation: 3437 },
  { id: '11330', name: 'MAYRHOFEN', lat: 47.1625, lon: 11.851667, elevation: 640 },
  { id: '11126', name: 'PATSCHERKOFEL', lat: 47.208889, lon: 11.462222, elevation: 2251 },
  { id: '11110', name: 'GALZIG', lat: 47.129722, lon: 10.230278, elevation: 2079 },
  { id: '11345', name: 'ST. VEIT IM PONGAU', lat: 47.329167, lon: 13.155, elevation: 749 },
  { id: '11372', name: 'BAD GASTEIN', lat: 47.110556, lon: 13.133333, elevation: 1092 },
  { id: '11343', name: 'SONNBLICK', lat: 47.054167, lon: 12.9575, elevation: 3109 },
  { id: '11138', name: 'RUDOLFSHUETTE-ALPINZENTRUM', lat: 47.135, lon: 12.625833, elevation: 2317 },
  { id: '11340', name: 'SCHMITTENHOEHE', lat: 47.328611, lon: 12.738056, elevation: 1956 },
  { id: '11149', name: 'OBERTAUERN', lat: 47.248889, lon: 13.559722, elevation: 1772 },
  { id: '11349', name: 'KATSCHBERG', lat: 47.060556, lon: 13.614722, elevation: 1635 },
  { id: '11337', name: 'LOFERER ALM', lat: 47.597778, lon: 12.646111, elevation: 1619 },
  { id: '11155', name: 'FEUERKOGEL', lat: 47.816667, lon: 13.717778, elevation: 1618 },
  { id: '11351', name: 'RAMSAU/DACHSTEIN', lat: 47.425278, lon: 13.634167, elevation: 1207 },
].map(Object.freeze));

/**
 * Find the nearest curated SYNOP station within the distance and elevation
 * windows from CONFIG.thresholds. Stations with unknown elevation (null)
 * pass the elevation window but never win against stations with a known
 * elevation at equal distance.
 * @param {number} lat
 * @param {number} lon
 * @param {number|null} elevationM target elevation in metres a.s.l.
 * @param {Array} [stations]
 * @returns {object|null} station entry or null when none qualifies
 */
export function findNearestStation(lat, lon, elevationM, stations = SYNOP_STATIONS) {
  const maxDistKm = CONFIG.thresholds.synopMaxDistanceKm;
  const maxElevDiffM = CONFIG.thresholds.synopMaxElevationDiffM;
  let best = null;
  let bestDistKm = Infinity;

  for (const station of stations) {
    const distKm = haversineKm(lat, lon, station.lat, station.lon);
    if (distKm > maxDistKm) continue;
    if (typeof station.elevation === 'number' && typeof elevationM === 'number') {
      if (Math.abs(station.elevation - elevationM) > maxElevDiffM) continue;
    }
    // Prefer stations with known elevation when distances tie.
    const knownBonus = typeof station.elevation === 'number' ? 0 : 1e-6;
    if (distKm + knownBonus < bestDistKm) {
      bestDistKm = distKm + knownBonus;
      best = station;
    }
  }
  return best;
}

/**
 * Fetch the latest SNOWGRID-CL modelled snow depth for a coordinate.
 * @param {number} lat
 * @param {number} lon
 * @param {object} [deps] { fetchJson, now }
 * @returns {Promise<object>} { depthCm, timestamp, kind: 'analysis' }
 */
export async function fetchSnowgridDepth(lat, lon, deps = {}) {
  const end = new Date();
  const start = new Date(end.getTime() - 2 * 24 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    parameters: 'snow_depth',
    start: toIsoMinute(start),
    end: toIsoMinute(end),
    lat_lon: `${lat},${lon}`,
  });
  const url = `${CONFIG.endpoints.geosphereBase}/timeseries/historical/${SNOWGRID_DATASET}?${params.toString()}`;
  const raw = await enqueue(() => (deps.fetchJson || fetchJson)(url));

  const feature = raw && raw.features && raw.features[0];
  const param = feature && feature.properties && feature.properties.parameters
    && feature.properties.parameters.snow_depth;
  if (!param || !Array.isArray(param.data) || param.data.length === 0) {
    throw new Error('SNOWGRID response missing snow_depth data');
  }
  const timestamps = (raw.timestamps || []);
  // Find the latest non-null value.
  let index = -1;
  for (let i = param.data.length - 1; i >= 0; i--) {
    if (typeof param.data[i] === 'number') { index = i; break; }
  }
  if (index === -1) {
    throw new Error('SNOWGRID response contains no snow_depth values');
  }
  const depthM = param.data[index];
  const unit = (param.unit || 'm').toLowerCase();
  const depthCm = unit === 'm' ? depthM * 100 : depthM;
  return {
    depthCm: Math.round(depthCm * 10) / 10,
    timestamp: timestamps[index] || null,
    kind: 'analysis',
  };
}

/**
 * Fetch the latest SYNOP station observation (total snow depth, fresh snow,
 * temperature). `schnee` and `nschnee` are WMO code-table values already in
 * cm; null values (missing report) are preserved as null.
 * @param {string} stationId
 * @param {object} [deps] { fetchJson }
 * @returns {Promise<object>} { depthCm, freshSnowCm, temperatureC, timestamp, kind: 'measured' }
 */
export async function fetchSynop(stationId, deps = {}) {
  const end = new Date();
  const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    station_ids: String(stationId),
    parameters: 'schnee,nschnee,T',
    start: toIsoMinute(start),
    end: toIsoMinute(end),
  });
  const url = `${CONFIG.endpoints.geosphereBase}/station/historical/${SYNOP_DATASET}?${params.toString()}`;
  const raw = await enqueue(() => (deps.fetchJson || fetchJson)(url));

  const feature = raw && raw.features && raw.features[0];
  const props = feature && feature.properties;
  if (!props || !props.parameters) {
    throw new Error('SYNOP response missing station data');
  }
  const timestamps = raw.timestamps || [];
  const schnee = props.parameters.schnee || {};
  const nschnee = props.parameters.nschnee || {};
  const temp = props.parameters.T || {};

  const depth = latestNonNull(schnee.data, timestamps);
  const fresh = latestNonNull(nschnee.data, timestamps);
  const temperature = latestNonNull(temp.data, timestamps);

  return {
    depthCm: depth ? depth.value : null,
    freshSnowCm: fresh ? fresh.value : null,
    temperatureC: temperature ? temperature.value : null,
    timestamp: depth ? depth.timestamp : (fresh ? fresh.timestamp : null),
    kind: 'measured',
  };
}

/**
 * Serialize GeoSphere requests through a module-level queue: the API
 * returns 429 after ~5 rapid requests, so concurrent calls are chained.
 * @param {() => Promise<object>} task
 * @returns {Promise<object>}
 */
let queue = Promise.resolve();
function enqueue(task) {
  const run = queue.then(task, task);
  // Keep the chain alive even when a task rejects.
  queue = run.catch(() => {});
  return run;
}

function latestNonNull(data, timestamps) {
  if (!Array.isArray(data)) return null;
  for (let i = data.length - 1; i >= 0; i--) {
    if (typeof data[i] === 'number') {
      return { value: data[i], timestamp: timestamps[i] || null };
    }
  }
  return null;
}

/**
 * Haversine distance in kilometres.
 */
function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function toIsoMinute(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}