// Small lookups shared by rules and pages.
export const vehicleById = (state, id) => state.vehicles.find(v => v.id === id);
export const vehicleByPlate = (state, plate) => state.vehicles.find(v => v.plate === plate.trim());
export const personById = (state, id) => state.people.find(p => p.id === id);
export const tankById = (state, id) => state.tanks.find(t => t.id === id);
export const enterpriseById = (state, id) => state.enterprises.find(e => e.id === id);
export const waybillById = (state, id) => state.waybills.find(w => w.id === id);
export const ticketById = (state, id) => state.tickets.find(t => t.id === id);

export const personName = (state, id) => personById(state, id)?.name || '—';
export function enterpriseName(state, id, fallback = '—') {
  return enterpriseById(state, id)?.short || fallback;
}

export function nextId(state, prefix, width = 4) {
  state.seq[prefix] = (state.seq[prefix] || 0) + 1;
  return `${prefix}${String(state.seq[prefix]).padStart(width, '0')}`;
}
