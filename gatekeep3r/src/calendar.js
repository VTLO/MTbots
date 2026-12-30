// One patrol a day: the 30-day plan, what is due, and a calendar file (.ics) for the owner's agenda.
export const DAYS = 30;
const p2 = (n) => String(n).padStart(2, '0');
export const dayKey = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const validTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || '');

// The window keeps its start date until it is over, so past days stay visible.
export const windowStart = (since, today) => (since && today >= since && today <= addDays(since, DAYS - 1) ? since : today);
export const plan = (start) => Array.from({ length: DAYS }, (_, i) => addDays(start, i));

export function dayStatus(key, { today, since, history = [], skipped = [] }) {
  const run = history.filter((h) => h.day === key).pop();
  if (run) return run.level;
  if (skipped.includes(key)) return 'skipped';
  return key < today && since && key >= since ? 'missed' : 'planned';
}

export function isDue(now, time, history = [], skipped = []) {
  const today = dayKey(now);
  return validTime(time) && `${p2(now.getHours())}:${p2(now.getMinutes())}` >= time && !skipped.includes(today) && !history.some((h) => h.day === today);
}

const fold = (line) => line.match(/.{1,60}/gu).join('\r\n ');
export function ics(keys, time, lang = 'en', stamp = new Date()) {
  const at = (validTime(time) ? time : '09:00').replace(':', '');
  const title = lang === 'fr' ? 'Patrouille GateKeep3r' : 'GateKeep3r patrol';
  const text = lang === 'fr' ? 'Ouvrir GateKeep3r et lire le rapport de patrouille.' : 'Open GateKeep3r and read the patrol report.';
  const dtstamp = stamp.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const events = keys.flatMap((k) => ['BEGIN:VEVENT', `UID:gatekeep3r-${k}@vtlo`, `DTSTAMP:${dtstamp}`, `DTSTART:${k.replace(/-/g, '')}T${at}00`, 'DURATION:PT15M', `SUMMARY:${title}`, `DESCRIPTION:${text}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VTLO//GateKeep3r//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
