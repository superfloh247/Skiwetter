// App bootstrap: state, shell and initialization order.
// initTheme -> initI18n -> loadFavorites -> shell -> initial render,
// then re-render on `languageChanged`.

import { initTheme, getTheme, cycleTheme } from './theme.js';
import { initI18n, getLanguage, setLanguage, SUPPORTED_LANGUAGES, t } from '../i18n/i18n.js';
import de from '../i18n/de.js';
import en from '../i18n/en.js';
import {
  loadFavorites,
  saveFavorite,
  reorderFavorites,
  removeFavorite,
  renameFavorite,
  updateStationCoords,
} from '../core/store.js';
import { refreshAll, refreshFavorite } from '../core/refresh.js';
import { renderFavorites } from './favorites.js';
import { renderDetail } from './detail.js';
import { setupPullToRefresh } from './ptr.js';
import { openPicker } from './picker.js';
import { confirmDialog, promptName, editStationCoords, chooseCandidate } from './dialog.js';
import { identifyResort } from '../core/geo.js';
import { fetchSkiAreaData } from '../api/overpass.js';
import { detectStations } from '../core/stations.js';
import { CONFIG } from '../config.js';

export const state = {
  screen: 'favorites',
  favorites: [],
  results: {},
  selectedFavoriteId: null,
  pickerOpen: false,
};

let mainEl = null;
let footerEl = null;
let ptrCleanup = null;
let pickerCleanup = null;

function buildShell(root) {
  const header = document.createElement('header');
  header.className = 'app-header';

  const main = document.createElement('main');
  main.className = 'app-main';

  const footer = document.createElement('footer');
  footer.className = 'footer';

  root.appendChild(header);
  root.appendChild(main);
  root.appendChild(footer);
  return { header, main, footer };
}

function renderHeader(container) {
  container.textContent = '';

  const title = document.createElement('h1');
  title.textContent = t('app.title');
  container.appendChild(title);

  const langGroup = document.createElement('div');
  langGroup.className = 'lang-chips';
  for (const lang of SUPPORTED_LANGUAGES) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = lang.toUpperCase();
    chip.setAttribute('aria-pressed', String(getLanguage() === lang));
    chip.addEventListener('click', () => {
      setLanguage(lang);
    });
    langGroup.appendChild(chip);
  }
  container.appendChild(langGroup);

  const themeButton = document.createElement('button');
  themeButton.type = 'button';
  themeButton.className = 'theme-toggle';
  themeButton.textContent = t(`theme.${getTheme()}`);
  themeButton.addEventListener('click', () => {
    cycleTheme();
    renderHeader(container);
  });
  container.appendChild(themeButton);

  const refreshButton = document.createElement('button');
  refreshButton.type = 'button';
  refreshButton.className = 'refresh-button';
  refreshButton.setAttribute('aria-label', t('a11y.refresh'));
  refreshButton.addEventListener('click', () => {
    refreshAllIntoState(state.favorites).finally(() => {
      render();
    });
  });
  container.appendChild(refreshButton);
}

function renderFooter() {
  if (!footerEl) return;
  footerEl.textContent = '';

  const attributionLink = document.createElement('a');
  attributionLink.href = '#about';
  attributionLink.textContent = t('footer.attribution');
  attributionLink.addEventListener('click', (event) => {
    event.preventDefault();
    renderAbout();
  });
  footerEl.appendChild(attributionLink);

  const kofiLink = document.createElement('a');
  kofiLink.className = 'kofi-link';
  kofiLink.href = CONFIG.kofiUrl;
  kofiLink.target = '_blank';
  kofiLink.rel = 'noopener';
  kofiLink.textContent = t('footer.kofi');
  footerEl.appendChild(kofiLink);

  const sources = document.createElement('p');
  sources.className = 'footer-sources';
  sources.textContent = t('footer.dataSources');
  footerEl.appendChild(sources);
}

