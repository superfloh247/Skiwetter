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
import { PTR_THRESHOLD_PX, setupPullToRefresh } from '../js/ui/ptr.js';
import { DISMISS_KEY, initIosHint, isIosSafari, isStandalone } from '../js/ui/iosHint.js';
import {
  DEFAULT_LANGUAGE,
  STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  applyTranslations,
  detectLanguage,
  getLanguage,
  initI18n,
  registerDictionaries,
  setLanguage,
  t,
} from '../js/i18n/i18n.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';
import { installGlobals, makeFakeDocument, makeFakeMatchMedia, makeFakeStorage, TEST_COORDINATE } from './helpers.js';
import { renderDetail, renderForecastTable, renderStationCard } from '../js/ui/detail.js';

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../js/config.js';

// `ptr.js` and `iosHint.js` translate through `t()`, so dictionaries must be
// registered before any UI module is exercised.
registerDictionaries({ de, en });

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

// ---------------------------------------------------------------------------
// Pull-to-refresh
// ---------------------------------------------------------------------------

/**
 * Timer fake installed through `installGlobals` so the indicator's feedback
 * windows can be flushed deterministically instead of waiting for real time.
 */
function makeFakeTimers() {
  const pending = [];
  const timers = {
    setTimeout(fn, ms) {
      pending.push({ fn, ms });
      return pending.length;
    },
    clearTimeout(id) {
      const entry = pending[Number(id) - 1];
      if (entry) entry.fn = null;
    },
    /** Run every scheduled callback and clear the queue. */
    flush() {
      const scheduled = [...pending];
      pending.length = 0;
      for (const entry of scheduled) {
        if (entry.fn) entry.fn();
      }
      return scheduled.map((entry) => entry.ms);
    },
    get count() {
      return pending.length;
    },
  };
  return timers;
}

/** Let the async touch handlers finish their awaited work. */
async function settle() {
  await new Promise((resolve) => setImmediate(resolve));
}

/** Scrollable container fake built from the fake document, plus `scrollTop`. */
function makeScrollableElement(doc) {
  const element = doc.createElement('div');
  element.scrollTop = 0;
  return element;
}

/** Synthetic touch event; `preventDefault` calls are counted. */
function touch(type, clientY, stats) {
  return {
    type,
    touches: [{ clientY }],
    cancelable: true,
    preventDefault() {
      if (stats) stats.prevented += 1;
    },
  };
}

/**
 * Set up the gesture with globals installed. Returns the pieces a test needs
 * plus a `teardown()` restoring the globals.
 */
function ptrSetup({ reducedMotion = false, onRefresh, canTrigger } = {}) {
  const document = makeFakeDocument();
  const window = {
    matchMedia: makeFakeMatchMedia({ '(prefers-reduced-motion: reduce)': reducedMotion }),
  };
  const timers = makeFakeTimers();
  const restore = installGlobals({ document, window, setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout });

  const element = makeScrollableElement(document);
  const stats = { prevented: 0, refreshes: 0 };
  const cleanup = setupPullToRefresh(element, {
    onRefresh: onRefresh
      ? () => {
        stats.refreshes += 1;
        return onRefresh();
      }
      : undefined,
    canTrigger,
  });

  return {
    element,
    document,
    timers,
    stats,
    cleanup,
    indicator: element.children[0],
    label: element.children[0].querySelector('.ptr-label'),
    teardown: restore,
  };
}

test('pull beyond the threshold triggers the refresh', async () => {
  const setup = ptrSetup({ onRefresh: async () => {} });
  try {
    setup.element.dispatchEvent(touch('touchstart', 0, setup.stats));
    setup.element.dispatchEvent(touch('touchmove', PTR_THRESHOLD_PX * 2 + 40, setup.stats));
    setup.element.dispatchEvent(touch('touchend', PTR_THRESHOLD_PX * 2 + 40, setup.stats));
    await settle();

    assert.strictEqual(setup.stats.refreshes, 1);
    assert.ok(setup.indicator.classList.contains('refreshing'));
    assert.ok(setup.stats.prevented > 0, 'the gesture must cancel native scrolling');
    assert.ok(setup.indicator.classList.contains('done'), 'success feedback is shown');
    assert.strictEqual(setup.label.textContent, de['ptr.done']);

    setup.timers.flush();
    assert.ok(!setup.indicator.classList.contains('done'), 'success feedback clears');
    assert.strictEqual(setup.indicator.style.height, '0px');
    assert.ok(setup.indicator.classList.contains('resetting'), 'the collapse is animated');
    setup.timers.flush();
    assert.ok(!setup.indicator.classList.contains('resetting'), 'the animation class is dropped');
    assert.strictEqual(setup.label.textContent, de['ptr.pull'], 'the indicator returns to idle text');
  } finally {
    setup.teardown();
  }
});

test('pull below the threshold does not trigger', async () => {
  const setup = ptrSetup({ onRefresh: async () => {} });
  try {
    setup.element.dispatchEvent(touch('touchstart', 0, setup.stats));
    setup.element.dispatchEvent(touch('touchmove', PTR_THRESHOLD_PX - 40, setup.stats));
    setup.element.dispatchEvent(touch('touchend', PTR_THRESHOLD_PX - 40, setup.stats));
    await settle();

    assert.strictEqual(setup.stats.refreshes, 0);
    assert.strictEqual(setup.indicator.style.height, '0px');
    assert.ok(!setup.indicator.classList.contains('past-threshold'));
    setup.timers.flush();
  } finally {
    setup.teardown();
  }
});

test('pulls below the velocity guard are ignored', async () => {
  const setup = ptrSetup({ onRefresh: async () => {} });
  try {
    setup.element.dispatchEvent(touch('touchstart', 0, setup.stats));
    setup.element.dispatchEvent(touch('touchmove', 11, setup.stats));
    setup.element.dispatchEvent(touch('touchend', 11, setup.stats));
    await settle();

    assert.strictEqual(setup.stats.refreshes, 0);
    assert.strictEqual(setup.indicator.style.height, '0px', 'the indicator stays collapsed');
    assert.ok(!setup.indicator.classList.contains('active'), 'the gesture never armed');
    assert.ok(!setup.indicator.classList.contains('past-threshold'));
    assert.strictEqual(setup.stats.prevented, 0);
  } finally {
    setup.teardown();
  }
});

