/**
 * Unit tests for the core domain modules: pure functions and injected
 * dependencies. Inputs are synthetic and built in this file; expected values
 * are derived from those inputs, never from real resort or station names.
 * No network access happens here — every client call is injected.
 */
import { test } from 'node:test';
import assert from 'node:assert';

import { clusterComponents, scoreCandidate } from '../js/core/geo.js';
import {
  attachStationsToLifts,
  deriveMidStation,
  detectStations,
  filterRelevantStations,
  haversineM,
  resolveElevations,
  selectMidStation,
  selectValleySummit,
} from '../js/core/stations.js';
import {
  aggregateDailySnowfall,
  freshSnowWindowCm,
  medianFreezingLevel,
  processForecast,
  WEATHER_SEVERITY,
  weatherGroup,
  windowIcon,
} from '../js/core/forecast.js';
import { fetchStationSnow, isFresh, SOURCE_LABELS } from '../js/core/snow.js';
import { CACHE_PREFIX, cacheGet, cacheGetStale, cacheSet } from '../js/core/cache.js';
import {
  loadFavorites,
  removeFavorite,
  renameFavorite,
  reorderFavorites,
  requestPersistentStorage,
  saveFavorite,
  SCHEMA_VERSION,
  STORAGE_KEY,
  updateFavoriteCoordinate,
  updateStationCoords,
} from '../js/core/store.js';
import { CONFIG } from '../js/config.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';
import { installGlobals, makeFakeClock, makeFakeStorage } from './helpers.js';

/** Reference latitude used for synthetic coordinates (alpine range). */
const BASE_LAT = 47.1455;
const BASE_LON = 9.75989;

/** Longitude that is `meters` east of `lon0` at latitude `lat`. */
function lonEast(lat, lon0, meters) {
  const metresPerDegree = 111320 * Math.cos((lat * Math.PI) / 180);
  return lon0 + meters / metresPerDegree;
}

/** Latitude that is `meters` north of `lat0`. */
function latNorth(lat0, meters) {
  return lat0 + meters / 111320;
}

/** Square area geometry centred on (centerLat, centerLon), Overpass [lon, lat] pairs. */
function squareGeometry(centerLat, centerLon, halfM = 100) {
  const dLat = halfM / 111320;
  const dLon = halfM / (111320 * Math.cos((centerLat * Math.PI) / 180));
  return [
    [centerLon - dLon, centerLat - dLat],
    [centerLon + dLon, centerLat - dLat],
    [centerLon + dLon, centerLat + dLat],
    [centerLon - dLon, centerLat + dLat],
  ];
}

function node(id, lat, lon, tags = {}) {
  return { type: 'node', id, lat, lon, tags };
}

function way(id, nodeIds, tags = {}, geometry = null) {
  const el = { type: 'way', id, nodes: nodeIds, tags };
  if (geometry) el.geometry = geometry;
  return el;
}

function relation(id, members, tags = {}) {
  return { type: 'relation', id, members, tags };
}

function componentSizes(components) {
  return components
    .map((c) => c.nodes.length + c.ways.length + c.areas.length)
    .sort((a, b) => b - a);
}

// ---------------------------------------------------------------------------
// clusterComponents
// ---------------------------------------------------------------------------

test('clusterComponents merges lift ways with their station nodes', () => {
  const elements = [
    node(1, BASE_LAT, BASE_LON, { aerialway: 'station' }),
    node(2, latNorth(BASE_LAT, 400), BASE_LON, { aerialway: 'station' }),
    node(3, latNorth(BASE_LAT, 900), BASE_LON, { aerialway: 'station' }),
    way(10, [1, 2, 3], { aerialway: 'gondola' }),
  ];

  const components = clusterComponents(elements);
  assert.strictEqual(components.length, 1, 'one lift line and its stations form one component');
  assert.strictEqual(components[0].nodes.length, 3);
  assert.strictEqual(components[0].ways.length, 1);
  assert.strictEqual(components[0].areas.length, 0);
});

test('clusterComponents merges stations within 1 km but not beyond', () => {
  const near = lonEast(BASE_LAT, BASE_LON, 600);
  const far = lonEast(BASE_LAT, near, 2500);

  // Sanity-check the synthetic geometry before asserting on the clustering.
  assert.ok(Math.abs(haversineM(BASE_LAT, BASE_LON, BASE_LAT, near) - 600) < 5);
  assert.ok(haversineM(BASE_LAT, near, BASE_LAT, far) > 1000);
  assert.ok(haversineM(BASE_LAT, BASE_LON, BASE_LAT, far) > 1000);

  const elements = [
    node(1, BASE_LAT, BASE_LON, { aerialway: 'station' }),
    node(2, BASE_LAT, near, { aerialway: 'station' }),
    node(3, BASE_LAT, far, { aerialway: 'station' }),
  ];

  const components = clusterComponents(elements);
  assert.strictEqual(components.length, 2, 'two independent resorts stay independent');
  assert.deepStrictEqual(componentSizes(components), [2, 1]);
});

test('clusterComponents connects areas within 300 m of each other', () => {
  const closeArea = way(20, [], { landuse: 'winter_sports' }, squareGeometry(BASE_LAT, BASE_LON));
  const nearArea = way(
    21,
    [],
    { landuse: 'winter_sports' },
    squareGeometry(BASE_LAT, lonEast(BASE_LAT, BASE_LON, 200))
  );
  const farArea = way(
    22,
    [],
    { landuse: 'winter_sports' },
    squareGeometry(BASE_LAT, lonEast(BASE_LAT, BASE_LON, 1500))
  );

  const close = clusterComponents([closeArea, nearArea]);
  assert.strictEqual(close.length, 1);
  assert.strictEqual(close[0].areas.length, 2);
  assert.strictEqual(close[0].ways.length, 0, 'winter_sports ways are classified as areas');

  const separated = clusterComponents([closeArea, farArea]);
  assert.strictEqual(separated.length, 2, 'areas 1.5 km apart are separate resorts');
  assert.deepStrictEqual(componentSizes(separated), [1, 1]);
});

test('clusterComponents drops components without ski-relevant elements', () => {
  const plainNode = node(30, BASE_LAT, BASE_LON, { amenity: 'parking' });
  assert.deepStrictEqual(clusterComponents([plainNode]), [], 'a lone non-lift node is dropped');

  assert.deepStrictEqual(clusterComponents([]), [], 'no elements produce no components');

  // A way carrying no aerialway or winter_sports tag is still reported as a way,
  // so its component survives; only node-only components need a lift tag.
  const untaggedWay = way(31, [30], { highway: 'service' });
  const kept = clusterComponents([plainNode, untaggedWay]);
  assert.strictEqual(kept.length, 1);
  assert.strictEqual(kept[0].ways.length, 1);
  assert.strictEqual(kept[0].nodes.length, 1);
});

test('clusterComponents treats relations as areas', () => {
  const members = [
    { type: 'node', ref: 40, lat: BASE_LAT, lon: BASE_LON },
    { type: 'node', ref: 41, lat: latNorth(BASE_LAT, 300), lon: BASE_LON },
    { type: 'node', ref: 42, lat: latNorth(BASE_LAT, 300), lon: lonEast(BASE_LAT, BASE_LON, 300) },
    { type: 'way', ref: 43 },
  ];
  const components = clusterComponents([
    relation(44, members, { type: 'boundary', name: 'Test Area' }),
  ]);

  assert.strictEqual(components.length, 1);
  assert.strictEqual(components[0].areas.length, 1);
  assert.strictEqual(components[0].areas[0].type, 'relation');
  assert.strictEqual(components[0].nodes.length, 0, 'relation members are not separate nodes');
});

// ---------------------------------------------------------------------------
// scoreCandidate
// ---------------------------------------------------------------------------

function candidate(overrides) {
  return {
    name: null,
    nameSource: 'generated',
    areaGeometry: null,
    liftCount: 0,
    pisteCount: 0,
    stationCount: 0,
    containsCoordinate: false,
    score: 0,
    component: { nodes: [], ways: [] },
    ...overrides,
  };
}

test('scoreCandidate rewards coordinate containment', () => {
  const inside = candidate({ containsCoordinate: true });
  assert.strictEqual(scoreCandidate(inside, BASE_LAT, BASE_LON), 1);
});

