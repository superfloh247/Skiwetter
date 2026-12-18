// Favorites list screen: renders favorite cards with snow depth per station,
// 24 h/72 h fresh snow and today's forecast summary. DOM APIs only — OSM data
// is never inserted as raw markup.

import { t } from '../i18n/i18n.js';
import { freshSnowWindowCm } from '../core/forecast.js';
import { SOURCE_LABELS } from '../core/snow.js';
import { stationErrorText } from './errorText.js';
import { runBusy } from './busyButton.js';

const STATION_ROLE_KEYS = ['stations.valley', 'stations.mid', 'stations.summit'];

/**
 * Render the favorites screen into `container`.
 * @param {Element} container
 * @param {object[]} favs Favorite[]
 * @param {object} results map favoriteId → refresh result
 * @param {object} handlers { onOpen, onAdd, onRemove, onRename, onMoveUp, onMoveDown, onRefresh }
 */
export function renderFavorites(container, favs, results, handlers = {}) {
  container.textContent = '';

  const list = document.createElement('div');
  list.className = 'favorites-list';
  if (Array.isArray(favs)) {
    favs.forEach((fav, index) => {
      list.appendChild(renderFavoriteCard(fav, results ? results[fav.id] : null, {
        handlers,
        index,
        total: favs.length,
      }));
    });
  }
  container.appendChild(list);

  // "Add favorite" is available on both the empty and the filled screen.
  if (typeof handlers.onAdd === 'function') {
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'button primary favorites-add';
    add.textContent = t('favorites.add');
    add.addEventListener('click', () => {
      handlers.onAdd();
    });
    container.appendChild(add);
  }

  if (!Array.isArray(favs) || favs.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = t('favorites.empty');
    container.appendChild(empty);
  }
  container.appendChild(list);
}

/**
 * Render a single favorite card.
 * @param {object} fav
 * @param {object|null} result refresh result for this favorite
 * @param {object} options { handlers, index, total }
 */
export function renderFavoriteCard(fav, result, options = {}) {
  const { handlers = {}, index = 0, total = 1 } = options;
  const card = document.createElement('article');
  card.className = 'favorite-card';
  card.dataset.favoriteId = fav.id;

  // Header: name + actions
  const header = document.createElement('div');
  header.className = 'favorite-card-header';
  const title = document.createElement('h2');
  title.className = 'favorite-name';
  title.textContent = fav.name;
  header.appendChild(title);

  const actions = document.createElement('div');
  actions.className = 'favorite-card-actions';
  actions.appendChild(makeIconButton(handlers.onMoveUp, 'favorites.moveUp', index > 0, fav));
  actions.appendChild(makeIconButton(handlers.onMoveDown, 'favorites.moveDown', index < total - 1, fav));
  actions.appendChild(makeIconButton(handlers.onRename, 'favorites.rename', true, fav));
  actions.appendChild(makeIconButton(handlers.onRemove, 'favorites.remove', true, fav));
  header.appendChild(actions);
  card.appendChild(header);

  // Station snow depths
  const stations = Array.isArray(fav.stations) ? fav.stations : [];
  const snowGrid = document.createElement('div');
  snowGrid.className = 'favorite-snow-grid';
  stations.forEach((station, i) => {
    snowGrid.appendChild(renderStationSnow(station, result, i));
  });
  card.appendChild(snowGrid);

  // Fresh snow 24 h / 72 h + today's summary
  const meta = document.createElement('div');
  meta.className = 'favorite-meta';
  const forecastEntry = result && Array.isArray(result.forecastDays)
    ? result.forecastDays.find((f) => f.days && f.days.length > 0)
    : null;
  const days = forecastEntry ? forecastEntry.days : [];
  const hourly = result && Array.isArray(result.hourly) ? result.hourly : [];
  const nowIso = result && result.fetchedAt
    ? new Date(result.fetchedAt).toISOString()
    : null;
  meta.appendChild(renderFreshSnow(days, hourly, nowIso, 24));
  meta.appendChild(renderFreshSnow(days, hourly, nowIso, 72));
  meta.appendChild(renderTodaySummary(days, {
    result,
    stationId: stations.length > 0 ? stations[0].id : null,
  }));
  card.appendChild(meta);

  // Last update line
  const updated = document.createElement('p');
  updated.className = 'favorite-updated';
  if (result && result.fetchedAt) {
    updated.textContent = t('favorites.lastUpdate', {
      time: formatTime(result.fetchedAt),
    });
  } else {
    updated.textContent = t('favorites.neverUpdated');
  }
  card.appendChild(updated);

  // Open detail on card click (keyboard accessible via button role)
  card.addEventListener('click', (event) => {
    if (event.target.closest('button')) return;
    if (typeof handlers.onOpen === 'function') handlers.onOpen(fav);
  });
  card.setAttribute('role', 'button');
  card.setAttribute('tabindex', '0');
  card.setAttribute('aria-label', fav.name);
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (typeof handlers.onOpen === 'function') handlers.onOpen(fav);
    }
  });

  return card;
}