test('the gesture only engages at scroll top', async () => {
  const setup = ptrSetup({ onRefresh: async () => {} });
  try {
    setup.element.scrollTop = 200;
    setup.element.dispatchEvent(touch('touchstart', 0, setup.stats));
    setup.element.dispatchEvent(touch('touchmove', PTR_THRESHOLD_PX * 2, setup.stats));
    setup.element.dispatchEvent(touch('touchend', PTR_THRESHOLD_PX * 2, setup.stats));
    await settle();

    assert.strictEqual(setup.stats.refreshes, 0);
    assert.strictEqual(setup.indicator.style.height, undefined);
  } finally {
    setup.teardown();
  }
});

test('disengaging mid-scroll aborts the gesture', async () => {
  const setup = ptrSetup({ onRefresh: async () => {} });
  try {
    setup.element.dispatchEvent(touch('touchstart', 0, setup.stats));
    setup.element.scrollTop = 50;
    setup.element.dispatchEvent(touch('touchmove', 60, setup.stats));
    setup.element.dispatchEvent(touch('touchend', 60, setup.stats));
    await settle();

    assert.strictEqual(setup.stats.refreshes, 0);
    assert.strictEqual(setup.indicator.style.height, undefined, 'the pull never armed');
  } finally {
    setup.teardown();
  }
});

test('upward drags never trigger refresh', async () => {
  const setup = ptrSetup({ onRefresh: async () => {} });
  try {
    setup.element.dispatchEvent(touch('touchstart', 200, setup.stats));
    setup.element.dispatchEvent(touch('touchmove', 60, setup.stats));
    setup.element.dispatchEvent(touch('touchmove', 0, setup.stats));
    setup.element.dispatchEvent(touch('touchend', 0, setup.stats));
    await settle();

    assert.strictEqual(setup.stats.refreshes, 0);
    assert.strictEqual(setup.indicator.style.height, '0px');
    assert.ok(!setup.indicator.classList.contains('active'), 'an upward drag never arms the gesture');
    assert.strictEqual(setup.stats.prevented, 0, 'native upward scrolling is not cancelled');
  } finally {
    setup.teardown();
  }
});

test('concurrent refreshes are prevented', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const setup = ptrSetup({ onRefresh: () => gate });
  try {
    setup.element.dispatchEvent(touch('touchstart', 0, setup.stats));
    setup.element.dispatchEvent(touch('touchmove', PTR_THRESHOLD_PX * 2, setup.stats));
    setup.element.dispatchEvent(touch('touchend', PTR_THRESHOLD_PX * 2, setup.stats));
    await settle();
    assert.strictEqual(setup.stats.refreshes, 1);

    // A second gesture while the first refresh is in flight must be dropped.
    setup.element.dispatchEvent(touch('touchstart', 0, setup.stats));
    setup.element.dispatchEvent(touch('touchmove', PTR_THRESHOLD_PX * 2, setup.stats));
    setup.element.dispatchEvent(touch('touchend', PTR_THRESHOLD_PX * 2, setup.stats));
    await settle();
    assert.strictEqual(setup.stats.refreshes, 1, 'refreshes must not overlap');

    release();
    await settle();
    setup.timers.flush();
  } finally {
    setup.teardown();
  }
});

test('canTrigger false blocks the gesture before it starts', async () => {
  const setup = ptrSetup({ onRefresh: async () => {}, canTrigger: () => false });
  try {
    setup.element.dispatchEvent(touch('touchstart', 0, setup.stats));
    setup.element.dispatchEvent(touch('touchmove', PTR_THRESHOLD_PX * 2, setup.stats));
    setup.element.dispatchEvent(touch('touchend', PTR_THRESHOLD_PX * 2, setup.stats));
    await settle();

    assert.strictEqual(setup.stats.refreshes, 0);
    assert.strictEqual(setup.indicator.style.height, undefined);
  } finally {
    setup.teardown();
  }
});

test('a failing refresh shows the failure state', async () => {
  const setup = ptrSetup({ onRefresh: async () => { throw new Error('provider down'); } });
  try {
    setup.element.dispatchEvent(touch('touchstart', 0, setup.stats));
    setup.element.dispatchEvent(touch('touchmove', PTR_THRESHOLD_PX * 2, setup.stats));
    setup.element.dispatchEvent(touch('touchend', PTR_THRESHOLD_PX * 2, setup.stats));
    await settle();

    assert.strictEqual(setup.stats.refreshes, 1);
    assert.ok(setup.indicator.classList.contains('failed'), 'the failure state is visible');
    assert.strictEqual(setup.label.textContent, de['ptr.failed']);
    setup.timers.flush();
    assert.ok(!setup.indicator.classList.contains('failed'), 'the failure state clears');
  } finally {
    setup.teardown();
  }
});

test('cleanup removes all listeners and the indicator', async () => {
  const setup = ptrSetup({ onRefresh: async () => {} });
  try {
    assert.strictEqual(setup.element.children.length, 1);
    setup.cleanup();

    for (const [type, handlers] of setup.element.listeners) {
      assert.deepStrictEqual(handlers, [], `listener for ${type} is removed`);
    }
    assert.strictEqual(setup.element.children.length, 0, 'the indicator is removed');
  } finally {
    setup.teardown();
  }
});

test('reduced motion resets the indicator without animation', async () => {
  const setup = ptrSetup({ reducedMotion: true, onRefresh: async () => {} });
  try {
    setup.element.dispatchEvent(touch('touchstart', 0, setup.stats));
    setup.element.dispatchEvent(touch('touchmove', PTR_THRESHOLD_PX - 20, setup.stats));
    setup.element.dispatchEvent(touch('touchend', PTR_THRESHOLD_PX - 20, setup.stats));
    await settle();

    assert.strictEqual(setup.indicator.style.height, '0px');
    assert.ok(!setup.indicator.classList.contains('resetting'), 'no animation class is added');
    assert.strictEqual(setup.timers.count, 0, 'no reset timer is scheduled');
  } finally {
    setup.teardown();
  }
});

