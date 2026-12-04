// Demo state persistence. The browser keeps one JSON document in localStorage;
// tests pass an in-memory storage. Reset rebuilds the deterministic seed.
import {createSeed, SCHEMA} from './seed.mjs';
import {tick} from '../domain/time.mjs';

const ACTION_MINUTES = 2;

export const STORAGE_KEY = 'hz-demo-state-v1';

export function memoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
  };
}

const browserStorage = () => (typeof localStorage === 'undefined' ? memoryStorage() : localStorage);

export function loadState(storage = browserStorage()) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.schema === SCHEMA) return parsed;
    }
  } catch {
    // Unreadable or blocked storage falls back to a fresh seed; the demo must open.
  }
  return createSeed();
}

export function saveState(state, storage = browserStorage()) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function resetState(storage = browserStorage()) {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  const fresh = createSeed();
  saveState(fresh, storage);
  return fresh;
}

// Applies an updater to a copy of the state. The updater mutates the draft and may
// return a value; a thrown error leaves the original state untouched.
export function applyUpdate(state, updater, label = '') {
  const draft = structuredClone(state);
  // Each recorded action moves the demo clock on a little, so timelines read naturally.
  if (label) tick(draft, ACTION_MINUTES);
  const result = updater(draft);
  draft.revision = (state.revision || 0) + 1;
  if (label) draft.log.unshift({time: draft.now, label});
  if (draft.log.length > 200) draft.log.length = 200;
  return {state: draft, result};
}
