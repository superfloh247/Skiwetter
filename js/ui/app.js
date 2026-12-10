// App bootstrap: state, shell and initialization order.
// initTheme -> initI18n -> loadFavorites -> shell -> initial render,
// then re-render on `languageChanged`.

import { initTheme, getTheme, cycleTheme } from './theme.js';
import { initI18n, getLanguage, setLanguage, SUPPORTED_LANGUAGES, t } from '../i18n/i18n.js';
import de from '../i18n/de.js';
import en from '../i18n/en.js';
import { loadFavorites } from '../core/store.js';
import { refreshAll } from '../core/refresh.js';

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
    refreshAll(state.favorites).finally(() => {
      render();
    });
  });
  container.appendChild(refreshButton);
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
  const { header } = buildShell(root);
  renderHeader(header);
  render();

  document.addEventListener('languageChanged', () => {
    render();
  });
}

initApp();