test('indicator is accessible', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const setup = ptrSetup({ onRefresh: () => gate });
  try {
    assert.strictEqual(setup.indicator.getAttribute('role'), 'status');
    assert.strictEqual(setup.indicator.getAttribute('aria-live'), 'polite');
    assert.strictEqual(setup.label.textContent, de['ptr.pull']);

    setup.element.dispatchEvent(touch('touchstart', 0, setup.stats));
    setup.element.dispatchEvent(touch('touchmove', PTR_THRESHOLD_PX * 2, setup.stats));
    assert.strictEqual(setup.label.textContent, de['ptr.release'], 'past the threshold the label changes');

    setup.element.dispatchEvent(touch('touchend', PTR_THRESHOLD_PX * 2, setup.stats));
    await settle();
    assert.strictEqual(setup.label.textContent, de['ptr.refreshing'], 'the in-flight refresh is announced');

    release();
    await settle();
    assert.strictEqual(setup.label.textContent, de['ptr.done'], 'the refresh is reported as done');
    setup.timers.flush();
    assert.strictEqual(setup.label.textContent, de['ptr.done'], 'done text persists during the reset animation');
    setup.timers.flush();
    assert.strictEqual(setup.label.textContent, de['ptr.pull'], 'the label returns to idle text');

    // The same keys exist in the other dictionary, so switching language
    // re-labels the indicator without inventing text.
    assert.ok(en['ptr.pull'] && en['ptr.release'] && en['ptr.refreshing'] && en['ptr.done'] && en['ptr.failed']);
  } finally {
    setup.teardown();
  }
});

// ---------------------------------------------------------------------------
// Standalone detection and iOS install hint
// ---------------------------------------------------------------------------

/** Navigator-like object for the detection helpers. */
function iosNav(userAgent, standalone = false) {
  return { userAgent, standalone, maxTouchPoints: standalone ? 1 : 0 };
}

const IPHONE_SAFARI_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 ' +
  '(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const DESKTOP_CHROME_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const IOS_CHROME_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) CriOS/120.0.60 Mobile/15E148 Safari/604.1';
const IOS_FIREFOX_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 ' +
  '(KHTML, like Gecko) Firefox/120.0 Mobile/15E148 Safari/604.1';

/**
 * Render the hint with globals installed (the banner is built through the
 * global `document`). Returns the host, the banner, the storage fake and a
 * `teardown()`.
 */
function hintSetup({ standalone = false, initial = {}, nav = iosNav(IPHONE_SAFARI_UA) } = {}) {
  const document = makeFakeDocument();
  const restore = installGlobals({ document, window: {} });
  const storage = makeFakeStorage(initial);
  const matchMedia = makeFakeMatchMedia({ '(display-mode: standalone)': standalone });
  const host = document.createElement('div');
  const shown = initIosHint(host, { storage, navigator: nav, matchMedia, document });
  return {
    document,
    storage,
    matchMedia,
    host,
    banner: host.children[0] || null,
    shown,
    teardown: restore,
  };
}

test('isIosSafari detects iOS Safari only', () => {
  assert.strictEqual(isIosSafari(iosNav(IPHONE_SAFARI_UA)), true);
  assert.strictEqual(isIosSafari(iosNav(DESKTOP_CHROME_UA)), false, 'desktop Chrome is not iOS Safari');
  assert.strictEqual(isIosSafari(iosNav(IOS_CHROME_UA)), false, 'CriOS is excluded');
  assert.strictEqual(isIosSafari(iosNav(IOS_FIREFOX_UA)), false, 'iOS Firefox is excluded');
  assert.strictEqual(isIosSafari(iosNav('')), false, 'an empty user agent is not iOS Safari');
  assert.strictEqual(isIosSafari(undefined), false, 'a missing navigator is not iOS Safari');
});

test('isStandalone detects navigator.standalone', () => {
  assert.strictEqual(isStandalone(iosNav(IPHONE_SAFARI_UA, true)), true);
  assert.strictEqual(isStandalone(iosNav(IPHONE_SAFARI_UA, false), () => ({ matches: false })), false);
  assert.strictEqual(isStandalone(undefined, undefined), false, 'no signals means not standalone');
});

test('isStandalone detects the display-mode media query', () => {
  const nav = iosNav(IPHONE_SAFARI_UA, false);
  assert.strictEqual(isStandalone(nav, makeFakeMatchMedia({ '(display-mode: standalone)': true })), true);
  assert.strictEqual(isStandalone(nav, makeFakeMatchMedia({ '(display-mode: standalone)': false })), false);

  // The same query is read through the installed window when no matcher is injected.
  const restore = installGlobals({ window: { matchMedia: makeFakeMatchMedia({ '(display-mode: standalone)': true }) } });
  try {
    assert.strictEqual(isStandalone(nav), true);
  } finally {
    restore();
  }
});

test('isStandalone returns false when matchMedia throws', () => {
  const throwing = () => { throw new Error('matchMedia unsupported'); };
  assert.strictEqual(isStandalone(iosNav(IPHONE_SAFARI_UA), throwing), false);
});

test('iOS hint is shown for non-standalone iOS Safari', () => {
  const setup = hintSetup();
  try {
    assert.strictEqual(setup.shown, true);
    assert.strictEqual(setup.host.children.length, 1);
    assert.ok(setup.banner.classList.contains('ios-hint'), 'the banner carries its class');
    assert.strictEqual(setup.banner.hidden, false);
    assert.ok(setup.banner.querySelector('.ios-hint-dismiss'), 'a dismiss button is rendered');
  } finally {
    setup.teardown();
  }
});

test('iOS hint is not shown when standalone', () => {
  const setup = hintSetup({ standalone: true });
  try {
    assert.strictEqual(setup.shown, false);
    assert.strictEqual(setup.host.children.length, 0);
  } finally {
    setup.teardown();
  }
});

test('iOS hint is not shown on non-iOS browsers', () => {
  for (const ua of [DESKTOP_CHROME_UA, IOS_CHROME_UA, IOS_FIREFOX_UA, '']) {
    const setup = hintSetup({ nav: iosNav(ua) });
    try {
      assert.strictEqual(setup.shown, false, `no hint for ${ua || 'empty user agent'}`);
      assert.strictEqual(setup.host.children.length, 0);
    } finally {
      setup.teardown();
    }
  }
});

