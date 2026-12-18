/**
 * Integration tests for the discovery pipeline at the fixed test coordinate
 * (Bürserberg/Tschengla, Vorarlberg). All API access is mocked through
 * injected dependencies and recorded fixtures; the suite never touches
 * public APIs.
 */

import { test } from 'node:test';
import assert from 'node:assert';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { CONFIG } from '../js/config.js';
import { identifyResort, clusterComponents, scoreCandidate } from '../js/core/geo.js';
import {
  detectStations,
  filterRelevantStations,
  attachStationsToLifts,
  selectValleySummit,
  selectMidStation,
  deriveMidStation,
  haversineM,
} from '../js/core/stations.js';
import {
  refreshFavorite,
  refreshAll,
  _resetRefreshState,
} from '../js/core/refresh.js';
import { fetchStationSnow, isFresh, SOURCE_LABELS } from '../js/core/snow.js';
import { fetchSynop, fetchSnowgridDepth, findNearestStation } from '../js/api/geosphere.js';
import {
  processForecast,
  aggregateDailySnowfall,
  freshSnowWindowCm,
} from '../js/core/forecast.js';
import { normalizeForecast, fetchForecast, fetchElevation } from '../js/api/openMeteo.js';
import { fetchSkiAreaData, OverpassUnavailableError } from '../js/api/overpass.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';

import { TEST_COORDINATE, loadFixture, makeFakeStorage, makeFakeClock, makeFakeFetch, installGlobals, FIXTURE_DIR } from './helpers.js';

/** Directory holding the suites, used by the fixture-coverage audit below. */
const TESTS_DIR = path.resolve(FIXTURE_DIR, '..');

/**
 * Mocked discovery dependencies. Each test gets a fresh harness so the
 * 30-day geo cache never leaks between tests.
 * @param {object} [overrides]
 * @returns {object} { fetchSkiAreaData, reverseGeocode, fetchElevation, storage, now, calls }
 */
function discoveryDeps(overrides = {}) {
  const calls = { skiArea: [], elevation: [] };
  const fixtureElements = loadFixture('overpass-stations').elements;
  const nominatim = loadFixture('nominatim-reverse');
  const elevation = loadFixture('open-meteo-elevation').elevation[0];

  // Mirrors the address parsing in the reverse-geocoding client.
  const address = (nominatim && nominatim.address) || {};
  const geoHint = {
    displayName: nominatim.display_name ? nominatim.display_name : null,
    locality:
      address.village || address.hamlet || address.town || address.city || address.suburb || null,
    region: address.state || null,
    country: address.country || null,
  };

  const deps = {
    fetchSkiAreaData: async ({ lat, lon, radiusM }) => {
      calls.skiArea.push({ lat, lon, radiusM });
      return fixtureElements.map((el) => ({ ...el }));
    },
    reverseGeocode: async () => geoHint,
    fetchElevation: async (lat, lon, innerDeps) => {
      calls.elevation.push({ lat, lon });
      return elevation;
    },
    storage: makeFakeStorage(),
    now: makeFakeClock('2026-12-08T12:00:00Z').now,
    ...overrides,
  };

  return { ...deps, calls };
}

test('identifyResort finds one candidate at the fixed coordinate', async () => {
  const deps = discoveryDeps();
  const result = await identifyResort(TEST_COORDINATE, deps);

  assert.strictEqual(result.candidates.length, 1);
  assert.notStrictEqual(result.selected, null);
  assert.strictEqual(result.selected.stationCount, 1);
  assert.strictEqual(result.selected.liftCount, 0);
  assert.strictEqual(result.selected.nameSource, 'nominatim');

  // Expected substring is derived from the fixture address, never hardcoded.
  const locality = loadFixture('nominatim-reverse').address.village;
  assert.ok(result.selected.name.includes(locality));
});

test('identifyResort caches the result for 30 days', async () => {
  const deps = discoveryDeps();

  const first = await identifyResort(TEST_COORDINATE, deps);
  const second = await identifyResort(TEST_COORDINATE, deps);

  assert.deepStrictEqual(second, first);
  assert.strictEqual(deps.calls.skiArea.length, 1, 'Overpass must be queried only once');

  const dump = deps.storage.dump();
  const cacheKeys = Object.keys(dump).filter((k) => k.startsWith('ski-cache-geo-resort-'));
  assert.strictEqual(cacheKeys.length, 1);

  const entry = JSON.parse(dump[cacheKeys[0]]);
  assert.strictEqual(entry.ttl, CONFIG.ttl.geoDays * 24 * 60 * 60 * 1000);
  assert.strictEqual(entry.t, deps.now());
});

test('identifyResort expands the radius once when the first query is empty', async () => {
  let callIndex = 0;
  const fixtureElements = loadFixture('overpass-stations').elements;
  const deps = discoveryDeps({
    fetchSkiAreaData: async ({ lat, lon, radiusM }) => {
      deps.calls.skiArea.push({ lat, lon, radiusM });
      callIndex += 1;
      return callIndex === 1 ? [] : fixtureElements.map((el) => ({ ...el }));
    },
  });

  const result = await identifyResort(TEST_COORDINATE, deps);

  assert.strictEqual(deps.calls.skiArea.length, 2);
  assert.strictEqual(deps.calls.skiArea[0].radiusM, CONFIG.thresholds.resortRadiusM);
  assert.strictEqual(
    deps.calls.skiArea[1].radiusM,
    CONFIG.thresholds.resortRadiusM * 2
  );
  assert.strictEqual(result.candidates.length, 1);
});

test('clusterComponents keeps distant stations in separate components', () => {
  // Two station groups ~10 km apart; a lift way connects two nodes in group A.
  const elements = [
    { type: 'node', id: 1, lat: 47.10, lon: 9.70, tags: { aerialway: 'station' } },
    { type: 'node', id: 2, lat: 47.105, lon: 9.71, tags: { aerialway: 'station' } },
    { type: 'node', id: 3, lat: 47.20, lon: 9.80, tags: { aerialway: 'station' } },
    { type: 'node', id: 4, lat: 47.205, lon: 9.81, tags: { aerialway: 'station' } },
    {
      type: 'way',
      id: 100,
      nodes: [1, 2],
      tags: { aerialway: 'chair_lift' },
    },
  ];

  const components = clusterComponents(elements);
  assert.strictEqual(components.length, 2);

  const withWay = components.find((c) => c.ways.length === 1);
  assert.ok(withWay, 'the lift way must form its own component');
  const nodeIds = withWay.nodes.map((n) => n.id);
  assert.deepStrictEqual(nodeIds.sort((a, b) => a - b), [1, 2]);

  const other = components.find((c) => c.ways.length === 0);
  assert.deepStrictEqual(other.nodes.map((n) => n.id).sort((a, b) => a - b), [3, 4]);
});