test('scoreCandidate decays linearly with distance to area geometry', () => {
  const ring = squareGeometry(BASE_LAT, BASE_LON, 150).map(([lon, lat]) => [lat, lon]);
  const near = candidate({ areaGeometry: ring });
  const far = candidate({ areaGeometry: ring });

  const nearLon = lonEast(BASE_LAT, BASE_LON, 300);
  const farLon = lonEast(BASE_LAT, BASE_LON, 2000);

  const nearScore = scoreCandidate(near, BASE_LAT, nearLon);
  const farScore = scoreCandidate(far, BASE_LAT, farLon);

  assert.strictEqual(nearScore, 1, 'within 500 m of the geometry scores the full distance factor');
  assert.ok(farScore > 0 && farScore < 1, `partial score expected, got ${farScore}`);
  assert.ok(nearScore > farScore);
  assert.ok(Math.abs(farScore - (1 - (2000 - 500) / 2500)) < 0.1, `decay is linear: ${farScore}`);
});

test('scoreCandidate falls back to nearest station when no geometry', () => {
  const closeNode = { id: 50, lat: BASE_LAT, lon: lonEast(BASE_LAT, BASE_LON, 400) };
  const farNode = { id: 51, lat: BASE_LAT, lon: lonEast(BASE_LAT, BASE_LON, 3200) };
  assert.ok(haversineM(BASE_LAT, BASE_LON, farNode.lat, farNode.lon) >= 3000);

  const closeScore = scoreCandidate(
    candidate({ component: { nodes: [closeNode] } }),
    BASE_LAT,
    BASE_LON
  );
  const farScore = scoreCandidate(
    candidate({ component: { nodes: [farNode] } }),
    BASE_LAT,
    BASE_LON
  );

  assert.ok(closeScore > 0, `400 m station must score, got ${closeScore}`);
  assert.strictEqual(farScore, 0, 'stations at or beyond 3 km score nothing');
});

test('scoreCandidate caps the density factor at 0.5', () => {
  const crowded = candidate({
    containsCoordinate: true,
    liftCount: 100,
    pisteCount: 100,
  });
  assert.strictEqual(scoreCandidate(crowded, BASE_LAT, BASE_LON), 1.5);

  const modest = candidate({ containsCoordinate: true, liftCount: 10, pisteCount: 10 });
  assert.strictEqual(scoreCandidate(modest, BASE_LAT, BASE_LON), 1.4);
});

// ---------------------------------------------------------------------------
// filterRelevantStations / attachStationsToLifts
// ---------------------------------------------------------------------------

const PASSENGER_TYPES = [
  'station',
  'gondola',
  'cable_car',
  'chair_lift',
  'drag_lift',
  'drag_lift_bar',
  'drag_lift_t_bar',
  'drag_lift_platter',
  'drag_lift_rope',
];

test('filterRelevantStations keeps every passenger-relevant aerialway type', () => {
  const elements = PASSENGER_TYPES.map((type, i) =>
    node(100 + i, latNorth(BASE_LAT, i * 100), BASE_LON, { aerialway: type })
  );

  const kept = filterRelevantStations(elements);
  assert.strictEqual(kept.length, PASSENGER_TYPES.length);
  assert.deepStrictEqual(
    kept.map((n) => n.tags.aerialway),
    PASSENGER_TYPES,
    'every supported type survives in input order'
  );
  assert.ok(kept.every((n) => n.type === 'node'));
});

test('filterRelevantStations excludes zip_line and non-passenger types', () => {
  const elements = [
    node(200, BASE_LAT, BASE_LON, { aerialway: 'zip_line' }),
    node(201, BASE_LAT, BASE_LON, { aerialway: 'shop' }),
    node(202, BASE_LAT, BASE_LON, { aerialway: 'mass_conveyance' }),
    node(203, BASE_LAT, BASE_LON, { aerialway: 'power' }),
    node(204, BASE_LAT, BASE_LON, { amenity: 'cafe' }),
  ];

  assert.deepStrictEqual(filterRelevantStations(elements), [], 'no passenger lift node present');
});

test('filterRelevantStations excludes industrial usage', () => {
  const industrial = node(300, BASE_LAT, BASE_LON, {
    aerialway: 'station',
    'aerialway:usage': 'industrial',
  });
  const passenger = node(301, BASE_LAT, lonEast(BASE_LAT, BASE_LON, 200), {
    aerialway: 'station',
  });

  const kept = filterRelevantStations([industrial, passenger]);
  assert.strictEqual(kept.length, 1);
  assert.strictEqual(kept[0].id, 301, 'station without usage tag survives');
});

test('filterRelevantStations ignores non-node elements', () => {
  const elements = [
    way(400, [1, 2], { aerialway: 'gondola' }),
    relation(401, [{ type: 'node', ref: 1 }], { aerialway: 'chair_lift' }),
    node(402, BASE_LAT, BASE_LON, { aerialway: 'chair_lift' }),
  ];

  const kept = filterRelevantStations(elements);
  assert.strictEqual(kept.length, 1);
  assert.strictEqual(kept[0].type, 'node');
});

test('attachStationsToLifts returns only way endpoints', () => {
  const terminals = attachStationsToLifts([
    way(500, [10, 11, 12, 13], { aerialway: 'gondola' }),
  ]);
  assert.ok(terminals instanceof Set);
  assert.deepStrictEqual([...terminals].sort((a, b) => a - b), [10, 13]);
});

test('attachStationsToLifts unions endpoints across multiple ways', () => {
  const terminals = attachStationsToLifts([
    way(501, [20, 21], { aerialway: 'chair_lift' }),
    way(502, [21, 22], { aerialway: 'gondola' }),
  ]);
  assert.deepStrictEqual([...terminals].sort((a, b) => a - b), [20, 21, 22]);
});

test('attachStationsToLifts ignores ways without aerialway tags and single-node ways', () => {
  const terminals = attachStationsToLifts([
    way(503, [30, 31], { highway: 'path' }),
    way(504, [32], { aerialway: 'drag_lift' }),
    way(505, [], { aerialway: 'gondola' }),
  ]);
  assert.strictEqual(terminals.size, 0);
});

// ---------------------------------------------------------------------------
// selectValleySummit / selectMidStation / deriveMidStation
// ---------------------------------------------------------------------------

/** Station shape as produced by `resolveElevations()`. */
function station(id, elevation, lat, lon, opts = {}) {
  return {
    id: `osm-${id}`,
    name: opts.name ?? null,
    nameGenerated: opts.nameGenerated ?? false,
    coordinate: { lat, lon },
    elevation,
    elevationSource: opts.elevationSource ?? 'osm',
    osmNodeId: id,
    manuallyAdjusted: false,
    isTerminal: opts.isTerminal ?? true,
    stationType: opts.stationType ?? null,
  };
}

