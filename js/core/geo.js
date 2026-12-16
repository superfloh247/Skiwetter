/**
 * Resort identification: cluster Overpass ski-area elements into candidate
 * resorts, name them, score them against the chosen coordinate and pick
 * the best one (or flag ambiguity). Never merges independent resorts:
 * each connected component becomes its own candidate.
 */
import { CONFIG } from '../config.js';
import { fetchSkiAreaData } from '../api/overpass.js';
import { reverseGeocode } from '../api/nominatim.js';
import { cacheGet, cacheSet } from './cache.js';

const CACHE_DAYS = CONFIG.ttl.geoDays; // 30 days
const AREA_CONNECT_M = 300; // areas within 300 m of a way/area are connected
const STATION_CONNECT_M = 1000; // lift stations within 1 km cluster together

/**
 * Identify the resort for a coordinate.
 * @param {object} params { lat, lon }
 * @param {object} [deps] { fetchSkiAreaData, reverseGeocode, storage, now }
 * @returns {Promise<object>} { candidates: Candidate[], selected: Candidate|null }
 */
export async function identifyResort({ lat, lon }, deps = {}) {
  const key = `geo-resort-${lat.toFixed(3)}-${lon.toFixed(3)}`;
  const cached = cacheGet(key, deps);
  if (cached && cached.value) {
    return cached.value;
  }

  const fetchArea = deps.fetchSkiAreaData || fetchSkiAreaData;
  const geocode = deps.reverseGeocode || reverseGeocode;

  let elements = await fetchArea({ lat, lon, radiusM: CONFIG.thresholds.resortRadiusM });
  if (!elements || elements.length === 0) {
    // Expand once to 2x radius before giving up.
    elements = await fetchArea({
      lat,
      lon,
      radiusM: CONFIG.thresholds.resortRadiusM * 2,
    });
  }

  const components = clusterComponents(elements || []);
  const geoHint = await geocode(lat, lon);

  const candidates = components
    .map((component) => buildCandidate(component, lat, lon, geoHint))
    .filter((candidate) => candidate !== null)
    .sort((a, b) => b.score - a.score);

  let selected = null;
  if (candidates.length > 0) {
    const gap = CONFIG.thresholds.candidateScoreGap;
    const top = candidates[0];
    const second = candidates[1];
    const ambiguous = second && top.score > 0 &&
      (top.score - second.score) / top.score < gap;
    if (!ambiguous) {
      selected = top;
    }
  }

  const result = { candidates, selected };
  cacheSet(key, result, CACHE_DAYS * 24 * 60 * 60 * 1000, deps);
  return result;
}

/**
 * Cluster Overpass elements into connected components.
 * Nodes connect ways that share node IDs; areas (relations/ways with
 * geometry) connect to other geometry within AREA_CONNECT_M metres.
 * @param {Array} elements raw Overpass elements
 * @returns {Array} components: { nodes, ways, areas, elementIds }
 */
