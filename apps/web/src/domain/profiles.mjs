// Object profiles (画像): one place to see everything about an enterprise,
// vehicle, person or district — files, trips, alerts, scores, rectification.
// History (30 days) and today's live records are combined.
import {addDays, dateOf} from './time.mjs';
import {createRng} from '../data/rng.mjs';

const OPEN = new Set(['待处置', '处置中']);

export function profileKind(id) {
  if (/^E\d+$/.test(id)) return 'enterprise';
  if (/^V\d+$/.test(id)) return 'vehicle';
  if (/^[DSM]\d+$/.test(id)) return 'person';
  return 'district';
}

// Trips and alerts in one shape for tables: history rows plus today's live rows.
export function tripsOf(state, history, match) {
  const live = state.waybills
    .filter(w => w.status !== '草稿' && match(w))
    .map(w => ({
      id: w.id,
      date: w.createdAt.slice(0, 10),
      mediumId: w.mediumId,
      status: w.status,
      plate: w.plate,
      driverId: w.driverId,
      vehicleId: w.vehicleId,
      enterpriseId: w.enterpriseId,
      live: true,
    }));
  const past = history.waybills.filter(match).map(w => ({...w, status: '已归档', live: false}));
  return [...live, ...past].sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function alarmsOf(state, history, match) {
  const live = state.alarms.filter(match).map(a => ({
    id: a.id,
    date: a.time.slice(0, 10),
    time: a.time,
    type: a.type,
    level: a.level,
    status: a.status,
    plate: a.plate,
    vehicleId: a.vehicleId,
    live: true,
  }));
  const past = history.alarms.filter(match).map(a => ({
    ...a,
    time: `${a.date}T${String(a.hour).padStart(2, '0')}:00:00`,
    status: a.closed ? '已归档' : '处置中',
    plate: state.vehicles.find(v => v.id === a.vehicleId)?.plate,
    live: false,
  }));
  return [...live, ...past].sort((a, b) => (a.time < b.time ? 1 : -1));
}

// Daily score over the last 30 days, rebuilt backwards from today's score.
export function scoreTimeline(state, kind, subject, days = 30) {
  const ledger = state.credit.ledger.filter(l => l.kind === kind && l.subjectId === subject.id);
  const points = [];
  let score = subject.score;
  for (let d = 0; d <= days; d++) {
    const date = dateOf(addDays(state.now, -d));
    points.unshift({key: date, label: date.slice(5), value: score});
    for (const l of ledger.filter(x => x.time.startsWith(date))) score -= l.delta;
    score = Math.max(0, score);
  }
  return points;
}

// Monthly risk score for the last six months (earlier months are demo values
// derived from the enterprise; the current month is today's evaluation).
export function riskTrend(state, enterprise) {
  const rng = createRng(Number(enterprise.id.slice(1)) * 97);
  const months = [];
  let score = enterprise.riskScore;
  for (let m = 0; m < 6; m++) {
    const date = new Date(`${state.now.slice(0, 7)}-01T00:00:00`);
    date.setMonth(date.getMonth() - m);
    months.unshift({
      key: `${date.getFullYear()}-${date.getMonth() + 1}`,
      label: `${date.getMonth() + 1}月`,
      value: score,
    });
    score = Math.max(55, Math.min(99, score + rng.int(-4, 5)));
  }
  return months;
}

// Training records that add up to the person's recorded hours.
export function trainingRecords(state, person) {
  const year = state.now.slice(0, 4);
  const records = [
    {
      date: `${year}-03-15`,
      course: '岗前 / 年度继续教育：危险货物道路运输法规',
      hours: Math.min(12, person.trainingHours),
    },
  ];
  const rest = person.trainingHours - records[0].hours;
  if (rest > 0) records.push({date: `${year}-06-20`, course: '应急处置与典型事故案例', hours: Math.min(12, rest)});
  if (rest > 12) records.push({date: `${year}-09-10`, course: '疲劳与超速危害、主动安全装置使用', hours: rest - 12});
  if (person.training) {
    records.push({
      date: person.training.startedAt.slice(0, 10),
      course: `红码恢复线上培训（${person.training.daysDone} / 3 天）`,
      hours: 0,
    });
  }
  return records;
}

export function summary(trips, alarms) {
  const violations = alarms.filter(a => a.level >= 2).length;
  return {
    trips: trips.length,
    alarms: alarms.length,
    violations,
    rate: trips.length ? Math.round((violations / trips.length) * 10000) / 100 : 0,
    open: alarms.filter(a => OPEN.has(a.status)).length,
  };
}