test('scoreCandidate rewards area containment and decays with distance', () => {
  const lat = 47.1455;
  const lon = 9.75989;

  const contained = {
    containsCoordinate: true,
    areaGeometry: [[47.14, 9.75], [47.15, 9.75], [47.15, 9.77]],
    liftCount: 0,
    pisteCount: 0,
    component: { nodes: [] },
  };
  const near = {
    containsCoordinate: false,
    areaGeometry: null,
    liftCount: 0,
    pisteCount: 0,
    component: { nodes: [{ id: 1, lat: 47.1635, lon, tags: {} }] }, // ~2 km away
  };
  const far = {
    containsCoordinate: false,
    areaGeometry: null,
    liftCount: 0,
    pisteCount: 0,
    component: { nodes: [{ id: 2, lat: 47.1815, lon, tags: {} }] }, // ~4 km away
  };

  const containedScore = scoreCandidate(contained, lat, lon);
  const nearScore = scoreCandidate(near, lat, lon);
  const farScore = scoreCandidate(far, lat, lon);

  assert.ok(containedScore > nearScore, 'contained area must score highest');
  assert.ok(nearScore > 0, 'a station ~2 km away must still score');
  assert.strictEqual(farScore, 0, 'a station ~4 km away must score 0');
});

test('detectStations resolves elevation from the injected source', async () => {
  const deps = discoveryDeps();
  const elements = loadFixture('overpass-stations').elements;

  const result = await detectStations({ elements, ...TEST_COORDINATE }, deps);

  assert.strictEqual(result.stations.length, 3);
  assert.strictEqual(result.derivedMid, true);
  for (const station of result.stations) {
    assert.strictEqual(station.elevation, 1189);
    assert.strictEqual(station.elevationSource, 'open-meteo');
    assert.strictEqual(station.isTerminal, false);
  }
  assert.ok(
    !result.gaps.some((gap) => gap.code === 'missing-elevation'),
    'no elevation gap when the injected source succeeds'
  );
});

test('detectStations keeps OSM ele when present', async () => {
  const deps = discoveryDeps();
  const elements = [
    {
      type: 'node',
      id: 500,
      lat: 47.12,
      lon: 9.73,
      tags: { aerialway: 'station', ele: '1450' },
    },
  ];

  const result = await detectStations({ elements, ...TEST_COORDINATE }, deps);

  assert.strictEqual(deps.calls.elevation.length, 0, 'OSM ele must not trigger a lookup');
  for (const station of result.stations) {
    assert.strictEqual(station.elevation, 1450);
    assert.strictEqual(station.elevationSource, 'osm');
  }
});

test('filterRelevantStations excludes non-passenger aerialways', () => {
  const elements = [
    { type: 'node', id: 1, lat: 47.1, lon: 9.7, tags: { aerialway: 'zip_line' } },
    { type: 'node', id: 2, lat: 47.1, lon: 9.7, tags: { aerialway: 'shop' } },
    { type: 'way', id: 3, nodes: [1, 2], tags: { aerialway: 'chair_lift' } },
    {
      type: 'node',
      id: 4,
      lat: 47.1,
      lon: 9.7,
      tags: { aerialway: 'station', 'aerialway:usage': 'industrial' },
    },
    { type: 'node', id: 5, lat: 47.1, lon: 9.7, tags: { aerialway: 'station' } },
  ];

  const relevant = filterRelevantStations(elements);
  assert.strictEqual(relevant.length, 1);
  assert.strictEqual(relevant[0].id, 5);
});

test('attachStationsToLifts marks way endpoints', () => {
  // Two lift ways sharing node 2 as an *interior* node: the shared node must
  // not become a terminal, so exactly the four endpoints are collected.
  const ways = [
    { type: 'way', id: 10, nodes: [1, 2, 3], tags: { aerialway: 'chair_lift' } },
    { type: 'way', id: 11, nodes: [4, 2, 5], tags: { aerialway: 'gondola' } },
    { type: 'way', id: 12, nodes: [6], tags: { aerialway: 'chair_lift' } },
    { type: 'way', id: 13, nodes: [7, 8], tags: { piste: 'yes' } },
  ];

  const terminals = attachStationsToLifts(ways);
  assert.strictEqual(terminals.size, 4);
  assert.deepStrictEqual([...terminals].sort((a, b) => a - b), [1, 3, 4, 5]);
  assert.ok(!terminals.has(2), 'interior nodes must not be terminals');
  assert.ok(!terminals.has(6), 'single-node ways contribute no endpoints');
  assert.ok(!terminals.has(7), 'ways without aerialway tags are ignored');
});

/* ---------------------------------------------------------------------------
 * Neighbouring-resort separation (large multi-area fixture).
 * --------------------------------------------------------------------------- */

/** Seefeld/Muttereralm area centre used by the recorded multi-area fixture. */
const SEEFELD_COORDINATE = { lat: 47.1940, lon: 11.3035 };

