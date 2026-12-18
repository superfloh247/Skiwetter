/**
 * Shared test helpers for the Skiwetter suites.
 *
 * Everything here is dependency injection only: fake storage, fake fetch,
 * a controllable clock, fixture loading from disk, and a minimal DOM fake.
 * No network access and no external dependencies — the suites run with the
 * Node built-in test runner.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

/** Fixed test coordinate: Bürserberg/Tschengla, Vorarlberg. */
export const TEST_COORDINATE = { lat: 47.14550, lon: 9.75989 };

/** Absolute directory of the recorded API fixtures. */
export const FIXTURE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  'fixtures'
);

/**
 * Read and parse a recorded fixture.
 * @param {string} name fixture file name, with or without the `.json` suffix
 * @returns {*} parsed JSON content
 */
export function loadFixture(name) {
  const file = name.endsWith('.json') ? name : `${name}.json`;
  const raw = readFileSync(path.join(FIXTURE_DIR, file), 'utf8');
  return JSON.parse(raw);
}

/**
 * localStorage-compatible fake. Values are coerced to strings, missing keys
 * read as `null`, and `dump()` exposes the current map for assertions.
 * @param {object} [initial] initial key/value pairs
 */
export function makeFakeStorage(initial = {}) {
  const map = new Map();
  for (const [key, value] of Object.entries(initial)) {
    map.set(String(key), String(value));
  }

  const storage = {
    getItem(key) {
      const k = String(key);
      return map.has(k) ? map.get(k) : null;
    },
    setItem(key, value) {
      map.set(String(key), String(value));
    },
    removeItem(key) {
      map.delete(String(key));
    },
    clear() {
      map.clear();
    },
    key(index) {
      const keys = [...map.keys()];
      return index >= 0 && index < keys.length ? keys[index] : null;
    },
    /** Current key/value map as a plain object (for assertions). */
    dump() {
      return Object.fromEntries(map);
    },
  };

  Object.defineProperty(storage, 'length', {
    enumerable: true,
    get: () => map.size,
  });

  return storage;
}

/**
 * Controllable clock. `now()` returns milliseconds.
 * @param {string|number} [start] ISO string or epoch milliseconds
 */
export function makeFakeClock(start = Date.now()) {
  let time = typeof start === 'string' ? Date.parse(start) : Number(start);

  return {
    now() {
      return time;
    },
    advance(ms) {
      time += Number(ms);
      return time;
    },
    set(value) {
      time = typeof value === 'string' ? Date.parse(value) : Number(value);
      return time;
    },
  };
}

/** Error shaped like the one a real fetch throws when its signal aborts. */
function abortError() {
  // DOMException carries `name` as a getter-only property, so the name is set
  // through the constructor; plain Error instances are assigned directly.
  if (typeof DOMException === 'function') {
    return new DOMException('The operation was aborted.', 'AbortError');
  }
  const err = new Error('The operation was aborted.');
  err.name = 'AbortError';
  return err;
}

/** Response-like object with the fields the app reads (`status`, `ok`, `headers`, `json`). */
function makeResponse(status, headers = {}, body) {
  const lowered = new Map(
    Object.entries(headers).map(([name, value]) => [String(name).toLowerCase(), String(value)])
  );
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: {
      get: (name) => {
        const value = lowered.get(String(name).toLowerCase());
        return value === undefined ? null : value;
      },
    },
    async json() {
      if (body === undefined || body === null) return null;
      return typeof body === 'string' ? JSON.parse(body) : body;
    },
    async text() {
      if (body === undefined || body === null) return '';
      return typeof body === 'string' ? body : JSON.stringify(body);
    },
  };
}

/**
 * Fetch fake driven by a route map keyed by URL substring.
 *
 * Route values may be a plain JSON object (served as 200), a function
 * `(url, opts) => Response-like`, or a `{ status, headers, body }` object to
 * simulate 429/500/404. Unmatched URLs throw a `TypeError`-like network error.
 * Every call is recorded in `calls`.
 *
 * @param {object} routes
 * @returns {(url: string, opts?: object) => Promise<object>} fetch implementation with `calls`
 */
