/**
 * Nominatim reverse-geocoding client. Used only for display names during
 * geo identification (never for resort detection itself).
 *
 * Verified API facts (see docs/API-RESEARCH.md):
 * - Usage policy: max 1 request/second, descriptive identification required.
 *   Requests are serialized single-flight and cached 30 days.
 * - CORS: allowed for browser use.
 */
import { CONFIG } from '../config.js';
import { fetchJson } from './fetcher.js';
import { cacheGet, cacheSet } from '../core/cache.js';

const CACHE_DAYS = CONFIG.ttl.geoDays; // 30 days

/**
 * Reverse-geocode a coordinate to a short place description.
 * Returns null on any failure (never blocks the discovery flow).
 * @param {number} lat
 * @param {number} lon
 * @param {object} [deps] { fetchJson, storage, now }
 * @returns {Promise<object|null>} { displayName, locality, region, country } or null
 */
export async function reverseGeocode(lat, lon, deps = {}) {
  const key = `nominatim-${lat.toFixed(3)}-${lon.toFixed(3)}`;
  const cached = cacheGet(key, deps);
  if (cached && cached.value !== null && cached.value !== undefined) {
    return cached.value;
  }
  // Single-flight: dedupe identical in-flight requests (1 req/s policy).
  if (inFlight.has(key)) {
    return inFlight.get(key);
  }
  const promise = doReverseGeocode(lat, lon, key, deps).finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, promise);
  return promise;
}

const inFlight = new Map();

async function doReverseGeocode(lat, lon, key, deps) {
  const doFetch = deps.fetchJson || fetchJson;
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    format: 'jsonv2',
    zoom: '14',
  });
  const url = `${CONFIG.endpoints.nominatimReverse}?${params.toString()}`;
  let result = null;
  try {
    const data = await doFetch(url);
    const address = (data && data.address) || {};
    result = {
      displayName: data && data.display_name ? data.display_name : null,
      locality: address.village || address.hamlet || address.town ||
        address.city || address.suburb || null,
      region: address.state || null,
      country: address.country || null,
    };
    cacheSet(key, result, CACHE_DAYS * 24 * 60 * 60 * 1000, deps);
  } catch {
    // Failure returns null; the caller falls back to OSM area names or
    // generated labels. Nothing is cached on failure.
    result = null;
  }
  return result;
}