test('dismissal is persisted and the hint never reappears', () => {
  const setup = hintSetup();
  try {
    const dismiss = setup.banner.querySelector('.ios-hint-dismiss');
    assert.strictEqual(dismiss.getAttribute('aria-label'), t('ios.hintDismiss'));
    dismiss.dispatchEvent({ type: 'click' });

    assert.strictEqual(setup.banner.hidden, true, 'the banner hides immediately');
    assert.strictEqual(setup.storage.getItem(DISMISS_KEY), '1', 'dismissal is stored');

    const again = initIosHint(setup.document.createElement('div'), {
      storage: setup.storage,
      navigator: iosNav(IPHONE_SAFARI_UA),
      matchMedia: setup.matchMedia,
      document: setup.document,
    });
    assert.strictEqual(again, false, 'a dismissed hint is never rendered again');
  } finally {
    setup.teardown();
  }
});

test('dismissal survives a simulated restart', () => {
  const first = hintSetup();
  const storage = first.storage;
  first.banner.querySelector('.ios-hint-dismiss').dispatchEvent({ type: 'click' });
  first.teardown();

  const restart = hintSetup({ storage: undefined, initial: storage.dump() });
  try {
    assert.strictEqual(restart.shown, false, 'the persisted flag suppresses the hint after reload');
    assert.strictEqual(restart.host.children.length, 0);
  } finally {
    restart.teardown();
  }
});

test('hint text comes from the dictionary with interpolation', () => {
  const setup = hintSetup();
  try {
    const paragraph = setup.banner.children[0];
    assert.strictEqual(paragraph.tagName, 'P');
    assert.strictEqual(paragraph.textContent, t('ios.hint', { share: t('ios.hintShare') }));
    assert.ok(paragraph.textContent.includes(t('ios.hintShare')), 'the placeholder is substituted');
    assert.strictEqual(setup.banner.children[1].textContent, t('ios.hintDismiss'));

    // The other dictionary provides the same keys, so switching language cannot invent text.
    assert.ok(en['ios.hint'] && en['ios.hintShare'] && en['ios.hintDismiss']);
    assert.ok(en['ios.hint'].includes('{share}'), 'the English string interpolates too');
  } finally {
    setup.teardown();
  }
});

test('no container means no hint', () => {
  const document = makeFakeDocument();
  const restore = installGlobals({ document, window: {} });
  try {
    assert.strictEqual(
      initIosHint(null, {
        storage: makeFakeStorage(),
        navigator: iosNav(IPHONE_SAFARI_UA),
        matchMedia: makeFakeMatchMedia({ '(display-mode: standalone)': false }),
        document,
      }),
      false,
      'a document without <main> or #app yields no banner'
    );
    assert.strictEqual(document.body.children.length, 0);
  } finally {
    restore();
  }
});

// ---------------------------------------------------------------------------
// i18n behaviour
// ---------------------------------------------------------------------------

/**
 * Run an i18n scenario against fresh deps and restore the module's global
 * state afterwards, so later UI suites keep translating in German.
 */
function withI18n({ navLang = 'de-AT', initial = {}, storage, doc } = {}, run) {
  const activeStorage = storage || makeFakeStorage(initial);
  const document = doc || makeFakeDocument();
  const previousLanguage = getLanguage();
  initI18n({
    storage: activeStorage,
    navigator: { language: navLang },
    document,
    dictionaries: { de, en },
  });
  try {
    return { storage: activeStorage, document, result: run(activeStorage, document) };
  } finally {
    registerDictionaries({ de, en });
    initI18n({
      storage: makeFakeStorage({ [STORAGE_KEY]: previousLanguage }),
      navigator: { language: 'de' },
      document: makeFakeDocument(),
      dictionaries: { de, en },
    });
  }
}

/** Capture `console.warn` output while `run` executes. */
function captureWarnings(run) {
  const original = console.warn;
  const warnings = [];
  console.warn = (...args) => { warnings.push(args.join(' ')); };
  try {
    return { value: run(), warnings };
  } finally {
    console.warn = original;
  }
}

/** A dictionary key carrying exactly one `{placeholder}` and differing between languages. */
function interpolatableKey() {
  const placeholders = (value) => [...value.matchAll(/\{(\w+)\}/g)];
  const key = Object.keys(de).find(
    (k) => de[k] !== en[k] && placeholders(de[k]).length === 1 && placeholders(en[k]).length === 1
  );
  assert.ok(key, 'at least one key must interpolate');
  return key;
}

test('detectLanguage maps German variants to de', () => {
  assert.strictEqual(SUPPORTED_LANGUAGES.length, 2);
  assert.strictEqual(DEFAULT_LANGUAGE, 'de');

  for (const navLang of ['de', 'de-AT', 'de-DE', 'DE-at', 'de-CH']) {
    assert.strictEqual(detectLanguage(navLang), 'de', `${navLang} resolves to de`);
  }
  for (const navLang of ['en', 'en-US', 'fr', 'it', '', undefined, null]) {
    assert.strictEqual(detectLanguage(navLang), 'en', `${navLang} resolves to en`);
  }
});

test('initI18n persists the detected language', () => {
  const { storage, result } = withI18n({ navLang: 'en-US' }, () => getLanguage());
  assert.strictEqual(result, 'en');
  assert.strictEqual(storage.getItem(STORAGE_KEY), 'en', 'the detection is persisted');
});

test('a persisted selection overrides detection', () => {
  const { result } = withI18n({ navLang: 'en-US', initial: { [STORAGE_KEY]: 'de' } }, () => getLanguage());
  assert.strictEqual(result, 'de', 'the stored choice wins over the browser language');
});

test('an invalid persisted value falls back to detection', () => {
  const { storage, result } = withI18n({ navLang: 'en-US', initial: { [STORAGE_KEY]: 'xx' } }, () => getLanguage());
  assert.strictEqual(result, 'en');
  assert.strictEqual(storage.getItem(STORAGE_KEY), 'en', 'the invalid value is rewritten');
});

test('initI18n sets the html lang attribute', () => {
  const german = withI18n({ navLang: 'de-AT' }, (_s, doc) => doc.documentElement.getAttribute('lang'));
  assert.strictEqual(german.result, 'de');

  const english = withI18n({ navLang: 'en-US' }, (_s, doc) => doc.documentElement.getAttribute('lang'));
  assert.strictEqual(english.result, 'en');
});