function makeIconButton(handler, labelKey, enabled, fav) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-button';
  button.textContent = iconFor(labelKey);
  button.setAttribute('aria-label', t(labelKey));
  button.title = t(labelKey);
  button.disabled = !enabled;
  if (typeof handler === 'function') {
    // Rename and remove open dialogs and can involve storage writes: the
    // button is disabled and shows a spinner until the action finishes, so it
    // cannot be pressed twice.
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      runBusy(button, () => handler(fav));
    });
  }
  return button;
}

function iconFor(labelKey) {
  switch (labelKey) {
    case 'favorites.moveUp': return '↑';
    case 'favorites.moveDown': return '↓';
    case 'favorites.rename': return '✎';
    case 'favorites.remove': return '✕';
    default: return '•';
  }
}

function renderStationSnow(station, result, index) {
  const cell = document.createElement('div');
  cell.className = 'favorite-snow-cell';
  const role = document.createElement('span');
  role.className = 'favorite-snow-role';
  role.textContent = STATION_ROLE_KEYS[index] ? t(STATION_ROLE_KEYS[index]) : station.name;
  cell.appendChild(role);

  const entry = result && Array.isArray(result.snowReadings)
    ? result.snowReadings.find((s) => s.stationId === station.id)
    : null;
  const reading = entry ? entry.reading : null;

  const value = document.createElement('span');
  value.className = 'favorite-snow-value';
  if (reading && typeof reading.depthCm === 'number') {
    value.textContent = t('snow.depthValue', {
      cm: new Intl.NumberFormat(currentLocale()).format(Math.round(reading.depthCm)),
    });
    value.setAttribute('aria-label', t('a11y.snowDepth', {
      cm: Math.round(reading.depthCm),
      kind: t(`snow.kind.${reading.kind}`),
      time: formatTime(reading.timestamp),
    }));
    const kind = document.createElement('span');
    kind.className = 'snow-kind-badge';
    kind.textContent = t(`snow.kind.${reading.kind}`);
    value.appendChild(document.createTextNode(' '));
    value.appendChild(kind);
    if (entry && entry.stale) {
      const stale = document.createElement('span');
      stale.className = 'stale-badge';
      stale.textContent = t('snow.stale');
      value.appendChild(document.createTextNode(' '));
      value.appendChild(stale);
    }
    const asOf = document.createElement('span');
    asOf.className = 'snow-asof';
    asOf.textContent = t('snow.asOf', { time: formatTime(reading.timestamp) });
    cell.appendChild(value);
    cell.appendChild(asOf);
  } else {
    value.textContent = t('snow.nodata');
    const hint = document.createElement('span');
    hint.className = 'snow-nodata-hint';
    const error = stationErrorText(result, station.id, 'snow');
    hint.textContent = error ? error.text : t('snow.nodataHint');
    cell.appendChild(value);
    cell.appendChild(hint);
    if (error && error.detail) {
      const detail = document.createElement('span');
      detail.className = 'error-detail';
      detail.textContent = error.detail;
      cell.appendChild(detail);
    }
  }
  return cell;
}

