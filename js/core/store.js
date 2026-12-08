// Favorites store: persistence, schema, manual corrections.
// All storage access goes through an injected `storage` (defaults to localStorage).

export const STORAGE_KEY = 'ski-favorites';
export const SCHEMA_VERSION = 1;

function resolveStorage(deps) {
  if (deps && deps.storage) return deps.storage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}

function readRaw(deps) {
  const storage = resolveStorage(deps);
  if (!storage) return [];
  let text = null;
  try {
    text = storage.getItem(STORAGE_KEY);
  } catch {
    return [];
  }
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    if (!parsed || parsed.v !== SCHEMA_VERSION || !Array.isArray(parsed.favorites)) {
      throw new Error('unexpected schema');
    }
    return parsed.favorites;
  } catch (err) {
    console.warn('Skiwetter: favorites data corrupt, resetting to empty list.', err);
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // ignore removal failure
    }
    return [];
  }
}

function writeRaw(favorites, deps) {
  const storage = resolveStorage(deps);
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ v: SCHEMA_VERSION, favorites }));
  } catch (err) {
    console.warn('Skiwetter: failed to persist favorites.', err);
  }
}

export function loadFavorites(deps = {}) {
  return readRaw(deps);
}

export function saveFavorite(fav, deps = {}) {
  if (!fav || !fav.id) return loadFavorites(deps);
  const favorites = readRaw(deps);
  const index = favorites.findIndex((f) => f.id === fav.id);
  if (index >= 0) {
    favorites[index] = fav;
  } else {
    favorites.push(fav);
  }
  writeRaw(favorites, deps);
  return favorites;
}

export function removeFavorite(id, deps = {}) {
  const favorites = readRaw(deps).filter((f) => f.id !== id);
  writeRaw(favorites, deps);
  return favorites;
}

export function reorderFavorites(ids, deps = {}) {
  const favorites = readRaw(deps);
  const byId = new Map(favorites.map((f) => [f.id, f]));
  const reordered = [];
  for (const id of ids) {
    const fav = byId.get(id);
    if (fav) {
      reordered.push(fav);
      byId.delete(id);
    }
  }
  // Keep any favorites not mentioned in the id list, in their original order.
  for (const fav of favorites) {
    if (byId.has(fav.id)) reordered.push(fav);
  }
  writeRaw(reordered, deps);
  return reordered;
}

export function renameFavorite(id, name, deps = {}) {
  const favorites = readRaw(deps);
  const fav = favorites.find((f) => f.id === id);
  if (!fav) return favorites;
  fav.name = name;
  fav.nameEdited = true;
  writeRaw(favorites, deps);
  return favorites;
}

export function updateStationCoords(id, stationId, lat, lon, deps = {}) {
  const favorites = readRaw(deps);
  const fav = favorites.find((f) => f.id === id);
  if (!fav || !Array.isArray(fav.stations)) return favorites;
  const station = fav.stations.find((s) => s.id === stationId);
  if (!station) return favorites;
  station.coordinate = { lat, lon };
  station.manuallyAdjusted = true;
  writeRaw(favorites, deps);
  return favorites;
}

export function updateFavoriteCoordinate(id, lat, lon, deps = {}) {
  const favorites = readRaw(deps);
  const fav = favorites.find((f) => f.id === id);
  if (!fav) return favorites;
  fav.coordinate = { lat, lon };
  writeRaw(favorites, deps);
  return favorites;
}

// Best-effort persistent storage request; failure is ignored (REQ-UI-05).
export function requestPersistentStorage(deps = {}) {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
  } catch {
    // ignore
  }
}