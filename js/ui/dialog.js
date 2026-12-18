// Modal dialogs built on the native <dialog> element: resort confirmation
// (with candidate list and editable name), name prompt, station coordinate
// editing with validation, and remove confirmation. All strings via i18n.

import { t } from '../i18n/i18n.js';

const openDialogs = new Set();

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

/**
 * Create a native <dialog>, wire close handling and return it.
 * @param {function} resolve promise resolver to call on close
 * @param {object} result value to resolve with on close (null = cancelled)
 */
function createDialog(resolve, result) {
  const dialog = document.createElement('dialog');
  dialog.className = 'app-dialog';
  openDialogs.add(dialog);
  dialog.addEventListener('close', () => {
    openDialogs.delete(dialog);
    if (dialog.parentNode) dialog.parentNode.removeChild(dialog);
    resolve(result);
  });
  document.body.appendChild(dialog);
  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
  return dialog;
}

function dialogHeader(dialog, titleText) {
  const heading = el('h2', 'dialog-title');
  heading.textContent = titleText;
  dialog.appendChild(heading);
}

function dialogButtons(dialog, buttons) {
  const row = el('div', 'dialog-buttons');
  for (const { label, primary, onClick } of buttons) {
    const btn = el('button', primary ? 'button primary' : 'button ghost');
    btn.type = 'button';
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    row.appendChild(btn);
  }
  dialog.appendChild(row);
}

/**
 * Simple confirm dialog.
 * @param {object} opts { titleKey, messageKey, messageParams, messageText, detailText, confirmKey, cancelKey, danger }
 * @returns {Promise<boolean>}
 */
export function confirmDialog(opts = {}) {
  return new Promise((resolve) => {
    const dialog = createDialog(resolve, false);
    dialogHeader(dialog, t(opts.titleKey || 'dialog.confirmResort'));
    if (opts.messageKey) {
      const msg = el('p', 'dialog-message');
      msg.textContent = t(opts.messageKey, opts.messageParams || {});
      dialog.appendChild(msg);
    }
    // Pre-translated message (a classified provider error).
    if (opts.messageText) {
      const msg = el('p', 'dialog-message');
      msg.textContent = opts.messageText;
      dialog.appendChild(msg);
    }
    if (opts.detailText) {
      // Technical detail (HTTP status, host, timeout) below the localized text.
      // Already translated by the caller, so it is rendered as-is.
      const detail = el('p', 'dialog-detail');
      detail.textContent = opts.detailText;
      dialog.appendChild(detail);
    }
    const cancelBtn = el('button', 'button ghost');
    cancelBtn.type = 'button';
    cancelBtn.textContent = t(opts.cancelKey || 'dialog.cancel');
    cancelBtn.addEventListener('click', () => dialog.close());
    const okBtn = el('button', opts.danger ? 'button danger' : 'button primary');
    okBtn.type = 'button';
    okBtn.textContent = t(opts.confirmKey || 'dialog.ok');
    okBtn.addEventListener('click', () => {
      openDialogs.delete(dialog);
      if (dialog.parentNode) dialog.parentNode.removeChild(dialog);
      resolve(true);
      dialog.close();
    });
    const row = el('div', 'dialog-buttons');
    row.appendChild(cancelBtn);
    row.appendChild(okBtn);
    dialog.appendChild(row);
  });
}

/**
 * Prompt for a name (resort confirmation / rename).
 * @param {object} opts { titleKey, messageKey, messageParams, initial, placeholderKey, saveKey }
 * @returns {Promise<string|null>} null when cancelled
 */
export function promptName(opts = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const dialog = createDialog((value) => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    }, null);
    dialogHeader(dialog, t(opts.titleKey || 'dialog.editName'));
    if (opts.messageKey) {
      const msg = el('p', 'dialog-message');
      msg.textContent = t(opts.messageKey, opts.messageParams || {});
      dialog.appendChild(msg);
    }
    const input = el('input', 'dialog-input');
    input.type = 'text';
    input.value = opts.initial || '';
    input.placeholder = t(opts.placeholderKey || 'dialog.namePlaceholder');
    input.setAttribute('aria-label', t(opts.placeholderKey || 'dialog.namePlaceholder'));
    dialog.appendChild(input);
    const submit = () => {
      const value = input.value.trim();
      if (!value) return;
      settled = true;
      openDialogs.delete(dialog);
      if (dialog.parentNode) dialog.parentNode.removeChild(dialog);
      resolve(value);
      dialog.close();
    };
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') submit();
    });
    const cancelBtn = el('button', 'button ghost');
    cancelBtn.type = 'button';
    cancelBtn.textContent = t(opts.cancelKey || 'dialog.cancel');
    cancelBtn.addEventListener('click', () => dialog.close());
    const saveBtn = el('button', 'button primary');
    saveBtn.type = 'button';
    saveBtn.textContent = t(opts.saveKey || 'dialog.save');
    saveBtn.addEventListener('click', submit);
    const row = el('div', 'dialog-buttons');
    row.appendChild(cancelBtn);
    row.appendChild(saveBtn);
    dialog.appendChild(row);
    input.focus();
    input.select();
  });
}

