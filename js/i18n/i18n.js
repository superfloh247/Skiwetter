/**
 * i18n infrastructure for Skiwetter.
 *
 * Central translation system with separate dictionaries (de.js / en.js).
 * The language is decided by the browser alone: the ordered list of preferred
 * locales decides German vs. English, and nothing is persisted, so a browser
 * setting change takes effect on the next load. German is the fallback when
 * no preferred locale is German.
 */

/** Legacy key from earlier versions that stored a manual language choice. */
const LEGACY_STORAGE_KEY = 'ski-lang';
export const SUPPORTED_LANGUAGES = ['de', 'en'];
export const DEFAULT_LANGUAGE = 'de';

let currentLanguage = DEFAULT_LANGUAGE;
let dictionaries = {};
let deps = null;

/**
 * Detect the language from the browser's preferred locales.
 * The ordered preference list `navigator.languages` decides; `navigator.language`
 * is used only when no list is available. The first locale starting with `de`
 * wins (de, de-DE, de-AT, de-CH, ...); everything else falls back to English.
 * @param {object} nav navigator-compatible object with `languages` and `language`
 * @returns {'de'|'en'}
 */
export function detectLanguage(nav) {
  const locales = [];
  const list = nav && Array.isArray(nav.languages) ? nav.languages : [];
  for (const locale of list) {
    if (typeof locale === 'string') locales.push(locale.toLowerCase());
  }
  if (locales.length === 0 && nav && typeof nav.language === 'string') {
    locales.push(nav.language.toLowerCase());
  }

  for (const locale of locales) {
    if (locale.startsWith('de')) return 'de';
  }
  return 'en';
}

/**
 * Initialize i18n from the browser's preferred locales and set `<html lang>`.
 * A `ski-lang` value left over from an older version is deleted, because the
 * browser setting now decides.
 * @param {object} options
 * @param {Storage} [options.storage] localStorage-compatible, used only to drop the legacy key
 * @param {object} options.navigator navigator-compatible
 * @param {Document} options.document document-compatible
 * @param {object} options.dictionaries { de: {...}, en: {...} }
 */
export function initI18n({ storage, navigator: nav, document: doc, dictionaries: dicts }) {
  deps = { document: doc };
  dictionaries = dicts || {};

  if (storage) {
    try {
      storage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Storage may be unavailable (private mode); detection still applies.
    }
  }

  currentLanguage = detectLanguage(nav);

  if (doc && doc.documentElement) {
    doc.documentElement.setAttribute('lang', currentLanguage);
  }
}

/**
 * Apply a language programmatically (used by tests and by a browser locale
 * change at runtime): updates `<html lang>` and dispatches `languageChanged`
 * so the UI can re-render. Nothing is persisted.
 * @param {'de'|'en'} lang
 */
export function setLanguage(lang) {
  if (!SUPPORTED_LANGUAGES.includes(lang)) {
    return;
  }
  currentLanguage = lang;
  if (deps && deps.document && deps.document.documentElement) {
    deps.document.documentElement.setAttribute('lang', lang);
  }
  if (deps && deps.document) {
    deps.document.dispatchEvent(
      new CustomEvent('languageChanged', { detail: { language: lang } })
    );
  }
}

/** @returns {'de'|'en'} */
export function getLanguage() {
  return currentLanguage;
}

/**
 * Translate a key with optional {param} interpolation.
 * Missing keys log a warning and return the key itself so that
 * completeness tests can catch them (raw keys never ship silently).
 * @param {string} key
 * @param {object} [params]
 * @returns {string}
 */
export function t(key, params) {
  const dict = dictionaries[currentLanguage] || {};
  let value = dict[key];
  if (value === undefined) {
    console.warn(`i18n: missing key "${key}" in language "${currentLanguage}"`);
    value = key;
  }
  if (params && typeof value === 'string') {
    for (const [name, replacement] of Object.entries(params)) {
      value = value.replaceAll(`{${name}}`, String(replacement));
    }
  }
  return value;
}

/**
 * Apply translations to all elements inside `root` that carry
 * data-i18n (textContent), data-i18n-aria (aria-label) or
 * data-i18n-title (title) attributes.
 * @param {Element|Document} root
 */
export function applyTranslations(root) {
  if (!root) return;
  const nodes = root.querySelectorAll
    ? root.querySelectorAll('[data-i18n], [data-i18n-aria], [data-i18n-title]')
    : [];
  for (const node of nodes) {
    const textKey = node.getAttribute('data-i18n');
    if (textKey) {
      node.textContent = t(textKey);
    }
    const ariaKey = node.getAttribute('data-i18n-aria');
    if (ariaKey) {
      node.setAttribute('aria-label', t(ariaKey));
    }
    const titleKey = node.getAttribute('data-i18n-title');
    if (titleKey) {
      node.setAttribute('title', t(titleKey));
    }
  }
}

/**
 * Register dictionaries (used by the app bootstrap after importing
 * de.js / en.js).
 * @param {object} dicts { de: {...}, en: {...} }
 */
export function registerDictionaries(dicts) {
  dictionaries = dicts || {};
}