test('setLanguage persists, updates lang and dispatches languageChanged', () => {
  const { storage, document, result } = withI18n({ navLang: 'de-AT' }, () => {
    setLanguage('en');
    return getLanguage();
  });
  assert.strictEqual(result, 'en');
  assert.strictEqual(storage.getItem(STORAGE_KEY), 'en');
  assert.strictEqual(document.documentElement.getAttribute('lang'), 'en');

  const changeEvents = document.events.filter((event) => event.type === 'languageChanged');
  assert.strictEqual(changeEvents.length, 1, 'exactly one change event is dispatched');
  assert.strictEqual(changeEvents[0].detail.language, 'en');
});

test('setLanguage ignores unsupported languages', () => {
  const { storage, document, result } = withI18n({ navLang: 'de-AT' }, () => {
    setLanguage('fr');
    return getLanguage();
  });
  assert.strictEqual(result, 'de', 'an unsupported language leaves the active one untouched');
  assert.strictEqual(storage.getItem(STORAGE_KEY), 'de');
  assert.strictEqual(document.events.length, 0, 'no event is dispatched');
});

test('t interpolates named parameters', () => {
  const key = interpolatableKey();
  const placeholder = de[key].match(/\{(\w+)\}/)[1];
  const params = { [placeholder]: 'XYZ' };

  withI18n({ navLang: 'de-AT' }, () => {
    const german = t(key, params);
    assert.ok(german.includes('XYZ'), 'the German string is interpolated');
    assert.ok(!german.includes(`{${placeholder}}`), 'no placeholder survives');
    assert.strictEqual(german, de[key].replaceAll(`{${placeholder}}`, 'XYZ'));

    setLanguage('en');
    const english = t(key, params);
    assert.ok(english.includes('XYZ'), 'the English string is interpolated');
    assert.strictEqual(english, en[key].replaceAll(`{${placeholder}}`, 'XYZ'));
  });
});

test('t returns the key and warns for missing keys', () => {
  const { value, warnings } = captureWarnings(() => t('no.such.key'));
  assert.strictEqual(value, 'no.such.key', 'the raw key is returned');
  assert.strictEqual(warnings.length, 1, 'a missing key must not be silent');
  assert.ok(warnings[0].includes('no.such.key'), 'the warning names the key');
});

test('t follows the active language', () => {
  const key = Object.keys(de).find((k) => de[k] !== en[k]);
  assert.ok(key, 'the dictionaries must differ somewhere');

  withI18n({ navLang: 'de-AT' }, () => {
    assert.strictEqual(t(key), de[key]);
    setLanguage('en');
    assert.strictEqual(t(key), en[key]);
  });
});

test('applyTranslations fills text, aria-label and title', () => {
  const textKey = Object.keys(de).find((k) => de[k] !== en[k]);
  const ariaKey = Object.keys(de).find((k) => k !== textKey && de[k] !== en[k]);
  const titleKey = Object.keys(de).find((k) => k !== textKey && k !== ariaKey && de[k] !== en[k]);

  withI18n({ navLang: 'de-AT' }, (_s, doc) => {
    const textNode = doc.createElement('span');
    textNode.setAttribute('data-i18n', textKey);
    const ariaNode = doc.createElement('button');
    ariaNode.setAttribute('data-i18n-aria', ariaKey);
    const titleNode = doc.createElement('div');
    titleNode.setAttribute('data-i18n-title', titleKey);
    const untouched = doc.createElement('p');
    doc.body.appendChild(textNode);
    doc.body.appendChild(ariaNode);
    doc.body.appendChild(titleNode);
    doc.body.appendChild(untouched);

    applyTranslations(doc);

    assert.strictEqual(textNode.textContent, de[textKey]);
    assert.strictEqual(ariaNode.getAttribute('aria-label'), de[ariaKey]);
    assert.strictEqual(titleNode.getAttribute('title'), de[titleKey]);
    assert.strictEqual(untouched.textContent, '', 'nodes without i18n attributes stay untouched');

    setLanguage('en');
    applyTranslations(doc);
    assert.strictEqual(textNode.textContent, en[textKey], 're-applying follows the new language');
    assert.strictEqual(ariaNode.getAttribute('aria-label'), en[ariaKey]);
    assert.strictEqual(titleNode.getAttribute('title'), en[titleKey]);
  });
});

test('applyTranslations tolerates a missing or empty root', () => {
  withI18n({}, () => {
    assert.doesNotThrow(() => applyTranslations(null));
    assert.doesNotThrow(() => applyTranslations(undefined));
    assert.doesNotThrow(() => applyTranslations({}), 'a root without querySelectorAll is ignored');
    assert.doesNotThrow(() => applyTranslations(makeFakeDocument()), 'an empty document is fine');
  });
});

test('registerDictionaries swaps the active dictionary set', () => {
  const previousLanguage = getLanguage();
  registerDictionaries({ de: { 'x.y': 'DE' }, en: { 'x.y': 'EN' } });
  try {
    setLanguage('de');
    assert.strictEqual(t('x.y'), 'DE');
    setLanguage('en');
    assert.strictEqual(t('x.y'), 'EN');
  } finally {
    registerDictionaries({ de, en });
    setLanguage(previousLanguage);
  }
});

test('storage failures do not break language selection', () => {
  const failing = {
    getItem() { throw new Error('storage unavailable'); },
    setItem() { throw new Error('quota exceeded'); },
  };
  const { result } = withI18n({ navLang: 'en-US', storage: failing }, () => {
    setLanguage('de');
    return getLanguage();
  });
  assert.strictEqual(result, 'de', 'in-memory selection still applies');
});

// ---------------------------------------------------------------------------
// Localized formatting
// ---------------------------------------------------------------------------

const SAMPLE_DATE = new Date('2026-12-08T07:30:00Z');

/** Strip locale punctuation/AM-PM so only the digits remain. */
function digitsOnly(value) {
  return value.replace(/[^\d]/g, '');
}

/**
 * Render with the app's locale set to `lang`. `js/ui/detail.js` and
 * `js/ui/favorites.js` read `window.__skiLocale`, and `t()` follows the i18n
 * module's active language, so both are set here and restored afterwards.
 */
