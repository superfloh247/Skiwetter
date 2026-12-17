/**
 * TTL cache layer over localStorage with stale-read support for
 * offline fallback ("as of" labels). Storage is injectable for tests.
 */

export const CACHE_PREFIX = 'ski-cache-';
const VERSION_KEY = 'ski-cache-version';
const CACHE_VERSION = '1';

/**
 * Whether the browser reports a network connection. `undefined` (older
 * engines, tests without a navigator) is treated as online so providers are
 * still attempted.
 * @returns {boolean}
 */
export function isOffline() {
  return typeof globalThis.navigator !== 'undefined'
    && globalThis.navigator.onLine === false;
}

function getStorage(deps) {
  return deps.storage || globalThis.localStorage;
}

/**
 * Store a value with a TTL.
 * @param {string} key
 * @param {*} value JSON-serializable
 * @param {number} ttlMs
 * @param {object} [deps] { storage, now }
 */
export function cacheSet(key, value, ttlMs, deps = {}) {
  const storage = getStorage(deps);
  const now = deps.now ? deps.now() : Date.now();
  if (!storage) return;
  try {
    storage.setItem(VERSION_KEY, CACHE_VERSION);
  } catch {
    // Version marker is best-effort.
  }
  const entry = JSON.stringify({ v: value, t: now, ttl: ttlMs });
  try {
    storage.setItem(CACHE_PREFIX + key, entry);
  } catch {
    // Quota or private-mode error: drop oldest entries and retry once.
    try {
      dropOldest(storage, 5);
      storage.setItem(CACHE_PREFIX + key, entry);
    } catch {
      // Give up silently; callers treat this as a cache miss.
    }
  }
}

/**
 * Read a fresh (non-expired) cache entry.
 * @param {string} key
 * @param {object} [deps] { storage, now }
 * @returns {{ value: *, cachedAt: number } | null}
 */
export function cacheGet(key, deps = {}) {
  const entry = readEntry(key, deps);
  if (!entry) return null;
  const now = deps.now ? deps.now() : Date.now();
  if (entry.ttl !== undefined && now - entry.t > entry.ttl) {
    return null;
  }
  return { value: entry.v, cachedAt: entry.t };
}

/**
 * Read a cache entry ignoring TTL (offline/provider-failure fallback).
 * @param {string} key
 * @param {object} [deps] { storage, now }
 * @returns {{ value: *, cachedAt: number } | null}
 */
export function cacheGetStale(key, deps = {}) {
  const entry = readEntry(key, deps);
  if (!entry) return null;
  return { value: entry.v, cachedAt: entry.t };
}

function readEntry(key, deps) {
  const storage = getStorage(deps);
  if (!storage) return null;
  try {
    const storedVersion = storage.getItem(VERSION_KEY);
    if (storedVersion && storedVersion !== CACHE_VERSION) {
      // Schema changed: invalidate all cache entries.
      clearAll(storage);
      return null;
    }
    const raw = storage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (typeof entry !== 'object' || entry === null || !('t' in entry)) {
      return null;
    }
    return entry;
  } catch {
    return null;
  }
}

function clearAll(storage) {
  const keys = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && k.startsWith(CACHE_PREFIX)) keys.push(k);
  }
  for (const k of keys) {
    try { storage.removeItem(k); } catch { /* ignore */ }
  }
}

/**
 * Remove the oldest cache entries (by timestamp) to free quota.
 * @param {Storage} storage
 * @param {number} count
 */
function dropOldest(storage, count) {
  const entries = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (!k || !k.startsWith(CACHE_PREFIX) || k === VERSION_KEY) continue;
    try {
      const entry = JSON.parse(storage.getItem(k));
      entries.push({ key: k, t: entry.t });
    } catch {
      entries.push({ key: k, t: 0 });
    }
  }
  entries.sort((a, b) => a.t - b.t);
  for (const e of entries.slice(0, count)) {
    try { storage.removeItem(e.key); } catch { /* ignore */ }
  }
}