/** metres between two coordinates (same formula the core modules use). */
function distanceM(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/**
 * Discovery harness over the Seefeld fixture: several disconnected aerialway
 * station groups, no ways and no relations.
 * @param {object} [overrides]
 * @returns {object} discovery deps plus `elements`
 */
function seefeldDeps(overrides = {}) {
  const elements = loadFixture('overpass-seefeld-stations').elements;

  const deps = {
    fetchSkiAreaData: async () => elements.map((el) => ({ ...el })),
    // No place name is hardcoded: the fixture carries no area relation, so the
    // geocoder is mocked as unavailable and the candidate stays unnamed.
    reverseGeocode: async () => null,
    fetchElevation: async () => 1700,
    storage: makeFakeStorage(),
    now: makeFakeClock('2026-12-08T12:00:00Z').now,
    ...overrides,
  };

  return { ...deps, elements };
}

/** Station nodes of the fixture, keyed by distance to a coordinate. */
function stationNodes(elements) {
  return elements.filter((el) => el.type === 'node' && (el.tags || {}).aerialway);
}

test('clusterComponents keeps independent ski areas apart', () => {
  const elements = seefeldDeps().elements;
  const components = clusterComponents(elements);

  assert.ok(components.length > 1, 'the fixture must yield several components');

  const near = (node) =>
    distanceM(SEEFELD_COORDINATE.lat, SEEFELD_COORDINATE.lon, node.lat, node.lon) <= 2000;
  const farNodes = elements
    .filter((el) => el.type === 'node')
    .filter((n) => distanceM(SEEFELD_COORDINATE.lat, SEEFELD_COORDINATE.lon, n.lat, n.lon) > 9000);
  assert.ok(farNodes.length > 0, 'the fixture must contain a far group');

  for (const component of components) {
    const hasNear = component.nodes.some(near);
    const hasFar = component.nodes.some((n) => farNodes.some((f) => f.id === n.id));
    assert.ok(!(hasNear && hasFar), 'a near area and the far area must never merge');
  }

  // The far group keeps its own component instead of being absorbed.
  const farComponent = components.find((c) => c.nodes.some((n) => farNodes.some((f) => f.id === n.id)));
  assert.ok(farComponent);
  assert.ok(farComponent.nodes.every((n) => !near(n)));
});

test('identifyResort selects the nearest component only', async () => {
  const deps = seefeldDeps();
  const result = await identifyResort(SEEFELD_COORDINATE, deps);

  const components = clusterComponents(deps.elements);
  const nearest = components.reduce((best, comp) => {
    const minDist = Math.min(...comp.nodes.map((n) =>
      distanceM(SEEFELD_COORDINATE.lat, SEEFELD_COORDINATE.lon, n.lat, n.lon)));
    return minDist < best.minDist ? { minDist, comp } : best;
  }, { minDist: Infinity, comp: null });

  assert.ok(result.selected, 'the nearest component must be selected');
  assert.strictEqual(result.selected.stationCount, nearest.comp.nodes.length);
  assert.strictEqual(
    result.selected.stationCount,
    stationNodes(deps.elements).filter((n) =>
      distanceM(SEEFELD_COORDINATE.lat, SEEFELD_COORDINATE.lon, n.lat, n.lon) <= 1500).length
  );
  assert.ok(
    result.selected.stationCount < stationNodes(deps.elements).length,
    'stations of other ski areas must not be adopted'
  );
  assert.strictEqual(result.selected.score, Math.max(...result.candidates.map((c) => c.score)));
  assert.strictEqual(result.selected.name, null, 'no resort name is invented without a source');
});

test('identifyResort reports ambiguity when the score gap is below the threshold', async () => {
  // Two station groups at nearly equal distance, more than 1 km apart so they
  // cannot cluster into one component.
  const elements = [
    {
      type: 'node',
      id: 1,
      lat: 47.20000,
      lon: 11.30350,
      tags: { aerialway: 'station' },
    },
    {
      type: 'node',
      id: 2,
      lat: 47.18770,
      lon: 11.30350,
      tags: { aerialway: 'station' },
    },
  ];

  const deps = seefeldDeps({ fetchSkiAreaData: async () => elements.map((el) => ({ ...el })) });
  const result = await identifyResort(SEEFELD_COORDINATE, deps);

  assert.strictEqual(result.candidates.length, 2);
  assert.strictEqual(result.selected, null);

  const [top, second] = result.candidates;
  const gap = (top.score - second.score) / top.score;
  assert.ok(gap < CONFIG.thresholds.candidateScoreGap, `score gap ${gap} must be below the threshold`);
});

test('detectStations flags stations of other components', async () => {
  const deps = seefeldDeps();
  const result = await detectStations({
    elements: deps.elements,
    lat: SEEFELD_COORDINATE.lat,
    lon: SEEFELD_COORDINATE.lon,
  }, deps);

  const otherGap = result.gaps.find((gap) => gap.code === 'other-components');
  assert.ok(otherGap, 'foreign stations must be reported as a gap');
  assert.ok(otherGap.stationCount > 0);
  assert.strictEqual(
    otherGap.stationCount,
    stationNodes(deps.elements).filter((n) =>
      distanceM(SEEFELD_COORDINATE.lat, SEEFELD_COORDINATE.lon, n.lat, n.lon) > 1500).length
  );

  // Component radius derived from the fixture's nearest component.
  const components = clusterComponents(deps.elements);
  const radius = Math.min(...components.map((comp) =>
    Math.max(...comp.nodes.map((n) =>
      distanceM(SEEFELD_COORDINATE.lat, SEEFELD_COORDINATE.lon, n.lat, n.lon)))));

  for (const station of result.stations) {
    assert.ok(
      distanceM(SEEFELD_COORDINATE.lat, SEEFELD_COORDINATE.lon, station.coordinate.lat, station.coordinate.lon) <= radius,
      `station ${station.id} must belong to the nearest component`
    );
  }
});

test('valley and summit are chosen by elevation inside the selected component', async () => {
  const deps = seefeldDeps({ fetchElevation: async () => { throw new Error('elevation unavailable'); } });
  const result = await detectStations({
    elements: deps.elements,
    lat: SEEFELD_COORDINATE.lat,
    lon: SEEFELD_COORDINATE.lon,
  }, deps);

  const elevations = result.stations.map((s) => s.elevation);
  const valley = result.stations.find((s) => s.elevation === Math.min(...elevations));
  const summit = result.stations.find((s) => s.elevation === Math.max(...elevations));

  assert.ok(valley && summit);
  assert.ok(valley.elevation < summit.elevation);
  assert.strictEqual(valley.elevation, 1558);
  assert.strictEqual(summit.elevation, 2039);
  assert.strictEqual(valley.elevationSource, 'osm');
  assert.strictEqual(summit.elevationSource, 'osm');

  // Both extremes come from `ele` values present in the fixture.
  const fixtureEles = stationNodes(deps.elements)
    .map((n) => parseFloat(n.tags.ele))
    .filter(Number.isFinite);
  assert.ok(fixtureEles.includes(valley.elevation));
  assert.ok(fixtureEles.includes(summit.elevation));

  // The selection helper itself agrees with the detected extremes.
  const direct = selectValleySummit(result.stations, SEEFELD_COORDINATE.lat, SEEFELD_COORDINATE.lon);
  assert.strictEqual(direct.valley.osmNodeId, valley.osmNodeId);
  assert.strictEqual(direct.summit.osmNodeId, summit.osmNodeId);
});

test('mid station prefers a named intermediate station', async () => {
  const deps = seefeldDeps();
  const result = await detectStations({
    elements: deps.elements,
    lat: SEEFELD_COORDINATE.lat,
    lon: SEEFELD_COORDINATE.lon,
  }, deps);

  assert.strictEqual(result.stations.length, 3);
  const [valley, mid, summit] = result.stations;
  assert.ok(mid !== valley && mid !== summit);

  // The intermediate station must be a mapped fixture node, never an invented
  // one: a mapped station without a name tag stays unnamed and is not derived.
  const mappedIds = stationNodes(deps.elements).map((n) => n.id);
  assert.ok(mappedIds.includes(mid.osmNodeId), 'the mid station must come from the fixture');
  assert.strictEqual(result.derivedMid, false, 'a mapped intermediate station is not derived');
  assert.strictEqual(mid.nameGenerated, false);
  assert.ok(mid.elevation > valley.elevation && mid.elevation < summit.elevation);

  // Preference for mapped names is exercised directly: an unnamed candidate
  // closer to the median must lose to a named one.
  const stations = [
    { id: 'a', name: null, elevation: 1600, coordinate: { lat: 47.19, lon: 11.30 } },
    { id: 'b', name: 'Mittelstation', elevation: 1750, coordinate: { lat: 47.19, lon: 11.30 } },
    { id: 'c', name: null, elevation: 1900, coordinate: { lat: 47.19, lon: 11.30 } },
  ];
  const midStation = selectMidStation(stations, stations[0], stations[2]);
  assert.strictEqual(midStation.id, 'b');
});

test('stations without elevation are reported, never guessed', async () => {
  const deps = seefeldDeps({ fetchElevation: async () => { throw new Error('elevation unavailable'); } });
  const result = await detectStations({
    elements: deps.elements,
    lat: SEEFELD_COORDINATE.lat,
    lon: SEEFELD_COORDINATE.lon,
  }, deps);

  const gap = result.gaps.find((g) => g.code === 'missing-elevation');
  assert.ok(gap, 'missing elevations must be reported');

  // Expected count: fixture station nodes in the nearest component without `ele`.
  const components = clusterComponents(deps.elements);
  const nearest = components.reduce((best, comp) => {
    const minDist = Math.min(...comp.nodes.map((n) =>
      distanceM(SEEFELD_COORDINATE.lat, SEEFELD_COORDINATE.lon, n.lat, n.lon)));
    return minDist < best.minDist ? { minDist, comp } : best;
  }, { minDist: Infinity, comp: null });
  const expected = nearest.comp.nodes
    .filter((n) => (n.tags || {}).aerialway)
    .filter((n) => !Number.isFinite(parseFloat(n.tags.ele))).length;

  assert.strictEqual(gap.stationCount, expected);
  assert.strictEqual(gap.osmNodeIds.length, expected);

  for (const station of result.stations) {
    assert.notStrictEqual(station.elevation, null, 'selected stations keep their OSM elevation');
    assert.strictEqual(station.elevationSource, 'osm', 'no elevation is invented');
  }
});

/* ---------------------------------------------------------------------------
 * Sparse-area gap reporting (two unnamed stations, no ways, no elevations).
 * --------------------------------------------------------------------------- */

/** First station node of the sparse Osttirol fixture. */
const SPARSE_COORDINATE = { lat: 46.9155483, lon: 12.7752516 };

/**
 * Discovery deps for the sparse fixture. Elevation lookups fail by default so
 * the gap paths are exercised; scenarios may inject a working source.
 * @param {object} [overrides]
 * @returns {object} deps plus `elements`
 */
function sparseDeps(overrides = {}) {
  const elements = loadFixture('overpass-sparse-stations').elements;

  const deps = {
    fetchElevation: async () => { throw new Error('elevation unavailable'); },
    storage: makeFakeStorage(),
    now: makeFakeClock('2026-12-08T12:00:00Z').now,
    ...overrides,
  };

  return { ...deps, elements };
}

test('sparse area reports missing elevation', async () => {
  const deps = sparseDeps();
  const result = await detectStations({
    elements: deps.elements,
    lat: SPARSE_COORDINATE.lat,
    lon: SPARSE_COORDINATE.lon,
  }, deps);

  const gap = result.gaps.find((g) => g.code === 'missing-elevation');
  assert.ok(gap);
  assert.strictEqual(gap.stationCount, 1, 'only the nearest component is evaluated');
  const nearestId = deps.elements[0].id;
  assert.ok(gap.osmNodeIds.includes(nearestId));
  assert.deepStrictEqual(gap.osmNodeIds, [nearestId]);
});

test('sparse area reports stations in other components', async () => {
  const deps = sparseDeps();
  const result = await detectStations({
    elements: deps.elements,
    lat: SPARSE_COORDINATE.lat,
    lon: SPARSE_COORDINATE.lon,
  }, deps);

  const gap = result.gaps.find((g) => g.code === 'other-components');
  assert.ok(gap);
  assert.strictEqual(gap.stationCount, 1);

  // The second node is beyond the station clustering radius, so it stays apart.
  const separation = haversineM(
    deps.elements[0].lat, deps.elements[0].lon,
    deps.elements[1].lat, deps.elements[1].lon
  );
  assert.ok(separation > 1000, `fixture nodes are ${Math.round(separation)} m apart`);
  assert.strictEqual(clusterComponents(deps.elements).length, 2);
});

test('sparse area reports incomplete station triple', async () => {
  const deps = sparseDeps();
  const result = await detectStations({
    elements: deps.elements,
    lat: SPARSE_COORDINATE.lat,
    lon: SPARSE_COORDINATE.lon,
  }, deps);

  const gap = result.gaps.find((g) => g.code === 'incomplete-stations');
  assert.ok(gap, 'an incomplete triple must be reported');
  assert.strictEqual(gap.found, result.stations.length);
  assert.strictEqual(result.stations.length, 0);
});

test('no stations are fabricated when elevation is unavailable', async () => {
  const deps = sparseDeps();
  const result = await detectStations({
    elements: deps.elements,
    lat: SPARSE_COORDINATE.lat,
    lon: SPARSE_COORDINATE.lon,
  }, deps);

  assert.ok(
    result.stations.length === 0 || result.stations.every((s) => s.elevation === null),
    'no station may carry a guessed elevation'
  );
  assert.strictEqual(result.derivedMid, false, 'nothing can be derived without elevations');
  assert.ok(result.gaps.every((gap) => typeof gap.code === 'string' && gap.code),
    'gaps are structured codes, never free-text');
});

test('elevation fallback still yields valley and summit', async () => {
  const deps = sparseDeps({ fetchElevation: async () => 1200 });
  const result = await detectStations({
    elements: deps.elements,
    lat: SPARSE_COORDINATE.lat,
    lon: SPARSE_COORDINATE.lon,
  }, deps);

  assert.strictEqual(result.derivedMid, true);
  assert.ok(result.stations.length > 0);
  assert.strictEqual(result.stations[0].osmNodeId, deps.elements[0].id);
  assert.strictEqual(result.stations[0].elevation, 1200);
  assert.strictEqual(result.stations[0].elevationSource, 'open-meteo');

  const mid = result.stations.find((s) => s.derivedMid === true);
  assert.ok(mid, 'the derived mid entry must be flagged');
  assert.strictEqual(mid.name, null);
  assert.strictEqual(mid.nameGenerated, true);

  // Valley and summit collapse onto the one station that has an elevation.
  assert.strictEqual(selectValleySummit(result.stations, SPARSE_COORDINATE.lat, SPARSE_COORDINATE.lon).valley.elevation, 1200);
  assert.strictEqual(selectValleySummit(result.stations, SPARSE_COORDINATE.lat, SPARSE_COORDINATE.lon).summit.elevation, 1200);
  assert.strictEqual(deriveMidStation(result.stations.filter((s) => !s.derivedMid)).nameGenerated, true);
});

test('unnamed stations keep name null and are never invented', async () => {
  const deps = sparseDeps({ fetchElevation: async () => 1200 });
  const result = await detectStations({
    elements: deps.elements,
    lat: SPARSE_COORDINATE.lat,
    lon: SPARSE_COORDINATE.lon,
  }, deps);

  assert.ok(result.stations.every((s) => s.name === null || s.nameGenerated === true));
  assert.ok(result.stations.every((s) => s.name === null),
    'the fixture carries no names, so no station may be named');

  const fixtureNames = deps.elements
    .map((el) => (el.tags || {}).name)
    .filter(Boolean);
  assert.strictEqual(fixtureNames.length, 0);
  for (const station of result.stations) {
    assert.strictEqual(station.name, null);
  }
});

test('empty element list yields the no-stations gap', async () => {
  const deps = sparseDeps();
  const result = await detectStations({
    elements: [],
    lat: SPARSE_COORDINATE.lat,
    lon: SPARSE_COORDINATE.lon,
  }, deps);

  assert.deepStrictEqual(result, { stations: [], gaps: [{ code: 'no-stations' }], derivedMid: false });
});

/* ---------------------------------------------------------------------------
 * Weather pipeline: forecast processing and the snow source priority chain.
 * --------------------------------------------------------------------------- */

/** Station as produced by `js/core/stations.js` at the fixed test coordinate. */
const stationFixture = {
  id: 'osm-1',
  name: null,
  nameGenerated: false,
  coordinate: { lat: TEST_COORDINATE.lat, lon: TEST_COORDINATE.lon },
  elevation: 1189,
  elevationSource: 'open-meteo',
  osmNodeId: 1,
  manuallyAdjusted: false,
  isTerminal: true,
  stationType: null,
};

/** A second station a few hundred metres away, for multi-station favorites. */
const stationFixtureB = {
  ...stationFixture,
  id: 'osm-2',
  coordinate: { lat: 47.15050, lon: 9.77050 },
  osmNodeId: 2,
};

const SYNOP_TIMESTAMP = '2026-12-08T11:00:00Z';
const SNOWGRID_TIMESTAMP = '2026-12-08T09:00:00Z';

/**
 * Mocked weather dependencies. Every source is injected, so the suite never
 * reaches the network; each call is recorded in `calls`.
 * @param {object} [overrides]
 * @returns {object} deps plus `clock` and `calls`
 */
function weatherDeps(overrides = {}) {
  const calls = { forecast: 0, synop: 0, snowgrid: 0 };
  const clock = makeFakeClock('2026-12-08T12:00:00Z');

  const deps = {
    fetchForecast: async () => {
      calls.forecast += 1;
      return normalizeForecast(loadFixture('open-meteo-forecast-best-match'));
    },
    fetchSynop: async () => {
      calls.synop += 1;
      return { depthCm: 42, timestamp: SYNOP_TIMESTAMP };
    },
    fetchSnowgridDepth: async () => {
      calls.snowgrid += 1;
      return { depthCm: 35, timestamp: SNOWGRID_TIMESTAMP };
    },
    findNearestStation: () => ({ id: '11704', name: 'Teststation' }),
    storage: makeFakeStorage(),
    now: clock.now,
    ...overrides,
  };

  return { ...deps, clock, calls };
}

/** Raw Open-Meteo response carrying only hourly snow depth, in metres. */
function rawSnowDepthForecast(depthM, time = '2026-12-08T11:00') {
  return {
    timezone: 'Europe/Vienna',
    hourly: { time: [time], snow_depth: [depthM] },
    daily: { time: ['2026-12-08'] },
  };
}

test('refreshFavorite returns per-station forecast days and a snow reading', async () => {
  _resetRefreshState();
  const deps = weatherDeps();
  const result = await refreshFavorite({ id: 'fav-a', stations: [stationFixture] }, deps);

  const fixtureDailyCount = loadFixture('open-meteo-forecast-best-match').daily.time.length;
  assert.strictEqual(result.favoriteId, 'fav-a');
  assert.strictEqual(result.forecastDays.length, 1);
  assert.strictEqual(result.forecastDays[0].stationId, 'osm-1');
  assert.strictEqual(result.forecastDays[0].days.length, fixtureDailyCount);
  assert.strictEqual(result.snowReadings[0].reading.kind, 'measured');
  assert.strictEqual(result.snowReadings[0].stale, false);
  assert.strictEqual(result.errors.length, 0);
  assert.deepStrictEqual(
    result.hourly,
    normalizeForecast(loadFixture('open-meteo-forecast-best-match')).hourly
  );
  assert.strictEqual(typeof result.fetchedAt, 'number');
});

test('snow chain prefers measured over analysis and modelled', async () => {
  const all = await fetchStationSnow(stationFixture, weatherDeps());
  assert.strictEqual(all.reading.kind, 'measured');
  assert.strictEqual(all.reading.source, 'Teststation');
  assert.strictEqual(all.reading.depthCm, 42);

  const noSynopStation = await fetchStationSnow(
    stationFixture,
    weatherDeps({ findNearestStation: () => null })
  );
  assert.strictEqual(noSynopStation.reading.kind, 'analysis');
  assert.strictEqual(noSynopStation.reading.source, 'SNOWGRID-CL');
  assert.strictEqual(noSynopStation.reading.depthCm, 35);

  const modelled = await fetchStationSnow(
    stationFixture,
    weatherDeps({
      fetchSynop: async () => { throw new Error('SYNOP unavailable'); },
      fetchSnowgridDepth: async () => { throw new Error('SNOWGRID unavailable'); },
    })
  );
  assert.strictEqual(modelled.reading.kind, 'modelled');
  assert.strictEqual(modelled.reading.source, 'Open-Meteo');
  assert.strictEqual(modelled.stale, false);

  // The UI label keys follow the kind, not the provider name.
  assert.strictEqual(SOURCE_LABELS.measured, 'snow.source.synop');
  assert.strictEqual(SOURCE_LABELS.analysis, 'snow.source.snowgrid');
  assert.strictEqual(SOURCE_LABELS.modelled, 'snow.source.openMeteo');
});

test('no snow source yields reading null without fabricating data', async () => {
  const result = await fetchStationSnow(
    stationFixture,
    weatherDeps({
      findNearestStation: () => null,
      fetchSnowgridDepth: async () => { throw new Error('SNOWGRID unavailable'); },
      fetchForecast: async () => { throw new Error('Open-Meteo unavailable'); },
    })
  );

  assert.strictEqual(result.reading, null);
  assert.strictEqual(result.stale, false);
});

test('stale readings are flagged, not hidden', async () => {
  const deps = weatherDeps();

  // SYNOP is 5 h old (threshold 3 h); SNOWGRID stays within its 36 h window.
  deps.clock.set('2026-12-08T16:00:00Z');
  const withFreshAnalysis = await fetchStationSnow(stationFixture, deps);
  assert.strictEqual(withFreshAnalysis.reading.kind, 'analysis');
  assert.strictEqual(withFreshAnalysis.stale, false);

  // 40 h later every source exceeds its own threshold.
  deps.clock.set('2026-12-10T03:00:00Z');
  const allStale = await fetchStationSnow(stationFixture, deps);
  assert.strictEqual(allStale.stale, true);
  assert.strictEqual(allStale.reading.stale, true);
  assert.strictEqual(allStale.reading.kind, 'measured', 'highest-priority source is kept');
  assert.strictEqual(typeof allStale.reading.ageHours, 'number');
  assert.strictEqual(allStale.reading.ageHours, 40);

  assert.strictEqual(isFresh({ timestamp: SYNOP_TIMESTAMP }, 3, Date.parse('2026-12-08T16:00:00Z')), false);
  assert.strictEqual(isFresh({ timestamp: SNOWGRID_TIMESTAMP }, 36, Date.parse('2026-12-08T16:00:00Z')), true);
  assert.strictEqual(isFresh(null, 3, deps.now()), false);
});

test('snow depth metres are converted to centimetres', async () => {
  const result = await fetchStationSnow(
    stationFixture,
    weatherDeps({
      findNearestStation: () => null,
      fetchSnowgridDepth: async () => { throw new Error('SNOWGRID unavailable'); },
      fetchForecast: async () => normalizeForecast(rawSnowDepthForecast(0.35)),
    })
  );

  assert.strictEqual(result.reading.kind, 'modelled');
  assert.strictEqual(result.reading.depthCm, 35);
  assert.strictEqual(result.reading.timestamp, '2026-12-08T11:00');
});

test('daily snowfall is aggregated from hourly values', () => {
  const raw = loadFixture('open-meteo-forecast-best-match');
  const normalized = normalizeForecast(raw);

  // Expected sums derived from the fixture's hourly values, grouped by local day.
  const expected = new Map();
  raw.hourly.time.forEach((time, i) => {
    const day = time.slice(0, 10);
    expected.set(day, (expected.get(day) ?? 0) + raw.hourly.snowfall[i]);
  });

  const days = processForecast(normalized);
  for (const day of days) {
    assert.strictEqual(day.snowfallCm, Math.round((expected.get(day.date) ?? 0) * 10) / 10);
  }

  // Hourly sums are authoritative: the fixture's daily snowfall_sum is not used.
  assert.strictEqual(days[0].snowfallCm, 0);
  assert.strictEqual(normalized.daily[1].snowfallSumCm, 8.51);

  // Fractional hourly values are rounded to one decimal.
  const fractional = [
    { time: '2026-12-08T06:00', snowfallCm: 0.05 },
    { time: '2026-12-08T07:00', snowfallCm: 0.1 },
    { time: '2026-12-08T08:00', snowfallCm: 0.04 },
  ];
  const sum = aggregateDailySnowfall(fractional);
  assert.strictEqual(sum, 0.2);
  assert.strictEqual(Math.round(sum * 10) / 10, sum);
});

test('morning and afternoon icons come from the most severe window group', () => {
  const raw = {
    timezone: 'Europe/Vienna',
    hourly: {
      time: [
        '2026-12-08T05:00', '2026-12-08T06:00', '2026-12-08T07:00',
        '2026-12-08T08:00', '2026-12-08T09:00', '2026-12-08T11:00',
        '2026-12-08T12:00', '2026-12-08T14:00', '2026-12-08T16:00',
        '2026-12-08T19:00',
      ],
      weather_code: [0, 0, 3, 45, 71, 0, 51, 3, 0, 95],
    },
    daily: { time: ['2026-12-08'], temperature_2m_min: [-3], temperature_2m_max: [1], snowfall_sum: [0] },
  };

  const [day] = processForecast(normalizeForecast(raw));

  // 06–12: snow (71) outranks fog, overcast and clear; 12–18: rain (51).
  assert.strictEqual(day.morning.labelKey, 'weather.snow');
  assert.strictEqual(day.morning.code, 71);
  assert.strictEqual(day.afternoon.labelKey, 'weather.rain');
  assert.strictEqual(day.afternoon.code, 51);

  // Both dictionaries must carry the keys the UI renders.
  assert.ok(de[day.morning.labelKey]);
  assert.ok(en[day.morning.labelKey]);
  assert.ok(de[day.afternoon.labelKey]);
  assert.ok(en[day.afternoon.labelKey]);

  // Hours outside both windows (19:00 thunderstorm) never leak into the icons.
  assert.notStrictEqual(day.morning.code, 95);
  assert.notStrictEqual(day.afternoon.code, 95);
});

test('fresh snow windows sum 24 h and 72 h correctly', () => {
  const hourly = [
    { time: '2026-12-08T00:00', snowfallCm: 1 },
    { time: '2026-12-08T06:00', snowfallCm: 2 },
    { time: '2026-12-08T23:00', snowfallCm: 3 },
    { time: '2026-12-09T00:00', snowfallCm: 4 },
    { time: '2026-12-09T12:00', snowfallCm: 5 },
    { time: '2026-12-10T00:00', snowfallCm: 6 },
    { time: '2026-12-10T23:00', snowfallCm: 7 },
    { time: '2026-12-11T00:00', snowfallCm: 10 }, // outside both windows
  ];
  const from = '2026-12-08T00:00';

  assert.strictEqual(freshSnowWindowCm(hourly, from, 24), 1 + 2 + 3);
  assert.strictEqual(freshSnowWindowCm(hourly, from, 72), 1 + 2 + 3 + 4 + 5 + 6 + 7);
  assert.strictEqual(freshSnowWindowCm(hourly, '2026-12-11T00:00', 24), 10);
  assert.strictEqual(freshSnowWindowCm([], from, 72), 0);
});

test('refreshFavorite records per-station errors independently', async () => {
  _resetRefreshState();
  const failingCoord = `${stationFixture.coordinate.lat},${stationFixture.coordinate.lon}`;
  const deps = weatherDeps({
    fetchForecast: async ({ lat, lon }) => {
      if (`${lat},${lon}` === failingCoord) throw new Error('forecast upstream failed');
      return normalizeForecast(loadFixture('open-meteo-forecast-best-match'));
    },
  });

  const result = await refreshFavorite(
    { id: 'fav-mixed', stations: [stationFixture, stationFixtureB] },
    deps
  );

  assert.strictEqual(result.forecastDays[0].days, null);
  assert.strictEqual(result.forecastDays[1].days.length, 7);
  assert.strictEqual(result.errors.length, 1);
  assert.strictEqual(result.errors[0].type, 'forecast');
  assert.strictEqual(result.errors[0].stationId, 'osm-1');
  assert.strictEqual(result.snowReadings[0].reading.kind, 'measured', 'snow survives a failed forecast');
  assert.strictEqual(result.snowReadings[1].reading.kind, 'measured');
});

test('refreshFavorite offline serves cached forecast and snow without provider calls', async () => {
  _resetRefreshState();
  // Real clients with injected fetch/storage so the cache path is exercised.
  const storage = makeFakeStorage();
  const clock = makeFakeClock('2026-12-08T12:00:00Z');
  const calls = { forecast: 0, synop: 0, snowgrid: 0 };

  const onlineDeps = {
    storage,
    now: clock.now,
    fetchJson: async () => { calls.forecast += 1; return loadFixture('open-meteo-forecast-best-match'); },
    fetchSynop: async () => { calls.synop += 1; return { depthCm: 42, timestamp: SYNOP_TIMESTAMP }; },
    fetchSnowgridDepth: async () => { calls.snowgrid += 1; return { depthCm: 35, timestamp: SNOWGRID_TIMESTAMP }; },
    findNearestStation: () => ({ id: '11704', name: 'Teststation' }),
  };
  await refreshFavorite({ id: 'fav-offline', stations: [stationFixture] }, onlineDeps);

  // Offline afterwards, past every TTL: providers must never be reached and
  // the cached forecast/snow are served with their fetch time (REQ-NET-03).
  // Past every cache TTL and freshness threshold, so cached data must be
  // served flagged as stale rather than re-requested.
  clock.advance(40 * 60 * 60 * 1000);
  const offlineDeps = {
    ...onlineDeps,
    offline: true,
    fetchJson: async () => { calls.forecast += 1; return loadFixture('open-meteo-forecast-best-match'); },
    fetchSynop: async () => { calls.synop += 1; return { depthCm: 99, timestamp: SYNOP_TIMESTAMP }; },
    fetchSnowgridDepth: async () => { calls.snowgrid += 1; return { depthCm: 99, timestamp: SNOWGRID_TIMESTAMP }; },
  };

  const result = await refreshFavorite({ id: 'fav-offline', stations: [stationFixture] }, offlineDeps);

  // Two online calls: the 7-day forecast plus the modelled snow depth (days: 1).
  assert.strictEqual(calls.forecast, 2, 'no forecast request while offline');
  assert.strictEqual(calls.synop, 1, 'no SYNOP request while offline');
  assert.strictEqual(calls.snowgrid, 1, 'no SNOWGRID request while offline');
  assert.strictEqual(result.errors.length, 0, 'cached data is not reported as an error');
  assert.strictEqual(result.forecastDays[0].days.length, 7, 'cached forecast rows survive');
  assert.strictEqual(result.forecastDays[0].cachedAt, Date.parse('2026-12-08T12:00:00Z'),
    'the cached fetch time is carried to the UI');
  assert.strictEqual(result.snowReadings[0].reading.depthCm, 42, 'cached snow depth is shown');
  assert.strictEqual(result.snowReadings[0].stale, true, 'cached snow is flagged stale');
});

test('refreshFavorite offline without cache reports errors instead of inventing data', async () => {
  _resetRefreshState();
  // Real clients, empty cache, offline: nothing is fetched and nothing is invented.
  const deps = {
    storage: makeFakeStorage(),
    now: makeFakeClock('2026-12-08T12:00:00Z').now,
    offline: true,
    fetchJson: async () => { throw new Error('offline'); },
    fetchSynop: async () => ({ depthCm: 42, timestamp: SYNOP_TIMESTAMP }),
    fetchSnowgridDepth: async () => ({ depthCm: 35, timestamp: SNOWGRID_TIMESTAMP }),
    findNearestStation: () => ({ id: '11704', name: 'Teststation' }),
  };

  const result = await refreshFavorite({ id: 'fav-cold', stations: [stationFixture] }, deps);

  assert.strictEqual(result.forecastDays[0].days, null);
  assert.strictEqual(result.forecastDays[0].cachedAt, null);
  assert.strictEqual(result.snowReadings[0].reading, null);
  assert.strictEqual(result.snowReadings[0].stale, false);
  assert.strictEqual(result.errors.length, 2, 'the missing forecast and snow are reported');
  assert.strictEqual(result.errors[0].type, 'forecast');
  assert.strictEqual(result.errors[0].sourceKey, 'errors.source.openMeteo');
  assert.strictEqual(result.errors[0].reasonKey, 'errors.reason.offline');
  assert.strictEqual(result.errors[1].type, 'snow');
  assert.strictEqual(result.errors[1].sourceKey, 'errors.source.geosphere');
  assert.strictEqual(result.errors[1].reasonKey, 'errors.reason.offline');
});

test('refreshAll refreshes favorites without concurrent overlap', async () => {
  _resetRefreshState();

  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  // Count only the 7-day forecast requests; the snow chain also queries
  // Open-Meteo, but with `days: 1` for the modelled snow depth.
  const forecastCalls = new Map();

  const deps = weatherDeps({
    fetchForecast: async ({ lat, lon, days }) => {
      if (days !== 7) return normalizeForecast(loadFixture('open-meteo-forecast-best-match'));
      const key = `${lat},${lon}`;
      forecastCalls.set(key, (forecastCalls.get(key) ?? 0) + 1);
      await gate;
      return normalizeForecast(loadFixture('open-meteo-forecast-best-match'));
    },
  });

  const stationKey = (station) => `${station.coordinate.lat},${station.coordinate.lon}`;

  const favA = { id: 'fav-a', stations: [stationFixture] };
  const favB = { id: 'fav-b', stations: [stationFixtureB] };

  const first = refreshAll([favA, favB], deps);
  const second = refreshAll([favA], deps); // overlaps while the first is pending
  release();

  const [firstResults, secondResults] = await Promise.all([first, second]);

  assert.strictEqual(firstResults.length, 2);
  assert.strictEqual(firstResults[0].favoriteId, 'fav-a');
  assert.strictEqual(firstResults[1].favoriteId, 'fav-b');
  assert.strictEqual(secondResults.length, 1);
  assert.strictEqual(secondResults[0], firstResults[0], 'the overlap must reuse the running refresh');
  assert.strictEqual(forecastCalls.get(stationKey(stationFixture)), 1, 'fav-a must fetch once');
  assert.strictEqual(forecastCalls.get(stationKey(stationFixtureB)), 1, 'fav-b must fetch once');

  // After completion the guard is cleared, so a later refresh fetches again.
  const third = await refreshAll([favA], deps);
  assert.strictEqual(forecastCalls.get(stationKey(stationFixture)), 2);
  assert.strictEqual(third[0].favoriteId, 'fav-a');
});

/**
 * Fixture coverage audit. A spy on the global fetch proves the mocked suite
 * never reaches the network; the fixture scan proves every recorded response
 * is actually exercised. The spy is installed for the whole file and restored
 * here, before the opt-in live section below runs.
 */
const fetchSpy = makeFakeFetch({});
const restoreFetch = installGlobals({ fetch: fetchSpy });

test('default integration run performs no network calls', () => {
  try {
    assert.strictEqual(fetchSpy.calls.length, 0, 'mocked tests must never call global fetch');
  } finally {
    restoreFetch();
  }
});

test('every recorded fixture is exercised by the suite', () => {
  const fixtureNames = readdirSync(FIXTURE_DIR)
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.slice(0, -'.json'.length));

  const sources = readdirSync(TESTS_DIR)
    .filter((file) => file.endsWith('.js'))
    .map((file) => readFileSync(path.join(TESTS_DIR, file), 'utf8'));

  const loaded = new Set();
  for (const source of sources) {
    for (const match of source.matchAll(/loadFixture\(\s*'([^']+)'/g)) {
      loaded.add(match[1]);
    }
  }

  const unexercised = fixtureNames.filter((name) => !loaded.has(name));
  assert.deepStrictEqual(unexercised, [], 'every fixture must be loaded by at least one test');
  assert.ok(fixtureNames.length >= 8, 'the fixture directory must hold the recorded responses');
});