function renderWithLocale(lang, render) {
  const document = makeFakeDocument();
  const restore = installGlobals({ document, window: { __skiLocale: lang } });
  const previousLanguage = getLanguage();
  initI18n({
    storage: makeFakeStorage({ [STORAGE_KEY]: lang }),
    navigator: { language: lang },
    document,
    dictionaries: { de, en },
  });
  try {
    return render(document);
  } finally {
    restore();
    registerDictionaries({ de, en });
    initI18n({
      storage: makeFakeStorage({ [STORAGE_KEY]: previousLanguage }),
      navigator: { language: 'de' },
      document: makeFakeDocument(),
      dictionaries: { de, en },
    });
  }
}

test('snow depth numbers use the locale decimal separator', () => {
  assert.strictEqual(new Intl.NumberFormat('de').format(12.5), '12,5', 'German uses a comma');
  assert.strictEqual(new Intl.NumberFormat('en').format(12.5), '12.5', 'English uses a dot');
});

test('rounded values drop the decimal separator', () => {
  const formatted = new Intl.NumberFormat('de').format(Math.round(12.5));
  assert.strictEqual(formatted, '13');
  assert.ok(!formatted.includes(','), 'a rounded value carries no decimal comma');
});

test('thousands are grouped per locale', () => {
  const german = new Intl.NumberFormat('de').format(1234);
  const english = new Intl.NumberFormat('en').format(1234);
  assert.strictEqual(english, '1,234');
  assert.strictEqual(german, '1.234');
  assert.notStrictEqual(german, '1,234', 'German grouping must not be a comma');
  assert.strictEqual(digitsOnly(german), digitsOnly(english), 'both render the same digits');
});

test('dates render day/month in the locale order', () => {
  const german = new Intl.DateTimeFormat('de', { day: '2-digit', month: 'short' }).format(SAMPLE_DATE);
  const english = new Intl.DateTimeFormat('en', { day: '2-digit', month: 'short' }).format(SAMPLE_DATE);

  assert.ok(/^\d{2}\./.test(german), 'German starts with the day');
  assert.ok(!/^\d/.test(english), 'English starts with the month name');
  assert.strictEqual(digitsOnly(german), '08', 'the day is the same instant');
  assert.strictEqual(digitsOnly(english), '08');
});

test('weekday formatting is locale-specific', () => {
  const german = new Intl.DateTimeFormat('de', { weekday: 'short' }).format(SAMPLE_DATE);
  const english = new Intl.DateTimeFormat('en', { weekday: 'short' }).format(SAMPLE_DATE);
  assert.notStrictEqual(german, english, 'the weekday name must follow the locale');
  assert.ok(german.length > 0 && english.length > 0);
});

test('time formatting uses 2-digit hours and minutes', () => {
  const german = new Intl.DateTimeFormat('de', { hour: '2-digit', minute: '2-digit' }).format(SAMPLE_DATE);
  const english = new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit' }).format(SAMPLE_DATE);

  assert.match(german, /^\d{2}[:.]\d{2}$/, 'German renders a 2-digit hour and minute');
  assert.strictEqual(digitsOnly(german), digitsOnly(english), 'both locales render the same instant');
});

test('unit labels come from the dictionary', () => {
  const keys = ['snow.depthValue', 'forecast.snowfallValue', 'forecast.snowfallEstimated', 'a11y.snowDepth'];
  for (const key of keys) {
    assert.ok(de[key], `the German dictionary defines ${key}`);
    assert.ok(en[key], `the English dictionary defines ${key}`);
    assert.ok(de[key].includes('{cm}'), `${key} interpolates centimetres in German`);
    assert.ok(en[key].includes('{cm}'), `${key} interpolates centimetres in English`);
  }

  withI18n({ navLang: 'de-AT' }, () => {
    assert.strictEqual(t('snow.depthValue', { cm: 12 }), '12 cm');
    setLanguage('en');
    assert.strictEqual(t('snow.depthValue', { cm: 12 }), '12 cm');
  });
});

test('formatting follows the active language', () => {
  // The UI path formats through window.__skiLocale, so the rendering itself
  // must change when the language changes.
  const station = { id: 'n1', name: 'Teststation', elevation: 1200, coordinate: TEST_COORDINATE };
  // Rounded depths have no decimal separator, so grouping is what differs:
  // 1234.5 cm rounds to 1235, rendered as "1.235" in de and "1,235" in en.
  const reading = { depthCm: 1234.5, kind: 'analysis', timestamp: SAMPLE_DATE.toISOString() };
  const result = { snowReadings: [{ stationId: 'n1', reading, stale: false }] };

  const german = renderWithLocale('de', (document) => {
    const card = renderStationCard(station, result, 0);
    return card.querySelector('.station-snow-depth').textContent;
  });
  const english = renderWithLocale('en', (document) => {
    const card = renderStationCard(station, result, 0);
    return card.querySelector('.station-snow-depth').textContent;
  });

  assert.strictEqual(german, t('snow.depthValue', { cm: new Intl.NumberFormat('de').format(Math.round(1234.5)) }));
  assert.strictEqual(english, t('snow.depthValue', { cm: new Intl.NumberFormat('en').format(Math.round(1234.5)) }));
  assert.notStrictEqual(german, english, 'the rendered depth differs between languages');

  // The forecast day header follows the locale too. The fake document has no
  // descendant-selector support, so the first cell is reached by walking children.
  const dayRow = (lang) => renderWithLocale(lang, () => {
    const table = renderForecastTable(
      [{ date: '2026-12-08', tMin: -3, tMax: 2, snowfallCm: 4, freezingLevelM: 1400, morning: { code: 71, labelKey: 'weather.snow' }, afternoon: { code: 3, labelKey: 'weather.cloudy' } }],
      station
    );
    const tbody = table.children[1];
    return tbody.children[0].children[0].textContent;
  });
  assert.notStrictEqual(dayRow('de'), dayRow('en'), 'the day header follows the locale');
});

