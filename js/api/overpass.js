/**
 * Overpass API client for ski-area discovery: winter_sports landuse areas,
 * downhill pistes and aerialways (ways + station nodes) within a radius.
 *
 * Verified API facts (see docs/API-RESEARCH.md):
 * - The main instance frequently returns 502 under load; instances are
 *   tried in CONFIG order with fetcher-level backoff per instance.
 * - Browsers cannot set a User-Agent header; the request is a proper
 *   form-encoded POST which Overpass accepts from browsers (CORS: *).
 * - This module is only used for geo identification when a favorite is
 *   added or explicitly rescanned — never during weather refreshes.
 */
import { CONFIG } from '../config.js';
import { fetchJson } from './fetcher.js';

export class OverpassUnavailableError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = 'OverpassUnavailableError';
  }
}

/**
 * Build the Overpass QL query for ski-area discovery around a coordinate.
 * @param {number} lat
 * @param {number} lon
 * @param {number} radiusM
 * @returns {string} Overpass QL query
 */
export function buildQuery(lat, lon, radiusM) {
  const r = Math.round(radiusM);
  return `[out:json][timeout:25];
(
  way["landuse"="winter_sports"](around:${r},${lat},${lon});
  relation["landuse"="winter_sports"](around:${r},${lat},${lon});
  way["piste:type"="downhill"](around:${r},${lat},${lon});
  way["aerialway"](around:${r},${lat},${lon});
  node["aerialway"](around:${r},${lat},${lon});
);
out body;
>;
out skel qt;`;
}

/**
 * Fetch ski-area data (areas, pistes, aerialways, stations) from the first
 * responding Overpass instance. Elements are returned unmodified.
 * @param {object} params { lat, lon, radiusM }
 * @param {object} [deps] { fetchJson }
 * @returns {Promise<Array>} raw Overpass elements
 * @throws {OverpassUnavailableError} when all instances fail
 */
export async function fetchSkiAreaData({ lat, lon, radiusM = CONFIG.thresholds.overpassRadiusM }, deps = {}) {
  const doFetch = deps.fetchJson || fetchJson;
  const query = buildQuery(lat, lon, radiusM);
  const errors = [];

  for (const instance of CONFIG.endpoints.overpassInstances) {
    try {
      const data = await doFetch(instance, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!data || !Array.isArray(data.elements)) {
        throw new Error('Overpass response missing elements array');
      }
      return data.elements;
    } catch (err) {
      errors.push(`${instance}: ${err.message}`);
    }
  }
  throw new OverpassUnavailableError(
    `All Overpass instances failed: ${errors.join(' | ')}`
  );
}