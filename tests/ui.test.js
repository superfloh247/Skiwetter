/**
 * Unit tests for browser-facing behaviour that is reachable through injected
 * dependencies: theme resolution, pull-to-refresh, standalone detection, i18n,
 * localized formatting, plus static subpath-safety checks.
 *
 * No real browser and no network: `document`, `window`, `navigator`,
 * `localStorage` and `matchMedia` are replaced by the fakes from
 * `tests/helpers.js`. Assertions compare against dictionary keys and config
 * values, never against literal user-visible text copied from dictionaries.
 */
import { test } from 'node:test';
import assert from 'node:assert';

import {
  THEME_MODES,
  THEME_STORAGE_KEY,
  cycleTheme,
  getTheme,
  initTheme,
  resolveTheme,
  setTheme,
} from '../js/ui/theme.js';
import { makeFakeDocument, makeFakeMatchMedia, makeFakeStorage } from './helpers.js';

/**
 * Theme dependencies built from the fakes. Each call creates a fresh document
 * and media-query map so module-level listeners cannot leak state between
 * tests.
 * @param {object} [options] { dark, initial }
 */
function themeDeps({ dark = false, initial = {} } = {}) {
  const matchMediaImpl = makeFakeMatchMedia({ '(prefers-color-scheme: dark)': dark });
  return {
    storage: makeFakeStorage(initial),
    matchMediaImpl,
    document: makeFakeDocument(),
  };
}

test('resolveTheme maps modes to the resolved theme', () => {
  assert.strictEqual(resolveTheme('dark', false), 'dark');
  assert.strictEqual(resolveTheme('light', true), 'light');
  assert.strictEqual(resolveTheme('auto', true), 'dark');
  assert.strictEqual(resolveTheme('auto', false), 'light');
  assert.deepStrictEqual([...THEME_MODES], ['auto', 'light', 'dark']);
});

test('initTheme applies the persisted mode', () => {
  const deps = themeDeps({ dark: true, initial: { [THEME_STORAGE_KEY]: 'dark' } });

  assert.strictEqual(initTheme(deps), 'dark');
  assert.strictEqual(deps.document.documentElement.getAttribute('data-theme'), 'dark');

  // A persisted light mode wins even when the system prefers dark.
  const light = themeDeps({ dark: true, initial: { [THEME_STORAGE_KEY]: 'light' } });
  assert.strictEqual(initTheme(light), 'light');
  assert.strictEqual(light.document.documentElement.getAttribute('data-theme'), 'light');
});

test('initTheme falls back to auto for unknown stored values', () => {
  const deps = themeDeps({ dark: false, initial: { [THEME_STORAGE_KEY]: 'sepia' } });

  assert.strictEqual(initTheme(deps), 'auto');
  assert.strictEqual(deps.document.documentElement.getAttribute('data-theme'), 'light');
});

test('initTheme applies the system scheme in auto mode', () => {
  const dark = themeDeps({ dark: true });
  assert.strictEqual(initTheme(dark), 'auto');
  assert.strictEqual(dark.document.documentElement.getAttribute('data-theme'), 'dark');

  const light = themeDeps({ dark: false });
  assert.strictEqual(initTheme(light), 'auto');
  assert.strictEqual(light.document.documentElement.getAttribute('data-theme'), 'light');
});

test('auto mode reacts immediately to a system change', () => {
  const deps = themeDeps({ dark: false });
  initTheme(deps);
  assert.strictEqual(deps.document.documentElement.getAttribute('data-theme'), 'light');

  deps.matchMediaImpl('(prefers-color-scheme: dark)').dispatch(true);
  assert.strictEqual(
    deps.document.documentElement.getAttribute('data-theme'),
    'dark',
    'auto mode must follow prefers-color-scheme without a reload'
  );

  deps.matchMediaImpl('(prefers-color-scheme: dark)').dispatch(false);
  assert.strictEqual(deps.document.documentElement.getAttribute('data-theme'), 'light');
});

test('explicit modes ignore system changes', () => {
  const deps = themeDeps({ dark: false });
  initTheme(deps);
  setTheme('light', deps);

  deps.matchMediaImpl('(prefers-color-scheme: dark)').dispatch(true);
  assert.strictEqual(
    deps.document.documentElement.getAttribute('data-theme'),
    'light',
    'an explicit mode must not follow the system'
  );
  assert.strictEqual(getTheme(), 'light');
});

test('setTheme persists the choice', () => {
  const deps = themeDeps();
  initTheme(deps);
  setTheme('dark', deps);

  assert.strictEqual(deps.storage.dump()[THEME_STORAGE_KEY], 'dark');
  assert.strictEqual(deps.document.documentElement.getAttribute('data-theme'), 'dark');
});

test('setTheme ignores invalid modes', () => {
  const deps = themeDeps({ initial: { [THEME_STORAGE_KEY]: 'light' } });
  initTheme(deps);

  assert.strictEqual(setTheme('blue', deps), 'light');
  assert.strictEqual(getTheme(), 'light');
  assert.strictEqual(deps.storage.dump()[THEME_STORAGE_KEY], 'light', 'invalid mode is not written');
  assert.strictEqual(deps.document.documentElement.getAttribute('data-theme'), 'light');
});

test('cycleTheme walks auto → light → dark → auto', () => {
  const deps = themeDeps();
  initTheme(deps);

  assert.strictEqual(cycleTheme(deps), 'light');
  assert.strictEqual(deps.storage.dump()[THEME_STORAGE_KEY], 'light');
  assert.strictEqual(cycleTheme(deps), 'dark');
  assert.strictEqual(deps.storage.dump()[THEME_STORAGE_KEY], 'dark');
  assert.strictEqual(cycleTheme(deps), 'auto');
  assert.strictEqual(deps.storage.dump()[THEME_STORAGE_KEY], 'auto');
  assert.strictEqual(getTheme(), 'auto');
});

test('getTheme reports the mode, not the resolved theme', () => {
  const deps = themeDeps({ dark: true });
  initTheme(deps);

  assert.strictEqual(getTheme(), 'auto');
  assert.strictEqual(deps.document.documentElement.getAttribute('data-theme'), 'dark');
});

test('storage failures do not break theme application', () => {
  const failingStorage = {
    getItem() { throw new Error('storage evicted'); },
    setItem() { throw new Error('quota exceeded'); },
  };
  const deps = {
    storage: failingStorage,
    matchMediaImpl: makeFakeMatchMedia({ '(prefers-color-scheme: dark)': true }),
    document: makeFakeDocument(),
  };

  assert.strictEqual(initTheme(deps), 'auto');
  assert.strictEqual(deps.document.documentElement.getAttribute('data-theme'), 'dark');
  assert.doesNotThrow(() => setTheme('dark', deps));
  assert.strictEqual(getTheme(), 'dark');
  assert.strictEqual(deps.document.documentElement.getAttribute('data-theme'), 'dark');
});
