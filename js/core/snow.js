/**
 * Snow source selection and staleness (SPEC §6.4).
 * Priority chain per station: nearest qualifying SYNOP observation
 * (measured) → SNOWGRID-CL analysis at the station coordinate →
 * Open-Meteo hourly snow_depth (modelled). Every reading carries
 * source, kind and timestamp; stale readings are flagged, and when
 * nothing is available the result is null ("No data"). Unit conversions
 * m→cm are exact (x100); no estimation is involved.
 */
import { CONFIG } from '../config.js';
import { findNearestStation, fetchSnowgridDepth, fetchSynop } from '../api/geosphere.js';
import { fetchForecast } from '../api/openMeteo.js';
import { cacheGet, cacheGetStale, cacheSet, isOffline } from './cache.js';

const HOUR_MS = 3600 * 1000;

/**
 * i18n keys for the source labels shown in the UI.
 */
export const SOURCE_LABELS = Object.freeze({
  measured: 'snow.source.synop',
  analysis: 'snow.source.snowgrid',
  modelled: 'snow.source.openMeteo',
});

/**
 * Fetch the current snow reading for one station.
 * @param {object} station Station per SPEC §3.1
 * @param {object} [deps] { fetchSynop, fetchSnowgridDepth, fetchForecast,
 *   findNearestStation, storage, now }
 * @returns {Promise<object>} { reading: SnowReading|null, stale: boolean }
 */
export async function fetchStationSnow(station, deps = {}) {
  const now = resolveNow(deps);
  const findStation = deps.findNearestStation || findNearestStation;
  const getSnowgrid = deps.fetchSnowgridDepth || fetchSnowgridDepth;
  const getSynop = deps.fetchSynop || fetchSynop;
  const getForecast = deps.fetchForecast || fetchForecast;
  // Offline: no provider is attempted; expired cache entries are served and
  // flagged stale so the UI can show "as of {timestamp}" (REQ-NET-03).
  const offline = deps.offline ?? isOffline();

  const candidates = [];
  // Every provider that could not deliver data; used to explain "No data"
  // with the source and reason (REQ-NET-03).
  const failures = [];

  // 1. SYNOP (measured): nearest qualifying station.
  const synopStation = findStation(
    station.coordinate.lat,
    station.coordinate.lon,
    station.elevation
  );
  const synopKey = synopStation ? `snow-synop-${synopStation.id}` : null;
  if (synopStation) {
    let synop = null;
    if (offline) {
      const entry = cacheGetStale(synopKey, cacheDeps(deps));
      synop = entry && entry.value ? entry.value : null;
      if (!synop) failures.push(new Error('Offline and no cached SYNOP data available'));
    } else {
      const cached = cacheGet(synopKey, cacheDeps(deps));
      synop = cached && cached.value ? cached.value : null;
      if (!synop) {
        try {
          synop = await getSynop(synopStation.id, deps);
          if (synop) {
            cacheSet(synopKey, synop, CONFIG.ttl.snowHours * HOUR_MS, cacheDeps(deps));
          }
        } catch (err) {
          // Provider failure: serve the expired entry (REQ-NET-03).
          const staleEntry = cacheGetStale(synopKey, cacheDeps(deps));
          synop = staleEntry && staleEntry.value ? staleEntry.value : null;
          if (!synop) failures.push(err);
        }
      }
    }
    if (synop && typeof synop.depthCm === 'number' && synop.timestamp) {
      candidates.push({
        reading: {
          depthCm: synop.depthCm,
          kind: 'measured',
          source: synopStation.name,
          timestamp: synop.timestamp,
        },
        maxAgeHours: CONFIG.thresholds.synopMaxAgeHours,
      });
    }
  }

  // 2. SNOWGRID-CL analysis at the station coordinate.
  const snowgridKey =
    `snow-snowgrid-${station.coordinate.lat.toFixed(3)}-${station.coordinate.lon.toFixed(3)}`;
  let snowgrid = null;
  if (offline) {
    const entry = cacheGetStale(snowgridKey, cacheDeps(deps));
    snowgrid = entry && entry.value ? entry.value : null;
    if (!snowgrid) failures.push(new Error('Offline and no cached SNOWGRID data available'));
  } else {
    const snowgridCached = cacheGet(snowgridKey, cacheDeps(deps));
    snowgrid = snowgridCached && snowgridCached.value ? snowgridCached.value : null;
    if (!snowgrid) {
      try {
        snowgrid = await getSnowgrid(
          station.coordinate.lat, station.coordinate.lon, deps
        );
        if (snowgrid) {
          cacheSet(snowgridKey, snowgrid, CONFIG.ttl.snowHours * HOUR_MS, cacheDeps(deps));
        }
      } catch (err) {
        const staleEntry = cacheGetStale(snowgridKey, cacheDeps(deps));
        snowgrid = staleEntry && staleEntry.value ? staleEntry.value : null;
        if (!snowgrid) failures.push(err);
      }
    }
  }
  if (snowgrid && typeof snowgrid.depthCm === 'number' && snowgrid.timestamp) {
    candidates.push({
      reading: {
        depthCm: snowgrid.depthCm,
        kind: 'analysis',
        source: 'SNOWGRID-CL',
        timestamp: snowgrid.timestamp,
      },
      maxAgeHours: CONFIG.thresholds.snowgridMaxAgeHours,
    });
  }

  // 3. Open-Meteo hourly snow_depth (modelled) at coordinate + elevation.
  const omKey =
    `snow-om-${station.coordinate.lat.toFixed(3)}-${station.coordinate.lon.toFixed(3)}-${station.elevation ?? 'na'}`;
  let om = null;
  if (offline) {
    const entry = cacheGetStale(omKey, cacheDeps(deps));
    om = entry && entry.value ? entry.value : null;
    if (!om) failures.push(new Error('Offline and no cached Open-Meteo snow data available'));
  } else {
    const omCached = cacheGet(omKey, cacheDeps(deps));
    om = omCached && omCached.value ? omCached.value : null;
    if (!om) {
      try {
        const forecast = await getForecast({
          lat: station.coordinate.lat,
          lon: station.coordinate.lon,
          elevation: station.elevation,
          days: 1,
        }, deps);
        const latest = latestSnowDepth(forecast);
        if (latest) {
          om = latest;
          cacheSet(omKey, om, CONFIG.ttl.snowModelHours * HOUR_MS, cacheDeps(deps));
        }
      } catch (err) {
        const staleEntry = cacheGetStale(omKey, cacheDeps(deps));
        om = staleEntry && staleEntry.value ? staleEntry.value : null;
        if (!om) failures.push(err);
      }
    }
  }
  if (om && typeof om.depthCm === 'number' && om.timestamp) {
    candidates.push({
      reading: {
        depthCm: om.depthCm,
        kind: 'modelled',
        source: 'Open-Meteo',
        timestamp: om.timestamp,
      },
      maxAgeHours: CONFIG.thresholds.omSnowDepthMaxAgeHours,
    });
  }

  if (candidates.length === 0) {
    return { reading: null, stale: false, failures };
  }

  // Prefer the freshest reading that is within its freshness threshold;
  // otherwise fall back to the best available (highest-priority) source
  // flagged as stale.
  const fresh = candidates.find((c) => isFresh(c.reading, c.maxAgeHours, now));
  if (fresh) {
    return { reading: fresh.reading, stale: false };
  }
  const best = candidates[0];
  return {
    reading: { ...best.reading, stale: true, ageHours: ageHours(best.reading, now) },
    stale: true,
  };
}

