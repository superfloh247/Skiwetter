// Pull-to-refresh gesture for the favorites screen. Touch events only
// (works in iOS Safari and the installed standalone PWA). Engages only at
// scroll top, guards against accidental triggers, never runs concurrent
// refreshes and respects prefers-reduced-motion.

import { t } from '../i18n/i18n.js';

export const PTR_THRESHOLD_PX = 80;
const MAX_PULL_PX = 140;
const VELOCITY_GUARD_PX = 12; // minimum pull distance to arm the gesture
const DONE_FEEDBACK_MS = 600;
const RESET_MS = 300;

/**
 * Attach pull-to-refresh to a scrollable element.
 * @param {Element} element scrollable container (scrollTop must reach 0)
 * @param {object} options { onRefresh: () => Promise, canTrigger: () => boolean }
 * @returns {function} cleanup function removing all listeners
 */
export function setupPullToRefresh(element, options = {}) {
  const { onRefresh, canTrigger } = options;

  const indicator = document.createElement('div');
  indicator.className = 'ptr-indicator';
  indicator.setAttribute('role', 'status');
  indicator.setAttribute('aria-live', 'polite');
  const label = document.createElement('span');
  label.className = 'ptr-label';
  label.textContent = t('ptr.pull');
  indicator.appendChild(label);
  element.prepend ? element.prepend(indicator) : element.insertBefore(indicator, element.firstChild);

  let startY = 0;
  let startScrollTop = 0;
  let pull = 0;
  let dragging = false;
  let armed = false;
  let refreshing = false;

  const reducedMotion = () =>
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setPull(px) {
    pull = Math.max(0, Math.min(MAX_PULL_PX, px));
    indicator.style.height = pull + 'px';
    indicator.classList.toggle('active', pull > 0);
    const past = pull >= PTR_THRESHOLD_PX;
    label.textContent = past ? t('ptr.release') : t('ptr.pull');
    indicator.classList.toggle('past-threshold', past);
  }

  function resetIndicator() {
    if (reducedMotion()) {
      indicator.style.height = '0px';
      indicator.classList.remove('active', 'past-threshold');
      return;
    }
    indicator.classList.add('resetting');
    indicator.style.height = '0px';
    setTimeout(() => {
      indicator.classList.remove('resetting', 'active', 'past-threshold');
      label.textContent = t('ptr.pull');
    }, RESET_MS);
  }

  function showDone() {
    label.textContent = t('ptr.done');
    indicator.classList.add('done');
    setTimeout(() => {
      indicator.classList.remove('done');
      resetIndicator();
    }, DONE_FEEDBACK_MS);
  }

  function showFailed() {
    label.textContent = t('ptr.failed');
    indicator.classList.add('failed');
    setTimeout(() => {
      indicator.classList.remove('failed');
      resetIndicator();
    }, DONE_FEEDBACK_MS);
  }

  function onTouchStart(event) {
    if (refreshing) return;
    if (element.scrollTop !== 0) return; // only at scroll top (REQ-PTR-01)
    if (typeof canTrigger === 'function' && !canTrigger()) return;
    dragging = true;
    armed = false;
    startY = event.touches[0].clientY;
    startScrollTop = element.scrollTop;
  }

  function onTouchMove(event) {
    if (!dragging || refreshing) return;
    const delta = event.touches[0].clientY - startY;
    if (delta <= 0) {
      // Scrolling up or back: disengage, do not fight native scrolling.
      if (pull > 0) setPull(0);
      return;
    }
    if (!armed) {
      if (delta < VELOCITY_GUARD_PX) return; // ignore tiny accidental pulls
      if (element.scrollTop !== 0) {
        dragging = false;
        return;
      }
      armed = true;
    }
    // Resistance: pull grows slower than the finger.
    setPull(delta * 0.5);
    if (pull > 0 && event.cancelable) {
      event.preventDefault();
    }
  }

  async function onTouchEnd() {
    if (!dragging) return;
    dragging = false;
    const past = pull >= PTR_THRESHOLD_PX;
    const inFlight = typeof canTrigger === 'function' && !canTrigger();
    if (!past || inFlight || refreshing) {
      resetIndicator();
      return;
    }
    refreshing = true;
    indicator.style.height = PTR_THRESHOLD_PX + 'px';
    indicator.classList.add('refreshing');
    label.textContent = t('ptr.refreshing');
    try {
      if (typeof onRefresh === 'function') {
        await onRefresh();
      }
      showDone();
    } catch (err) {
      showFailed();
    } finally {
      refreshing = false;
    }
  }

  element.addEventListener('touchstart', onTouchStart, { passive: true });
  element.addEventListener('touchmove', onTouchMove, { passive: false });
  element.addEventListener('touchend', onTouchEnd, { passive: true });
  element.addEventListener('touchcancel', onTouchEnd, { passive: true });

  return function cleanup() {
    element.removeEventListener('touchstart', onTouchStart);
    element.removeEventListener('touchmove', onTouchMove);
    element.removeEventListener('touchend', onTouchEnd);
    element.removeEventListener('touchcancel', onTouchEnd);
    if (indicator.parentNode) indicator.parentNode.removeChild(indicator);
  };
}