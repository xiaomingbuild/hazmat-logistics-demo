// What each demo role may see (PRD section 3 "数据范围").
import {PARK} from './catalog.mjs';
import {PERSONA} from './roles.mjs';

export function enterpriseScope(role) {
  return role.scope === 'enterprise' ? PERSONA.enterpriseId : null;
}

export function visibleWaybills(state, role) {
  if (role.scope === 'enterprise') return state.waybills.filter(w => w.enterpriseId === PERSONA.enterpriseId);
  if (role.scope === 'park') return state.waybills.filter(w => w.appointment?.park === PARK.name);
  if (role.scope === 'self') return state.waybills.filter(w => w.driverId === PERSONA.driverId);
  return state.waybills;
}

export function visibleEnterprises(state, role) {
  const only = enterpriseScope(role);
  return only ? state.enterprises.filter(e => e.id === only) : state.enterprises;
}

export function visibleVehicles(state, role) {
  const only = enterpriseScope(role);
  return only ? state.vehicles.filter(v => v.enterpriseId === only) : state.vehicles;
}

export function visiblePeople(state, role) {
  const only = enterpriseScope(role);
  return only ? state.people.filter(p => p.enterpriseId === only) : state.people;
}

export function visibleTanks(state, role) {
  const vehicles = new Set(visibleVehicles(state, role).map(v => v.id));
  return enterpriseScope(role) ? state.tanks.filter(t => vehicles.has(t.vehicleId)) : state.tanks;
}

// The enterprise a role creates waybills for; government roles only view.
export const canCreateWaybill = role => role.id === 'R7';
export const canOperatePark = role => role.id === 'R6';
export const canArchiveWaybill = role => ['R2', 'R3', 'R7'].includes(role.id);

// Profiles: city and hazmat roles open any; the enterprise only its own records.
const PROFILE_ROLES = new Set(['R1', 'R2', 'R3', 'R7']);

export function canOpenProfile(state, role, id) {
  if (!PROFILE_ROLES.has(role.id)) return false;
  if (role.scope !== 'enterprise') return true;
  if (id === PERSONA.enterpriseId) return true;
  const record = state.vehicles.find(v => v.id === id) || state.people.find(p => p.id === id);
  return Boolean(record) && record.enterpriseId === PERSONA.enterpriseId;
}
