// Theme module: auto/light/dark with immediate system reaction.
// The pre-paint inline script in index.html sets the initial data-theme;
// this module maintains it and provides the three-state toggle.

export const THEME_STORAGE_KEY = 'ski-theme';
export const THEME_MODES = Object.freeze(['auto', 'light', 'dark']);

let currentMode = 'auto';
let mediaQuery = null;
let mediaListener = null;
let depsRef = {};

function resolveStorage(deps) {
  if (deps && deps.storage) return deps.storage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}

/**
 * Resolve a mode to the effective theme.
 * @param {'auto'|'light'|'dark'} mode
 * @param {boolean} systemDark whether the system prefers dark
 * @returns {'light'|'dark'}
 */
export function resolveTheme(mode, systemDark) {
  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';
  return systemDark ? 'dark' : 'light';
}

function applyTheme(deps) {
  const doc = deps.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) return;
  const systemDark = deps.matchMediaImpl
    ? deps.matchMediaImpl('(prefers-color-scheme: dark)').matches
    : (typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false);
  const resolved = resolveTheme(currentMode, systemDark);
  doc.documentElement.setAttribute('data-theme', resolved);
}

function persistMode(deps) {
  const storage = resolveStorage(deps);
  if (!storage) return;
  try {
    storage.setItem(THEME_STORAGE_KEY, currentMode);
  } catch {
    // ignore storage failures
  }
}

function loadMode(deps) {
  const storage = resolveStorage(deps);
  if (!storage) return 'auto';
  try {
    const stored = storage.getItem(THEME_STORAGE_KEY);
    return THEME_MODES.includes(stored) ? stored : 'auto';
  } catch {
    return 'auto';
  }
}

/**
 * Initialize the theme: read the persisted mode, apply it, and (in auto mode)
 * react immediately to system changes without reload.
 * @param {object} deps injectable { storage, matchMediaImpl, document }
 */
export function initTheme(deps = {}) {
  depsRef = deps;
  currentMode = loadMode(deps);
  applyTheme(deps);

  const mm = deps.matchMediaImpl
    || (typeof window !== 'undefined' ? window.matchMedia : null);
  if (mm) {
    mediaQuery = mm('(prefers-color-scheme: dark)');
    mediaListener = () => {
      if (currentMode === 'auto') applyTheme(deps);
    };
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', mediaListener);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(mediaListener);
    }
  }
  return currentMode;
}

/**
 * Set the theme mode ('auto'|'light'|'dark'), persist it and apply immediately.
 * @param {'auto'|'light'|'dark'} mode
 */
export function setTheme(mode, deps = {}) {
  if (!THEME_MODES.includes(mode)) return currentMode;
  currentMode = mode;
  persistMode(deps);
  applyTheme(deps);
  return currentMode;
}

/** @returns {'auto'|'light'|'dark'} the current mode (not the resolved theme) */
export function getTheme() {
  return currentMode;
}

/** Cycle auto → light → dark → auto; returns the new mode. */
export function cycleTheme(deps = {}) {
  const index = THEME_MODES.indexOf(currentMode);
  const next = THEME_MODES[(index + 1) % THEME_MODES.length];
  return setTheme(next, deps);
}