/**
 * Footer per REQ-ATTR-01/02: Segelwetter's attribution panel — a muted,
 * rounded panel with centered small text and several attribution paragraphs,
 * each carrying inline links to the licence or provider page.
 *
 * All wording comes from the i18n dictionaries; every URL comes from
 * `CONFIG.links` / `CONFIG.kofiUrl`, never from a literal in the UI.
 */
import { t } from '../i18n/i18n.js';
import { CONFIG } from '../config.js';

/**
 * Attribution lines in Segelwetter's order. Every `{url}` placeholder in the
 * translated text becomes a link, in the order listed here. A line without a
 * `labelKey` shows the URL itself as link text.
 */
const LINES = [
  {
    key: 'footer.beerware',
    links: [{ href: CONFIG.kofiUrl }],
  },
  {
    key: 'footer.mapData',
    links: [
      { href: CONFIG.links.osmCopyright, labelKey: 'footer.linkOdbl' },
      { href: CONFIG.links.leafletSite, labelKey: 'footer.linkLeaflet' },
    ],
  },
  {
    key: 'footer.weatherData',
    links: [{ href: CONFIG.links.openMeteoSite, labelKey: 'footer.linkOpenMeteo' }],
  },
  {
    key: 'footer.snowData',
    links: [{ href: CONFIG.links.geosphereSite, labelKey: 'footer.linkGeosphere' }],
  },
];

/**
 * External link to a licence or provider page: opens in a new tab without an
 * opener relationship.
 */
function link(href, labelKey) {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.target = '_blank';
  anchor.rel = 'noopener';
  anchor.textContent = labelKey ? t(labelKey) : href;
  return anchor;
}

/**
 * One attribution paragraph: the translated template is split on `{url}` and
 * the placeholders are replaced by links.
 */
function paragraph(spec) {
  const parts = t(spec.key).split('{url}');
  const p = document.createElement('p');
  p.className = 'footer-line';

  for (let i = 0; i < parts.length; i += 1) {
    if (parts[i]) p.appendChild(document.createTextNode(parts[i]));
    if (i < spec.links.length) {
      p.appendChild(link(spec.links[i].href, spec.links[i].labelKey));
    }
  }
  return p;
}

/**
 * Render the footer into `footerEl`.
 * @param {HTMLElement} footerEl
 * @param {() => void} onAbout opens the about dialog (all attributions, privacy)
 */
export function renderFooter(footerEl, onAbout) {
  if (!footerEl) return;
  footerEl.textContent = '';

  for (const spec of LINES) {
    footerEl.appendChild(paragraph(spec));
  }

  const aboutLine = document.createElement('p');
  aboutLine.className = 'footer-line';
  const about = document.createElement('a');
  about.href = '#about';
  about.className = 'footer-about';
  about.textContent = t('footer.attribution');
  about.addEventListener('click', (event) => {
    event.preventDefault();
    onAbout();
  });
  aboutLine.appendChild(about);
  footerEl.appendChild(aboutLine);
}
