// Coordinate picker: Leaflet map with tap-to-select marker, geolocation button
// and resort confirmation step. The map is only initialized while the picker
// is open and destroyed on close (tile usage policy).

import { t } from '../i18n/i18n.js';
import { runBusy, geolocationPosition } from './busyButton.js';

const TEST_FALLBACK = { lat: 47.14550, lon: 9.75989 };

let leafletLoaded = false;

/**
 * Open the coordinate picker inside `container`.
 * @param {Element} container
 * @param {object} handlers { onConfirm({lat, lon}), onCancel() }
 * @returns {function} cleanup function that destroys the map
 */
export function openPicker(container, handlers = {}) {
  container.textContent = '';
  let map = null;
  let marker = null;
  let selected = null;

  const sheet = document.createElement('div');
  sheet.className = 'picker-sheet';

  const title = document.createElement('h2');
  title.className = 'picker-title';
  title.textContent = t('picker.title');
  sheet.appendChild(title);

  const instructions = document.createElement('p');
  instructions.className = 'picker-instructions';
  instructions.textContent = t('picker.instructions');
  sheet.appendChild(instructions);

  const mapEl = document.createElement('div');
  mapEl.className = 'picker-map';
  mapEl.setAttribute('role', 'application');
  mapEl.setAttribute('aria-label', t('a11y.map'));
  sheet.appendChild(mapEl);

  const buttons = document.createElement('div');
  buttons.className = 'picker-buttons';

  const locationBtn = document.createElement('button');
  locationBtn.type = 'button';
  locationBtn.className = 'button secondary';
  locationBtn.textContent = t('picker.useLocation');
  buttons.appendChild(locationBtn);

  const confirmBtn = document.createElement('button');
  confirmBtn.type = 'button';
  confirmBtn.className = 'button primary';
  confirmBtn.textContent = t('picker.confirm');
  confirmBtn.disabled = true;
  buttons.appendChild(confirmBtn);

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'button ghost';
  cancelBtn.textContent = t('picker.cancel');
  buttons.appendChild(cancelBtn);
  sheet.appendChild(buttons);

  const status = document.createElement('p');
  status.className = 'picker-status';
  status.setAttribute('role', 'status');
  sheet.appendChild(status);

  container.appendChild(sheet);

  // Initialize the map (Leaflet is loaded globally via a script tag in index.html).
  map = initMap(mapEl, (lat, lon) => {
    setMarker(lat, lon);
  });

  function setMarker(lat, lon) {
    selected = { lat, lon };
    confirmBtn.disabled = false;
    if (!map) return;
    if (marker) {
      marker.setLatLng([lat, lon]);
    } else {
      marker = window.L.marker([lat, lon], { draggable: true }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        selected = { lat: pos.lat, lon: pos.lng };
      });
    }
    map.setView([lat, lon], Math.max(map.getZoom(), 13));
  }

  locationBtn.addEventListener('click', () => {
    runBusy(locationBtn, async () => {
      status.textContent = t('picker.searching');
      if (!navigator.geolocation) {
        status.textContent = t('picker.locationUnavailable');
        return;
      }
      try {
        const pos = await geolocationPosition(navigator.geolocation, {
          timeout: 10000,
          maximumAge: 60000,
        });
        status.textContent = '';
        setMarker(pos.lat, pos.lon);
      } catch (err) {
        status.textContent = err && err.code === 1
          ? t('picker.locationDenied')
          : t('picker.locationUnavailable');
      }
    });
  });

  // The confirmation starts the add flow (Overpass + station detection +
  // first refresh), so the button stays busy until that flow is finished.
  confirmBtn.addEventListener('click', () => {
    if (!selected) return;
    if (typeof handlers.onConfirm !== 'function') return;
    runBusy(confirmBtn, () => handlers.onConfirm({ ...selected }));
  });

  cancelBtn.addEventListener('click', () => {
    if (typeof handlers.onCancel === 'function') handlers.onCancel();
  });

  // Cleanup: destroy the map so no tiles are requested while closed.
  return function cleanup() {
    if (map) {
      map.remove();
      map = null;
      marker = null;
    }
    container.textContent = '';
  };
}

/**
 * Initialize a Leaflet map in `element`.
 * @param {Element} element
 * @param {function} onPick called with {lat, lon} on click
 * @returns {object|null} the map instance
 */
export function initMap(element, onPick) {
  const L = window.L;
  if (!L || !element) return null;
  const map = L.map(element, {
    center: [TEST_FALLBACK.lat, TEST_FALLBACK.lon],
    zoom: 13,
    attributionControl: true,
  });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  map.on('click', (event) => {
    if (typeof onPick === 'function') {
      onPick(event.latlng.lat, event.latlng.lng);
    }
  });
  leafletLoaded = true;
  return map;
}

/** Whether the Leaflet global is available (used by tests/bootstrap). */
export function isLeafletAvailable() {
  return leafletLoaded && typeof window !== 'undefined' && Boolean(window.L);
}