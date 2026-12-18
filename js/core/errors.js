/**
 * Error classification: turns provider failures into the data source that
 * failed and the reason why, so the UI can name both (REQ-NET-03).
 *
 * The classification never invents information: the source comes from the
 * request URL (derived from `CONFIG.endpoints`), the reason from the typed
 * fetch errors (`FetchHttpError`, `FetchTimeoutError`) or, for provider
 * clients that raise plain errors, from their message. Anything that cannot
 * be classified is reported as `unknown`/`unexpected` with the raw message as
 * technical detail.
 */
import { CONFIG } from '../config.js';
import { FetchHttpError, FetchTimeoutError } from '../api/fetcher.js';
import { OverpassUnavailableError } from '../api/overpass.js';

/** i18n keys for the data sources a request can fail against. */
export const SOURCE_KEYS = Object.freeze({
  openMeteo: 'errors.source.openMeteo',
  geosphere: 'errors.source.geosphere',
  overpass: 'errors.source.overpass',
  nominatim: 'errors.source.nominatim',
  unknown: 'errors.source.unknown',
});

/** i18n keys for the failure reasons. */
export const REASON_KEYS = Object.freeze({
  rateLimited: 'errors.reason.rateLimited',
  timeout: 'errors.reason.timeout',
  network: 'errors.reason.network',
  serverError: 'errors.reason.serverError',
  requestRejected: 'errors.reason.requestRejected',
  badResponse: 'errors.reason.badResponse',
  offline: 'errors.reason.offline',
  unexpected: 'errors.reason.unexpected',
});

const DETAIL_LIMIT = 160;

/** Map endpoint names to source ids, then hostnames to source ids. */
function sourceIdForEndpoint(name) {
  if (name.startsWith('openMeteo')) return 'openMeteo';
  if (name.startsWith('geosphere')) return 'geosphere';
  if (name.startsWith('overpass')) return 'overpass';
  if (name.startsWith('nominatim')) return 'nominatim';
  return null;
}

const HOSTS = (() => {
  const map = new Map();
  for (const [name, value] of Object.entries(CONFIG.endpoints)) {
    const sourceId = sourceIdForEndpoint(name);
    if (!sourceId) continue;
    const urls = Array.isArray(value) ? value : [value];
    for (const url of urls) {
      const host = hostOf(url);
      if (host) map.set(host, sourceId);
    }
  }
  return map;
})();

function hostOf(url) {
  if (!url || typeof url !== 'string') return null;
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    // Relative or malformed URL: fall back to a plain host prefix match.
    const match = /^[a-z0-9.-]+(?::[0-9]+)?/i.exec(url);
    return match ? match[0].toLowerCase() : null;
  }
}

/**
 * Which data source an error came from.
 * @param {unknown} err
 * @returns {string|null} source id or null
 */
export function sourceOf(err) {
  if (!err) return null;
  if (typeof err.url === 'string') {
    const host = hostOf(err.url);
    const byHost = host ? HOSTS.get(host) : undefined;
    if (byHost) return byHost;
  }
  if (err instanceof OverpassUnavailableError) return 'overpass';

  const message = String(err.message || '');
  if (/open-meteo/i.test(message)) return 'openMeteo';
  if (/snowgrid|synop|geosphere/i.test(message)) return 'geosphere';
  if (/overpass/i.test(message)) return 'overpass';
  if (/nominatim/i.test(message)) return 'nominatim';
  return null;
}

/**
 * Why the request failed.
 * @param {unknown} err
 * @returns {string} reason id
 */
export function reasonOf(err) {
  if (!err) return 'unexpected';
  if (err instanceof FetchTimeoutError) return 'timeout';
  if (err instanceof FetchHttpError) {
    if (err.status === 429) return 'rateLimited';
    if (err.status >= 500) return 'serverError';
    return 'requestRejected';
  }
  if (err.name === 'AbortError') return 'timeout';

  const message = String(err.message || '');
  if (/offline|not connected/i.test(message)) return 'offline';

  // Aggregated Overpass failures carry the per-instance messages: classify by
  // the status codes they mention, then by the transport failures.
  if (err instanceof OverpassUnavailableError) {
    if (/429/.test(message)) return 'rateLimited';
    if (/\b5\d\d\b/.test(message)) return 'serverError';
    if (/failed to fetch|network|connection|reset|timeout/i.test(message)) return 'network';
    return 'badResponse';
  }

  if (/no cached/i.test(message)) return 'network';
  if (/missing|contains no|unexpected response|json/i.test(message)) return 'badResponse';
  if (err instanceof TypeError) return 'network';
  return 'unexpected';
}

/**
 * Technical detail for the message: HTTP status, host, timeout or raw message.
 * Locale-neutral (the localized prefix comes from `errors.detail`).
 * @param {unknown} err
 * @returns {string}
 */
export function detailOf(err) {
  if (!err) return String(err);
  if (err instanceof FetchHttpError) {
    const host = hostOf(err.url);
    const retry = typeof err.retryAfterMs === 'number'
      ? `, Retry-After ${Math.round(err.retryAfterMs / 1000)} s`
      : '';
    return `HTTP ${err.status}${retry}${host ? ` · ${host}` : ''}`;
  }
  if (err instanceof FetchTimeoutError) {
    const host = hostOf(err.url);
    return `Timeout ${CONFIG.timeoutMs} ms${host ? ` · ${host}` : ''}`;
  }
  const message = String(err.message || err);
  // Full URLs are long and redundant here: the localized message already names
  // the source. Keep hostnames, drop paths and query strings.
  const trimmed = message.replace(/https?:\/\/[^\s]+/g, (url) => {
    const host = hostOf(url);
    if (!host) return url;
    // Keep a trailing separator (the colon after an instance URL) readable.
    return /[.,;:]$/.test(url) ? `${host}${url.slice(-1)}` : host;
  });
  return trimmed.length > DETAIL_LIMIT ? `${trimmed.slice(0, DETAIL_LIMIT)}…` : trimmed;
}

/**
 * Classify an error into the keys and params the UI renders.
 * @param {unknown} err
 * @returns {{sourceKey: string, reasonKey: string, detail: string}}
 */
export function describeError(err) {
  const sourceId = sourceOf(err) || 'unknown';
  const reasonId = reasonOf(err);
  return {
    sourceKey: SOURCE_KEYS[sourceId],
    reasonKey: REASON_KEYS[reasonId],
    detail: detailOf(err),
  };
}

/**
 * Find the recorded refresh error for one station and data type.
 * @param {object|null} result refresh result from `refreshFavorite`
 * @param {string} stationId
 * @param {'forecast'|'snow'} type
 * @returns {object|null} error entry with `sourceKey`/`reasonKey`/`detail`
 */
export function errorFor(result, stationId, type) {
  if (!result || !Array.isArray(result.errors)) return null;
  return result.errors.find((e) => e && e.stationId === stationId && e.type === type) || null;
}