/**
 * GeoSphere sources driven by their recorded responses. The parsers are
 * exercised through `fetchJson` injection, so the fixture shapes — not
 * hand-written payloads — decide the expected values.
 */
function geosphereJson(url) {
  if (url.includes('station/historical')) return loadFixture('geosphere-synop-station');
  if (url.includes('timeseries/historical')) return loadFixture('geosphere-snowgrid-timeseries');
  throw new TypeError(`No fixture route for ${url}`);
}

test('SYNOP fixture yields null depth when the station reported no snow', async () => {
  const reading = await fetchSynop('11304', { fetchJson: geosphereJson });
  const fixture = loadFixture('geosphere-synop-station');

  assert.strictEqual(reading.kind, 'measured');
  // The recorded SYNOP report carries only nulls for snow depth/fresh snow.
  const snowValues = fixture.features[0].properties.parameters.schnee.data
    .filter((value) => value !== null);
  assert.strictEqual(snowValues.length, 0);
  assert.strictEqual(reading.depthCm, null);
  assert.strictEqual(reading.freshSnowCm, null);
  assert.strictEqual(reading.timestamp, null);

  // Temperature is present in the fixture and must survive parsing.
  const temperatures = fixture.features[0].properties.parameters.T.data
    .filter((value) => value !== null);
  assert.strictEqual(reading.temperatureC, temperatures[temperatures.length - 1]);
});