/** Median of the given elevations, mirroring the module's own formula. */
function medianOf(elevations) {
  const sorted = [...elevations].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Station whose elevation is closest to the median; ties keep input order. */
function nearestToMedian(stations) {
  const median = medianOf(stations.map((s) => s.elevation));
  let best = stations[0];
  for (const s of stations) {
    if (Math.abs(s.elevation - median) < Math.abs(best.elevation - median)) {
      best = s;
    }
  }
  return best;
}

test('selectValleySummit picks lowest and highest elevation', () => {
  const stations = [
    station(600, 1200, BASE_LAT, BASE_LON),
    station(601, 900, BASE_LAT, lonEast(BASE_LAT, BASE_LON, 300)),
    station(602, 2100, latNorth(BASE_LAT, 1500), BASE_LON),
  ];

  const { valley, summit } = selectValleySummit(stations, BASE_LAT, BASE_LON);
  assert.strictEqual(valley.elevation, 900);
  assert.strictEqual(summit.elevation, 2100);
  assert.strictEqual(valley.osmNodeId, 601);
  assert.strictEqual(summit.osmNodeId, 602);
});

test('selectValleySummit breaks elevation ties by distance', () => {
  const near = station(700, 1200, BASE_LAT, BASE_LON);
  const far = station(701, 1200, BASE_LAT, lonEast(BASE_LAT, BASE_LON, 2000));
  assert.ok(haversineM(BASE_LAT, BASE_LON, far.coordinate.lat, far.coordinate.lon) > 1000);

  const singleLevel = selectValleySummit([far, near], BASE_LAT, BASE_LON);
  assert.strictEqual(singleLevel.valley, near, 'nearest station wins the valley tie');
  assert.strictEqual(singleLevel.summit, near, 'nearest station wins the summit tie');

  const withSummit = selectValleySummit(
    [far, near, station(702, 2100, latNorth(BASE_LAT, 1200), BASE_LON)],
    BASE_LAT,
    BASE_LON
  );
  assert.strictEqual(withSummit.valley, near, 'lowest level resolves to the nearer station');
  assert.strictEqual(withSummit.summit.elevation, 2100);
});

test('selectValleySummit falls back to the full pool when no terminals exist', () => {
  const stations = [
    station(800, 1000, BASE_LAT, BASE_LON, { isTerminal: false }),
    station(801, 1800, latNorth(BASE_LAT, 900), BASE_LON, { isTerminal: false }),
  ];

  const { valley, summit } = selectValleySummit(stations, BASE_LAT, BASE_LON);
  assert.strictEqual(valley?.elevation, 1000);
  assert.strictEqual(summit?.elevation, 1800);
  assert.ok(valley && summit, 'non-empty pool never yields null');
});

test('selectValleySummit returns null for an empty pool', () => {
  assert.deepStrictEqual(selectValleySummit([], BASE_LAT, BASE_LON), {
    valley: null,
    summit: null,
  });
});

test('selectMidStation picks the station nearest the median elevation', () => {
  const stations = [
    station(900, 900, BASE_LAT, BASE_LON),
    station(901, 1100, BASE_LAT, lonEast(BASE_LAT, BASE_LON, 400)),
    station(902, 1500, BASE_LAT, lonEast(BASE_LAT, BASE_LON, 900)),
    station(903, 1800, latNorth(BASE_LAT, 1000), BASE_LON),
    station(904, 2100, latNorth(BASE_LAT, 1600), BASE_LON),
  ];

  const { valley, summit } = selectValleySummit(stations, BASE_LAT, BASE_LON);
  const mid = selectMidStation(stations, valley, summit);

  const median = medianOf(stations.map((s) => s.elevation));
  assert.strictEqual(median, 1500, 'odd station count gives the middle elevation');
  assert.strictEqual(mid.elevation, 1500);
  assert.strictEqual(mid.osmNodeId, 902);
  assert.notStrictEqual(mid, valley);
  assert.notStrictEqual(mid, summit);

  // Even counts put the median exactly between the two middle stations, so both
  // candidates tie and the module keeps the first one in input order.
  const four = stations.slice(0, 4);
  const fourPick = selectValleySummit(four, BASE_LAT, BASE_LON);
  const midFour = selectMidStation(four, fourPick.valley, fourPick.summit);
  const medianFour = medianOf(four.map((s) => s.elevation));
  assert.strictEqual(medianFour, 1300);
  assert.strictEqual(midFour.elevation, 1100, 'median tie resolves to the first candidate');
  assert.strictEqual(
    Math.abs(midFour.elevation - medianFour),
    Math.abs(1500 - medianFour),
    'both intermediate stations are equally close to the median'
  );
});

test('selectMidStation prefers named candidates over unnamed ones', () => {
  const valley = station(1000, 900, BASE_LAT, BASE_LON, { name: 'Tal' });
  const summit = station(1001, 2100, latNorth(BASE_LAT, 1500), BASE_LON, { name: 'Gipfel' });
  const unnamed = station(1002, 1400, BASE_LAT, lonEast(BASE_LAT, BASE_LON, 500));
  const named = station(1003, 1400, BASE_LAT, lonEast(BASE_LAT, BASE_LON, 1200), { name: 'Mittel' });

  const stations = [valley, unnamed, named, summit];
  const median = medianOf(stations.map((s) => s.elevation));
  assert.strictEqual(median, 1400);
  assert.strictEqual(
    Math.abs(unnamed.elevation - median),
    Math.abs(named.elevation - median),
    'both candidates are equally close to the median, so only the name can decide'
  );

  const mid = selectMidStation(stations, valley, summit);
  assert.strictEqual(mid.osmNodeId, 1003, 'named candidate wins over the unnamed one');
  assert.strictEqual(mid.name, 'Mittel');

  // Without any named candidate the nearest-to-median station is returned.
  const unnamedOnly = [valley, unnamed, station(1004, 1700, BASE_LAT, lonEast(BASE_LAT, BASE_LON, 1400)), summit];
  const fallback = selectMidStation(unnamedOnly, valley, summit);
  assert.strictEqual(fallback.name, null);
  assert.strictEqual(fallback.osmNodeId, 1002, 'first unnamed candidate nearest the median');
});

test('selectMidStation returns null when fewer than three stations exist', () => {
  const two = [
    station(1100, 900, BASE_LAT, BASE_LON),
    station(1101, 1500, latNorth(BASE_LAT, 800), BASE_LON),
  ];
  assert.strictEqual(selectMidStation(two, two[0], two[1]), null);

  // Three entries that are all valley or summit duplicates leave no candidate.
  const dup = station(1102, 1000, BASE_LAT, BASE_LON);
  const dupSummit = station(1103, 1500, latNorth(BASE_LAT, 900), BASE_LON);
  const duplicates = [dup, dup, dupSummit];
  assert.strictEqual(duplicates.length, 3);
  assert.strictEqual(selectMidStation(duplicates, dup, dupSummit), null);
});

test('deriveMidStation flags a generated mid station', () => {
  const lower = station(1200, 900, BASE_LAT, BASE_LON, { name: 'Tal' });
  const upper = station(1201, 1200, latNorth(BASE_LAT, 700), BASE_LON, { name: 'Berg' });

  const derived = deriveMidStation([lower, upper]);
  assert.strictEqual(derived.derivedMid, true);
  assert.strictEqual(derived.nameGenerated, true);
  assert.strictEqual(derived.name, null, 'generated label replaces the mapped name');
  assert.strictEqual(derived.elevation, lower.elevation, 'ties keep the first station');
  assert.deepStrictEqual(derived.coordinate, lower.coordinate);
  assert.strictEqual(derived.osmNodeId, 1200);

  // Unambiguous case: the middle station is exactly the median.
  const three = [
    station(1202, 900, BASE_LAT, BASE_LON),
    station(1203, 1500, BASE_LAT, lonEast(BASE_LAT, BASE_LON, 500)),
    station(1204, 2100, latNorth(BASE_LAT, 1400), BASE_LON),
  ];
  assert.strictEqual(deriveMidStation(three).osmNodeId, 1203);
});

test('deriveMidStation returns null for an empty list', () => {
  assert.strictEqual(deriveMidStation([]), null);
});

// ---------------------------------------------------------------------------
// resolveElevations / detectStations gaps
// ---------------------------------------------------------------------------

function elevationDeps(result) {
  const calls = [];
  return {
    calls,
    deps: {
      fetchElevation: (lat, lon) => {
        calls.push({ lat, lon });
        if (result instanceof Error) throw result;
        return result;
      },
      storage: makeFakeStorage(),
      now: makeFakeClock(),
    },
  };
}

test('resolveElevations prefers the OSM ele tag', async () => {
  const { calls, deps } = elevationDeps(1189);
  const nodes = [node(1300, BASE_LAT, BASE_LON, { aerialway: 'station', ele: '1450' })];

  const stations = await resolveElevations(nodes, new Set([1300]), deps);
  assert.strictEqual(stations[0].elevation, 1450);
  assert.strictEqual(stations[0].elevationSource, 'osm');
  assert.strictEqual(calls.length, 0, 'the elevation source must not be consulted');
});

test('resolveElevations rounds fractional ele values', async () => {
  const { deps } = elevationDeps(1189);
  const nodes = [node(1301, BASE_LAT, BASE_LON, { aerialway: 'station', ele: '1450.6' })];

  const stations = await resolveElevations(nodes, new Set(), deps);
  assert.strictEqual(stations[0].elevation, 1451);
  assert.strictEqual(stations[0].elevationSource, 'osm');
});

test('resolveElevations uses the injected elevation source', async () => {
  const { calls, deps } = elevationDeps(1189.0);
  const nodes = [node(1302, BASE_LAT, BASE_LON, { aerialway: 'station' })];

  const stations = await resolveElevations(nodes, new Set([1302]), deps);
  assert.strictEqual(stations[0].elevation, 1189);
  assert.strictEqual(stations[0].elevationSource, 'open-meteo');
  assert.deepStrictEqual(calls, [{ lat: BASE_LAT, lon: BASE_LON }]);
});

test('resolveElevations leaves elevation null when the source fails', async () => {
  const { deps } = elevationDeps(new Error('elevation endpoint unavailable'));
  const nodes = [node(1303, BASE_LAT, BASE_LON, { aerialway: 'station' })];

  const stations = await resolveElevations(nodes, new Set([1303]), deps);
  assert.strictEqual(stations.length, 1, 'a station without elevation is still returned');
  assert.strictEqual(stations[0].elevation, null);
  assert.strictEqual(stations[0].elevationSource, null);
  assert.strictEqual(stations[0].isTerminal, true);
});

test('resolveElevations rejects non-finite elevation values', async () => {
  for (const value of [NaN, undefined, null, 'abc']) {
    const { deps } = elevationDeps(value);
    const stations = await resolveElevations(
      [node(1304, BASE_LAT, BASE_LON, { aerialway: 'station' })],
      new Set(),
      deps
    );
    assert.strictEqual(stations[0].elevation, null, `value ${String(value)} must not be used`);
    assert.strictEqual(stations[0].elevationSource, null);
  }
});

test('resolveElevations marks terminals from the way endpoint set', async () => {
  const { deps } = elevationDeps(1200);
  const nodes = [
    node(1305, BASE_LAT, BASE_LON, { aerialway: 'station' }),
    node(1306, latNorth(BASE_LAT, 800), BASE_LON, { aerialway: 'station' }),
    node(1307, latNorth(BASE_LAT, 1600), BASE_LON, { aerialway: 'station' }),
  ];

  const stations = await resolveElevations(nodes, new Set([1305, 1307]), deps);
  assert.deepStrictEqual(
    stations.map((s) => [s.osmNodeId, s.isTerminal]),
    [[1305, true], [1306, false], [1307, true]]
  );
});

test('resolveElevations keeps name null for unnamed nodes', async () => {
  const { deps } = elevationDeps(1200);
  const stations = await resolveElevations(
    [node(1308, BASE_LAT, BASE_LON, { aerialway: 'station' })],
    new Set(),
    deps
  );
  assert.strictEqual(stations[0].name, null);
  assert.strictEqual(stations[0].nameGenerated, false);
  assert.strictEqual(stations[0].id, 'osm-1308');
  assert.strictEqual(stations[0].manuallyAdjusted, false);
  assert.strictEqual(stations[0].stationType, null);

  const named = await resolveElevations(
    [node(1309, BASE_LAT, BASE_LON, { aerialway: 'station', name: 'Bergstation', 'aerialway:station': 'top' })],
    new Set(),
    deps
  );
  assert.strictEqual(named[0].name, 'Bergstation');
  assert.strictEqual(named[0].stationType, 'top');
});

test('detectStations reports missing-elevation with the offending node ids', async () => {
  const { deps } = elevationDeps(new Error('elevation endpoint unavailable'));
  const elements = [
    node(1400, BASE_LAT, BASE_LON, { aerialway: 'station', ele: '1180' }),
    node(1401, BASE_LAT, lonEast(BASE_LAT, BASE_LON, 700), { aerialway: 'station' }),
  ];

  const result = await detectStations({ elements, lat: BASE_LAT, lon: BASE_LON }, deps);
  const gap = result.gaps.find((g) => g.code === 'missing-elevation');
  assert.ok(gap, 'missing-elevation gap must be reported');
  assert.strictEqual(gap.stationCount, 1);
  assert.deepStrictEqual(gap.osmNodeIds, [1401]);
  assert.ok(result.stations.every((s) => s.elevation !== null));
});

test('detectStations reports a station shared by two lift ways only once', async () => {
  const { deps } = elevationDeps(1200);
  const shared = node(1500, BASE_LAT, BASE_LON, { aerialway: 'station', ele: '1100' });
  const elements = [
    shared,
    node(1501, latNorth(BASE_LAT, 600), BASE_LON, { aerialway: 'station', ele: '1500' }),
    node(1502, latNorth(BASE_LAT, 600), lonEast(BASE_LAT, BASE_LON, 900), { aerialway: 'station', ele: '1400' }),
    way(1510, [1500, 1501], { aerialway: 'gondola' }),
    way(1511, [1500, 1502], { aerialway: 'chair_lift' }),
  ];

  const result = await detectStations({ elements, lat: BASE_LAT, lon: BASE_LON }, deps);
  const ids = result.stations.map((s) => s.osmNodeId);
  assert.strictEqual(ids.filter((id) => id === 1500).length, 1, 'shared node appears once');
  assert.strictEqual(new Set(ids).size, ids.length, 'no duplicate station entries');
});

test('detectStations reports incomplete-stations when fewer than three stations are available', async () => {
  const { deps } = elevationDeps(new Error('elevation endpoint unavailable'));
  const elements = [
    node(1600, BASE_LAT, BASE_LON, { aerialway: 'station' }),
    node(1601, BASE_LAT, lonEast(BASE_LAT, BASE_LON, 500), { aerialway: 'station' }),
  ];

  const result = await detectStations({ elements, lat: BASE_LAT, lon: BASE_LON }, deps);
  assert.strictEqual(result.stations.length, 0, 'no elevation means no selectable station');
  const gap = result.gaps.find((g) => g.code === 'incomplete-stations');
  assert.ok(gap, 'incomplete-stations gap must be reported');
  assert.strictEqual(gap.found, result.stations.length);
  assert.strictEqual(result.derivedMid, false);
});

test('detectStations flags a derived mid station when no intermediate station is mapped', async () => {
  const { deps } = elevationDeps(1200);
  const elements = [
    node(1610, BASE_LAT, BASE_LON, { aerialway: 'station', ele: '1000' }),
    node(1611, latNorth(BASE_LAT, 1200), BASE_LON, { aerialway: 'station', ele: '1800' }),
    way(1620, [1610, 1611], { aerialway: 'gondola' }),
  ];

  const result = await detectStations({ elements, lat: BASE_LAT, lon: BASE_LON }, deps);
  assert.strictEqual(result.derivedMid, true);
  assert.strictEqual(result.stations.length, 3);
  assert.strictEqual(result.gaps.find((g) => g.code === 'incomplete-stations'), undefined);
  const mid = result.stations.find((s) => s.derivedMid);
  assert.ok(mid);
  assert.strictEqual(mid.name, null);
  assert.strictEqual(mid.nameGenerated, true);
});

test('detectStations returns the no-stations gap for irrelevant elements', async () => {
  const { deps } = elevationDeps(1200);
  const elements = [
    node(1700, BASE_LAT, BASE_LON, { aerialway: 'zip_line' }),
    node(1701, BASE_LAT, BASE_LON, { aerialway: 'shop' }),
    way(1702, [1700, 1701], { aerialway: 'zip_line' }),
  ];

  const result = await detectStations({ elements, lat: BASE_LAT, lon: BASE_LON }, deps);
  assert.strictEqual(result.gaps[0].code, 'no-stations');
  assert.strictEqual(result.stations.length, 0);
  assert.strictEqual(result.derivedMid, false);
});

// ---------------------------------------------------------------------------
// Forecast aggregation and weather grouping
// ---------------------------------------------------------------------------

/** Normalized hourly entry as produced by the Open-Meteo client. */
function hour(time, weatherCode = 0, snowfallCm = 0, freezingLevelM = null) {
  const h = { time, temperature: 0, snowfallCm, weatherCode };
  if (freezingLevelM !== null) h.freezingLevelM = freezingLevelM;
  return h;
}

/** Hourly entries for one local day, one per hour from 00:00 to 23:00. */
function dayHours(date, perHour, weatherCode = 0) {
  return Array.from({ length: 24 }, (_, h) =>
    hour(`${date}T${String(h).padStart(2, '0')}:00`, weatherCode, perHour)
  );
}

test('aggregateDailySnowfall sums hourly snowfall and rounds to one decimal', () => {
  const hours = [
    hour('2026-12-07T00:00', 71, 0.1),
    hour('2026-12-07T01:00', 71, 0.2),
    hour('2026-12-07T02:00', 71, 0.35),
  ];
  assert.strictEqual(aggregateDailySnowfall(hours), 0.7);

  const dirty = [
    hour('2026-12-07T03:00', 71, 0.4),
    hour('2026-12-07T04:00', 71, NaN),
    hour('2026-12-07T05:00', 71, '2'),
    hour('2026-12-07T06:00', 71, undefined),
    { time: '2026-12-07T07:00' },
  ];
  assert.strictEqual(aggregateDailySnowfall(dirty), 0.4, 'non-numeric values are ignored');
  assert.strictEqual(aggregateDailySnowfall([]), 0);
});

test('aggregateDailySnowfall ignores rain-only hours', () => {
  const hours = [
    hour('2026-12-07T08:00', 61, 0),
    hour('2026-12-07T09:00', 80, 0),
    hour('2026-12-07T10:00', 56, 0),
  ];
  assert.strictEqual(aggregateDailySnowfall(hours), 0);
});

test('medianFreezingLevel returns the median and null for empty input', () => {
  assert.strictEqual(medianFreezingLevel([
    hour('2026-12-07T06:00', 0, 0, 1000),
    hour('2026-12-07T07:00', 0, 0, 1400),
    hour('2026-12-07T08:00', 0, 0, 1200),
  ]), 1200, 'odd count returns the middle value');

  assert.strictEqual(medianFreezingLevel([
    hour('2026-12-07T06:00', 0, 0, 1000),
    hour('2026-12-07T07:00', 0, 0, 1400),
    hour('2026-12-07T08:00', 0, 0, 1200),
    hour('2026-12-07T09:00', 0, 0, 1500),
  ]), 1300, 'even count returns the rounded mean of the two middle values');

  assert.strictEqual(medianFreezingLevel([hour('2026-12-07T06:00', 0, 0)]), null);
  assert.strictEqual(medianFreezingLevel([]), null);
  assert.strictEqual(
    medianFreezingLevel([hour('2026-12-07T06:00', 0, 0, NaN)]),
    null,
    'non-finite freezing levels are ignored'
  );
});

test('weatherGroup maps WMO codes to severity groups', () => {
  assert.strictEqual(weatherGroup(0), 'sunny');
  assert.strictEqual(weatherGroup(1), 'mostlySunny');
  assert.strictEqual(weatherGroup(2), 'partlyCloudy');
  assert.strictEqual(weatherGroup(3), 'overcast');
  assert.strictEqual(weatherGroup(45), 'fog');
  assert.strictEqual(weatherGroup(48), 'fog');
  assert.strictEqual(weatherGroup(51), 'rain');
  assert.strictEqual(weatherGroup(67), 'rain');
  assert.strictEqual(weatherGroup(71), 'snow');
  assert.strictEqual(weatherGroup(77), 'snow');
  assert.strictEqual(weatherGroup(80), 'rain');
  assert.strictEqual(weatherGroup(82), 'rain');
  assert.strictEqual(weatherGroup(85), 'snow');
  assert.strictEqual(weatherGroup(86), 'snow');
  assert.strictEqual(weatherGroup(95), 'thunderstorm');
  assert.strictEqual(weatherGroup(99), 'thunderstorm');

  for (const code of [7, 4, 68, 78, 90, 100]) {
    assert.strictEqual(weatherGroup(code), null, `code ${code} is unmapped`);
  }
  assert.strictEqual(weatherGroup(null), null);
  assert.strictEqual(weatherGroup(undefined), null);
  assert.strictEqual(weatherGroup('71'), null, 'non-numeric codes are rejected');
});

test('WEATHER_SEVERITY orders groups from calm to severe', () => {
  const expected = [
    'sunny',
    'mostlySunny',
    'partlyCloudy',
    'cloudy',
    'overcast',
    'fog',
    'rain',
    'snow',
    'thunderstorm',
  ];
  assert.deepStrictEqual(Object.keys(WEATHER_SEVERITY), expected);
  for (let i = 1; i < expected.length; i++) {
    assert.ok(
      WEATHER_SEVERITY[expected[i]] > WEATHER_SEVERITY[expected[i - 1]],
      `${expected[i]} must rank above ${expected[i - 1]}`
    );
  }
  assert.ok(Object.isFrozen(WEATHER_SEVERITY));
});

test('windowIcon picks the most severe group in the window', () => {
  const hours = [
    hour('2026-12-07T07:00', 0, 0),
    hour('2026-12-07T09:00', 3, 0),
    hour('2026-12-07T11:00', 71, 0.4),
  ];

  const morning = windowIcon(hours, 6, 12);
  assert.strictEqual(morning.code, 71);
  assert.strictEqual(morning.labelKey, 'weather.snow');

  const afternoon = windowIcon(hours, 12, 18);
  assert.deepStrictEqual(afternoon, { code: null, labelKey: null });
});

test('windowIcon ties break toward the window middle', () => {
  const hours = [
    hour('2026-12-07T06:00', 71, 0),
    hour('2026-12-07T11:00', 77, 0),
  ];
  const morning = windowIcon(hours, 6, 12);
  assert.strictEqual(morning.code, 77, 'hour 11 is closer to the window middle (9) than hour 6');
  assert.strictEqual(morning.labelKey, 'weather.snow');

  // A later hour with a higher severity still wins over a nearer tie.
  const mixed = [
    hour('2026-12-07T09:00', 71, 0),
    hour('2026-12-07T11:00', 95, 0),
  ];
  assert.strictEqual(windowIcon(mixed, 6, 12).code, 95);
});

test('windowIcon returns null for an empty window', () => {
  const hours = [
    hour('2026-12-07T00:00', 71, 0),
    hour('2026-12-07T05:00', 71, 0),
    hour('2026-12-07T12:00', 71, 0),
    hour('2026-12-07T23:00', 71, 0),
  ];
  assert.deepStrictEqual(windowIcon(hours, 6, 12), { code: null, labelKey: null });
  assert.deepStrictEqual(windowIcon([], 6, 12), { code: null, labelKey: null });

  // Unknown weather codes inside the window contribute nothing.
  assert.deepStrictEqual(
    windowIcon([hour('2026-12-07T08:00', 7, 0)], 6, 12),
    { code: null, labelKey: null }
  );
});

test('processForecast groups hourly data by local day', () => {
  const hourly = [
    ...dayHours('2026-12-07', 0.5, 71),
    ...dayHours('2026-12-08', 0.25, 0),
  ];
  const raw = {
    timezone: 'Europe/Vienna',
    hourly,
    daily: [
      { date: '2026-12-07', tMin: -6, tMax: 2, snowfallSumCm: 99 },
      { date: '2026-12-08', tMin: -3, tMax: 5, snowfallSumCm: 0 },
    ],
  };

  const days = processForecast(raw);
  assert.strictEqual(days.length, 2);
  assert.strictEqual(days[0].date, '2026-12-07');
  assert.strictEqual(days[0].snowfallCm, 12, 'hourly sum is authoritative over the daily value');
  assert.strictEqual(days[1].snowfallCm, 6);
  assert.strictEqual(days[0].tMin, -6);
  assert.strictEqual(days[0].tMax, 2);
  assert.strictEqual(days[0].morning.code, 71);
  assert.strictEqual(days[0].afternoon.code, 71);
  assert.strictEqual(days[1].morning.code, 0);
  assert.strictEqual(days[1].afternoon.code, 0);
  assert.strictEqual(days[0].freezingLevelM, null);
});

test('processForecast tolerates missing hourly data', () => {
  const days = processForecast({
    timezone: 'Europe/Vienna',
    hourly: [],
    daily: [{ date: '2026-12-07', tMin: -4, tMax: 1, snowfallSumCm: 5 }],
  });

  assert.strictEqual(days.length, 1);
  assert.strictEqual(days[0].snowfallCm, 0);
  assert.strictEqual(days[0].freezingLevelM, null);
  assert.strictEqual(days[0].morning.code, null);
  assert.strictEqual(days[0].morning.labelKey, null);
  assert.strictEqual(days[0].afternoon.code, null);

  assert.deepStrictEqual(processForecast({}), [], 'a forecast without daily entries is empty');
});

test('freshSnowWindowCm sums exactly the requested window', () => {
  const hourly = [
    ...dayHours('2026-12-07', 0.5, 71),   // 24 h x 0.5 cm = 12 cm
    ...dayHours('2026-12-08', 0.25, 71),  // 6 cm
    ...dayHours('2026-12-09', 0.75, 71),  // 18 cm
    hour('2026-12-10T00:00', 71, 5),      // exactly at the 72 h window end
  ];
  const from = '2026-12-07T00:00';

  assert.strictEqual(freshSnowWindowCm(hourly, from, 24), 12);
  assert.strictEqual(freshSnowWindowCm(hourly, from, 72), 36, 'the hour at the window end is excluded');
  assert.strictEqual(freshSnowWindowCm(hourly, '2026-12-10T00:00', 24), 5, 'a window starting at that hour includes it');
});

test('freshSnowWindowCm returns 0 when no snow falls in the window', () => {
  const hourly = dayHours('2026-12-07', 0, 61);
  assert.strictEqual(freshSnowWindowCm(hourly, '2026-12-07T00:00', 24), 0);
  assert.strictEqual(freshSnowWindowCm(hourly, '2026-12-08T00:00', 24), 0, 'window outside the data');
  assert.strictEqual(freshSnowWindowCm([], '2026-12-07T00:00', 24), 0);
});

test('windowIcon label keys exist in both dictionaries', () => {
  const codes = [0, 1, 2, 3, 45, 51, 71, 95];
  for (const code of codes) {
    const { labelKey } = windowIcon([hour('2026-12-07T09:00', code, 0)], 6, 12);
    assert.ok(labelKey, `code ${code} must yield a label key`);
    assert.ok(labelKey.startsWith('weather.'));
    assert.ok(labelKey in de, `${labelKey} missing from the German dictionary`);
    assert.ok(labelKey in en, `${labelKey} missing from the English dictionary`);
  }
});

// ---------------------------------------------------------------------------
// Snow source priority, staleness and unit conversion
// ---------------------------------------------------------------------------

const SNOW_NOW = Date.parse('2026-12-08T12:00:00Z');

/** Station shape for the snow chain (coordinate + elevation are what it reads). */
function snowStation(elevation = 1189) {
  return {
    id: 'osm-2000',
    name: 'Talstation',
    nameGenerated: false,
    coordinate: { lat: BASE_LAT, lon: BASE_LON },
    elevation,
    elevationSource: 'osm',
    osmNodeId: 2000,
    manuallyAdjusted: false,
    isTerminal: true,
    stationType: null,
  };
}

function hoursAgoIso(hours) {
  return new Date(SNOW_NOW - hours * 3600 * 1000).toISOString();
}

/**
 * Injected deps for the snow chain. Each source records how often it was
 * called; `undefined` means "not provided" so the module's own default would
 * be used — never pass that here, every source is stubbed.
 */
function snowDeps({ synop, snowgrid, forecast, station, now = SNOW_NOW, storage = makeFakeStorage() }) {
  const calls = { synop: 0, snowgrid: 0, forecast: 0, findStation: 0 };
  const deps = {
    storage,
    now,
    findNearestStation: () => {
      calls.findStation += 1;
      return station ?? null;
    },
    fetchSynop: async () => {
      calls.synop += 1;
      if (synop instanceof Error) throw synop;
      return synop ?? null;
    },
    fetchSnowgridDepth: async () => {
      calls.snowgrid += 1;
      if (snowgrid instanceof Error) throw snowgrid;
      return snowgrid ?? null;
    },
    fetchForecast: async () => {
      calls.forecast += 1;
      if (forecast instanceof Error) throw forecast;
      return forecast ?? null;
    },
  };
  return { deps, calls, storage };
}

const MODEL_FORECAST = {
  timezone: 'Europe/Vienna',
  hourly: [
    { time: hoursAgoIso(3), snowDepthM: 0.3 },
    { time: hoursAgoIso(2), snowDepthM: 0.42 },
  ],
  daily: [],
};

/** Model forecast whose latest snow depth is older than the modelled threshold. */
const MODEL_FORECAST_STALE = {
  timezone: 'Europe/Vienna',
  hourly: [
    { time: hoursAgoIso(26), snowDepthM: 0.3 },
    { time: hoursAgoIso(25), snowDepthM: 0.42 },
  ],
  daily: [],
};

test('fetchStationSnow prefers measured SYNOP over analysis and modelled', async () => {
  const { deps } = snowDeps({
    station: { id: '11345', name: 'Messstation Nord', lat: BASE_LAT, lon: BASE_LON, elevation: 1150 },
    synop: { depthCm: 24, freshSnowCm: 3, temperatureC: -4, timestamp: hoursAgoIso(1), kind: 'measured' },
    snowgrid: { depthCm: 18, timestamp: hoursAgoIso(1), kind: 'analysis' },
    forecast: MODEL_FORECAST,
  });

  const result = await fetchStationSnow(snowStation(), deps);
  assert.strictEqual(result.reading.kind, 'measured');
  assert.strictEqual(result.reading.source, 'Messstation Nord');
  assert.strictEqual(result.reading.depthCm, 24);
  assert.strictEqual(result.stale, false);
  assert.strictEqual(result.reading.stale, undefined, 'fresh readings carry no stale flag');
});

test('fetchStationSnow falls back to SNOWGRID analysis when no SYNOP matches', async () => {
  const { deps, calls } = snowDeps({
    station: null,
    snowgrid: { depthCm: 18, timestamp: hoursAgoIso(2), kind: 'analysis' },
    forecast: MODEL_FORECAST,
  });

  const result = await fetchStationSnow(snowStation(), deps);
  assert.strictEqual(result.reading.kind, 'analysis');
  assert.strictEqual(result.reading.source, 'SNOWGRID-CL');
  assert.strictEqual(result.stale, false);
  assert.strictEqual(calls.synop, 0, 'no SYNOP station means no SYNOP request');
});

test('fetchStationSnow falls back to the Open-Meteo model when measured and analysis fail', async () => {
  const { deps } = snowDeps({
    station: { id: '11345', name: 'Messstation Nord' },
    synop: new Error('SYNOP endpoint unavailable'),
    snowgrid: new Error('SNOWGRID endpoint unavailable'),
    forecast: MODEL_FORECAST,
  });

  const result = await fetchStationSnow(snowStation(), deps);
  assert.strictEqual(result.reading.kind, 'modelled');
  assert.strictEqual(result.reading.source, 'Open-Meteo');
  assert.strictEqual(result.stale, false);
});

test('fetchStationSnow converts snow depth metres to centimetres', async () => {
  const { deps } = snowDeps({
    station: null,
    snowgrid: new Error('SNOWGRID endpoint unavailable'),
    forecast: MODEL_FORECAST,
  });

  const result = await fetchStationSnow(snowStation(), deps);
  assert.strictEqual(result.reading.depthCm, 42, '0.42 m must become 42 cm');
  assert.strictEqual(result.reading.timestamp, hoursAgoIso(2), 'the latest hour wins');
});

test('fetchStationSnow returns no reading when every source fails', async () => {
  const { deps } = snowDeps({
    station: null,
    snowgrid: new Error('SNOWGRID endpoint unavailable'),
    forecast: new Error('Open-Meteo endpoint unavailable'),
  });

  const result = await fetchStationSnow(snowStation(), deps);
  assert.deepStrictEqual(result, { reading: null, stale: false });
});

test('fetchStationSnow ignores readings without a depth or timestamp', async () => {
  const { deps } = snowDeps({
    station: { id: '11345', name: 'Messstation Nord' },
    synop: { depthCm: null, timestamp: hoursAgoIso(1) },
    snowgrid: { depthCm: 12, timestamp: null },
    forecast: { hourly: [{ time: hoursAgoIso(1), snowDepthM: null }] },
  });

  const result = await fetchStationSnow(snowStation(), deps);
  assert.deepStrictEqual(result, { reading: null, stale: false }, 'nothing is fabricated');
});

test('isFresh applies per-kind age thresholds', () => {
  assert.strictEqual(isFresh({ timestamp: hoursAgoIso(2) }, 3, SNOW_NOW), true);
  assert.strictEqual(isFresh({ timestamp: hoursAgoIso(4) }, 3, SNOW_NOW), false);
  assert.strictEqual(isFresh({ timestamp: hoursAgoIso(3) }, 3, SNOW_NOW), true, 'the threshold itself is inclusive');
  assert.strictEqual(isFresh({ timestamp: null }, 3, SNOW_NOW), false);
  assert.strictEqual(isFresh({}, 3, SNOW_NOW), false);
  assert.strictEqual(isFresh(null, 3, SNOW_NOW), false);
  assert.strictEqual(isFresh({ timestamp: 'not-a-date' }, 3, SNOW_NOW), false);

  // Thresholds come from CONFIG, not from the test.
  assert.strictEqual(
    isFresh({ timestamp: hoursAgoIso(30) }, CONFIG.thresholds.snowgridMaxAgeHours, SNOW_NOW),
    true
  );
  assert.strictEqual(
    isFresh({ timestamp: hoursAgoIso(37) }, CONFIG.thresholds.snowgridMaxAgeHours, SNOW_NOW),
    false
  );
  assert.strictEqual(
    isFresh({ timestamp: hoursAgoIso(25) }, CONFIG.thresholds.omSnowDepthMaxAgeHours, SNOW_NOW),
    false
  );
});

test('stale readings are flagged with age instead of hidden', async () => {
  const { deps } = snowDeps({
    station: { id: '11345', name: 'Messstation Nord' },
    synop: { depthCm: 24, timestamp: hoursAgoIso(5) },
    snowgrid: { depthCm: 18, timestamp: hoursAgoIso(40) },
    forecast: MODEL_FORECAST_STALE,
  });

  const result = await fetchStationSnow(snowStation(), deps);
  assert.strictEqual(result.stale, true);
  assert.strictEqual(result.reading.stale, true);
  assert.strictEqual(result.reading.kind, 'measured', 'highest priority wins when nothing is fresh');
  assert.strictEqual(result.reading.ageHours, 5);
  assert.strictEqual(result.reading.depthCm, 24, 'the value is still shown');
});

test('fresh lower-priority source beats a stale higher-priority source', async () => {
  const { deps } = snowDeps({
    station: { id: '11345', name: 'Messstation Nord' },
    synop: { depthCm: 24, timestamp: hoursAgoIso(5) },
    snowgrid: { depthCm: 18, timestamp: hoursAgoIso(1) },
    forecast: MODEL_FORECAST,
  });

  const result = await fetchStationSnow(snowStation(), deps);
  assert.strictEqual(result.reading.kind, 'analysis');
  assert.strictEqual(result.stale, false);
  assert.strictEqual(result.reading.ageHours, undefined);
});

test('snow readings are cached per source key', async () => {
  const { deps, calls, storage } = snowDeps({
    station: { id: '11345', name: 'Messstation Nord' },
    synop: { depthCm: 24, timestamp: hoursAgoIso(1) },
    snowgrid: { depthCm: 18, timestamp: hoursAgoIso(1) },
    forecast: MODEL_FORECAST,
  });

  const first = await fetchStationSnow(snowStation(), deps);
  const second = await fetchStationSnow(snowStation(), deps);

  assert.deepStrictEqual(second.reading, first.reading);
  assert.strictEqual(calls.synop, 1, 'SYNOP result is reused from cache');
  assert.strictEqual(calls.snowgrid, 1, 'SNOWGRID result is reused from cache');
  assert.strictEqual(calls.forecast, 1, 'Open-Meteo result is reused from cache');
  assert.strictEqual(calls.findStation, 2, 'station matching runs per call');

  const keys = Object.keys(storage.dump());
  assert.ok(keys.every((k) => k.startsWith(CACHE_PREFIX) || k === 'ski-cache-version'),
    `unexpected cache keys: ${keys.join(', ')}`);
  assert.ok(keys.some((k) => k.includes('snow-synop-11345')));
  assert.ok(keys.some((k) => k.includes(`snow-snowgrid-${BASE_LAT.toFixed(3)}-${BASE_LON.toFixed(3)}`)));
  assert.ok(keys.some((k) => k.includes(`snow-om-${BASE_LAT.toFixed(3)}-${BASE_LON.toFixed(3)}-1189`)));
});

test('the modelled reading is cached under its own TTL key', async () => {
  const { deps, calls } = snowDeps({
    station: null,
    snowgrid: new Error('SNOWGRID endpoint unavailable'),
    forecast: MODEL_FORECAST,
  });

  await fetchStationSnow(snowStation(), deps);
  const second = await fetchStationSnow(snowStation(), deps);
  assert.strictEqual(calls.forecast, 1, 'the Open-Meteo model is cached');
  assert.strictEqual(second.reading.depthCm, 42);

  // Past the modelled TTL the cache entry expires and the source is queried again.
  deps.now = SNOW_NOW + (CONFIG.ttl.snowModelHours + 1) * 3600 * 1000;
  await fetchStationSnow(snowStation(), deps);
  assert.strictEqual(calls.forecast, 2);
});

test('SOURCE_LABELS maps kinds to i18n keys', () => {
  assert.deepStrictEqual(Object.keys(SOURCE_LABELS), ['measured', 'analysis', 'modelled']);
  assert.ok(Object.isFrozen(SOURCE_LABELS));
  assert.strictEqual(SOURCE_LABELS.measured, 'snow.source.synop');
  assert.strictEqual(SOURCE_LABELS.analysis, 'snow.source.snowgrid');
  assert.strictEqual(SOURCE_LABELS.modelled, 'snow.source.openMeteo');
  for (const key of Object.values(SOURCE_LABELS)) {
    assert.ok(key in de, `${key} missing from the German dictionary`);
    assert.ok(key in en, `${key} missing from the English dictionary`);
  }
});

test('deps.now accepts both a clock function and a fixed timestamp', async () => {
  const staleSynop = { depthCm: 24, timestamp: hoursAgoIso(5) };
  const viaFunction = await fetchStationSnow(
    snowStation(),
    snowDeps({ station: { id: '11345', name: 'M' }, synop: staleSynop, now: () => SNOW_NOW }).deps
  );
  const viaNumber = await fetchStationSnow(
    snowStation(),
    snowDeps({ station: { id: '11345', name: 'M' }, synop: staleSynop, now: SNOW_NOW }).deps
  );

  assert.deepStrictEqual(viaFunction, viaNumber);
  assert.strictEqual(viaFunction.stale, true);

  const freshSynop = { depthCm: 24, timestamp: hoursAgoIso(1) };
  const fresh = await fetchStationSnow(
    snowStation(),
    snowDeps({ station: { id: '11345', name: 'M' }, synop: freshSynop, now: () => SNOW_NOW }).deps
  );
  assert.strictEqual(fresh.stale, false);
});






// ---------------------------------------------------------------------------
// Favorites persistence and TTL cache
// ---------------------------------------------------------------------------

/** Synthetic favorite with the shape the store persists. */
function favorite(id, overrides = {}) {
  return {
    id,
    name: `Resort ${id}`,
    coordinate: { lat: BASE_LAT, lon: BASE_LON },
    stations: [
      { id: `${id}-valley`, name: 'Valley', elevation: 1000, coordinate: { lat: BASE_LAT, lon: BASE_LON } },
      { id: `${id}-summit`, name: 'Summit', elevation: 2000, coordinate: { lat: BASE_LAT, lon: BASE_LON } },
    ],
    ...overrides,
  };
}

/** Storage fake whose `setItem` throws for the first `failures` writes. */
function quotaStorage(failures, initial = {}) {
  const storage = makeFakeStorage(initial);
  let remaining = failures;
  const original = storage.setItem.bind(storage);
  storage.setItem = (key, value) => {
    if (remaining > 0) {
      remaining -= 1;
      throw new Error('QuotaExceededError');
    }
    return original(key, value);
  };
  return storage;
}

test('favorites round-trip through the injected storage', () => {
  const storage = makeFakeStorage();
  const deps = { storage };
  saveFavorite(favorite('a'), deps);
  saveFavorite(favorite('b'), deps);

  const loaded = loadFavorites(deps);
  assert.deepStrictEqual(loaded.map((f) => f.id), ['a', 'b']);

  const raw = JSON.parse(storage.getItem(STORAGE_KEY));
  assert.strictEqual(raw.v, SCHEMA_VERSION);
  assert.ok(Array.isArray(raw.favorites));
  assert.strictEqual(raw.favorites.length, 2);
});

test('favorites persist across simulated restarts', () => {
  const storage = makeFakeStorage();
  saveFavorite(favorite('a'), { storage });
  saveFavorite(favorite('b'), { storage });

  // A "restart" is a fresh load against the same storage object.
  const afterRestart = loadFavorites({ storage });
  assert.strictEqual(afterRestart.length, 2);
  assert.strictEqual(afterRestart[0].name, 'Resort a');
  assert.strictEqual(afterRestart[1].stations.length, 2);
});

test('corrupt stored data resets to an empty list', () => {
  const brokenJson = makeFakeStorage({ [STORAGE_KEY]: 'not json' });
  assert.deepStrictEqual(loadFavorites({ storage: brokenJson }), []);
  assert.strictEqual(brokenJson.getItem(STORAGE_KEY), null);

  const wrongVersion = makeFakeStorage({
    [STORAGE_KEY]: JSON.stringify({ v: 99, favorites: [favorite('a')] }),
  });
  assert.deepStrictEqual(loadFavorites({ storage: wrongVersion }), []);
  assert.strictEqual(wrongVersion.getItem(STORAGE_KEY), null);
});

test('saveFavorite updates an existing favorite by id', () => {
  const storage = makeFakeStorage();
  const deps = { storage };
  saveFavorite(favorite('a', { name: 'first name' }), deps);
  const saved = saveFavorite(favorite('a', { name: 'newer name' }), deps);

  assert.strictEqual(saved.length, 1);
  assert.strictEqual(saved[0].name, 'newer name');
  assert.strictEqual(loadFavorites(deps)[0].name, 'newer name');
});

test('saveFavorite ignores favorites without an id', () => {
  const storage = makeFakeStorage();
  const deps = { storage };
  saveFavorite(favorite('a'), deps);

  const unchanged = saveFavorite({ name: 'no id' }, deps);
  assert.deepStrictEqual(unchanged.map((f) => f.id), ['a']);
  assert.strictEqual(loadFavorites(deps).length, 1);
});

test('removeFavorite deletes only the given id', () => {
  const storage = makeFakeStorage();
  const deps = { storage };
  saveFavorite(favorite('a'), deps);
  saveFavorite(favorite('b'), deps);
  saveFavorite(favorite('c'), deps);

  const remaining = removeFavorite('b', deps);
  assert.deepStrictEqual(remaining.map((f) => f.id), ['a', 'c']);
  assert.deepStrictEqual(loadFavorites(deps).map((f) => f.id), ['a', 'c']);
});

test('reorderFavorites applies the given order and keeps unlisted favorites', () => {
  const storage = makeFakeStorage();
  const deps = { storage };
  saveFavorite(favorite('a'), deps);
  saveFavorite(favorite('b'), deps);
  saveFavorite(favorite('c'), deps);

  const reordered = reorderFavorites(['b', 'a'], deps);
  assert.deepStrictEqual(reordered.map((f) => f.id), ['b', 'a', 'c']);
  assert.deepStrictEqual(loadFavorites(deps).map((f) => f.id), ['b', 'a', 'c']);
});

test('renameFavorite marks the name as manually edited', () => {
  const storage = makeFakeStorage();
  const deps = { storage };
  saveFavorite(favorite('a'), deps);

  const renamed = renameFavorite('a', 'My own label', deps);
  assert.strictEqual(renamed[0].name, 'My own label');
  assert.strictEqual(renamed[0].nameEdited, true);
  assert.strictEqual(loadFavorites(deps)[0].nameEdited, true);

  // Unknown ids leave the list untouched.
  assert.strictEqual(renameFavorite('missing', 'other', deps).length, 1);
});

test('updateStationCoords marks the station as manually adjusted', () => {
  const storage = makeFakeStorage();
  const deps = { storage };
  saveFavorite(favorite('a'), deps);

  const updated = updateStationCoords('a', 'a-summit', 47.5, 9.9, deps);
  const summit = updated[0].stations.find((s) => s.id === 'a-summit');
  assert.deepStrictEqual(summit.coordinate, { lat: 47.5, lon: 9.9 });
  assert.strictEqual(summit.manuallyAdjusted, true);

  const valley = updated[0].stations.find((s) => s.id === 'a-valley');
  assert.strictEqual(valley.manuallyAdjusted, undefined);

  // An unknown station id leaves the favorite untouched.
  const untouched = updateStationCoords('a', 'no-such-station', 1, 2, deps);
  assert.strictEqual(
    untouched[0].stations.find((s) => s.id === 'a-summit').manuallyAdjusted,
    true
  );
  assert.deepStrictEqual(untouched[0].stations.find((s) => s.id === 'a-summit').coordinate, {
    lat: 47.5,
    lon: 9.9,
  });
});

test('updateFavoriteCoordinate replaces the favorite coordinate', () => {
  const storage = makeFakeStorage();
  const deps = { storage };
  saveFavorite(favorite('a'), deps);

  const updated = updateFavoriteCoordinate('a', 46.2, 8.3, deps);
  assert.deepStrictEqual(updated[0].coordinate, { lat: 46.2, lon: 8.3 });
  assert.deepStrictEqual(loadFavorites(deps)[0].coordinate, { lat: 46.2, lon: 8.3 });
});

test('requestPersistentStorage is best-effort and never throws', () => {
  // Node defines `navigator` as a getter-only property, so it must be replaced
  // through a descriptor rather than plain assignment.
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const restoreNavigator = () => {
    if (navigatorDescriptor) Object.defineProperty(globalThis, 'navigator', navigatorDescriptor);
    else delete globalThis.navigator;
  };

  try {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { storage: { persist: () => Promise.reject(new Error('denied')) } },
    });
    assert.doesNotThrow(() => requestPersistentStorage());

    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        storage: {
          persist: () => {
            throw new Error('storage API unavailable');
          },
        },
      },
    });
    assert.doesNotThrow(() => requestPersistentStorage());

    // No navigator at all is also fine.
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: undefined });
    assert.doesNotThrow(() => requestPersistentStorage());
  } finally {
    restoreNavigator();
  }
});

