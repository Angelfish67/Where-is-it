const numberFormat = new Intl.NumberFormat('en-GB');

export const APP_NAME = "Where's That?";

/** Maximum points for a perfect guess (see submit_guess in schema.sql) */
export const MAX_POINTS = 5000;

export function formatPoints(points: number): string {
  return numberFormat.format(points);
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  if (meters < 10000) return `${(meters / 1000).toFixed(1)} km`;
  return `${numberFormat.format(Math.round(meters / 1000))} km`;
}

export function isOpen(expiresAt: string): boolean {
  return new Date(expiresAt).getTime() > Date.now();
}

/** "5 h left", "12 min left" or "Closed" */
export function timeLeft(expiresAt: string): string {
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return 'Closed';
  const min = Math.floor(ms / 60000);
  if (min < 60) return `${Math.max(min, 1)} min left`;
  return `${Math.floor(min / 60)} h left`;
}

/** "3 h ago", "Yesterday" … */
export function timeAgo(date: string): string {
  const min = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'Yesterday' : `${d} days ago`;
}

export function medal(place: number): string {
  return ['🥇', '🥈', '🥉'][place - 1] ?? '';
}

/** 1st, 2nd, 3rd, 4th … */
export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Short verdict for a guess, shown on the result screen */
export function verdict(meters: number): string {
  if (meters < 50) return 'Spot on!';
  if (meters < 300) return 'Very close';
  if (meters < 1500) return 'Not bad';
  if (meters < 5000) return 'Getting there';
  return 'Way off';
}

/** Today's date in Switzerland as yyyy-mm-dd (same as post_date in the DB) */
export function todayInSwitzerland(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich' }).format(new Date());
}
