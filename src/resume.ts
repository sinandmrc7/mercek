const KEY = 'mercek.resume';
const MAX_ENTRIES = 200;
/** Kısa klipler baştan başlar; hatırlamak yalnız uzun videolarda işe yarar. */
const MIN_DURATION = 60;
const HEAD_SECS = 10;

type Entry = [seconds: number, savedAt: number];

function load(): Record<string, Entry> {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/** Dosya aynı adla değiştirilirse eski konum geçersiz olsun diye boyut da anahtara girer. */
export function resumeKey(path: string, size: number): string {
  return `${path.toLowerCase()}|${size}`;
}

export function savePosition(key: string, time: number, duration: number): void {
  if (!Number.isFinite(duration) || duration < MIN_DURATION || !Number.isFinite(time)) return;
  const map = load();
  const nearEnd = time > duration - Math.max(HEAD_SECS, duration * 0.03);
  if (time < HEAD_SECS || nearEnd) {
    if (!(key in map)) return;
    delete map[key];
  } else {
    map[key] = [Math.round(time * 10) / 10, Date.now()];
  }
  const entries = Object.entries(map)
    .sort((a, b) => b[1][1] - a[1][1])
    .slice(0, MAX_ENTRIES);
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Depolama doluysa konum hatırlanmaz
  }
}

export function loadPosition(key: string, duration: number): number | null {
  const time = load()[key]?.[0];
  if (typeof time !== 'number' || duration < MIN_DURATION || time >= duration - 1) return null;
  return time;
}
