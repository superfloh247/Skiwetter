/**
 * i18n infrastructure for Skiwetter.
 *
 * Central translation system with separate dictionaries (de.js / en.js).
 * German is the default; browser language detection runs on first visit
 * unless a selection is persisted in localStorage (key `ski-lang`), which
 * always overrides detection. Language switching happens without reload:
 * setLanguage() persists the choice, updates <html lang> and dispatches a
 * `languageChanged` event on the document so the UI can re-render.
 */

export const STORAGE_KEY = 'ski-lang';
export const SUPPORTED_LANGUAGES = ['de', 'en'];
export const DEFAULT_LANGUAGE = 'de';

let currentLanguage = DEFAULT_LANGUAGE;
let dictionaries = {};
let deps = null;

/**
 * Detect the language from a navigator.language string.
 * German (any variant) -> 'de', everything else -> 'en'.
 * @param {string} navLang e.g. 'de-AT', 'en-US'
 * @returns {'de'|'en'}
 */
export function detectLanguage(navLang) {
  if (typeof navLang === 'string' && navLang.toLowerCase().startsWith('de')) {
    return 'de';
  }
  return 'en';
}

/**
 * Initialize i18n. A persisted selection overrides detection;
 * otherwise the browser language is detected and persisted.
 * @param {object} options
 * @param {Storage} options.storage localStorage-compatible
 * @param {object} options.navigator navigator-compatible
 * @param {Document} options.document document-compatible
 * @param {object} options.dictionaries { de: {...}, en: {...} }
 */
export function initI18n({ storage, navigator: nav, document: doc, dictionaries: dicts }) {
  deps = { storage, navigator: nav, document: doc };
  dictionaries = dicts || {};

  let stored = null;
  try {
    stored = storage.getItem(STORAGE_KEY);
  } catch {
    stored = null;
  }

  if (stored && SUPPORTED_LANGUAGES.includes(stored)) {
    currentLanguage = stored;
  } else {
    currentLanguage = detectLanguage(nav ? nav.language : '');
    try {
      storage.setItem(STORAGE_KEY, currentLanguage);
    } catch {
      // Storage may be unavailable (private mode); detection still applies.
    }
  }

  if (doc && doc.documentElement) {
    doc.documentElement.setAttribute('lang', currentLanguage);
  }
}

/**
 * Set the active language, persist it, update <html lang> and
 * dispatch a `languageChanged` event on the document.
 * @param {'de'|'en'} lang
 */
export function setLanguage(lang) {
  if (!SUPPORTED_LANGUAGES.includes(lang)) {
    return;
  }
  currentLanguage = lang;
  if (deps && deps.storage) {
    try {
      deps.storage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage failures; in-memory language still applies.
    }
  }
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