/**
 * Choose among candidate resorts (ambiguous identification).
 * @param {object} opts { titleKey, candidates: [{ id, name }] }
 * @returns {Promise<object|null>} chosen candidate or null
 */
export function chooseCandidate(opts = {}) {
  return new Promise((resolve) => {
    const dialog = createDialog(resolve, null);
    dialogHeader(dialog, t(opts.titleKey || 'picker.candidates'));
    const list = el('div', 'dialog-candidates');
    list.setAttribute('role', 'radiogroup');
    let chosen = null;
    const radios = (opts.candidates || []).map((candidate, index) => {
      const label = el('label', 'dialog-candidate');
      const radio = el('input');
      radio.type = 'radio';
      radio.name = 'candidate';
      radio.value = String(index);
      radio.addEventListener('change', () => {
        chosen = candidate;
      });
      const text = el('span');
      text.textContent = candidate.name;
      label.appendChild(radio);
      label.appendChild(text);
      list.appendChild(label);
      return radio;
    });
    dialog.appendChild(list);
    const cancelBtn = el('button', 'button ghost');
    cancelBtn.type = 'button';
    cancelBtn.textContent = t('dialog.cancel');
    cancelBtn.addEventListener('click', () => dialog.close());
    const okBtn = el('button', 'button primary');
    okBtn.type = 'button';
    okBtn.textContent = t('dialog.ok');
    okBtn.disabled = true;
    okBtn.addEventListener('click', () => {
      if (!chosen) return;
      openDialogs.delete(dialog);
      if (dialog.parentNode) dialog.parentNode.removeChild(dialog);
      resolve(chosen);
      dialog.close();
    });
    list.addEventListener('change', () => {
      okBtn.disabled = !chosen;
    });
    const row = el('div', 'dialog-buttons');
    row.appendChild(cancelBtn);
    row.appendChild(okBtn);
    dialog.appendChild(row);
    if (radios.length > 0) radios[0].focus();
  });
}

/**
 * Edit a station's coordinates with validation.
 * @param {object} opts { titleKey, station: { name, coordinate: { lat, lon } } }
 * @returns {Promise<{lat:number, lon:number}|null>} null when cancelled
 */
export function editStationCoords(opts = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const dialog = createDialog((value) => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    }, null);
    dialogHeader(dialog, t(opts.titleKey || 'stations.adjust'));
    if (opts.station && opts.station.name) {
      const name = el('p', 'dialog-message');
      name.textContent = opts.station.name;
      dialog.appendChild(name);
    }

    const latInput = el('input', 'dialog-input');
    latInput.type = 'number';
    latInput.step = 'any';
    latInput.min = '-90';
    latInput.max = '90';
    latInput.value = opts.station && opts.station.coordinate ? String(opts.station.coordinate.lat) : '';
    latInput.setAttribute('aria-label', t('stations.lat'));
    const latLabel = el('label', 'dialog-field-label');
    latLabel.textContent = t('stations.lat');
    const latWrap = el('div', 'dialog-field');
    latWrap.appendChild(latLabel);
    latWrap.appendChild(latInput);
    dialog.appendChild(latWrap);

    const lonInput = el('input', 'dialog-input');
    lonInput.type = 'number';
    lonInput.step = 'any';
    lonInput.min = '-180';
    lonInput.max = '180';
    lonInput.value = opts.station && opts.station.coordinate ? String(opts.station.coordinate.lon) : '';
    lonInput.setAttribute('aria-label', t('stations.lon'));
    const lonLabel = el('label', 'dialog-field-label');
    lonLabel.textContent = t('stations.lon');
    const lonWrap = el('div', 'dialog-field');
    lonWrap.appendChild(lonLabel);
    lonWrap.appendChild(lonInput);
    dialog.appendChild(lonWrap);

    const error = el('p', 'dialog-error');
    error.setAttribute('role', 'alert');
    error.hidden = true;
    dialog.appendChild(error);

    const submit = () => {
      const lat = Number(latInput.value);
      const lon = Number(lonInput.value);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90 ||
          !Number.isFinite(lon) || lon < -180 || lon > 180) {
        error.textContent = t('dialog.invalidCoords');
        error.hidden = false;
        return;
      }
      settled = true;
      openDialogs.delete(dialog);
      if (dialog.parentNode) dialog.parentNode.removeChild(dialog);
      resolve({ lat, lon });
      dialog.close();
    };
    for (const input of [latInput, lonInput]) {
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') submit();
      });
    }
    const cancelBtn = el('button', 'button ghost');
    cancelBtn.type = 'button';
    cancelBtn.textContent = t('dialog.cancel');
    cancelBtn.addEventListener('click', () => dialog.close());
    const saveBtn = el('button', 'button primary');
    saveBtn.type = 'button';
    saveBtn.textContent = t('dialog.save');
    saveBtn.addEventListener('click', submit);
    const row = el('div', 'dialog-buttons');
    row.appendChild(cancelBtn);
    row.appendChild(saveBtn);
    dialog.appendChild(row);
    latInput.focus();
  });
}

/** Close every open dialog (used on language change / navigation). */
export function closeAll() {
  for (const dialog of [...openDialogs]) {
    dialog.close();
  }
  openDialogs.clear();
}