test('SNOWGRID fixture converts metres to centimetres with its own timestamp', async () => {
  const fixture = loadFixture('geosphere-snowgrid-timeseries');
  const reading = await fetchSnowgridDepth(TEST_COORDINATE.lat, TEST_COORDINATE.lon, {
    fetchJson: geosphereJson,
  });

  const param = fixture.features[0].properties.parameters.snow_depth;
  const lastIndex = param.data.reduce((best, value, index) =>
    typeof value === 'number' ? index : best, -1);

  assert.strictEqual(reading.kind, 'analysis');
  assert.strictEqual(reading.depthCm, Math.round(param.data[lastIndex] * 100 * 10) / 10);
  assert.strictEqual(reading.timestamp, fixture.timestamps[lastIndex]);
});

test('fixture-driven snow chain falls back to analysis when SYNOP reports nothing', async () => {
  const result = await fetchStationSnow(stationFixture, {
    fetchJson: geosphereJson,
    fetchForecast: async () => normalizeForecast(loadFixture('open-meteo-forecast-best-match')),
    storage: makeFakeStorage(),
    now: makeFakeClock('2026-12-08T12:00:00Z').now,
  });

  // SYNOP depth is null in the fixture, so the SNOWGRID analysis wins.
  assert.strictEqual(result.reading.kind, 'analysis');
  assert.strictEqual(result.reading.source, 'SNOWGRID-CL');
  assert.strictEqual(result.stale, false);

  // The nearest curated SYNOP station must satisfy the configured windows.
  const nearest = findNearestStation(
    TEST_COORDINATE.lat,
    TEST_COORDINATE.lon,
    stationFixture.elevation
  );
  assert.ok(nearest, 'a SYNOP station must be near the fixed coordinate');
  const distanceKm = haversineM(TEST_COORDINATE.lat, TEST_COORDINATE.lon, nearest.lat, nearest.lon) / 1000;
  assert.ok(distanceKm <= CONFIG.thresholds.synopMaxDistanceKm);
  assert.ok(Math.abs(nearest.elevation - stationFixture.elevation) <= CONFIG.thresholds.synopMaxElevationDiffM);
});