// About section: full attributions per data source (REQ-ATTR-01), rendered
// as a dialog so the footer stays visible on every screen.
function renderAbout() {
  const dialog = document.createElement('dialog');
  dialog.className = 'about-dialog';

  const title = document.createElement('h2');
  title.className = 'about-title';
  title.textContent = t('about.title');
  dialog.appendChild(title);

  const description = document.createElement('p');
  description.textContent = t('about.description');
  dialog.appendChild(description);

  const dataNote = document.createElement('p');
  dataNote.textContent = t('about.dataNote');
  dialog.appendChild(dataNote);

  const list = document.createElement('ul');
  list.className = 'about-section';
  for (const key of [
    'about.osm',
    'about.nominatim',
    'about.overpass',
    'about.openMeteo',
    'about.geosphere',
    'about.tiles',
    'about.leaflet',
  ]) {
    const item = document.createElement('li');
    item.textContent = t(key);
    if (key === 'about.leaflet') {
      // Path is relative to this module (js/ui/), so it resolves to the
      // vendored license at the repository root.
      const licenceLink = document.createElement('a');
      licenceLink.href = new URL('../../vendor/leaflet/LICENSE', import.meta.url).href;
      licenceLink.textContent = t('about.leafletLicense');
      item.appendChild(licenceLink);
    }
    list.appendChild(item);
  }
  dialog.appendChild(list);

  const modelledNote = document.createElement('p');
  modelledNote.textContent = t('about.modelledNote');
  dialog.appendChild(modelledNote);

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'button ghost';
  closeButton.textContent = t('dialog.close');
  closeButton.addEventListener('click', () => {
    dialog.close();
  });
  dialog.appendChild(closeButton);

  document.body.appendChild(dialog);
  dialog.showModal();
}

function render() {
  try {
    showScreen(state.screen);
  } catch (err) {
    console.error('Skiwetter: screen render failed.', err);
    renderFatalError('errors.generic');
  }
}

// Fatal error screen: never a blank page; user-facing text only via t().
function renderFatalError(messageKey) {
  if (ptrCleanup) {
    ptrCleanup();
    ptrCleanup = null;
  }
  if (pickerCleanup) {
    pickerCleanup();
    pickerCleanup = null;
  }
  const root = document.getElementById('app');
  if (!root) return;
  root.textContent = '';

  const heading = document.createElement('h1');
  heading.textContent = t('app.title');
  root.appendChild(heading);

  const message = document.createElement('p');
  message.className = 'fatal-error-message';
  message.textContent = t(messageKey);
  root.appendChild(message);

  const reloadButton = document.createElement('button');
  reloadButton.type = 'button';
  reloadButton.className = 'button primary';
  reloadButton.textContent = t('a11y.refresh');
  reloadButton.addEventListener('click', () => {
    window.location.reload();
  });
  root.appendChild(reloadButton);
  renderFooter();
}

// Per-screen render functions; filled by later subtasks.
function renderFavoritesScreen() {
  if (ptrCleanup) {
    ptrCleanup();
    ptrCleanup = null;
  }
  renderFavorites(mainEl, state.favorites, state.results, {
    onOpen: (fav) => {
      state.selectedFavoriteId = fav.id;
      showScreen('detail', { favoriteId: fav.id });
    },
    onAdd: () => {
      // The add flow starts at the coordinate picker (SPEC §5.1/§5.3).
      showScreen('picker');
    },
    onRemove: async (fav) => {
      const ok = await confirmDialog({
        titleKey: 'dialog.removeFavorite',
        messageKey: 'dialog.removeFavoriteText',
        messageParams: { name: fav.name },
        confirmKey: 'dialog.delete',
        danger: true,
      });
      if (!ok) return;
      state.favorites = removeFavorite(fav.id);
      delete state.results[fav.id];
      render();
    },
    onRename: async (fav) => {
      const name = await promptName({
        titleKey: 'dialog.editName',
        initial: fav.name,
      });
      if (!name) return;
      state.favorites = renameFavorite(fav.id, name);
      render();
    },
    onMoveUp: (fav) => {
      const index = state.favorites.findIndex((f) => f.id === fav.id);
      if (index <= 0) return;
      const ids = state.favorites.map((f) => f.id);
      [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]];
      state.favorites = reorderFavorites(ids);
      render();
    },
    onMoveDown: (fav) => {
      const index = state.favorites.findIndex((f) => f.id === fav.id);
      if (index < 0 || index >= state.favorites.length - 1) return;
      const ids = state.favorites.map((f) => f.id);
      [ids[index + 1], ids[index]] = [ids[index], ids[index + 1]];
      state.favorites = reorderFavorites(ids);
      render();
    },
    onRefresh: async (fav) => {
      const result = await refreshFavorite(fav);
      state.results[fav.id] = result;
      render();
    },
  });

  ptrCleanup = setupPullToRefresh(mainEl, {
    onRefresh: () => refreshAllIntoState(state.favorites),
    canTrigger: () => state.screen === 'favorites',
  });
}

