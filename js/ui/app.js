// App bootstrap: state, shell and initialization order.
// initTheme -> initI18n -> loadFavorites -> shell -> initial render,
// then re-render on `languageChanged`.

import { initTheme } from './theme.js';
import { initI18n } from '../i18n/i18n.js';
import de from '../i18n/de.js';
import en from '../i18n/en.js';
import { loadFavorites } from '../core/store.js';

export const state = {
  screen: 'favorites',
  favorites: [],
  results: {},
  selectedFavoriteId: null,
};

function buildShell(root) {
  const header = document.createElement('header');
  header.className = 'app-header';

  const main = document.createElement('main');
  main.className = 'app-main';

  root.appendChild(header);
  root.appendChild(main);
  return { header, main };
}

function render() {
  // Screen router; implemented in a later step.
  showScreen(state.screen);
}

// Screen router; implemented in a later step.
function showScreen(screen) {
  state.screen = screen;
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
  buildShell(root);
  render();

  document.addEventListener('languageChanged', () => {
    render();
  });
}

initApp();