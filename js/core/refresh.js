// Refresh orchestration: per-favorite weather/snow refresh, independent favorites,
// in-flight guard. Never triggers geo/Overpass discovery.

import { fetchForecast } from '../api/openMeteo.js';
import { processForecast } from './forecast.js';
import { fetchStationSnow } from './snow.js';
import { describeError } from './errors.js';

// Guard set of favorite ids currently refreshing (REQ-PTR-01).
const REFRESH_IN_FLIGHT = new Set();
// Running promises per favorite id so a duplicate refresh returns the same promise.
const REFRESH_PROMISES = new Map();

/**
 * Refresh one favorite: forecast per station (serialized within the favorite)
 * plus snow per station via the priority chain. Partial failures keep the
 * successful station data and record per-station errors.
 * @param {object} fav Favorite
 * @param {object} deps injectable { fetchForecast, fetchStationSnow }
 * @returns {Promise<{favoriteId, forecastDays, snowReadings, fetchedAt, errors}>}
 */
export async function refreshFavorite(fav, deps = {}) {
  const doFetchForecast = deps.fetchForecast || fetchForecast;
  const doFetchSnow = deps.fetchStationSnow || fetchStationSnow;
  const stations = Array.isArray(fav.stations) ? fav.stations : [];
  const forecastDays = [];
  const snowReadings = [];
  const errors = [];
  let firstHourly = null;

  for (const station of stations) {
    // Forecast per station, serialized within this favorite (REQ-PTR-03).
    try {
      const raw = await doFetchForecast({
        lat: station.coordinate.lat,
        lon: station.coordinate.lon,
        elevation: station.elevation,
        days: 7,
      }, deps);
      // A `cachedAt` marker means the provider call failed (or the device is
      // offline) and the cached response was served instead (REQ-NET-03).
      forecastDays.push({
        stationId: station.id,
        days: processForecast(raw),
        cachedAt: typeof raw.cachedAt === 'number' ? raw.cachedAt : null,
      });
      if (!firstHourly && raw && Array.isArray(raw.hourly)) {
        firstHourly = raw.hourly;
      }
    } catch (err) {
      forecastDays.push({ stationId: station.id, days: null, cachedAt: null });
      errors.push({
        stationId: station.id,
        type: 'forecast',
        message: String(err && err.message || err),
        ...describeError(err),
      });
    }

    // Snow per station via the T17 priority chain.
    try {
      const snow = await doFetchSnow(station, deps);
      snowReadings.push({ stationId: station.id, ...snow });
      // No reading at all means every snow source failed; record the first
      // failure so the UI can name the source and reason (REQ-NET-03).
      if (!snow.reading && Array.isArray(snow.failures) && snow.failures.length > 0) {
        const err = snow.failures[0];
        errors.push({
          stationId: station.id,
          type: 'snow',
          message: String(err && err.message || err),
          ...describeError(err),
        });
      }
    } catch (err) {
      snowReadings.push({ stationId: station.id, reading: null, stale: false });
      errors.push({
        stationId: station.id,
        type: 'snow',
        message: String(err && err.message || err),
        ...describeError(err),
      });
    }
  }

  return {
    favoriteId: fav.id,
    forecastDays,
    snowReadings,
    hourly: firstHourly,
    fetchedAt: Date.now(),
    errors,
  };
}

/**
 * Refresh all favorites in parallel; each favorite is guarded against
 * concurrent refreshes (a second call returns the running promise).
 * @param {object[]} favs
 * @param {object} deps
 * @param {function} onProgress optional ({done, total, favoriteId, result}) callback
 */
export function refreshAll(favs, deps = {}, onProgress) {
  const list = Array.isArray(favs) ? favs : [];
  const total = list.length;
  let done = 0;

  return Promise.all(list.map((fav) => {
    const guarded = refreshGuarded(fav, deps);
    const promise = guarded.then((result) => {
      done += 1;
      if (typeof onProgress === 'function') {
        onProgress({ done, total, favoriteId: fav.id, result });
      }
      return result;
    });
    return promise;
  }));
}

function refreshGuarded(fav, deps) {
  if (REFRESH_PROMISES.has(fav.id)) {
    return REFRESH_PROMISES.get(fav.id);
  }
  REFRESH_IN_FLIGHT.add(fav.id);
  const promise = refreshFavorite(fav, deps).finally(() => {
    REFRESH_IN_FLIGHT.delete(fav.id);
    REFRESH_PROMISES.delete(fav.id);
  });
  REFRESH_PROMISES.set(fav.id, promise);
  return promise;
}

// Test helper: reset the in-flight state.
export function _resetRefreshState() {
  REFRESH_IN_FLIGHT.clear();
  REFRESH_PROMISES.clear();
}