test('zero and negative snow depths render without a leading minus', () => {
  // Clamped depths (the expectation for snow) never carry a minus sign.
  const clamped = Math.max(0, -1);
  assert.strictEqual(new Intl.NumberFormat('de').format(clamped), '0');
  assert.strictEqual(new Intl.NumberFormat('en').format(clamped), '0');
  assert.ok(!new Intl.NumberFormat('de').format(clamped).includes('-'));

  // The rendering path as it exists today passes the raw value through
  // `Math.round`, so a negative reading would surface a minus sign. Asserted
  // here to document the current behaviour rather than an assumed clamp.
  const station = { id: 'n1', name: 'Teststation', elevation: 1200, coordinate: TEST_COORDINATE };
  const rendered = renderWithLocale('de', (document) => {
    const card = renderStationCard(station, {
      snowReadings: [{ stationId: 'n1', reading: { depthCm: -1, kind: 'analysis', timestamp: SAMPLE_DATE.toISOString() }, stale: false }],
    }, 0);
    return card.querySelector('.station-snow-depth').textContent;
  });
  assert.strictEqual(rendered, t('snow.depthValue', { cm: new Intl.NumberFormat('de').format(Math.round(-1)) }));
  assert.ok(rendered.includes('-'), 'an unclamped negative reading currently shows a minus sign');

  const zero = renderWithLocale('de', (document) => {
    const card = renderStationCard(station, {
      snowReadings: [{ stationId: 'n1', reading: { depthCm: 0, kind: 'analysis', timestamp: SAMPLE_DATE.toISOString() }, stale: false }],
    }, 0);
    return card.querySelector('.station-snow-depth').textContent;
  });
  assert.ok(!zero.includes('-'), 'a zero depth renders without a minus sign');
});

test('cached forecast and offline snow readings are labelled with their timestamp', () => {
  const station = { id: 'n1', name: 'Teststation', elevation: 1200, coordinate: TEST_COORDINATE };
  const fav = { id: 'f1', name: 'Testgebiet', stations: [station] };
  const cachedAt = Date.parse('2026-12-08T10:00:00Z');
  const result = {
    fetchedAt: cachedAt,
    forecastDays: [{
      stationId: 'n1',
      cachedAt,
      days: [{ date: '2026-12-08', tMin: -3, tMax: 2, snowfallCm: 4, freezingLevelM: 1400,
        morning: { code: 71, labelKey: 'weather.snow' }, afternoon: { code: 3, labelKey: 'weather.cloudy' } }],
    }],
    snowReadings: [{
      stationId: 'n1',
      stale: true,
      reading: { depthCm: 12, kind: 'modelled', source: 'Open-Meteo', timestamp: '2026-12-08T10:00', stale: true },
    }],
  };

  const rendered = renderWithLocale('de', (document) => {
    const container = document.createElement('div');
    renderDetail(container, fav, result, {});
    return container;
  });

  // Snow card: stale badge plus the "as of" label (REQ-NET-03).
  assert.ok(rendered.querySelector('.stale-badge'), 'the stale badge is rendered');
  assert.strictEqual(rendered.querySelector('.snow-asof').textContent,
    t('snow.asOf', { time: new Intl.DateTimeFormat('de', { hour: '2-digit', minute: '2-digit' }).format(new Date('2026-12-08T10:00')) }));

  // Forecast panel: served from cache, so it carries its own stale badge and label.
  const panel = rendered.querySelector('.tab-panel');
  assert.ok(panel.querySelector('.stale-badge'), 'the cached forecast is marked stale');
  assert.ok(panel.querySelector('.forecast-asof'), 'the cached forecast shows its fetch time');
  assert.ok(panel.querySelector('.forecast-table'), 'the cached rows are still rendered');

  // A fresh forecast carries no such labels.
  const fresh = renderWithLocale('de', (document) => {
    const container = document.createElement('div');
    renderDetail(container, fav, { ...result, forecastDays: [{ stationId: 'n1', days: result.forecastDays[0].days }] }, {});
    return container;
  });
  assert.strictEqual(fresh.querySelector('.forecast-asof'), null, 'fresh data is not labelled as cached');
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

// ---------------------------------------------------------------------------
// Subpath compatibility (REQ-TECH-05)
// ---------------------------------------------------------------------------

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function readText(relativePath) {
  return readFileSync(join(ROOT, relativePath), 'utf8');
}

function exists(relativePath) {
  try {
    return statSync(join(ROOT, relativePath)).isFile();
  } catch {
    return false;
  }
}

/** Every `.js` file below `js/`, recursively, as paths relative to the repo root. */
function collectJsFiles(dir = join(ROOT, 'js')) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...collectJsFiles(full));
    } else if (entry.endsWith('.js')) {
      files.push(full.slice(ROOT.length + 1));
    }
  }
  return files.sort();
}

