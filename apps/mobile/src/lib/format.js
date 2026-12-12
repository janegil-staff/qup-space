// apps/mobile/src/lib/format.js
export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts.at(-1)[0] : '')).toUpperCase() || '?';
}

const startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function daysFromToday(iso) {
  return Math.round((startOf(new Date(iso)) - startOf(new Date())) / 86_400_000);
}

export function formatDue(iso) {
  if (!iso) return null;
  const days = daysFromToday(iso);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  const date = new Date(iso);
  return date.toLocaleDateString('en-GB', {
    weekday: Math.abs(days) < 7 ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
  });
}

export const isOverdue = (iso, completed) => Boolean(iso) && !completed && daysFromToday(iso) < 0;

/** yyyy-mm-dd, `days` from today */
export function dateFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function greeting(name = '') {
  const h = new Date().getHours();
  const part =
    h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return `${part}, ${name.split(' ')[0]}`;
}
