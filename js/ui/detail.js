// Resort detail screen: station cards with snow readings and a 7-day forecast
// table per elevation, shown as tabs on narrow screens. DOM APIs only.

import { t } from '../i18n/i18n.js';
import { SOURCE_LABELS } from '../core/snow.js';
import { stationErrorText } from './errorText.js';
import { runBusy } from './busyButton.js';

const STATION_ROLE_KEYS = ['stations.valley', 'stations.mid', 'stations.summit'];

// Non-linguistic glyphs (not user-visible text; aria-labels carry the meaning).
const ICONS = Object.freeze({
  back: '←',
  refresh: '↻',
  rescan: '⟳',
  edit: '✎',
  remove: '✕',
});

/**
 * Render the detail screen for one favorite.
 * @param {Element} container
 * @param {object} fav Favorite
 * @param {object|null} result refresh result for this favorite
 * @param {object} handlers { onBack, onRefresh, onRescan, onEditStations, onRename, onRemove }
 */
export function renderDetail(container, fav, result, handlers = {}) {
  container.textContent = '';

  const header = document.createElement('div');
  header.className = 'detail-header';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'icon-button';
  back.textContent = ICONS.back;
  back.setAttribute('aria-label', t('nav.back'));
  back.addEventListener('click', () => {
    if (typeof handlers.onBack === 'function') handlers.onBack();
  });
  header.appendChild(back);
  const title = document.createElement('h1');
  title.className = 'detail-title';
  title.textContent = fav.name;
  header.appendChild(title);
  const actions = document.createElement('div');
  actions.className = 'detail-actions';
  actions.appendChild(makeButton(handlers.onRefresh, 'a11y.refresh', ICONS.refresh));
  actions.appendChild(makeButton(handlers.onRescan, 'favorites.rescan', ICONS.rescan));
  actions.appendChild(makeButton(handlers.onEditStations, 'detail.editStations', ICONS.edit));
  actions.appendChild(makeButton(handlers.onRemove, 'favorites.remove', ICONS.remove));
  header.appendChild(actions);
  container.appendChild(header);

  // Station cards
  const stations = Array.isArray(fav.stations) ? fav.stations : [];
  const stationCards = document.createElement('div');
  stationCards.className = 'station-cards';
  stations.forEach((station, i) => {
    stationCards.appendChild(renderStationCard(station, result, i));
  });
  container.appendChild(stationCards);

  // Forecast tabs + tables
  const forecastSection = document.createElement('section');
  forecastSection.className = 'forecast-section';
  const forecastTitle = document.createElement('h2');
  forecastTitle.textContent = t('detail.forecast');
  forecastSection.appendChild(forecastTitle);

  const entries = result && Array.isArray(result.forecastDays) ? result.forecastDays : [];
  const tabs = document.createElement('div');
  tabs.className = 'tabs';
  tabs.setAttribute('role', 'tablist');
  const tables = document.createElement('div');
  tables.className = 'tab-panels';

  entries.forEach((entry, i) => {
    const station = stations.find((s) => s.id === entry.stationId);
    const label = stationRoleLabel(station, i);
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'tab' + (i === 0 ? ' active' : '');
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    tab.textContent = label;
    tab.addEventListener('click', () => {
      tabs.querySelectorAll('.tab').forEach((el, j) => {
        el.classList.toggle('active', j === i);
        el.setAttribute('aria-selected', j === i ? 'true' : 'false');
      });
      tables.querySelectorAll('.tab-panel').forEach((el, j) => {
        el.hidden = j !== i;
      });
    });
    tabs.appendChild(tab);

    const panel = document.createElement('div');
    panel.className = 'tab-panel';
    panel.hidden = i !== 0;
    panel.appendChild(renderForecastTable(entry.days, station, {
      result,
      stationId: entry.stationId,
    }));
    if (typeof entry.cachedAt === 'number') {
      // Cached response served offline or after a provider failure
      // (REQ-NET-03): label it with the time it was fetched.
      const stale = document.createElement('span');
      stale.className = 'stale-badge';
      stale.textContent = t('snow.stale');
      panel.appendChild(stale);
      const asOf = document.createElement('span');
      asOf.className = 'forecast-asof';
      asOf.textContent = t('snow.asOf', { time: formatTime(entry.cachedAt) });
      panel.appendChild(asOf);
    }
    tables.appendChild(panel);
  });

  if (entries.length === 0) {
    const none = document.createElement('p');
    none.className = 'empty-state';
    none.textContent = t('empty.noForecast');
    forecastSection.appendChild(none);
  } else {
    forecastSection.appendChild(tabs);
    forecastSection.appendChild(tables);
  }
  container.appendChild(forecastSection);
}

