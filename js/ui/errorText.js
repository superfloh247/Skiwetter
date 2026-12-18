/**
 * Localized error text for UI surfaces. Turns a recorded refresh error into
 * the message naming the data source and the reason (REQ-NET-03), plus the
 * technical detail line shown beneath it.
 */
import { t } from '../i18n/i18n.js';
import { describeError, errorFor, SOURCE_KEYS } from '../core/errors.js';

/**
 * Message for a failed station dataset.
 * @param {object|null} result refresh result from `refreshFavorite`
 * @param {string} stationId
 * @param {'forecast'|'snow'} type
 * @returns {{text: string, detail: string}|null} null when no error was recorded
 */
export function stationErrorText(result, stationId, type) {
  const entry = errorFor(result, stationId, type);
  if (!entry) return null;
  const info = entry.sourceKey && entry.reasonKey
    ? entry
    : describeError(new Error(entry.message || ''));
  if (info.sourceKey === SOURCE_KEYS.unknown) {
    // Nothing to name: keep the plain empty-state text plus the raw detail.
    return {
      text: t(type === 'forecast' ? 'empty.noForecast' : 'empty.noSnow'),
      detail: info.detail ? t('errors.detail', { detail: info.detail }) : '',
    };
  }
  return {
    text: t(type === 'forecast' ? 'errors.stationForecast' : 'errors.stationSnow', {
      source: t(info.sourceKey),
      reason: t(info.reasonKey),
    }),
    detail: info.detail ? t('errors.detail', { detail: info.detail }) : '',
  };
}

/**
 * Message and detail for a thrown provider error (dialogs, fatal screen).
 * Errors that cannot be traced to a data source keep the generic text; the
 * technical detail is still shown when available.
 * @param {unknown} err
 * @returns {{text: string, detail: string}}
 */
export function providerErrorText(err) {
  const info = describeError(err);
  const text = info.sourceKey === SOURCE_KEYS.unknown
    ? t('errors.generic')
    : t('errors.sourceUnavailable', {
      source: t(info.sourceKey),
      reason: t(info.reasonKey),
    });
  return {
    text,
    detail: info.detail ? t('errors.detail', { detail: info.detail }) : '',
  };
}