/**
 * Opt-in live integration section. Nothing here runs unless the suite is
 * started with SKI_LIVE_TESTS=1, so the default `npm test` run stays fully
 * mocked and never touches the network. Live assertions deliberately avoid
 * resort/station names and absolute values: public OSM and provider data
 * change over time.
 */
const LIVE = process.env.SKI_LIVE_TESTS === '1';
const LIVE_SKIP = LIVE ? false : 'SKI_LIVE_TESTS not set';

/** Live results are fetched once and reused by the live tests below. */
let liveAreaPromise = null;
let liveStationsPromise = null;

/**
 * Provider instability (exhausted Overpass mirrors, rate limits) must skip a
 * live test rather than fail it: the app under test behaves correctly, the
 * public endpoint is simply unavailable right now.
 * @param {import('node:test').TestContext} t
 * @param {Promise<*>} promise
 * @returns {Promise<*|undefined>} the resolved value, or undefined when skipped
 */
async function liveOrSkip(t, promise) {
  try {
    return await promise;
  } catch (err) {
    if (err instanceof OverpassUnavailableError) {
      t.skip('Overpass instances unavailable — provider instability');
      return undefined;
    }
    throw err;
  }
}

async function liveArea() {
  if (!liveAreaPromise) {
    liveAreaPromise = fetchSkiAreaData({
      lat: TEST_COORDINATE.lat,
      lon: TEST_COORDINATE.lon,
      radiusM: CONFIG.thresholds.resortRadiusM,
    });
  }
  return liveAreaPromise;
}

