// Demo clock helpers. Times are local wall-clock ISO strings without a zone
// ("2026-10-22T08:30:00"), so the demo reads the same on any machine.

const pad = n => String(n).padStart(2, '0');

export function toIso(date) {
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

export const parse = iso => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
export const dateOf = iso => iso.slice(0, 10);
export const addMinutes = (iso, min) => toIso(new Date(parse(iso).getTime() + min * 60000));
export const addDays = (iso, days) => addMinutes(iso, days * 1440);
export const daysBetween = (fromIso, toIsoValue) =>
  Math.round((parse(dateOf(toIsoValue)) - parse(dateOf(fromIso))) / 86400000);
export const minutesBetween = (a, b) => Math.round((parse(b) - parse(a)) / 60000);
export const formatTime = iso => (iso ? `${iso.slice(5, 10)} ${iso.slice(11, 16)}` : '—');
export const formatDate = iso => (iso ? iso.slice(0, 10) : '—');

// Moves the demo clock forward; every recorded action uses state.now.
export function tick(state, minutes = 1) {
  state.now = addMinutes(state.now, minutes);
  return state.now;
}

// Certificate state (PRD section 7): valid / expiring within 30 days / expired.
export const EXPIRY_WARNING_DAYS = 30;
export function certState(expires, now) {
  const left = daysBetween(now, expires);
  if (left < 0) return '已过期';
  if (left <= EXPIRY_WARNING_DAYS) return '即将到期';
  return '有效';
}
