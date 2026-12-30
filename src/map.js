// The city as a flat map. The 3D roads, the small map and the postcard all read the same list.
import { stops } from './content.js';
import { P } from './palette.js';
export const ROADS = [[-22, 8, 22, 8], [-36, -11, 36, -11], [-38, 28, 38, 28], [-22, 48, 30, 48], [-22, -11, -22, 48], [22, -11, 22, 48], [0, -11, 0, -50], [-38, 2, -22, 2], [22, 2, 38, 2]];
// project buildings as [x, z, width, depth], then the old town around them, then the trees
export const SITES = { hospital: [-36, -23, 14, 7], annex: [-46, -22, 6, 6], queue: [38, -24, 12, 6], ember: [-39, 17, 12, 6], post: [32, 38.5, 11, 6], gym: [-38, -4.9, 11, 4.6], law: [38, -4.9, 11, 4.6], lms: [0, 40.4, 11, 5] };
export const HOUSES = [[-54, -52], [-45, -53], [-36, -51], [-27, -53], [-17, -52], [17, -52], [27, -53], [36, -51], [45, -53], [54, -52], [-54, -40], [-44, -41], [-26, -38], [26, -38], [44, -41], [54, -40], [-54, -4], [54, 2], [-54, 9], [54, 12], [54, 38], [48, 50]];
export const TREES = {
  cypress: [[-7, -17], [7, -17], [-7, -25], [7, -25], [-7, -35], [7, -35], [-7, -45], [7, -45], [-27, -17], [27, -17], [-17, 14], [17, 14], [-47, -3], [47, -3], [-27, 36], [27, 14], [-17, 42], [17, 42], [-10, 54], [10, 54]],
  lemon: [[-12, 16], [12, 16], [-15, 21], [15, 21], [-8, 38], [8, 38], [-13, 34], [-30, 8], [30, 8], [-46, 8], [46, 8], [-30, 40]],
};
export const SPAN = 124; // metres across, edge to edge

// Splits a recorded path wherever the van jumped (a stop button or a reset), so no line crosses the city.
export function legs(path) {
  const out = []; let leg = null, px, pz;
  for (const [x, z] of path) { if (!leg || Math.hypot(x - px, z - pz) > 6) out.push(leg = []); leg.push([x, z]); px = x; pz = z; }
  return out;
}

// Draws the map in a square of `size` whose top left corner is at x, y.
export function drawMap(g, { x = 0, y = 0, size, path = [], done = new Set(), van = null, labels = false }) {
  const k = size / SPAN, X = (v) => x + (v + SPAN / 2) * k, Y = (v) => y + (v + SPAN / 2) * k;
  g.save(); g.lineCap = g.lineJoin = 'round';
  g.fillStyle = P.rose; g.fillRect(x, y, size, size);
  if (labels) { // the big version, for the postcard, also shows what stands beside the roads
    const block = (a, b, w, d, c) => { g.fillStyle = P.ink; g.fillRect(X(a - w / 2) - 3, Y(b - d / 2) - 3, w * k + 6, d * k + 6); g.fillStyle = c; g.fillRect(X(a - w / 2), Y(b - d / 2), w * k, d * k); };
    HOUSES.forEach(([a, b], i) => block(a, b, 6.4, 5.5, [P.sky, P.petal, P.sun, P.cobalt][i % 4])); for (const s of Object.values(SITES)) block(...s, P.white); for (let i = 0; i < 8; i++) block(30 + i * 2.6, 18, 2.6, 4, i % 2 ? P.white : P.crimson);
    for (const [list, c, r] of [[TREES.cypress, P.leaf2, 1.2], [TREES.lemon, P.leaf, 1.9]]) for (const [a, b] of list) { g.beginPath(); g.arc(X(a), Y(b), r * k, 0, 7); g.fillStyle = c; g.fill(); }
    g.beginPath(); g.arc(X(0), Y(17), 3.4 * k, 0, 7); g.fillStyle = P.water; g.fill(); g.lineWidth = 0.8 * k; g.strokeStyle = P.ink; g.stroke();
    g.font = `${7 * k}px Rakkas, Georgia, serif`; g.textAlign = 'center'; g.fillStyle = P.cobalt; g.fillText('Jaafar Rezk', X(0), Y(0.8));
  }
  for (const [c, w] of [[P.ink, 7.6], [P.white, 5.6]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); for (const [a, b, c2, d] of ROADS) { g.moveTo(X(a), Y(b)); g.lineTo(X(c2), Y(d)); } g.stroke(); }
  g.strokeStyle = P.crimson; g.lineWidth = Math.max(1.5, 1.3 * k); g.beginPath();
  for (const leg of legs(path)) leg.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](X(a), Y(b)));
  g.stroke();
  for (const s of stops) {
    const [a, b] = s.pad, got = done.has(s.id), r = labels ? 2.4 : 3.6; g.beginPath(); g.arc(X(a), Y(b), r * k, 0, 7); g.fillStyle = got ? P.sun : P.crimson; g.fill(); g.lineWidth = Math.max(1.5, 0.7 * k); g.strokeStyle = P.ink; g.stroke();
    if (labels) { g.font = `600 ${3.5 * k}px "Alexandria Variable", sans-serif`; g.textAlign = 'center'; g.fillStyle = P.ink; const at = X(a + (Math.abs(a) > 34 ? Math.sign(a) * 4.5 : 0)), down = Y(b) + (s.id === 'cache' ? -5.4 : 8) * k; const wide = g.measureText(s.en.sign).width + 2.4 * k; g.fillStyle = P.white; g.fillRect(at - wide / 2, down - 3.7 * k, wide, 5.2 * k); g.fillStyle = P.ink; g.fillText(s.en.sign, at, down); }
  }
  if (van) { g.translate(X(van.x), Y(van.z)); g.rotate(Math.PI - van.yaw); g.beginPath(); g.moveTo(0, -6.5 * k); g.lineTo(4.5 * k, 5 * k); g.lineTo(-4.5 * k, 5 * k); g.closePath(); g.fillStyle = P.sun; g.strokeStyle = P.ink; g.lineWidth = 1.5; g.fill(); g.stroke(); }
  g.restore();
}