function renderFreshSnow(days, hourly, nowIso, hours) {
  const box = document.createElement('div');
  box.className = 'favorite-fresh-snow';
  const label = document.createElement('span');
  label.className = 'favorite-fresh-label';
  label.textContent = hours === 24 ? t('favorites.snow24h') : t('favorites.snow72h');
  box.appendChild(label);
  const value = document.createElement('span');
  value.className = 'favorite-fresh-value';
  const cm = freshSnowFromResult(days, hourly, nowIso, hours);
  value.textContent = cm === null ? t('snow.nodata') : t('snow.depthValue', { cm });
  box.appendChild(value);
  return box;
}

// Fresh snow over the next `hours` hours. Prefers the exact hourly window
// (freshSnowWindowCm) when hourly data is available; otherwise falls back to
// whole-day totals (day 1 for 24 h, days 1+2 for 72 h) as a documented
// approximation.
function freshSnowFromResult(days, hourly, nowIso, hours) {
  if (Array.isArray(hourly) && hourly.length > 0 && nowIso) {
    return freshSnowWindowCm(hourly, nowIso, hours);
  }
  if (!Array.isArray(days) || days.length === 0) return null;
  const day1 = days[0];
  if (!day1 || typeof day1.snowfallCm !== 'number') return null;
  if (hours <= 24) return Math.round(day1.snowfallCm);
  let sum = day1.snowfallCm;
  if (days.length > 1 && typeof days[1].snowfallCm === 'number') {
    sum += days[1].snowfallCm;
  }
  return Math.round(sum);
}

function renderTodaySummary(days, options = {}) {
  const { result = null, stationId = null } = options;
  const box = document.createElement('div');
  box.className = 'favorite-summary';
  const today = days && days.length > 0 ? days[0] : null;
  if (!today) {
    const none = document.createElement('span');
    none.className = 'favorite-summary-none';
    const error = stationId ? stationErrorText(result, stationId, 'forecast') : null;
    none.textContent = error ? error.text : t('empty.noForecast');
    box.appendChild(none);
    if (error && error.detail) {
      const detail = document.createElement('span');
      detail.className = 'error-detail';
      detail.textContent = error.detail;
      box.appendChild(detail);
    }
    return box;
  }
  // A window without any weather code has no label: fall back to the
  // neutral cloudy label instead of translating a null key.
  const morningLabel = today.morning && today.morning.labelKey
    ? today.morning.labelKey
    : 'weather.cloudy';
  const icon = document.createElement('span');
  icon.className = 'weather-icon';
  icon.setAttribute('role', 'img');
  icon.setAttribute('aria-label', t('a11y.weatherIcon', { condition: t(morningLabel) }));
  icon.textContent = weatherEmoji(today.morning ? today.morning.code : null);
  box.appendChild(icon);
  const text = document.createElement('span');
  text.className = 'favorite-summary-text';
  const temp = typeof today.tMin === 'number' && typeof today.tMax === 'number'
    ? `${Math.round(today.tMin)}…${Math.round(today.tMax)}`
    : '–';
  text.textContent = t('favorites.forecastSummary', {
    temp,
    weather: t(morningLabel),
  });
  box.appendChild(text);
  return box;
}

function weatherEmoji(code) {
  if (code === null || code === undefined) return '❔';
  if (code === 0) return '☀️';
  if (code === 1) return '🌤️';
  if (code === 2) return '⛅';
  if (code === 3) return '☁️';
  if (code === 45 || code === 48) return '🌫️';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return '🌧️';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '🌨️';
  if (code >= 95) return '⛈️';
  return '❔';
}

function currentLocale() {
  // Imported lazily to keep this module testable without a full i18n init.
  try {
    // eslint-disable-next-line no-undef
    return typeof window !== 'undefined' && window.__skiLocale
      ? window.__skiLocale
      : (typeof navigator !== 'undefined' ? navigator.language : 'de');
  } catch {
    return 'de';
  }
}

function formatTime(value) {
  if (!value) return '–';
  try {
    return new Intl.DateTimeFormat(currentLocale(), {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  } catch {
    return '–';
  }
}