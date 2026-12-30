// One illustrated postage stamp per stop, drawn as SVG so it stays sharp at any size.
import { P } from './palette.js';
import { stops } from './content.js';
const { rose, petal, ink, cobalt, sun, crimson, orange, sky, water, leaf, leaf2, white } = P;
const R = (x, y, w, h, f, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${more}/>`;
const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const D = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const arch = (w, top, f, more) => D(`M${86 - w / 2} 178V${top + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V178z`, f, more);
const cypress = (x, y, s) => R(x - 1.5, y - 2, 3, 7, ink) + D(`M${x} ${y - 54 * s}c${-7 * s} ${16 * s} ${-11 * s} ${34 * s} ${-10 * s} ${46 * s}q${2 * s} ${8 * s} ${10 * s} ${8 * s}z`, leaf2) + D(`M${x} ${y - 54 * s}c${7 * s} ${16 * s} ${11 * s} ${34 * s} ${10 * s} ${46 * s}q${-2 * s} ${8 * s} ${-10 * s} ${8 * s}z`, leaf);

// each picture fills 172 by 178; the top left corner is kept clear for the value
const art = {
  hospital: () => R(0, 0, 172, 178, petal) + R(0, 50, 172, 128, white) + times(5, (i) => R(0, 64 + i * 26, 172, 13, cobalt)) + R(0, 46, 172, 7, ink)
    + arch(118, 62, white) + arch(104, 70, ink)
    + D('M83 92h6v70h-6zM66 162h40v7H66z', sun) + C(86, 90, 6, sun) + L('M52 100 86 95 120 100', sun, 5) + L('M52 101 40 130M52 101l12 29M120 101l-12 29M120 101l12 29', petal, 1.6)
    + D('M36 130h32a16 12 0 0 1-32 0zM104 130h32a16 12 0 0 1-32 0z', sun) + D('M52 129c-16-10-13-22-6-22 4 0 6 4 6 6 0-2 2-6 6-6 7 0 10 12-6 22z', crimson)
    + times(3, (i) => R(110 + (i % 2) * 2, 123 - i * 7, 20, 6, i % 2 ? orange : white, 'rx="2"')),
  cache: () => R(0, 0, 172, 178, sky) + D('M0 178V128c30-16 48-12 72-2s66-14 100-2v54z', rose)
    + [[148, 44, orange, '#e06f26'], [114, 70, crimson, '#a8153a'], [82, 96, cobalt, '#1d2d99']].map(([w, t, f, d]) => arch(w, t, f) + arch(w - 24, t + 14, d) + arch(w - 30, t + 17, t === 96 ? ink : f === orange ? petal : '#8d9bf0')).join('')
    + C(86, 136, 13, sun) + D('M86 123a13 13 0 0 1 0 26z', orange) + D('M56 178 80 156h12l24 22z', white),
  queue: () => R(0, 0, 172, 178, sun) + C(124, 58, 34, orange) + R(0, 142, 172, 14, ink) + times(6, (i) => C(16 + i * 28, 160, 9, ink) + C(16 + i * 28, 160, 4, sun)) + R(0, 168, 172, 10, orange)
    + [[14, 106, crimson], [52, 106, white], [90, 106, cobalt], [128, 106, crimson], [33, 70, cobalt], [71, 70, crimson]].map(([x, y, f]) => R(x, y, 36, 36, f) + R(x + 26, y, 10, 36, ink, 'opacity=".22"') + R(x + 13, y, 8, 36, f === white ? crimson : petal)).join(''),
  ember: () => R(0, 0, 172, 178, crimson) + C(86, 104, 66, orange) + C(86, 110, 46, sun) + L('M70 78c-12-14 10-20 0-36M90 74c-12-14 12-22 0-40M110 78c-10-12 10-18 1-32', white, 6)
    + D('M44 92h84c0 34-14 58-42 58S44 126 44 92z', white) + D('M96 150c22-5 32-27 32-58h-16c0 30-5 48-16 58z', petal) + D('M126 100c22-4 24 28-6 28l2-8c16 0 14-14 3-12z', white) + D('M44 92h84l-1 9H45z', ink)
    + times(5, (i) => D(`M${54 + i * 14} 112l6 8-6 8-6-8z`, cobalt)) + D('M34 152h104c-6 12-22 15-52 15s-46-3-52-15z', cobalt),
  gym: () => R(0, 0, 172, 178, ink) + C(86, 104, 62, cobalt) + times(12, (i) => `<g transform="rotate(${i * 30} 86 104)">${R(84, 34, 4, 12, sun)}</g>`)
    + R(20, 99, 132, 10, white) + [[30, 40, crimson], [46, 60, orange], [116, 60, orange], [132, 40, crimson]].map(([x, h, f]) => R(x, 104 - h, 12, h * 2, f, 'rx="4"') + R(x + 8, 104 - h, 4, h * 2, ink, 'opacity=".22" rx="2"')).join('') + times(4, (i) => R(68 + i * 10, 99, 4, 10, petal)),
  law: () => R(0, 0, 172, 178, petal) + D('M18 80 86 44l68 36z', crimson) + R(18, 80, 136, 10, ink) + times(4, (i) => R(28 + i * 32, 90, 20, 58, white) + R(41 + i * 32, 90, 7, 58, rose)) + R(18, 148, 136, 10, ink) + R(8, 158, 156, 20, cobalt)
    + R(83, 58, 6, 78, sun) + R(68, 132, 36, 7, sun) + L('M46 72 126 72', sun, 5) + L('M46 73 32 106M46 73l14 33M126 73l-14 33M126 73l14 33', ink, 1.8) + D('M28 105h36a18 14 0 0 1-36 0zM108 105h36a18 14 0 0 1-36 0z', sun) + C(86, 58, 6, sun),
  lms: () => R(0, 0, 172, 178, orange) + C(86, 96, 58, sun) + D('M18 92c24-10 48-8 68 6v64c-20-14-44-16-68-6z', white) + D('M154 92c-24-10-48-8-68 6v64c20-14 44-16 68-6z', petal) + L('M86 98v64', ink, 3) + D('M18 156c24-10 48-8 68 6 20-14 44-16 68-6v8c-24-8-48-6-68 8-20-14-44-16-68-8z', cobalt)
    + times(3, (i) => L(`M30 ${108 + i * 13}c16-4 30-3 44 4`, i === 1 ? crimson : ink, 3)) + `<text x="120" y="142" font-size="46" text-anchor="middle" fill="${ink}" font-family="Rakkas,Georgia,serif">Aa</text>` + D('M86 40l40 16-40 16-40-16z', ink) + D('M62 66v14c14 9 34 9 48 0V66l-24 10z', ink) + L('M122 57v22', crimson, 3) + C(122, 82, 4, crimson),
  souq: () => R(0, 0, 172, 178, sky) + R(18, 60, 8, 118, ink) + R(146, 60, 8, 118, ink) + R(26, 84, 120, 50, ink)
    + times(6, (i) => D(`M${16 + i * 24} 46h22.5l${i < 3 ? 1 : 2} 38a11.6 11.6 0 0 1-23.2 0z`, i % 2 ? white : crimson)) + R(10, 42, 152, 7, ink)
    + [[36, orange], [72, crimson], [108, leaf]].map(([x, f]) => times(6, (i) => { const r = i < 3 ? 0 : i < 5 ? 1 : 2, n = [0, 1, 2, 0, 1, 0][i]; return C(x + n * 11 + r * 5.5, 129 - r * 9.5, 6.4, f) + C(x + n * 11 + r * 5.5 - 2, 127 - r * 9.5, 1.8, white); })).join('')
    + R(10, 135, 152, 43, sun) + R(10, 135, 152, 7, orange) + times(5, (i) => D(`M${30 + i * 28} 150l8 9-8 9-8-9z`, crimson)),
  road: () => R(0, 0, 172, 178, orange) + C(118, 70, 30, sun) + D('M0 104c30-26 52-22 78-6s60-22 94-6v86H0z', crimson) + D('M0 126c40-20 70-10 100-4s50-8 72-12v68H0z', rose)
    + L('M50 186c10-26 82-22 70-42-8-13-50-6-44-20 3-7 20-8 28-14', ink, 23) + L('M50 186c10-26 82-22 70-42-8-13-50-6-44-20 3-7 20-8 28-14', white, 17) + L('M50 186c10-26 82-22 70-42-8-13-50-6-44-20 3-7 20-8 28-14', crimson, 2.5).replace('stroke-linecap', 'stroke-dasharray="7 8" stroke-linecap')
    + cypress(28, 140, 0.95) + cypress(44, 146, 0.7) + cypress(152, 138, 1.05)
    + D('M10 178v-16a8 8 0 0 1 16 0v16zM140 174v-15a8 8 0 0 1 16 0v15z', white, `stroke="${ink}" stroke-width="2.5"`),
  post: () => R(0, 0, 172, 178, cobalt) + C(126, 48, 24, sun) + D('M0 178v-30c26-12 40-12 60-4s70-16 112-2v36z', ink) + times(9, (i) => R(12 + i * 18, 152 + (i % 3) * 6, 6, 8, sun))
    + D('M92 96C96 66 84 44 62 32c-4 26 0 48 16 66z', petal)
    + D('M14 124 36 108 22 96c18-2 30 0 42 0 18-12 40-12 52-2 6-8 20-8 24 2l12 5-12 4c-4 20-26 32-50 30-16-1-28-6-36-12z', white)
    + D('M66 100C52 82 34 74 12 74c6 24 24 42 56 46 14 1 20-12-2-20z', petal) + D('M66 100C52 82 34 74 12 74c14 14 30 24 54 26z', white) + C(132, 97, 2.4, ink)
    + '<g transform="rotate(9 146 122)">' + R(126, 106, 42, 28, sun) + L('M126 106l21 16 21-16', ink, 2) + C(147, 123, 5, crimson) + '</g>',
};
const lightValue = { ember: 1, post: 1, gym: 1 };
const edge = (() => { // a real perforated edge: a row of half-round bites on each side
  const r = 4, gap = 12.5 / 2 - r, side = (n, x, y) => times(n, () => `l${gap * x} ${gap * y}a${r} ${r} 0 0 0 ${2 * r * x} ${2 * r * y}l${gap * x} ${gap * y}`);
  return `M0 0${side(16, 1, 0)}${side(20, 0, 1)}${side(16, -1, 0)}${side(20, 0, -1)}z`;
})();
const textOf = Object.fromEntries(stops.map((s) => [s.id, { name: s.en.sign, value: s.value, fill: lightValue[s.id] ? white : ink }]));

export function stamp(id, { words = true } = {}) {
  const t = textOf[id];
  return `<svg class="stamp" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 250" width="200" height="250" aria-hidden="true"><path d="${edge}" fill="#fff"/><svg x="14" y="14" width="172" height="178" viewBox="0 0 172 178">${art[id]()}</svg>${words ? `<g font-family="Rakkas,Georgia,serif"><text x="24" y="44" font-size="27" fill="${t.fill}">${t.value}</text><text x="100" y="223" font-size="27" text-anchor="middle" fill="${ink}">${t.name}</text></g>` : ''}</svg>`;
}
// The same stamp as a canvas, for the city floor and the postcard. Fonts do not load inside an SVG image, so words are added after.
export async function stampCanvas(id, width) {
  const img = new Image(); img.src = `data:image/svg+xml,${encodeURIComponent(stamp(id, { words: false }))}`; await img.decode();
  const cv = document.createElement('canvas'), k = width / 200, t = textOf[id]; cv.width = width; cv.height = width * 1.25;
  const g = cv.getContext('2d'); g.scale(k, k); g.drawImage(img, 0, 0, 200, 250); g.font = '27px Rakkas, Georgia, serif'; g.fillStyle = t.fill; g.fillText(t.value, 24, 44); g.fillStyle = ink; g.textAlign = 'center'; g.fillText(t.name, 100, 223); return cv;
}
// `live` marks keep showing the current time in Damascus
export const postmark = (top, bottom, live) => `<svg class="postmark" viewBox="0 0 230 120" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4"><circle cx="60" cy="60" r="55"/><circle cx="60" cy="60" r="46" stroke-width="2"/>${times(5, (i) => `<path d="M122 ${28 + i * 16}q13-11 26 0t26 0 26 0 26 0"/>`)}<g fill="currentColor" stroke="none" text-anchor="middle" font-family="Rakkas,Georgia,serif"><text x="60" y="56" font-size="19">${top}</text><text x="60" y="80" font-size="22"${live ? ' data-clock' : ''}>${bottom}</text></g></svg>`;