/**
 * Freshness check: reading timestamp younger than the kind threshold.
 * @param {object} reading SnowReading
 * @param {number} maxAgeHours threshold in hours
 * @param {number} now current time in ms
 * @returns {boolean}
 */
export function isFresh(reading, maxAgeHours, now) {
  if (!reading || !reading.timestamp) return false;
  const ts = new Date(reading.timestamp).getTime();
  if (!Number.isFinite(ts)) return false;
  return now - ts <= maxAgeHours * HOUR_MS;
}

function ageHours(reading, now) {
  const ts = new Date(reading.timestamp).getTime();
  if (!Number.isFinite(ts)) return null;
  return Math.round((now - ts) / HOUR_MS);
}

// `deps.now` may be a function (clock injection) or a fixed timestamp.
function resolveNow(deps) {
  if (typeof deps.now === 'function') return deps.now();
  if (typeof deps.now === 'number') return deps.now;
  return Date.now();
}

// Cache helpers expect `deps.now` as a function; normalize once.
function cacheDeps(deps) {
  return { ...deps, now: () => resolveNow(deps) };
}

function latestSnowDepth(forecast) {
  const hourly = forecast && Array.isArray(forecast.hourly) ? forecast.hourly : [];
  for (let i = hourly.length - 1; i >= 0; i--) {
    const h = hourly[i];
    if (typeof h.snowDepthM === 'number' && Number.isFinite(h.snowDepthM)) {
      return {
        depthCm: Math.round(h.snowDepthM * 100 * 10) / 10,
        timestamp: h.time,
      };
    }
  }
  return null;
}