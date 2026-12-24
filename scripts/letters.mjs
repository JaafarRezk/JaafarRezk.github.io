// Turns the Lalezar glyphs used in the 3D name into outlines: node scripts/letters.mjs
import op from 'opentype.js'; import fs from 'fs';
const b = fs.readFileSync('node_modules/@fontsource/lalezar/files/lalezar-latin-400-normal.woff');
const f = op.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); const out = {};
for (const c of 'JAFREZK') { const g = f.charToGlyph(c); out[c] = { w: g.advanceWidth / f.unitsPerEm, p: g.getPath(0, 0, 1).commands.map((k) => [k.type, ...['x1', 'y1', 'x2', 'y2', 'x', 'y'].filter((n) => n in k).map((n) => +(k[n] * (n[0] === 'y' ? -1 : 1)).toFixed(4))]) }; }
fs.writeFileSync('src/letters.json', JSON.stringify(out));
