// iOS install hint: unobtrusive bottom banner for iOS Safari browsers
// that are not already running as a standalone PWA.
// iOS Safari does not support `beforeinstallprompt`, so the hint is a
// localized instruction banner (Share icon -> "Add to Home Screen") with
// a dismiss button whose flag is persisted in localStorage.

import { t } from '../i18n/i18n.js';

export const DISMISS_KEY = 'ski-ios-hint-dismissed';

/**
 * Detect iOS Safari from the user agent string.
 * iPhone/iPad UA strings must contain Safari, and Chrome-family UAs
 * (Chrome, CriOS, Firefox) are excluded so the hint never shows on
 * other browsers.
 * @param {object} nav injectable navigator-like object
 * @returns {boolean}
 */
export function isIosSafari(nav) {
  const ua = nav && nav.userAgent ? String(nav.userAgent) : '';
  const isIosDevice = /iPhone|iPad|iPod/i.test(ua);
  const hasSafari = /Safari/i.test(ua);
  const isOtherBrowser = /Chrome|CriOS|Firefox/i.test(ua);
  return isIosDevice && hasSafari && !isOtherBrowser;
}

/**
 * Detect whether the app is running as a standalone PWA.
 * Checks `navigator.standalone` (legacy iOS flag) and the
 * `display-mode: standalone` media query.
 * @param {object} nav injectable navigator-like object
 * @param {object} [matchMedia] injectable matchMedia function
 * @returns {boolean}
 */
export function isStandalone(nav, matchMedia) {
  if (nav && nav.standalone === true) return true;
  const mm = matchMedia
    || (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia : null);
  if (mm) {
    try {
      return mm('(display-mode: standalone)').matches;
    } catch {
      return false;
    }
  }
  return false;
}

function resolveStorage(deps) {
  if (deps && deps.storage) return deps.storage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}

function resolveDocument(deps) {
  if (deps && deps.document) return deps.document;
  if (typeof document !== 'undefined') return document;
  return null;
}

function resolveContainer(container, deps) {
  if (container) return container;
  const doc = resolveDocument(deps);
  if (doc) {
    const main = doc.querySelector('main');
    if (main) return main;
    const root = doc.getElementById('app');
    if (root) return root;
  }
  return null;
}

/**
 * Initialize the iOS install hint. The banner is shown only when the
 * browser is iOS Safari, the app is not standalone, and the hint has
 * not been dismissed before. Dismissal is persisted so the hint never
 * reappears.
 * @param {Element} [container] optional banner host (defaults to <main>)
 * @param {object} [deps] injectable { storage, navigator, matchMedia, document }
 * @returns {boolean} whether the hint was shown
 */
export function initIosHint(container, deps = {}) {
  const nav = deps.navigator
    || (typeof navigator !== 'undefined' ? navigator : null);
  if (!isIosSafari(nav)) return false;
  if (isStandalone(nav, deps.matchMedia)) return false;

  const storage = resolveStorage(deps);
  let dismissed = false;
  if (storage) {
    try {
      dismissed = storage.getItem(DISMISS_KEY) === '1';
    } catch {
      dismissed = false;
    }
  }
  if (dismissed) return false;

  const host = resolveContainer(container, deps);
  if (!host) return false;

  const banner = document.createElement('div');
  banner.className = 'ios-hint';

  const text = document.createElement('p');
  text.textContent = t('ios.hint', { share: t('ios.hintShare') });
  banner.appendChild(text);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'ios-hint-dismiss';
  closeBtn.textContent = t('ios.hintDismiss');
  closeBtn.setAttribute('aria-label', t('ios.hintDismiss'));
  closeBtn.addEventListener('click', () => {
    banner.hidden = true;
    if (storage) {
      try {
        storage.setItem(DISMISS_KEY, '1');
      } catch {
        // ignore storage failures
      }
    }
  });
  banner.appendChild(closeBtn);

  host.appendChild(banner);
  return true;
}