// Busy state for buttons that start a potentially long-running action
// (network requests, geolocation): while the action runs the button is
// disabled so it cannot be pressed twice, and it shows a spinner. Both are
// restored when the action finishes — on success and on failure, so a failed
// request never leaves a stuck spinner.

import { t } from '../i18n/i18n.js';

/**
 * Run `action` while `button` is disabled and shows a spinner.
 * @param {Element} button
 * @param {function} action returns a value or a promise
 * @returns {Promise<any>} the action's result; undefined when the button is
 *   missing or already busy, so a second press is ignored
 */
export async function runBusy(button, action) {
  if (!button || button.disabled) return undefined;

  const spinner = document.createElement('span');
  spinner.className = 'button-spinner';
  spinner.setAttribute('aria-hidden', 'true');

  // Keep the action's own label and append the loading state, so the button
  // stays identifiable while it runs.
  const previousLabel = button.getAttribute('aria-label');
  const label = previousLabel || button.textContent || '';
  button.setAttribute('aria-busy', 'true');
  button.setAttribute(
    'aria-label',
    label ? `${label} — ${t('a11y.loading')}` : t('a11y.loading')
  );
  button.disabled = true;
  button.appendChild(spinner);

  try {
    return await action();
  } finally {
    button.disabled = false;
    button.removeAttribute('aria-busy');
    if (previousLabel === null) button.removeAttribute('aria-label');
    else button.setAttribute('aria-label', previousLabel);
    if (spinner.parentNode) spinner.parentNode.removeChild(spinner);
  }
}

/**
 * Wrap `getCurrentPosition` in a promise so it can be awaited by `runBusy`.
 * Rejects with the position error, like the callback API.
 * @param {object} geolocation navigator.geolocation-compatible
 * @param {object} [options] getCurrentPosition options
 * @returns {Promise<{lat:number, lon:number}>}
 */
export function geolocationPosition(geolocation, options = {}) {
  return new Promise((resolve, reject) => {
    if (!geolocation || typeof geolocation.getCurrentPosition !== 'function') {
      reject(new Error('geolocation unavailable'));
      return;
    }
    geolocation.getCurrentPosition(
      (pos) => {
        const coords = pos && pos.coords ? pos.coords : null;
        if (!coords || !Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)) {
          reject(new Error('invalid position'));
          return;
        }
        resolve({ lat: coords.latitude, lon: coords.longitude });
      },
      (err) => reject(err),
      options
    );
  });
}