export function makeFakeFetch(routes = {}) {
  const calls = [];

  const fetchImpl = async (url, opts = {}) => {
    const target = String(url);
    const signal = opts.signal;
    if (signal && signal.aborted) throw abortError();

    calls.push({
      url: target,
      method: opts.method || 'GET',
      body: opts.body === undefined ? null : opts.body,
    });

    const match = Object.keys(routes).find((substring) => target.includes(substring));
    if (!match) {
      const err = new TypeError(`No fake route for ${target}`);
      err.name = 'TypeError';
      throw err;
    }

    const route = routes[match];
    const respond = async () => {
      if (typeof route === 'function') return route(url, opts);
      if (route && typeof route === 'object' && 'status' in route) {
        return makeResponse(route.status, route.headers || {}, route.body);
      }
      return makeResponse(200, {}, route);
    };

    if (!signal) return respond();

    // Reject with AbortError if the caller's signal fires while pending.
    return new Promise((resolve, reject) => {
      const onAbort = () => reject(abortError());
      signal.addEventListener('abort', onAbort, { once: true });
      respond()
        .then((response) => {
          signal.removeEventListener('abort', onAbort);
          resolve(response);
        })
        .catch((err) => {
          signal.removeEventListener('abort', onAbort);
          reject(err);
        });
    });
  };

  return Object.assign(fetchImpl, { calls });
}

/** Selector support: comma lists, `[attr]`, `#id`, `.class`, tag name. */
function selectorMatches(el, selector) {
  return String(selector)
    .split(',')
    .some((part) => {
      const sel = part.trim();
      if (!sel) return false;
      if (sel.startsWith('[') && sel.endsWith(']')) {
        return el.getAttribute(sel.slice(1, -1)) !== null;
      }
      if (sel.startsWith('#')) return el.id === sel.slice(1);
      if (sel.startsWith('.')) return el.classList.contains(sel.slice(1));
      return el.tagName === sel.toUpperCase();
    });
}

function descendants(root) {
  const out = [];
  const walk = (node) => {
    for (const child of node.children) {
      out.push(child);
      walk(child);
    }
  };
  walk(root);
  return out;
}

/** Minimal element fake sufficient for the UI modules under test. */
function makeElement(tagName) {
  const classes = new Set();
  const attributes = new Map();
  const listeners = new Map();
  const children = [];
  let text = '';

  const el = {
    tagName: String(tagName).toUpperCase(),
    parentNode: null,
    style: {},
    hidden: false,
    dataset: {},
    children,
    listeners,
    classList: {
      add(...names) {
        for (const name of names) if (name) classes.add(name);
      },
      remove(...names) {
        for (const name of names) classes.delete(name);
      },
      toggle(name, force) {
        const on = force === undefined ? !classes.has(name) : Boolean(force);
        if (on) classes.add(name);
        else classes.delete(name);
        return on;
      },
      contains: (name) => classes.has(name),
    },
    setAttribute(name, value) {
      attributes.set(String(name), String(value));
    },
    getAttribute(name) {
      const key = String(name);
      return attributes.has(key) ? attributes.get(key) : null;
    },
    removeAttribute(name) {
      attributes.delete(String(name));
    },
    appendChild(node) {
      detach(node);
      node.parentNode = el;
      children.push(node);
      return node;
    },
    prepend(node) {
      detach(node);
      node.parentNode = el;
      children.unshift(node);
      return node;
    },
    insertBefore(node, reference) {
      detach(node);
      const index = reference ? children.indexOf(reference) : children.length;
      children.splice(index < 0 ? children.length : index, 0, node);
      node.parentNode = el;
      return node;
    },
    removeChild(node) {
      const index = children.indexOf(node);
      if (index >= 0) children.splice(index, 1);
      node.parentNode = null;
      return node;
    },
    remove() {
      if (el.parentNode) el.parentNode.removeChild(el);
    },
    addEventListener(type, handler) {
      const key = String(type);
      const list = listeners.get(key) || [];
      list.push(handler);
      listeners.set(key, list);
    },
    removeEventListener(type, handler) {
      const key = String(type);
      const list = listeners.get(key);
      if (!list) return;
      listeners.set(
        key,
        list.filter((h) => h !== handler)
      );
    },
    dispatchEvent(event) {
      const list = listeners.get(event?.type) || [];
      for (const handler of [...list]) handler(event);
      return true;
    },
    matches: (selector) => selectorMatches(el, selector),
    querySelectorAll(selector) {
      return descendants(el).filter((node) => selectorMatches(node, selector));
    },
    querySelector(selector) {
      return el.querySelectorAll(selector)[0] || null;
    },
  };

  function detach(node) {
    if (node.parentNode) node.parentNode.removeChild(node);
  }

  Object.defineProperty(el, 'className', {
    enumerable: true,
    get: () => [...classes].join(' '),
    set: (value) => {
      classes.clear();
      for (const name of String(value ?? '').split(/\s+/)) {
        if (name) classes.add(name);
      }
    },
  });

  Object.defineProperty(el, 'textContent', {
    enumerable: true,
    get: () => text,
    set: (value) => {
      text = value === undefined || value === null ? '' : String(value);
      if (text === '') children.length = 0;
    },
  });

  Object.defineProperty(el, 'id', {
    enumerable: true,
    get: () => attributes.get('id') ?? '',
    set: (value) => attributes.set('id', String(value ?? '')),
  });

  Object.defineProperty(el, 'firstChild', {
    enumerable: true,
    get: () => children[0] || null,
  });

  return el;
}