test('cacheGet returns fresh entries only', () => {
  const storage = makeFakeStorage();
  const clock = makeFakeClock(1_000_000);
  const deps = { storage, now: clock.now };

  cacheSet('forecast', { snow: 12 }, 5_000, deps);

  const fresh = cacheGet('forecast', deps);
  assert.deepStrictEqual(fresh, { value: { snow: 12 }, cachedAt: 1_000_000 });

  clock.advance(4_000);
  assert.ok(cacheGet('forecast', deps), 'still fresh inside the TTL');

  clock.advance(1_001);
  assert.strictEqual(cacheGet('forecast', deps), null);
});

test('cacheGetStale ignores the TTL for offline fallback', () => {
  const storage = makeFakeStorage();
  const clock = makeFakeClock(2_000_000);
  const deps = { storage, now: clock.now };

  cacheSet('snow', { depthCm: 30 }, 1_000, deps);
  clock.advance(10 * 60 * 1000);

  assert.strictEqual(cacheGet('snow', deps), null);
  assert.deepStrictEqual(cacheGetStale('snow', deps), {
    value: { depthCm: 30 },
    cachedAt: 2_000_000,
  });
});

test('cache entries are invalidated when the cache version changes', () => {
  const storage = makeFakeStorage();
  const clock = makeFakeClock(1000);
  const deps = { storage, now: clock.now };

  cacheSet('geo', { ways: 3 }, 60_000, deps);
  cacheSet('snow', { depthCm: 5 }, 60_000, deps);
  assert.ok(cacheGet('geo', deps));

  storage.setItem('ski-cache-version', '999');

  assert.strictEqual(cacheGet('geo', deps), null);
  assert.strictEqual(cacheGetStale('snow', deps), null);
  const leftover = Object.keys(storage.dump()).filter((key) => key.startsWith(CACHE_PREFIX));
  assert.deepStrictEqual(leftover, []);
});

