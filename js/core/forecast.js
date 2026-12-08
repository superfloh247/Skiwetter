/**
 * Forecast processing: aggregate the normalized Open-Meteo forecast into
 * the internal ForecastDay model (SPEC §3.1) and provide fresh-snow
 * window sums for the favorite cards. All times are local ISO strings
 * (timezone=auto), so window matching is by local hour-of-day and DST
 * transitions need no special handling.
 */

/**
 * WMO weather-code group severity ranks (higher = more severe).
 * Order per REQ-FC-05: thunderstorm > snow > sleet/rain > fog >
 * overcast > cloudy > partly cloudy > mostly sunny > sunny.
 */
export const WEATHER_SEVERITY = Object.freeze({
  sunny: 0,
  mostlySunny: 1,
  partlyCloudy: 2,
  cloudy: 3,
  overcast: 4,
  fog: 5,
  rain: 6,
  snow: 7,
  thunderstorm: 8,
});

/**
 * Map a WMO weather code to its severity group.
 * 0 sunny, 1 mostly sunny, 2 partly cloudy, 3 overcast,
 * 45/48 fog, 51-67 rain (incl. sleet), 71-77 snow,
 * 80-82 rain showers, 85/86 snow showers, 95-99 thunderstorm.
 * @param {number|null|undefined} code WMO code
 * @returns {string|null} severity group key or null when unknown
 */
export function weatherGroup(code) {
  if (typeof code !== 'number' || !Number.isFinite(code)) return null;
  if (code === 0) return 'sunny';
  if (code === 1) return 'mostlySunny';
  if (code === 2) return 'partlyCloudy';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 67) return 'rain';
  if (code >= 71 && code <= 77) return 'snow';
  if (code >= 80 && code <= 82) return 'rain';
  if (code === 85 || code === 86) return 'snow';
  if (code >= 95 && code <= 99) return 'thunderstorm';
  return null;
}

/**
 * Process a normalized forecast into ForecastDay[] (SPEC §3.1).
 * Daily min/max come from the provider daily values; daily fresh snow
 * is the authoritative sum of hourly snowfall (cm) for the local day;
 * freezing level is the median of hourly values over 06:00–18:00 local;
 * morning/afternoon icons are the most severe WMO group in each window.
 * @param {object} raw normalized forecast { timezone, hourly, daily }
 * @returns {Array} ForecastDay[]
 */
export function processForecast(raw) {
  const hourly = Array.isArray(raw.hourly) ? raw.hourly : [];
  const daily = Array.isArray(raw.daily) ? raw.daily : [];
  const byDay = groupHourlyByDay(hourly);

  return daily.map((day) => {
    const dayHours = byDay.get(day.date) || [];
    return {
      date: day.date,
      tMin: day.tMin,
      tMax: day.tMax,
      snowfallCm: aggregateDailySnowfall(dayHours),
      freezingLevelM: medianFreezingLevel(dayHours),
      morning: windowIcon(dayHours, 6, 12),
      afternoon: windowIcon(dayHours, 12, 18),
    };
  });
}

/**
 * Sum hourly snowfall (cm) for one local day. Hourly sums are
 * authoritative (REQ-FC-03); rain is never counted because the
 * provider's snowfall variable is snow-only.
 * @param {Array} hourly hours belonging to one local day
 * @returns {number} daily snowfall in cm (rounded to 1 decimal)
 */
export function aggregateDailySnowfall(hourly) {
  let sum = 0;
  for (const h of hourly) {
    if (typeof h.snowfallCm === 'number' && Number.isFinite(h.snowfallCm)) {
      sum += h.snowfallCm;
    }
  }
  return Math.round(sum * 10) / 10;
}

/**
 * Median freezing level (m a.s.l.) over the given hours.
 * @param {Array} hourly hours (already filtered to the day)
 * @returns {number|null} median in metres or null when no values
 */
export function medianFreezingLevel(hourly) {
  const values = hourly
    .map((h) => h.freezingLevelM)
    .filter((v) => typeof v === 'number' && Number.isFinite(v))
    .sort((a, b) => a - b);
  if (values.length === 0) return null;
  const mid = Math.floor(values.length / 2);
  return values.length % 2 === 1
    ? values[mid]
    : Math.round((values[mid - 1] + values[mid]) / 2);
}

/**
 * Icon for a local-time window: the most severe WMO group in the
 * window, tie-break toward the window middle.
 * @param {Array} hourly hours belonging to one local day
 * @param {number} startHour inclusive local hour (e.g. 6)
 * @param {number} endHour exclusive local hour (e.g. 12)
 * @returns {{code: number|null, labelKey: string|null}}
 */
export function windowIcon(hourly, startHour, endHour) {
  const inWindow = hourly.filter((h) => {
    const hour = localHour(h.time);
    return hour !== null && hour >= startHour && hour < endHour;
  });
  if (inWindow.length === 0) {
    return { code: null, labelKey: null };
  }
  const middle = (startHour + endHour) / 2;
  let best = null;
  let bestDist = Infinity;
  for (const h of inWindow) {
    const group = weatherGroup(h.weatherCode);
    if (group === null) continue;
    const rank = WEATHER_SEVERITY[group];
    const hour = localHour(h.time);
    const dist = Math.abs(hour - middle);
    if (best === null || rank > best.rank ||
        (rank === best.rank && dist < bestDist)) {
      best = { rank, code: h.weatherCode, labelKey: `weather.${group}`, dist };
      bestDist = dist;
    }
  }
  if (best === null) {
    return { code: null, labelKey: null };
  }
  return { code: best.code, labelKey: best.labelKey };
}

/**
 * Fresh snow (cm) in a window starting at `fromIso` for `hours` hours.
 * Used for the 24 h / 72 h card values.
 * @param {Array} hourly normalized hourly entries
 * @param {string} fromIso ISO timestamp of the window start
 * @param {number} hours window length in hours (24 or 72)
 * @returns {number} summed snowfall in cm, rounded to integer
 */
export function freshSnowWindowCm(hourly, fromIso, hours) {
  const start = new Date(fromIso).getTime();
  const end = start + hours * 3600 * 1000;
  let sum = 0;
  for (const h of hourly) {
    const t = new Date(h.time).getTime();
    if (!Number.isFinite(t)) continue;
    if (t >= start && t < end &&
        typeof h.snowfallCm === 'number' && Number.isFinite(h.snowfallCm)) {
      sum += h.snowfallCm;
    }
  }
  return Math.round(sum);
}

function groupHourlyByDay(hourly) {
  const byDay = new Map();
  for (const h of hourly) {
    const day = dayOf(h.time);
    if (day === null) continue;
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(h);
  }
  return byDay;
}

function dayOf(time) {
  if (typeof time !== 'string') return null;
  const match = time.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

function localHour(time) {
  if (typeof time !== 'string') return null;
  const match = time.match(/T(\d{2}):\d{2}/);
  return match ? parseInt(match[1], 10) : null;
}