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
import { registerDictionaries, t } from '../js/i18n/i18n.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';
import { installGlobals, makeFakeDocument, makeFakeMatchMedia, makeFakeStorage } from './helpers.js';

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