async function liveStations() {
  if (!liveStationsPromise) {
    const elements = await liveArea();
    liveStationsPromise = detectStations({
      elements,
      lat: TEST_COORDINATE.lat,
      lon: TEST_COORDINATE.lon,
    });
  }
  return liveStationsPromise;
}

test('live discovery at the fixed coordinate', { skip: LIVE_SKIP }, async (t) => {
  const result = await liveOrSkip(t, identifyResort(TEST_COORDINATE));
  if (!result) return;

  assert.ok(Array.isArray(result.candidates), 'candidates must be an array');
  assert.ok(result.candidates.length >= 1, 'at least one candidate must be found');
  if (result.selected) {
    assert.ok(result.selected.stationCount >= 1, 'the selected resort must have stations');
    assert.ok(result.selected.score > 0, 'the selected resort must score above zero');
  }
});

test('live station detection at the fixed coordinate', { skip: LIVE_SKIP }, async (t) => {
  const detected = await liveOrSkip(t, liveStations());
  if (!detected) return;

  for (const station of detected.stations) {
    assert.ok(Number.isFinite(station.coordinate.lat), 'latitude must be finite');
    assert.ok(Number.isFinite(station.coordinate.lon), 'longitude must be finite');
    assert.ok(
      station.elevation === null || Number.isFinite(station.elevation),
      'elevation must be a finite number or null'
    );
  }
});