function makeButton(handler, labelKey, icon) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-button';
  button.textContent = icon;
  button.setAttribute('aria-label', t(labelKey));
  button.title = t(labelKey);
  if (typeof handler === 'function') {
    // Refresh, rescan and station editing can take a while: the button is
    // disabled and shows a spinner until the action finishes.
    button.addEventListener('click', () => {
      runBusy(button, () => handler());
    });
  }
  return button;
}

function stationRoleLabel(station, index) {
  const key = STATION_ROLE_KEYS[index];
  if (station && station.name && !station.nameGenerated) return station.name;
  return key ? t(key) : t('stations.missing');
}

/**
 * Render one station card: name, elevation, coordinates, snow reading.
 */
export function renderStationCard(station, result, index) {
  const card = document.createElement('article');
  card.className = 'station-card';

  const name = document.createElement('h3');
  name.className = 'station-name' + (station.nameGenerated ? ' generated-label' : '');
  name.textContent = station.name || t(STATION_ROLE_KEYS[index] || 'stations.missing');
  card.appendChild(name);
  if (station.nameGenerated) {
    const hint = document.createElement('span');
    hint.className = 'generated-hint';
    hint.textContent = t('stations.generatedLabelHint');
    card.appendChild(hint);
  }

  const elevation = document.createElement('p');
  elevation.className = 'station-elevation';
  elevation.textContent = typeof station.elevation === 'number'
    ? t('stations.elevation', { m: Math.round(station.elevation) })
    : t('forecast.noData');
  card.appendChild(elevation);

  const coords = document.createElement('p');
  coords.className = 'station-coords';
  coords.textContent = t('stations.coordinates', {
    lat: station.coordinate ? station.coordinate.lat.toFixed(5) : '–',
    lon: station.coordinate ? station.coordinate.lon.toFixed(5) : '–',
  });
  card.appendChild(coords);

  const entry = result && Array.isArray(result.snowReadings)
    ? result.snowReadings.find((s) => s.stationId === station.id)
    : null;
  const reading = entry ? entry.reading : null;
  const snow = document.createElement('div');
  snow.className = 'station-snow';
  if (reading && typeof reading.depthCm === 'number') {
    const depth = document.createElement('span');
    depth.className = 'station-snow-depth';
    depth.textContent = t('snow.depthValue', {
      cm: new Intl.NumberFormat(locale()).format(Math.round(reading.depthCm)),
    });
    snow.appendChild(depth);
    const kind = document.createElement('span');
    kind.className = 'snow-kind-badge';
    kind.textContent = t(`snow.kind.${reading.kind}`);
    snow.appendChild(kind);
    if (reading.source) {
      const source = document.createElement('span');
      source.className = 'snow-source';
      source.textContent = SOURCE_LABELS[reading.kind]
        ? t(SOURCE_LABELS[reading.kind])
        : reading.source;
      snow.appendChild(source);
    }
    if (entry && entry.stale) {
      const stale = document.createElement('span');
      stale.className = 'stale-badge';
      stale.textContent = t('snow.stale');
      snow.appendChild(stale);
    }
    const asOf = document.createElement('span');
    asOf.className = 'snow-asof';
    asOf.textContent = t('snow.asOf', { time: formatTime(reading.timestamp) });
    snow.appendChild(asOf);
  } else {
    const none = document.createElement('span');
    none.textContent = t('snow.nodata');
    snow.appendChild(none);
    const hint = document.createElement('span');
    hint.className = 'snow-nodata-hint';
    const error = stationErrorText(result, station.id, 'snow');
    hint.textContent = error ? error.text : t('snow.nodataHint');
    snow.appendChild(hint);
    if (error && error.detail) {
      const detail = document.createElement('span');
      detail.className = 'error-detail';
      detail.textContent = error.detail;
      snow.appendChild(detail);
    }
  }
  card.appendChild(snow);
  return card;
}