export function clusterComponents(elements) {
  const nodesById = new Map();
  const ways = [];
  const areas = [];

  for (const el of elements) {
    if (el.type === 'node') {
      nodesById.set(el.id, el);
    } else if (el.type === 'way') {
      const tags = el.tags || {};
      const isArea = tags.landuse === 'winter_sports' ||
        (Array.isArray(el.geometry) && el.geometry.length > 0 &&
          (tags.area === 'yes' || tags.landuse === 'winter_sports'));
      if (isArea && Array.isArray(el.geometry) && el.geometry.length > 0) {
        areas.push(el);
      } else {
        ways.push(el);
      }
    } else if (el.type === 'relation') {
      areas.push(el);
    }
  }

  // Union-find over element indices: [0..nodeCount) nodes, then ways, then areas.
  const nodeList = [...nodesById.values()];
  const parent = new Map();
  const find = (x) => {
    let root = x;
    while (parent.get(root) !== root) root = parent.get(root);
    // Path compression.
    let cur = x;
    while (cur !== root) {
      const next = parent.get(cur);
      parent.set(cur, root);
      cur = next;
    }
    return root;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  const ensure = (x) => {
    if (!parent.has(x)) parent.set(x, x);
  };

  nodeList.forEach((_, i) => ensure(i));
  ways.forEach((_, i) => ensure(nodeList.length + i));
  areas.forEach((_, i) => ensure(nodeList.length + ways.length + i));

  // Ways connect via shared node IDs.
  const wayNodeIndex = new Map(); // nodeId -> way indices
  ways.forEach((way, wi) => {
    for (const nodeId of way.nodes || []) {
      if (!wayNodeIndex.has(nodeId)) wayNodeIndex.set(nodeId, []);
      wayNodeIndex.get(nodeId).push(wi);
    }
  });
  for (const [, wiList] of wayNodeIndex) {
    for (let i = 1; i < wiList.length; i++) {
      union(nodeList.length + wiList[0], nodeList.length + wiList[i]);
    }
  }

  // Ways connect to their member nodes so that a lift way and its
  // stations always end up in the same component.
  const nodeIndexById = new Map();
  nodeList.forEach((node, i) => nodeIndexById.set(node.id, i));
  for (const [nodeId, wiList] of wayNodeIndex) {
    const ni = nodeIndexById.get(nodeId);
    if (ni === undefined) continue;
    for (const wi of wiList) {
      union(ni, nodeList.length + wi);
    }
  }

  // Lift stations that share no way (e.g. only nodes were mapped) still
  // belong to the same resort when they are close together: connect
  // aerialway stations within STATION_CONNECT_M metres of each other.
  // Single-linkage clustering (transitive closure) is intended so that
  // chains of stations across one interconnected ski area merge.
  const stationIndices = [];
  nodeList.forEach((node, i) => {
    const tags = node.tags || {};
    if (tags.aerialway && typeof node.lat === 'number') {
      stationIndices.push(i);
    }
  });
  for (let i = 0; i < stationIndices.length; i++) {
    for (let j = i + 1; j < stationIndices.length; j++) {
      const a = nodeList[stationIndices[i]];
      const b = nodeList[stationIndices[j]];
      if (haversineM(a.lat, a.lon, b.lat, b.lon) <= STATION_CONNECT_M) {
        union(stationIndices[i], stationIndices[j]);
      }
    }
  }

  // Geometry centroids for proximity connections.
  const geometryOf = (el) => {
    if (Array.isArray(el.geometry) && el.geometry.length > 0) {
      return centroid(el.geometry);
    }
    if (el.type === 'relation' && Array.isArray(el.members)) {
      const pts = el.members
        .filter((m) => m.type === 'node' && typeof m.lat === 'number')
        .map((m) => [m.lon, m.lat]);
      if (pts.length > 0) return centroid(pts);
    }
    return null;
  };

  const allGeometry = [
    ...ways.map((el, i) => ({ el, index: nodeList.length + i, kind: 'way' })),
    ...areas.map((el, i) => ({ el, index: nodeList.length + ways.length + i, kind: 'area' })),
  ];
  const centroids = allGeometry.map((g) => ({ ...g, point: geometryOf(g.el) }))
    .filter((g) => g.point !== null);

  for (let i = 0; i < centroids.length; i++) {
    for (let j = i + 1; j < centroids.length; j++) {
      const distM = haversineM(
        centroids[i].point[1], centroids[i].point[0],
        centroids[j].point[1], centroids[j].point[0]
      );
      if (distM <= AREA_CONNECT_M) {
        union(centroids[i].index, centroids[j].index);
      }
    }
  }

  // Group elements by root.
  const groups = new Map();
  const add = (root, item) => {
    if (!groups.has(root)) groups.set(root, { nodes: [], ways: [], areas: [] });
    groups.get(root).items = groups.get(root).items || [];
    groups.get(root).items.push(item);
  };
  nodeList.forEach((node, i) => add(find(i), { type: 'node', el: node }));
  ways.forEach((way, i) => add(find(nodeList.length + i), { type: 'way', el: way }));
  areas.forEach((area, i) =>
    add(find(nodeList.length + ways.length + i), { type: 'area', el: area }));

  const components = [];
  for (const group of groups.values()) {
    const nodes = group.items.filter((it) => it.type === 'node').map((it) => it.el);
    const compWays = group.items.filter((it) => it.type === 'way').map((it) => it.el);
    const compAreas = group.items.filter((it) => it.type === 'area').map((it) => it.el);
    // Drop components without any ski-relevant element.
    const relevant = nodes.some((n) => (n.tags || {}).aerialway) ||
      compWays.length > 0 || compAreas.length > 0;
    if (relevant) {
      components.push({ nodes, ways: compWays, areas: compAreas });
    }
  }
  return components;
}

/**
 * Build a candidate from a component.
 * @param {object} component
 * @param {number} lat
 * @param {number} lon
 * @param {object|null} geoHint { locality, region, country } from Nominatim
 * @returns {object|null} candidate or null when the component has no lifts
 */
function buildCandidate(component, lat, lon, geoHint) {
  const { nodes, ways, areas } = component;
  const liftWays = ways.filter((w) => (w.tags || {}).aerialway);
  const pisteWays = ways.filter((w) => (w.tags || {})['piste:type'] === 'downhill');
  const stations = nodes.filter((n) => (n.tags || {}).aerialway === 'station');

  if (liftWays.length === 0 && stations.length === 0) {
    return null; // No lift information: not a usable resort candidate.
  }

  const area = areas.find((a) => (a.tags || {}).name) || areas[0] || null;
  const namedArea = areas.find((a) => (a.tags || {}).name) || null;

  let name = null;
  let nameSource = 'generated';
  if (namedArea) {
    name = namedArea.tags.name;
    nameSource = 'osm';
  } else if (geoHint && geoHint.locality) {
    name = `Skigebiet bei ${geoHint.locality}`;
    nameSource = 'nominatim';
  }

  const candidate = {
    name,
    nameSource,
    areaGeometry: area ? extractGeometry(area) : null,
    liftCount: liftWays.length,
    pisteCount: pisteWays.length,
    stationCount: stations.length,
    containsCoordinate: area ? pointInGeometry(lat, lon, area) : false,
    score: 0,
    component: {
      nodes: nodes.map((n) => ({
        type: 'node',
        id: n.id,
        lat: n.lat,
        lon: n.lon,
        tags: n.tags || {},
      })),
      ways: liftWays.concat(pisteWays).map((w) => ({
        type: 'way',
        id: w.id,
        tags: w.tags || {},
        nodes: w.nodes || [],
        geometry: Array.isArray(w.geometry) ? w.geometry : null,
      })),
    },
  };
  candidate.score = scoreCandidate(candidate, lat, lon);
  return candidate;
}

/**
 * Score a candidate against the chosen coordinate.
 * +1.0 when the coordinate is inside an area; otherwise distance-based
 * decay (full score within 500 m, linear decay to 0 at 3 km); plus a
 * lift/piste density factor (capped).
 * @param {object} candidate
 * @param {number} lat
 * @param {number} lon
 * @returns {number} score in [0, ~1.5]
 */
export function scoreCandidate(candidate, lat, lon) {
  let score = 0;
  if (candidate.containsCoordinate) {
    score += 1.0;
  } else if (candidate.areaGeometry) {
    const distM = distanceToGeometryM(lat, lon, candidate.areaGeometry);
    if (distM <= 500) {
      score += 1.0;
    } else if (distM < 3000) {
      score += Math.max(0, 1.0 - (distM - 500) / 2500);
    }
  } else {
    // No area geometry: score by nearest lift station proximity.
    let minDistM = Infinity;
    for (const node of candidate.component.nodes) {
      if (typeof node.lat !== 'number') continue;
      const d = haversineM(lat, lon, node.lat, node.lon);
      if (d < minDistM) minDistM = d;
    }
    if (Number.isFinite(minDistM)) {
      if (minDistM <= 500) score += 0.9;
      else if (minDistM < 3000) score += Math.max(0, 0.9 - (minDistM - 500) / 2500 * 0.9);
    }
  }
  // Density factor: lifts + pistes, capped at 0.5.
  const density = Math.min(0.5, (candidate.liftCount + candidate.pisteCount) * 0.02);
  return Math.round((score + density) * 1000) / 1000;
}

function extractGeometry(el) {
  if (Array.isArray(el.geometry) && el.geometry.length > 0) {
    return el.geometry.map((p) => [p.lat, p.lon]);
  }
  if (el.type === 'relation' && Array.isArray(el.members)) {
    return el.members
      .filter((m) => m.type === 'node' && typeof m.lat === 'number')
      .map((m) => [m.lat, m.lon]);
  }
  return null;
}

function centroid(points) {
  let lat = 0;
  let lon = 0;
  for (const p of points) {
    // Overpass geometry points are [lon, lat].
    lon += p[0];
    lat += p[1];
  }
  return [lon / points.length, lat / points.length];
}

function pointInGeometry(lat, lon, el) {
  const ring = extractGeometry(el);
  if (!ring || ring.length < 3) return false;
  return pointInPolygon(lat, lon, ring);
}

function pointInPolygon(lat, lon, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [yi, xi] = ring[i];
    const [yj, xj] = ring[j];
    const intersect = ((xi > lon) !== (xj > lon)) &&
      (lat < ((yj - yi) * (lon - xi)) / (xj - xi) + yi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function distanceToGeometryM(lat, lon, ring) {
  let min = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const d = haversineM(lat, lon, ring[i][0], ring[i][1]);
    if (d < min) min = d;
  }
  return min;
}

function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}