async function refreshAllIntoState(favs) {
  const results = await refreshAll(favs);
  for (const result of results) {
    if (result && result.favoriteId) {
      state.results[result.favoriteId] = result;
    }
  }
  render();
}

function renderDetailScreen() {
  const fav = state.favorites.find((f) => f.id === state.selectedFavoriteId);
  if (!fav) {
    showScreen('favorites');
    return;
  }
  renderDetail(mainEl, fav, state.results[fav.id] || null, {
    onBack: () => {
      history.back();
    },
    onRefresh: async () => {
      const result = await refreshFavorite(fav);
      state.results[fav.id] = result;
      render();
    },
    onRescan: async () => {
      await rescanStations(fav);
    },
    onEditStations: async () => {
      await editStations(fav);
    },
    onRename: async () => {
      const name = await promptName({
        titleKey: 'dialog.editName',
        initial: fav.name,
      });
      if (!name) return;
      state.favorites = renameFavorite(fav.id, name);
      render();
    },
    onRemove: async () => {
      const ok = await confirmDialog({
        titleKey: 'dialog.removeFavorite',
        messageKey: 'dialog.removeFavoriteText',
        messageParams: { name: fav.name },
        confirmKey: 'dialog.delete',
        danger: true,
      });
      if (!ok) return;
      state.favorites = removeFavorite(fav.id);
      delete state.results[fav.id];
      state.selectedFavoriteId = null;
      showScreen('favorites');
    },
  });
}

// Overpass is only queried here (add/rescan), never during refresh (REQ-SEL-04).
async function rescanStations(fav) {
  const elements = await fetchSkiAreaData({
    lat: fav.coordinate.lat,
    lon: fav.coordinate.lon,
    radiusM: CONFIG.thresholds.resortRadiusM,
  });
  const { stations } = await detectStations({
    elements,
    lat: fav.coordinate.lat,
    lon: fav.coordinate.lon,
  });
  if (stations.length === 0) {
    return;
  }
  const updated = { ...fav, stations };
  state.favorites = state.favorites.map((f) => (f.id === fav.id ? updated : f));
  saveFavorite(updated);
  delete state.results[fav.id];
  render();
}

async function editStations(fav) {
  const stations = Array.isArray(fav.stations) ? [...fav.stations] : [];
  let changed = false;
  for (const station of stations) {
    const coords = await editStationCoords({ station });
    if (!coords) return; // cancelled: keep everything as is
    updateStationCoords(fav.id, station.id, coords.lat, coords.lon);
    changed = true;
  }
  if (changed) {
    state.favorites = loadFavorites();
    delete state.results[fav.id];
    render();
  }
}

function renderPickerScreen() {
  pickerCleanup = openPicker(mainEl, {
    onConfirm: (coords) => {
      startAddFlow(coords);
    },
    onCancel: () => {
      showScreen('favorites');
    },
  });
}