/**
 * Minimal document fake: enough for the i18n translation pass, the theme
 * module, pull-to-refresh and the iOS hint. Dispatched events are recorded in
 * `events` so tests can assert on `languageChanged` and similar.
 */
export function makeFakeDocument() {
  const events = [];
  const listeners = new Map();
  const documentElement = makeElement('html');
  const body = makeElement('body');
  documentElement.appendChild(body);

  const doc = {
    documentElement,
    body,
    events,
    listeners,
    createElement: (tag) => makeElement(tag),
    createTextNode: (value) => {
      const node = makeElement('#text');
      node.textContent = String(value ?? '');
      return node;
    },
    querySelectorAll(selector) {
      const all = selectorMatches(documentElement, selector)
        ? [documentElement]
        : descendants(documentElement);
      return all.filter((node) => selectorMatches(node, selector));
    },
    querySelector(selector) {
      return doc.querySelectorAll(selector)[0] || null;
    },
    getElementById(id) {
      const wanted = String(id);
      if (documentElement.id === wanted) return documentElement;
      return descendants(documentElement).find((node) => node.id === wanted) || null;
    },
    addEventListener(type, handler) {
      const key = String(type);
      const list = listeners.get(key) || [];
      list.push(handler);
      listeners.set(key, list);
    },
    removeEventListener(type, handler) {
      const key = String(type);
      const list = listeners.get(key);
      if (!list) return;
      listeners.set(
        key,
        list.filter((h) => h !== handler)
      );
    },
    dispatchEvent(event) {
      events.push(event);
      const list = listeners.get(event?.type) || [];
      for (const handler of [...list]) handler(event);
      return true;
    },
  };

  return doc;
}

/**
 * matchMedia fake driven by a query → boolean map. Each query returns a
 * stable object whose `matches` reflects the current map, so tests can flip a
 * query and fire the recorded `change` listeners via `dispatch()`.
 *
 * @param {object} responses
 * @returns {(query: string) => object}
 */
export function makeFakeMatchMedia(responses = {}) {
  const state = { ...responses };
  const queries = new Map();

  const matchMedia = (query) => {
    const key = String(query);
    let mq = queries.get(key);
    if (!mq) {
      const handlers = new Set();
      mq = {
        get matches() {
          return Boolean(state[key]);
        },
        addEventListener(type, handler) {
          if (type === 'change') handlers.add(handler);
        },
        removeEventListener(type, handler) {
          if (type === 'change') handlers.delete(handler);
        },
        addListener: (handler) => handlers.add(handler),
        removeListener: (handler) => handlers.delete(handler),
        dispatch(matches) {
          if (matches !== undefined) state[key] = Boolean(matches);
          for (const handler of [...handlers]) {
            handler({ type: 'change', matches: mq.matches, media: key });
          }
        },
      };
      queries.set(key, mq);
    }
    return mq;
  };

  matchMedia.set = (query, matches) => {
    state[String(query)] = Boolean(matches);
  };

  return matchMedia;
}

/**
 * Put fakes onto `globalThis` (modules such as `ptr.js` and `iosHint.js` read
 * global `document`/`window`). Returns a `restore()` that puts the previous
 * values back — call it in a `finally` block.
 *
 * @param {object} fakes { document, window, navigator, localStorage, ... }
 * @returns {() => void}
 */
export function installGlobals(fakes = {}) {
  const previous = {};
  for (const [key, value] of Object.entries(fakes)) {
    previous[key] = globalThis[key];
    globalThis[key] = value;
  }

  return function restore() {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  };
}
