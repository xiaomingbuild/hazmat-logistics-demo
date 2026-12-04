// Certificate expiry across the archives (E02: remind 30 days ahead, block after).
import {certState} from './time.mjs';
import {nextId} from './lookup.mjs';

export function certificates(state, {enterprises, vehicles, people, tanks}) {
  const out = [];
  const add = (type, subject, name, expires, enterpriseId) =>
    out.push({type, subject, name, expires, enterpriseId, state: certState(expires, state.now)});
  for (const e of enterprises) add('企业', e.short, '危货运输许可', e.license.expires, e.id);
  for (const v of vehicles) {
    add('车辆', v.plate, '行驶证', v.licenses.driving.expires, v.enterpriseId);
    add('车辆', v.plate, '道路运输证', v.licenses.transport.expires, v.enterpriseId);
  }
  for (const p of people) add('人员', `${p.name}（${p.role}）`, '从业资格证', p.cert.expires, p.enterpriseId);
  for (const t of tanks) add('罐体', t.no, '罐体检验', t.inspection.expires, null);
  return out;
}

// One reminder task per expiring certificate, pushed to the enterprise safety officer.
export function createReminders(state, items) {
  state.reminders ||= [];
  const known = new Set(state.reminders.map(r => `${r.subject}|${r.name}`));
  const fresh = items.filter(i => i.state === '即将到期' && !known.has(`${i.subject}|${i.name}`));
  for (const item of fresh) {
    state.reminders.unshift({id: nextId(state, 'TX'), time: state.now, ...item, status: '已推送'});
  }
  return fresh.length;
}