// Add-favorite pipeline: identify -> disambiguate -> name -> detect stations
// -> save -> refresh -> detail. Overpass is queried here, never during refresh.
async function startAddFlow(coords) {
  const { lat, lon } = coords;
  let candidate;
  try {
    const { candidates, selected } = await identifyResort({ lat, lon });
    if (candidates.length === 0) {
      await confirmDialog({
        titleKey: 'errors.unavailable',
        messageKey: 'errors.generic',
        confirmKey: 'dialog.ok',
      });
      showScreen('favorites');
      return;
    }
    candidate = selected || (await chooseCandidate({
      titleKey: 'picker.candidates',
      candidates,
    }));
  } catch {
    await confirmDialog({
      titleKey: 'errors.unavailable',
      messageKey: 'errors.generic',
      confirmKey: 'dialog.ok',
    });
    showScreen('favorites');
    return;
  }
  if (!candidate) {
    showScreen('favorites');
    return;
  }

  const name = await promptName({
    titleKey: 'picker.nameLabel',
    initial: candidate.name || '',
  });
  if (!name) {
    showScreen('favorites');
    return;
  }

  const elements = candidate.component.nodes.concat(candidate.component.ways);
  const { stations } = await detectStations({ elements, lat, lon });
  const favorite = {
    id: crypto.randomUUID(),
    name,
    coordinate: { lat, lon },
    stations,
    createdAt: new Date().toISOString(),
  };
  state.favorites = saveFavorite(favorite);

  const result = await refreshFavorite(favorite);
  state.results[favorite.id] = result;
  showScreen('detail', { favoriteId: favorite.id });
}

export function showScreen(name, params) {
  state.screen = name;
  state.pickerOpen = name === 'picker';
  if (ptrCleanup) {
    ptrCleanup();
    ptrCleanup = null;
  }
  if (pickerCleanup) {
    pickerCleanup();
    pickerCleanup = null;
  }
  if (mainEl) {
    mainEl.textContent = '';
  }

  if (name === 'detail') {
    state.selectedFavoriteId = params && params.favoriteId != null
      ? params.favoriteId
      : state.selectedFavoriteId;
    pushHistory(name);
    renderDetailScreen();
  } else if (name === 'picker') {
    // The picker is transient: it does not add a history entry, so "Back"
    // from the detail screen returns to the favorites list instead of
    // re-opening the coordinate picker.
    state.pickerOpen = true;
    renderPickerScreen();
  } else {
    // 'favorites' resets the history stack.
    history.replaceState({ screen: 'favorites' }, '');
    renderFavoritesScreen();
  }
}

function pushHistory(name) {
  history.pushState({ screen: name }, '');
}

export async function initApp() {
  try {
    initTheme();
    initI18n({
      storage: localStorage,
      navigator,
      document,
      dictionaries: { de, en },
    });
    // Number and date formatting follows the active app language, not the
    // browser locale (js/ui/detail.js and js/ui/favorites.js read this).
    window.__skiLocale = getLanguage();
    state.favorites = loadFavorites();

    const root = document.getElementById('app');
    const { header, main, footer } = buildShell(root);
    mainEl = main;
    footerEl = footer;
    renderHeader(header);
    renderFooter();
    render();

    window.addEventListener('popstate', (event) => {
      const screen = event.state && event.state.screen ? event.state.screen : 'favorites';
      showScreen(screen);
    });

    document.addEventListener('languageChanged', () => {
      // Number/date formatting follows the active language (js/ui/detail.js
      // and js/ui/favorites.js read window.__skiLocale).
      window.__skiLocale = getLanguage();
      renderHeader(header);
      render();
      renderFooter();
    });

    // Service-worker update hook: guarded dynamic import; module may not
    // exist yet. Kept as a guarded extension point.
    try {
      const swHook = await import('../../sw.js');
      if (swHook && typeof swHook.registerUpdatePrompt === 'function') {
        swHook.registerUpdatePrompt();
      }
    } catch {
      // Service worker not present yet: nothing to do.
    }

    // iOS install hint: guarded dynamic import; module may not exist yet.
    try {
      const iosHint = await import('./iosHint.js');
      if (iosHint && typeof iosHint.initIosHint === 'function') {
        iosHint.initIosHint();
      }
    } catch {
      // iOS hint module not present yet: nothing to do.
    }
  } catch (err) {
    console.error('Skiwetter: initialization failed.', err);
    renderFatalError('errors.generic');
  }
}

initApp();