/**
 * Render the 7-day forecast table for one elevation.
 * @param {object[]|null} forecastDays ForecastDay[]
 * @param {object|null} station
 * @param {object} [options] { result, stationId } — used to explain an empty
 *   table with the data source and reason that failed (REQ-NET-03)
 */
export function renderForecastTable(forecastDays, station, options = {}) {
  const { result = null, stationId = null } = options;
  const table = document.createElement('table');
  table.className = 'forecast-table';
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const key of ['forecast.day', 'forecast.minTemp', 'forecast.maxTemp',
    'forecast.freshSnow', 'forecast.freezingLevel', 'forecast.morning', 'forecast.afternoon']) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = t(key);
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  const days = Array.isArray(forecastDays) ? forecastDays : [];
  if (days.length === 0) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 7;
    const error = stationId ? stationErrorText(result, stationId, 'forecast') : null;
    cell.textContent = error ? error.text : t('empty.noForecast');
    row.appendChild(cell);
    tbody.appendChild(row);
    table.appendChild(tbody);
    return table;
  }

  for (const day of days) {
    const row = document.createElement('tr');
    row.appendChild(cell(formatDay(day.date)));
    row.appendChild(cell(typeof day.tMin === 'number' ? `${Math.round(day.tMin)} °C` : t('forecast.noData')));
    row.appendChild(cell(typeof day.tMax === 'number' ? `${Math.round(day.tMax)} °C` : t('forecast.noData')));
    row.appendChild(cell(typeof day.snowfallCm === 'number'
      ? t('forecast.snowfallValue', { cm: day.snowfallCm })
      : t('forecast.noData')));
    row.appendChild(cell(typeof day.freezingLevelM === 'number'
      ? t('forecast.snowLineValue', { m: Math.round(day.freezingLevelM) })
      : t('forecast.noData')));
    row.appendChild(cellWithIcon(day.morning));
    row.appendChild(cellWithIcon(day.afternoon));
    tbody.appendChild(row);
  }
  table.appendChild(tbody);
  return table;
}

function cell(text) {
  const td = document.createElement('td');
  td.textContent = text;
  return td;
}

function cellWithIcon(window) {
  const td = document.createElement('td');
  td.className = 'forecast-window';
  if (!window || window.code === null || window.code === undefined) {
    td.textContent = t('forecast.noData');
    return td;
  }
  const icon = document.createElement('span');
  icon.className = 'weather-icon';
  icon.setAttribute('role', 'img');
  icon.setAttribute('aria-label', t('a11y.weatherIcon', { condition: t(window.labelKey) }));
  icon.textContent = weatherEmoji(window.code);
  td.appendChild(icon);
  const label = document.createElement('span');
  label.className = 'weather-label';
  label.textContent = t(window.labelKey);
  td.appendChild(label);
  return td;
}

function weatherEmoji(code) {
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

function formatDay(date) {
  if (!date) return t('forecast.noData');
  try {
    return new Intl.DateTimeFormat(locale(), { weekday: 'short', day: '2-digit', month: '2-digit' })
      .format(new Date(`${date}T12:00:00`));
  } catch {
    return date;
  }
}

function formatTime(value) {
  if (!value) return '–';
  try {
    return new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' })
      .format(new Date(value));
  } catch {
    return '–';
  }
}

function locale() {
  try {
    // eslint-disable-next-line no-undef
    return typeof window !== 'undefined' && window.__skiLocale
      ? window.__skiLocale
      : (typeof navigator !== 'undefined' ? navigator.language : 'de');
  } catch {
    return 'de';
  }
}