test('live forecast at the fixed coordinate', { skip: LIVE_SKIP }, async () => {
  // Independent of Overpass: the forecast endpoint is queried at the fixed
  // coordinate directly so provider instability on one API cannot hide the
  // other. Elevation is optional for the request.
  const elevation = await fetchElevation(TEST_COORDINATE.lat, TEST_COORDINATE.lon).catch(() => null);

  const forecast = await fetchForecast({
    lat: TEST_COORDINATE.lat,
    lon: TEST_COORDINATE.lon,
    elevation,
    days: 7,
  });

  assert.ok(forecast.hourly.length > 0, 'hourly values must be present');
  assert.strictEqual(forecast.daily.length, 7, 'seven daily days must be present');

  const processed = processForecast(forecast);
  assert.strictEqual(processed.length, forecast.daily.length);
  for (const day of processed) {
    assert.ok(Number.isFinite(day.snowfallCm), 'daily snowfall must be numeric');
  }
});

test('live snow reading at the fixed coordinate', { skip: LIVE_SKIP }, async () => {
  // A detected station is preferred; when Overpass is unavailable the fixed
  // coordinate itself is used so the snow chain is still exercised live.
  let station = null;
  try {
    const detected = await liveStations();
    station = detected.stations[0] ?? null;
  } catch (err) {
    if (!(err instanceof OverpassUnavailableError)) throw err;
  }

  let elevation = station ? station.elevation : null;
  if (!Number.isFinite(elevation)) {
    elevation = await fetchElevation(TEST_COORDINATE.lat, TEST_COORDINATE.lon).catch(() => null);
  }

  const target = station
    ? station
    : { coordinate: TEST_COORDINATE, elevation: Number.isFinite(elevation) ? elevation : null };

  const result = await fetchStationSnow(target);

  assert.ok('reading' in result, 'result must expose a reading');
  assert.ok(typeof result.stale === 'boolean', 'result must expose a stale flag');
  if (result.reading) {
    assert.ok(Number.isFinite(result.reading.depthCm), 'depth must be finite');
    assert.ok(result.reading.depthCm >= 0, 'depth must not be negative');
    assert.ok(
      ['measured', 'analysis', 'modelled'].includes(result.reading.kind),
      'reading kind must be one of the known source kinds'
    );
    assert.ok(Number.isFinite(Date.parse(result.reading.timestamp)), 'timestamp must parse');
  }
});
