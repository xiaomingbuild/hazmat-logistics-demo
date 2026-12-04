// Read-only figures for the credit page.
export function codeDistribution(list) {
  const out = {绿: 0, 黄: 0, 红: 0};
  for (const s of list) out[s.code] += 1;
  return out;
}

export function riskDistribution(enterprises) {
  const out = {低: 0, 中: 0, 高: 0};
  for (const e of enterprises) out[e.risk] += 1;
  return out;
}

// The feedback loop in numbers: how often a red code stopped a waybill at the
// issuance gate (A08) and a vehicle at the park gate.
export function feedbackStats(state) {
  const issuance = state.waybills.filter(w => w.gate && w.gate.items.some(i => i.code === 'A08' && !i.pass));
  const gate = state.gateRecords.filter(g => g.redCode);
  const stopped = state.people.filter(p => p.status === '停止上岗');
  return {issuanceBlocked: issuance.length, gateBlocked: gate.length, stoppedDrivers: stopped.length};
}

export const ledgerFor = (state, kind, id) => state.credit.ledger.filter(l => l.kind === kind && l.subjectId === id);
