// Theme module: the operating system decides.
// Light is the CSS default; `data-theme="dark"` on <html> activates the dark
// palette. The pre-paint inline script in index.html sets the initial value,
// this module keeps it in sync while the app runs. Nothing is persisted: a
// changed system preference takes effect immediately, and a `ski-theme` value
// left over from an older version is removed.

/** Legacy key from earlier versions that stored a manual theme choice. */
export const THEME_STORAGE_KEY = 'ski-theme';

let depsRef = {};

function resolveStorage(deps) {
  if (deps && deps.storage) return deps.storage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}

/**
 * Resolve the system preference to the effective theme.
 * @param {boolean} systemDark whether the system prefers dark
 * @returns {'light'|'dark'}
 */
export function resolveTheme(systemDark) {
  return systemDark ? 'dark' : 'light';
}

function systemPrefersDark(deps) {
  if (deps.matchMediaImpl) {
    return deps.matchMediaImpl('(prefers-color-scheme: dark)').matches;
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

function applyTheme(deps) {
  const doc = deps.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) return;
  doc.documentElement.setAttribute('data-theme', resolveTheme(systemPrefersDark(deps)));
}

/**
 * Initialize the theme: drop the legacy stored choice, apply the system
 * scheme, and react immediately to later system changes without a reload.
 * @param {object} deps injectable { storage, matchMediaImpl, document }
 * @returns {'light'|'dark'} the applied theme
 */
export function initTheme(deps = {}) {
  depsRef = deps;

  const storage = resolveStorage(deps);
  if (storage) {
    try {
      storage.removeItem(THEME_STORAGE_KEY);
    } catch {
      // Storage may be unavailable (private mode); the system scheme still applies.
    }
  }

  applyTheme(deps);

  const mm = deps.matchMediaImpl
    || (typeof window !== 'undefined' ? window.matchMedia : null);
  if (mm) {
    const mediaQuery = mm('(prefers-color-scheme: dark)');
    const apply = () => applyTheme(deps);
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', apply);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(apply);
    }
  }

  return getTheme();
}

/** @returns {'light'|'dark'} the theme currently applied to `<html>`. */
export function getTheme() {
  const doc = depsRef.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) return 'light';
  return doc.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}
