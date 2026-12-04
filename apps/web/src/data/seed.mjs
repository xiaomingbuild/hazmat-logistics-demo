// Builds the complete demo state. Deterministic: the same seed always gives the
// same data, so "reset" means "rebuild from the seed".
import {createRng} from './rng.mjs';
import {createMaster} from './seed-master.mjs';
import {createLive} from './seed-live.mjs';
import {createSupervision} from './seed-supervision.mjs';

export const SCHEMA = 5;
export const DEMO_NOW = '2026-10-22T08:30:00';

export function emptyState(now = DEMO_NOW) {
  return {
    schema: SCHEMA,
    revision: 0,
    now,
    seq: {},
    enterprises: [],
    vehicles: [],
    tanks: [],
    people: [],
    districts: [],
    waybills: [],
    alarms: [],
    orders: [],
    credit: {ledger: [], appeals: [], recoveries: []},
    park: null,
    gateRecords: [],
    queue: [],
    tickets: [],
    inspections: [],
    voiceLogs: [],
    escortCalls: [],
    log: [],
    mainline: {waybillId: null, step: 0},
    scenarios: {},
    fences: [],
  };
}

export function createSeed(seed = 20261022) {
  const rng = createRng(seed);
  const state = emptyState();
  Object.assign(state, createMaster(rng, state.now));
  createLive(state, rng);
  createSupervision(state);
  return state;
}
