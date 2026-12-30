// Records one delivery run: where the van went and when each parcel landed. No drawing here, so it can be tested.
const EVERY = 0.1, LIMIT = 6000; // ten samples a second, ten minutes at most
export const clock = (s) => { const n = Math.round(s); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
export class Trip {
  constructor() { this.time = 0; this.path = []; this.spans = []; this.assisted = false; }
  tick(dt, x, z, yaw) {
    this.time += dt;
    if (this.path.length < LIMIT && this.time >= this.path.length * EVERY) this.path.push([+x.toFixed(1), +z.toFixed(1), +yaw.toFixed(2)]);
  }
  deliver(id) { const from = this.spans.at(-1)?.to ?? 0; this.spans.push({ id, from, to: this.time }); }
  // A run only counts as a record if every stop was reached by driving and the recording is complete.
  beats(best) { return !this.assisted && this.path.length < LIMIT && (!best || this.time < best.time); }
}
// Where the recorded van was at a given second, turning the short way round between samples.
export function ghostAt(path, time) {
  const f = time / EVERY, i = Math.floor(f); if (i >= path.length - 1) return path.at(-1) ?? null;
  const [a, b] = [path[i], path[i + 1]], k = f - i, turn = Math.atan2(Math.sin(b[2] - a[2]), Math.cos(b[2] - a[2]));
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 6) return a;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + turn * k];
}
const KEY = 'jaafar-rezk-best-run-10'; // ten stops: a best time from the older, shorter route would never be beaten
export const best = {
  load() { try { const b = JSON.parse(localStorage.getItem(KEY)); return b?.path?.length && b.time > 0 ? b : null; } catch { return null; } },
  save(t) { try { localStorage.setItem(KEY, JSON.stringify({ time: t.time, path: t.path })); } catch { /* storage is off: the race still works until the page closes */ } },
};
