// App bootstrap: state, shell and initialization order.
// initTheme -> initI18n -> loadFavorites -> shell -> initial render,
// then re-render on `languageChanged`.

import { initTheme, getTheme, cycleTheme } from './theme.js';
import { initI18n, getLanguage, setLanguage, SUPPORTED_LANGUAGES, t } from '../i18n/i18n.js';
import de from '../i18n/de.js';
import en from '../i18n/en.js';
import {
  loadFavorites,
  reorderFavorites,
  removeFavorite,
  renameFavorite,
} from '../core/store.js';
import { refreshAll, refreshFavorite } from '../core/refresh.js';
import { renderFavorites } from './favorites.js';
import { setupPullToRefresh } from './ptr.js';
import { confirmDialog, promptName } from './dialog.js';

export const state = {
  screen: 'favorites',
  favorites: [],
  results: {},
  selectedFavoriteId: null,
};

let mainEl = null;
let ptrCleanup = null;

function buildShell(root) {
  const header = document.createElement('header');
  header.className = 'app-header';

  const main = document.createElement('main');
  main.className = 'app-main';

  root.appendChild(header);
  root.appendChild(main);
  return { header, main };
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

function render() {
  showScreen(state.screen);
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
      // Add flow is wired in a later step.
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

function renderDetailScreen() {}

function renderPickerScreen() {}

export function showScreen(name, params) {
  state.screen = name;
  if (ptrCleanup) {
    ptrCleanup();
    ptrCleanup = null;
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
    pushHistory(name);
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
  initTheme();
  initI18n({
    storage: localStorage,
    navigator,
    document,
    dictionaries: { de, en },
  });
  state.favorites = loadFavorites();

  const root = document.getElementById('app');
  const { header, main } = buildShell(root);
  mainEl = main;
  renderHeader(header);
  render();

  window.addEventListener('popstate', (event) => {
    const screen = event.state && event.state.screen ? event.state.screen : 'favorites';
    showScreen(screen);
  });

  document.addEventListener('languageChanged', () => {
    render();
  });
}

initApp();