test('cacheSet survives quota errors by dropping oldest entries', () => {
  const clock = makeFakeClock(5_000_000);
  // Two older entries that can be dropped to free quota.
  const storage = quotaStorage(2, {
    [`${CACHE_PREFIX}old-a`]: JSON.stringify({ v: 1, t: 1, ttl: 60_000 }),
    [`${CACHE_PREFIX}old-b`]: JSON.stringify({ v: 2, t: 2, ttl: 60_000 }),
  });
  const deps = { storage, now: clock.now };

  assert.doesNotThrow(() => cacheSet('fresh', { ok: true }, 60_000, deps));

  assert.deepStrictEqual(cacheGet('fresh', deps), { value: { ok: true }, cachedAt: 5_000_000 });
  assert.strictEqual(storage.getItem(`${CACHE_PREFIX}old-a`), null);
  assert.strictEqual(storage.getItem(`${CACHE_PREFIX}old-b`), null);
});

test('cacheGet returns null when storage is unavailable', () => {
  const restore = installGlobals({ localStorage: undefined });
  try {
    assert.strictEqual(cacheGet('anything'), null);
    assert.strictEqual(cacheGetStale('anything'), null);
    assert.doesNotThrow(() => cacheSet('anything', { v: 1 }, 1000));
  } finally {
    restore();
  }
});
