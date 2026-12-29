// Draws the souvenir at the end of a run: a map with the real route on it, a stamp, and the time.
import { drawMap } from './map.js';
import { stampCanvas } from './stamps.js';
import { clock } from './trip.js';
import { P } from './palette.js';
const DISP = 'Rakkas, Georgia, serif', BODY = '"Alexandria Variable", system-ui, sans-serif';

export async function drawPostcard(cv, trip, { cat }) {
  const W = cv.width = 1500, H = cv.height = 1000, g = cv.getContext('2d'), M = 44, size = H - M * 2;
  await Promise.all([`60px ${DISP}`, `600 30px ${BODY}`, `400 30px ${BODY}`].map((f) => document.fonts.load(f, 'Aa0'))).catch(() => {});
  g.fillStyle = P.paper; g.fillRect(0, 0, W, H);
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(16, 16, W - 32, H - 32); g.clip('evenodd'); // airmail border
  for (let i = -20, n = 0; i < 80; i++, n++) { g.fillStyle = [P.crimson, P.paper, P.cobalt, P.paper][n % 4]; g.beginPath(); g.moveTo(i * 34, H); g.lineTo(i * 34 + 34, H); g.lineTo(i * 34 + 34 + H * 0.6, 0); g.lineTo(i * 34 + H * 0.6, 0); g.fill(); }
  g.restore();
  drawMap(g, { x: M, y: M, size, path: trip.path, done: new Set(trip.spans.map((s) => s.id)), labels: true });
  const x = M + size + 44, now = new Date(); g.fillStyle = P.ink; g.textAlign = 'left';
  const last = trip.spans.at(-1)?.id ?? 'post', st = await stampCanvas(last, 400); g.save(); g.translate(W - 44 - 214, 64); g.rotate(0.05); g.shadowColor = '#1a1f6640'; g.shadowBlur = 10; g.shadowOffsetY = 4; g.drawImage(st, 0, 0, 200, 250); g.restore();
  g.save(); g.translate(x + 104, 182); g.rotate(-0.14); g.strokeStyle = g.fillStyle = P.ink; g.lineWidth = 5; for (const r of [84, 72]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = 2.5; }
  g.textAlign = 'center'; g.font = `27px ${DISP}`; g.fillText('Damascus', 0, -14); g.font = `23px ${DISP}`; g.fillText(now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Damascus' }), 0, 16); g.fillText(now.toLocaleDateString('en-GB', { year: 'numeric', timeZone: 'Asia/Damascus' }), 0, 44);
  g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.beginPath(); for (let k = 0; k <= 60; k++) g.lineTo(96 + k * 2.6, -44 + i * 22 + Math.sin(k / 4.8) * 7); g.stroke(); } g.restore();
  g.font = `400 30px ${BODY}`; g.fillText('Request delivered in', x, 440); g.font = `190px ${DISP}`; g.fillStyle = P.crimson; g.fillText(clock(trip.time), x - 6, 600); g.fillStyle = P.ink;
  g.font = `400 28px ${BODY}`; const lines = [`Seven parcels${cat ? ', one cat' : ''}`, `First stop ${trip.first}`, `Longest leg ${trip.longest}`];
  lines.forEach((l, i) => { const y = 690 + i * 62; g.fillText(l, x, y); g.fillRect(x, y + 18, W - M - x, 2); });
  g.font = `44px ${DISP}`; g.fillText('Jaafar Rezk', x, 916); g.font = `400 24px ${BODY}`; g.fillText('jaafarrezk.github.io', x, 952);
}