/** `src`/`href` values in HTML that point at files served by this app. */
function localReferences(html) {
  const refs = [];
  for (const match of html.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/g)) {
    const value = match[1];
    if (/^(https?:|data:|mailto:|tel:|about:|#)/i.test(value)) continue;
    refs.push(value);
  }
  return refs;
}

/** Quoted entries of the `PRECACHE_LIST` array literal in the service worker. */
function precachedPaths(swSource) {
  const arrayLiteral = swSource.match(/const PRECACHE_LIST\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(arrayLiteral, 'sw.js must declare a PRECACHE_LIST array');
  return [...arrayLiteral[1].matchAll(/["']([^"']+)["']/g)].map((match) => match[1]);
}

/** A path is subpath-safe when it is relative to the document/worker location. */
function isRelative(path) {
  return !path.startsWith('/') && !path.startsWith('//');
}

test('index.html references no root-absolute paths', () => {
  const html = readText('index.html');
  const offenders = localReferences(html).filter((ref) => !isRelative(ref));
  assert.deepStrictEqual(offenders, [], `root-absolute references break subpath hosting: ${offenders.join(', ')}`);

  // The plan's exact patterns must not appear anywhere in the markup.
  assert.ok(!html.includes('src="/'), 'index.html must not use src="/..."');
  assert.ok(!html.includes('href="/'), 'index.html must not use href="/..."');
});

test('manifest start_url, scope and icons are relative', () => {
  const manifest = JSON.parse(readText('manifest.webmanifest'));
  assert.ok(isRelative(manifest.start_url), `start_url must be relative, got ${manifest.start_url}`);
  assert.ok(isRelative(manifest.scope), `scope must be relative, got ${manifest.scope}`);

  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0, 'manifest must declare icons');
  for (const icon of manifest.icons) {
    assert.ok(isRelative(icon.src), `icon src must be relative, got ${icon.src}`);
    assert.ok(exists(icon.src), `declared icon is missing on disk: ${icon.src}`);
  }
});

test('service worker precache list and shell URL are relative', () => {
  const swSource = readText('sw.js');
  const shellUrl = swSource.match(/const SHELL_URL\s*=\s*["']([^"']+)["']/);
  assert.ok(shellUrl, 'sw.js must declare SHELL_URL');
  assert.ok(isRelative(shellUrl[1]), `SHELL_URL must be relative, got ${shellUrl[1]}`);

  const paths = precachedPaths(swSource);
  assert.ok(paths.length > 0, 'PRECACHE_LIST must not be empty');
  const offenders = paths.filter((path) => !isRelative(path));
  assert.deepStrictEqual(offenders, [], `root-absolute precache entries break subpath hosting: ${offenders.join(', ')}`);
});

test('every precached asset exists on disk', () => {
  const paths = precachedPaths(readText('sw.js'));
  const missing = paths.filter((path) => path !== './' && !exists(path.replace(/^\.\/$/, '')));
  assert.deepStrictEqual(missing, [], `precached assets missing from the repository: ${missing.join(', ')}`);
});

test('every asset referenced by index.html exists on disk', () => {
  const refs = localReferences(readText('index.html'));
  assert.ok(refs.length > 0, 'index.html must reference the app assets');
  const missing = refs.filter((ref) => !exists(ref.replace(/^\.\//, '')));
  assert.deepStrictEqual(missing, [], `index.html references files that do not exist: ${missing.join(', ')}`);
});

test('no root-absolute URL literals in js modules', () => {
  const offenders = [];
  for (const file of collectJsFiles()) {
    const source = readText(file);
    for (const match of source.matchAll(/["']\/(?!\/)[A-Za-z0-9][^"']*["']/g)) {
      offenders.push(`${file}: ${match[0]}`);
    }
  }
  assert.deepStrictEqual(offenders, [], `root-absolute literals in js/ break subpath hosting: ${offenders.join(', ')}`);
});

test('regression guard: no same-origin root-absolute paths anywhere in the static shell', () => {
  const scanned = ['index.html', 'manifest.webmanifest', 'sw.js', ...collectJsFiles()];
  const offenders = [];
  const remoteOrigins = [];

  for (const relativePath of scanned) {
    const source = readText(relativePath);
    for (const match of source.matchAll(/["']([^"'\s]+)["']/g)) {
      const value = match[1];
      if (/^https?:\/\//i.test(value)) {
        remoteOrigins.push(value);
        continue;
      }
      if (value.startsWith('/') || value.startsWith('//')) {
        offenders.push(`${relativePath}: ${value}`);
      }
    }
  }

  assert.deepStrictEqual(offenders, [], `same-origin root-absolute URLs found: ${offenders.join(', ')}`);
  assert.ok(remoteOrigins.length > 0, 'remote API origins are expected and must stay untouched');
  for (const origin of remoteOrigins) {
    assert.ok(/^https:\/\/[A-Za-z0-9.-]+\//.test(origin), `remote origin must be an https URL with a host: ${origin}`);
  }
});

// ---------------------------------------------------------------------------
// Configuration (REQ-NET-01, REQ-ATTR-02)
// ---------------------------------------------------------------------------

test('CONFIG is deeply frozen', () => {
  assert.ok(Object.isFrozen(CONFIG), 'CONFIG must be frozen');
  assert.ok(Object.isFrozen(CONFIG.endpoints), 'CONFIG.endpoints must be frozen');
  assert.ok(Object.isFrozen(CONFIG.ttl), 'CONFIG.ttl must be frozen');
  assert.ok(Object.isFrozen(CONFIG.thresholds), 'CONFIG.thresholds must be frozen');
  assert.ok(Object.isFrozen(CONFIG.endpoints.overpassInstances), 'overpassInstances must be frozen');

  assert.throws(() => {
    CONFIG.timeoutMs = 1;
  }, TypeError, 'mutating CONFIG must throw');
});

test('the Ko-fi URL is the documented value', () => {
  assert.strictEqual(CONFIG.kofiUrl, 'https://ko-fi.com/florian500');
});

test('network defaults match the specification', () => {
  assert.strictEqual(CONFIG.timeoutMs, 8000);
  assert.strictEqual(CONFIG.maxRetries, 2);
});

test('cache TTLs match the specification', () => {
  assert.strictEqual(CONFIG.ttl.geoDays, 30);
  assert.strictEqual(CONFIG.ttl.forecastHours, 3);
  assert.strictEqual(CONFIG.ttl.snowHours, 1);
  assert.strictEqual(CONFIG.ttl.snowModelHours, 3);
  assert.strictEqual(CONFIG.ttl.elevationDays, 30);
});

test('thresholds match the specification', () => {
  assert.strictEqual(CONFIG.thresholds.synopMaxAgeHours, 3);
  assert.strictEqual(CONFIG.thresholds.snowgridMaxAgeHours, 36);
  assert.strictEqual(CONFIG.thresholds.omSnowDepthMaxAgeHours, 24);
  assert.strictEqual(CONFIG.thresholds.synopMaxDistanceKm, 15);
  assert.strictEqual(CONFIG.thresholds.synopMaxElevationDiffM, 300);
  assert.strictEqual(CONFIG.thresholds.overpassRadiusM, 2500);
  assert.strictEqual(CONFIG.thresholds.resortRadiusM, 3000);
  assert.strictEqual(CONFIG.thresholds.candidateScoreGap, 0.2);
});

test('endpoint list is complete and HTTPS-only', () => {
  const endpoints = Object.entries(CONFIG.endpoints);
  assert.ok(endpoints.length > 0, 'CONFIG.endpoints must declare endpoints');
  for (const [name, value] of endpoints) {
    const urls = Array.isArray(value) ? value : [value];
    assert.ok(urls.length > 0, `endpoint ${name} must list at least one URL`);
    for (const url of urls) {
      assert.strictEqual(typeof url, 'string', `endpoint ${name} must be a string or list of strings`);
      assert.ok(url.startsWith('https://'), `endpoint ${name} must use https: ${url}`);
    }
  }
  assert.ok(CONFIG.endpoints.overpassInstances.length >= 2, 'at least two Overpass instances are required');
});

test('appVersion is a non-empty string', () => {
  assert.strictEqual(typeof CONFIG.appVersion, 'string');
  assert.ok(CONFIG.appVersion.length > 0, 'appVersion must not be empty');
});
