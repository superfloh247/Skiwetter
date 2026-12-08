/**
 * Station detection: derive valley / mid / summit stations from Overpass
 * ski-area elements. Never invents stations: when the data cannot yield
 * all three, the gaps are reported so the UI can flag them and offer
 * manual adjustment.
 */
import { CONFIG } from '../config.js';
import { fetchElevation } from '../api/openMeteo.js';
import { clusterComponents } from './geo.js';

const RELEVANT_TYPES = new Set([
  'station',
  'gondola',
  'cable_car',
  'chair_lift',
  'drag_lift',
  'drag_lift_bar',
  'drag_lift_t_bar',
  'drag_lift_platter',
  'drag_lift_rope',
]);
const EXCLUDED_TYPES = new Set(['zip_line']);

/**
 * Detect valley / mid / summit stations for a coordinate.
 * @param {object} params { elements, lat, lon }
 * @param {object} [deps] { fetchElevation, storage, now }
 * @returns {Promise<object>} { stations: Station[], gaps: GapInfo[], derivedMid: boolean }
 */
export async function detectStations({ elements, lat, lon }, deps = {}) {
  const gaps = [];
  const relevant = filterRelevantStations(elements || []);
  if (relevant.length === 0) {
    return { stations: [], gaps: [{ code: 'no-stations' }], derivedMid: false };
  }

  // Use the component nearest the chosen coordinate (disconnected subareas).
  const components = clusterComponents(elements || []);
  let component = null;
  let bestDist = Infinity;
  for (const comp of components) {
    let minDist = Infinity;
    for (const node of comp.nodes) {
      if (typeof node.lat !== 'number') continue;
      const d = haversineM(lat, lon, node.lat, node.lon);
      if (d < minDist) minDist = d;
    }
    if (Number.isFinite(minDist) && minDist < bestDist) {
      bestDist = minDist;
      component = comp;
    }
  }
  const otherStations = components
    .filter((c) => c !== component)
    .reduce((sum, c) => sum + c.nodes.filter((n) => (n.tags || {}).aerialway).length, 0);
  if (otherStations > 0) {
    gaps.push({ code: 'other-components', stationCount: otherStations });
  }

  const compNodes = component
    ? component.nodes.filter((n) => (n.tags || {}).aerialway)
    : relevant;
  const compWays = component ? component.ways : [];

  const terminalIds = attachStationsToLifts(compWays);
  const stations = await resolveElevations(compNodes, terminalIds, deps);

  // Deduplicate: a station node can appear in several components when it
  // is a shared node of overlapping lift ways; keep one entry per OSM node.
  const unique = [];
  const seen = new Set();
  for (const s of stations) {
    if (seen.has(s.osmNodeId)) continue;
    seen.add(s.osmNodeId);
    unique.push(s);
  }

  const withElevation = unique.filter((s) => s.elevation !== null);
  const withoutElevation = unique.filter((s) => s.elevation === null);
  if (withoutElevation.length > 0) {
    gaps.push({
      code: 'missing-elevation',
      stationCount: withoutElevation.length,
      osmNodeIds: withoutElevation.map((s) => s.osmNodeId),
    });
  }

  const { valley, summit } = selectValleySummit(withElevation, lat, lon);
  let mid = selectMidStation(withElevation, valley, summit);
  let derivedMid = false;
  if (!mid && withElevation.length > 0) {
    // No mapped intermediate station: derive one from the elevation
    // distribution and flag it (REQ-STA-02).
    mid = deriveMidStation(withElevation);
    derivedMid = mid !== null;
  }

  const result = [];
  if (valley) result.push(valley);
  if (mid) result.push(mid);
  if (summit) result.push(summit);

  if (result.length < 3) {
    gaps.push({ code: 'incomplete-stations', found: result.length });
  }

  return { stations: result, gaps, derivedMid };
}

/**
 * Filter Overpass elements to passenger-relevant aerialway nodes.
 * @param {Array} elements raw Overpass elements
 * @returns {Array} relevant station nodes
 */
export function filterRelevantStations(elements) {
  return elements.filter((el) => {
    if (el.type !== 'node') return false;
    const tags = el.tags || {};
    const type = tags.aerialway;
    if (!type) return false;
    if (EXCLUDED_TYPES.has(type)) return false;
    if (tags['aerialway:usage'] === 'industrial') return false;
    if (type === 'station') return true;
    return RELEVANT_TYPES.has(type);
  });
}

/**
 * Collect node IDs that are endpoints of at least one lift way.
 * @param {Array} ways Overpass ways with aerialway tags
 * @returns {Set<number>} terminal node IDs
 */
