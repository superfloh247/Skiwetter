/**
 * Fetch wrapper with timeout, retries, exponential backoff and
 * Retry-After handling for HTTP 429. All dependencies are injectable
 * for deterministic tests.
 */
import { CONFIG } from '../config.js';

export class FetchHttpError extends Error {
  /**
   * @param {number} status HTTP status code
   * @param {string} url
   */
  constructor(status, url) {
    super(`HTTP ${status} for ${url}`);
    this.name = 'FetchHttpError';
    this.status = status;
    this.url = url;
  }
}

export class FetchTimeoutError extends Error {
  /** @param {string} url */
  constructor(url) {
    super(`Timeout after ${CONFIG.timeoutMs} ms for ${url}`);
    this.name = 'FetchTimeoutError';
    this.url = url;
  }
}

/**
 * Fetch a URL and parse the response as JSON.
 * Retries on network errors, HTTP 5xx and 429 with exponential
 * backoff (1 s, 2 s base, jittered); honors Retry-After on 429
 * (capped at 30 s). Throws typed errors after exhaustion.
 * @param {string} url
 * @param {object} [options] fetch init options
 * @param {object} [deps] { fetchImpl, sleepImpl, timeoutMs, maxRetries }
 * @returns {Promise<object>}
 */
export async function fetchJson(url, options = {}, deps = {}) {
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const sleepImpl = deps.sleepImpl || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const timeoutMs = deps.timeoutMs ?? CONFIG.timeoutMs;
  const maxRetries = deps.maxRetries ?? CONFIG.maxRetries;

  let lastError = null;
  let nextDelay = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) {
      // A Retry-After from a previous 429 overrides the exponential backoff.
      const delay = nextDelay ?? 1000 * Math.pow(2, attempt - 1) + Math.random() * 500;
      nextDelay = null;
      await sleepImpl(delay);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        ...options,
        signal: controller.signal,
      });

      if (response.status === 429) {
        lastError = new FetchHttpError(429, url);
        lastError.retryAfterMs = parseRetryAfter(response, 30000);
        nextDelay = lastError.retryAfterMs;
        continue;
      }
      if (response.status >= 500) {
        lastError = new FetchHttpError(response.status, url);
        continue;
      }
      if (!response.ok) {
        // 4xx other than 429: not retryable.
        throw new FetchHttpError(response.status, url);
      }
      return await response.json();
    } catch (err) {
      if (err instanceof FetchHttpError && err.status !== 429 && err.status < 500) {
        throw err;
      }
      if (err.name === 'AbortError') {
        lastError = new FetchTimeoutError(url);
        continue;
      }
      if (err instanceof FetchHttpError) {
        lastError = err;
        continue;
      }
      // Network error: retryable. Attach the URL so the failure can later be
      // traced back to the data source it failed against (REQ-NET-03).
      if (err && typeof err === 'object' && !err.url) err.url = url;
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError;
}

/**
 * Parse a Retry-After header (seconds or HTTP date), capped.
 * @param {Response} response
 * @param {number} capMs
 * @returns {number} milliseconds to wait
 */
function parseRetryAfter(response, capMs) {
  const header = response.headers && response.headers.get
    ? response.headers.get('Retry-After')
    : null;
  if (!header) return 2000;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) {
    return Math.min(seconds * 1000, capMs);
  }
  const date = Date.parse(header);
  if (!Number.isNaN(date)) {
    return Math.min(Math.max(date - Date.now(), 0), capMs);
  }
  return 2000;
}