export function attachStationsToLifts(ways) {
  const terminalIds = new Set();
  for (const way of ways) {
    if (!(way.tags || {}).aerialway) continue;
    const nodeIds = way.nodes || [];
    if (nodeIds.length >= 2) {
      terminalIds.add(nodeIds[0]);
      terminalIds.add(nodeIds[nodeIds.length - 1]);
    }
  }
  return terminalIds;
}

/**
 * Resolve elevations: OSM `ele` tag first, then the injected elevation
 * source (Open-Meteo, cached); failures leave elevation null.
 * @param {Array} nodes relevant station nodes
 * @param {Set<number>} terminalIds
 * @param {object} deps { fetchElevation }
 * @returns {Promise<Array>} Station objects
 */
export async function resolveElevations(nodes, terminalIds, deps = {}) {
  const fetchElev = deps.fetchElevation || fetchElevation;
  const stations = [];
  for (const node of nodes) {
    const tags = node.tags || {};
    let elevation = null;
    let elevationSource = null;
    const eleTag = parseFloat(tags.ele);
    if (Number.isFinite(eleTag)) {
      elevation = Math.round(eleTag);
      elevationSource = 'osm';
    } else {
      try {
        const fetched = await fetchElev(node.lat, node.lon, deps);
        if (Number.isFinite(fetched)) {
          elevation = Math.round(fetched);
          elevationSource = 'open-meteo';
        }
      } catch {
        // Elevation unavailable: keep null, flagged via gaps.
      }
    }
    stations.push({
      id: `osm-${node.id}`,
      name: tags.name || null,
      nameGenerated: false,
      coordinate: { lat: node.lat, lon: node.lon },
      elevation,
      elevationSource,
      osmNodeId: node.id,
      manuallyAdjusted: false,
      isTerminal: terminalIds.has(node.id),
      stationType: tags['aerialway:station'] || null,
    });
  }
  return stations;
}

/**
 * Valley = lowest-elevation terminal, summit = highest; ties broken by
 * distance to the chosen coordinate. Stations without elevation are
 * excluded (reported via gaps instead).
 * @param {Array} stations stations with known elevation
 * @param {number} lat
 * @param {number} lon
 * @returns {{valley: object|null, summit: object|null}}
 */
export function selectValleySummit(stations, lat, lon) {
  const terminals = stations.filter((s) => s.isTerminal);
  const pool = terminals.length > 0 ? terminals : stations;
  if (pool.length === 0) return { valley: null, summit: null };
  const byDist = (a, b) =>
    haversineM(lat, lon, a.coordinate.lat, a.coordinate.lon) -
    haversineM(lat, lon, b.coordinate.lat, b.coordinate.lon);
  let valley = pool[0];
  let summit = pool[0];
  for (const s of pool) {
    if (s.elevation < valley.elevation ||
        (s.elevation === valley.elevation && byDist(s, valley) < 0)) {
      valley = s;
    }
    if (s.elevation > summit.elevation ||
        (s.elevation === summit.elevation && byDist(s, summit) < 0)) {
      summit = s;
    }
  }
  return { valley, summit };
}

/**
 * Mid station: a station that is neither valley nor summit whose
 * elevation is closest to the median of known elevations, preferring
 * named stations. When no such station exists, derive one from the
 * station nearest the median elevation and flag it as derived.
 * @param {Array} stations stations with known elevation
 * @param {object|null} valley
 * @param {object|null} summit
 * @returns {object|null} mid station (possibly derived)
 */
export function selectMidStation(stations, valley, summit) {
  if (stations.length < 3) return null;
  const candidates = stations.filter(
    (s) => s !== valley && s !== summit
  );
  if (candidates.length === 0) return null;

  const elevations = stations.map((s) => s.elevation).sort((a, b) => a - b);
  const median = medianOf(elevations);

  const named = candidates.filter((s) => s.name);
  const pool = named.length > 0 ? named : candidates;
  let mid = pool[0];
  for (const s of pool) {
    if (Math.abs(s.elevation - median) < Math.abs(mid.elevation - median)) {
      mid = s;
    }
  }
  return mid;
}

/**
 * Derive a mid station when no mapped intermediate station exists:
 * the station nearest the median elevation, flagged as derived with a
 * generated label.
 * @param {Array} stations stations with known elevation
 * @returns {object|null} derived mid station
 */
export function deriveMidStation(stations) {
  if (stations.length === 0) return null;
  const elevations = stations.map((s) => s.elevation).sort((a, b) => a - b);
  const median = medianOf(elevations);
  let mid = stations[0];
  for (const s of stations) {
    if (Math.abs(s.elevation - median) < Math.abs(mid.elevation - median)) {
      mid = s;
    }
  }
  return {
    ...mid,
    name: null,
    nameGenerated: true,
    derivedMid: true,
  };
}

function medianOf(sorted) {
  const n = sorted.length;
  if (n === 0) return null;
  const mid = Math.floor(n / 2);
  return n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}