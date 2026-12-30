import * as THREE from 'three';
import * as C from 'cannon-es';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import glyphs from './letters.json';
import { stops, ui } from './content.js';
import { ROADS, SITES, HOUSES, TREES } from './map.js';
import { P } from './palette.js';

export const COL = { tile: P.rose, line: '#f9c4cf', star: '#ec8ca4', stone: '#fff8f1', stone2: '#f6d5cf', basalt: '#2b339c', rose: '#ee6f8d', red: P.crimson, van: P.sun, leaf: P.leaf, leaf2: P.leaf2, white: '#ffffff', water: P.water, wood: '#b4583a', apricot: '#ffae3d', cobalt: '#3148d6', pale: '#bfe6f2', window: '#28308f', name: '#2a3fc5' };
const DISP = 'Rakkas, Georgia, serif';

export function buildWorld(scene, world) {
  const ground = new C.Material('ground'), vanMat = new C.Material('van');
  world.addContactMaterial(new C.ContactMaterial(ground, vanMat, { friction: 0, restitution: 0 }));
  const buckets = {}, dynamic = [], signs = [], gates = [], spin = [], anim = [];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const mats = {}, mat = (c) => (mats[c] ??= new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---- static scenery: everything of one colour becomes one mesh
  const put = (geo, c, x, y, z, ry = 0, rx = 0, rz = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    g.applyMatrix4(M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    (buckets[c] ??= []).push(g);
  };
  const box = (c, x, y, z, w, h, d, ry) => put(new THREE.BoxGeometry(w, h, d), c, x, y, z, ry);
  const cyl = (c, x, y, z, r1, r2, h, n = 12) => put(new THREE.CylinderGeometry(r1, r2, h, n), c, x, y, z);
  const solid = (x, z, w, d, h = 4, y = 0) => { const b = new C.Body({ mass: 0, material: ground, shape: new C.Box(new C.Vec3(w / 2, h / 2, d / 2)) }); b.position.set(x, y + h / 2, z); world.addBody(b); return b; };

  // ---- knockable things
  function prop(parts, shape, mass, x, y, z, ry = 0) {
    const group = new THREE.Group();
    for (const [geo, c, px = 0, py = 0, pz = 0, rx = 0] of parts) { const m = new THREE.Mesh(geo, mat(c)); m.position.set(px, py, pz); m.rotation.x = rx; m.castShadow = true; group.add(m); }
    scene.add(group);
    const b = new C.Body({ mass, shape, allowSleep: true, sleepSpeedLimit: 0.35, sleepTimeLimit: 0.4, linearDamping: 0.25, angularDamping: 0.3 });
    b.position.set(x, y, z); b.quaternion.setFromEuler(0, ry, 0); world.addBody(b); b.sleep();
    const o = { b, group, home: b.position.clone(), rot: b.quaternion.clone() }; dynamic.push(o); return o;
  }

  // ---- painted text (redrawn when the language changes)
  function sign(text, w, h, { x, y, z, rx = 0, fg = '#fff', bg = null, size = 0.7 }) {
    const cv = document.createElement('canvas'); cv.width = Math.min(1024, w * 110); cv.height = cv.width * h / w;
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, transparent: !bg, depthWrite: !!bg }));
    m.position.set(x, y, z); m.rotation.x = rx; scene.add(m);
    signs.push((lang) => {
      const g = cv.getContext('2d'), s = typeof text === 'function' ? text(lang) : text;
      g.clearRect(0, 0, cv.width, cv.height); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); }
      let px = cv.height * size; g.font = `${px}px ${DISP}`; const mw = g.measureText(s).width; if (mw > cv.width * 0.9) px *= cv.width * 0.9 / mw;
      g.font = `${px}px ${DISP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(s, cv.width / 2, cv.height * 0.53); tx.needsUpdate = true;
    });
    return m;
  }

  // ---- ground: a Damascene star tile
  const tc = document.createElement('canvas'); tc.width = tc.height = 512; const g = tc.getContext('2d');
  g.fillStyle = COL.tile; g.fillRect(0, 0, 512, 512); g.lineWidth = 7; g.strokeStyle = COL.line; g.lineJoin = 'round';
  const star = (cx, cy, r, fill) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r * 0.765 : r; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); };
  star(256, 256, 180); star(256, 256, 84, COL.star); for (const x of [0, 512]) for (const y of [0, 512]) star(x, y, 180);
  const gt = new THREE.CanvasTexture(tc); gt.colorSpace = THREE.SRGBColorSpace; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(16, 16); gt.anisotropy = 8;
  const W = 60, slab = new THREE.Mesh(new THREE.BoxGeometry(W * 2, 3, W * 2), [mat(COL.stone2), mat(COL.stone2), new THREE.MeshLambertMaterial({ map: gt }), mat(COL.basalt), mat(COL.stone2), mat(COL.stone2)]);
  slab.position.y = -1.5; slab.receiveShadow = true; scene.add(slab);
  world.addBody(new C.Body({ mass: 0, material: ground, shape: new C.Plane(), quaternion: new C.Quaternion().setFromEuler(-Math.PI / 2, 0, 0) }));
  for (const s of [-1, 1]) {
    solid(s * W, 0, 1.4, W * 2, 8); solid(0, s * W, W * 2, 1.4, 8);
    for (let i = -W; i < W; i += 4) for (const c of [0, 1]) { const col = c ? COL.basalt : COL.stone; box(col, s * W, 0.5, i + 1 + c * 2, 1.4, 1, 2); box(col, i + 1 + c * 2, 0.5, s * W, 2, 1, 1.4); }
  }

  // ---- roads
  const flat = (c, x, z, w, d, y) => put(new THREE.PlaneGeometry(w, d), c, x, y, z, 0, -Math.PI / 2);
  const disc = (c, x, z, r, y) => put(new THREE.CircleGeometry(r, 40), c, x, y, z, 0, -Math.PI / 2);
  const road = (x1, z1, x2, z2) => { for (const [c, w, y] of [[COL.basalt, 7, 0.02], [COL.stone, 6.2, 0.045]]) { flat(c, (x1 + x2) / 2, (z1 + z2) / 2, Math.abs(x2 - x1) || w, Math.abs(z2 - z1) || w, y); disc(c, x1, z1, w / 2, y); disc(c, x2, z2, w / 2, y); } };
  ROADS.forEach((r) => road(...r));

  // ---- buildings in striped ablaq stone, all facing the camera
  const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI); s.lineTo(-w / 2, 0); return new THREE.ShapeGeometry(s, 10); };
  function house(x, z, w, d, h, { stripe = COL.rose, base = COL.stone, roof = COL.basalt, dome, n = Math.floor(w / 2.4), door = true } = {}) {
    const step = 0.8; for (let y = 0, i = 0; y < h - 0.01; y += step, i++) box(i % 3 === 1 ? stripe : base, x, y + step / 2, z, w, step, d);
    const top = Math.ceil(h / step - 0.01) * step; box(base, x, top + 0.15, z, w + 0.5, 0.3, d + 0.5); box(roof, x, top + 0.32, z, w - 0.5, 0.08, d - 0.5);
    for (let i = 0; i < n; i++) { const wx = x + (i - (n - 1) / 2) * (w / n), mid = door && i === (n - 1) / 2; if (mid) continue; for (let y = 1.2; y < h - 1.8; y += 2.8) { put(arch(1.25, 1.9), COL.white, wx, y - 0.1, z + d / 2 + 0.03); put(arch(0.95, 1.65), COL.window, wx, y, z + d / 2 + 0.06); } }
    if (door) { put(arch(2.2, 3.1), COL.white, x, 0, z + d / 2 + 0.05); put(arch(1.7, 2.8), COL.cobalt, x, 0, z + d / 2 + 0.08); }
    if (dome) { cyl(COL.stone, x, top + 0.6, z, dome, dome, 0.8, 16); put(new THREE.SphereGeometry(dome, 18, 8, 0, 7, 0, Math.PI / 2), COL.cobalt, x, top + 1, z); cyl(COL.apricot, x, top + dome + 1.4, z, 0.05, 0.12, 0.9, 6); }
    solid(x, z, w, d, h); return top;
  }
  const board = (s, x, y, z, w, bg = COL.red) => { box(bg, x, y, z - 0.12, w + 0.3, 1.9, 0.2); sign((l) => s[l].sign, w, 1.6, { x, y, z, bg, size: 0.8 }); };
  const S = Object.fromEntries(stops.map((s) => [s.id, s]));

  // hospital
  let t = house(...SITES.hospital, 7.2, { stripe: COL.pale, base: COL.white }); house(...SITES.annex, 4.8, { stripe: COL.pale, base: COL.white, door: false });
  board(S.hospital, -36, t + 1.4, -19.3, 10);
  box(COL.stone, -46, 5.8, -22, 4.4, 0.5, 4.4); flat(COL.red, -46.8, -22, 0.5, 2.6, 6.1); flat(COL.red, -45.2, -22, 0.5, 2.6, 6.1); flat(COL.red, -46, -22, 1.6, 0.5, 6.1); // helipad H
  for (const x of [-41.5, -30.5]) for (const z of [-17, -15.6]) prop([[new THREE.BoxGeometry(1.7, 0.25, 0.8), COL.white, 0, 0.15], [new THREE.BoxGeometry(0.45, 0.15, 0.7), COL.pale, -0.55, 0.32], [new THREE.BoxGeometry(1.4, 0.35, 0.6), COL.basalt, 0, -0.15]], new C.Box(new C.Vec3(0.85, 0.35, 0.4)), 2, x, 0.36, z);

  // cache gates: memory, Redis, AI
  [['LRU', -20, COL.stone, 6], ['Redis', -30, COL.red, 7.2], ['AI', -40, COL.cobalt, 8.4]].forEach(([n, z, c, h], i) => {
    for (const s of [-1, 1]) { for (let y = 0; y < h; y += 0.8) box((y / 0.8 | 0) % 2 ? COL.basalt : (i ? c : COL.stone), s * 4.6, y + 0.4, z, 1.8, 0.8, 1.8); solid(s * 4.6, z, 1.8, 1.8, h); }
    box(c === COL.stone ? COL.rose : c, 0, h + 0.6, z, 11.6, 2, 2);
    sign(n, 8, 1.8, { x: 0, y: h + 0.6, z: z + 1.02, bg: c === COL.stone ? COL.rose : c, size: 0.85 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7.4, h - 0.3), new THREE.MeshBasicMaterial({ color: i ? c : COL.apricot, transparent: true, opacity: 0.22, side: 2, depthWrite: false })); m.position.set(0, h / 2, z); scene.add(m);
    gates.push({ z, name: n, m, lit: 0, off: false });
  });
  cyl(COL.basalt, 0, 0.5, -56, 2.6, 3, 1, 8); solid(0, -56, 5, 5, 6);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(2, 0), mat(COL.apricot)); core.position.set(0, 4, -56); core.castShadow = true; scene.add(core); spin.push(core);
  sign((l) => S.cache[l].sign, 9, 1.7, { x: 0, y: 0.07, z: -14.6, rx: -Math.PI / 2, fg: COL.basalt });

  // queue yard with a moving belt
  const belt = { at: 0, speed: 2.2 };
  t = house(...SITES.queue, 5.6, { stripe: COL.apricot, n: 3 }); board(S.queue, 38, t + 1.4, -20.8, 9, COL.cobalt);
  box(COL.basalt, 48.5, 0.6, -14, 2.2, 1.2, 18); solid(48.5, -14, 2.2, 18, 1.2);
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 1.2), mat(i % 2 ? COL.apricot : COL.wood)); m.castShadow = true; scene.add(m); anim.push((T) => m.position.set(48.5, 1.7, -23 + ((belt.at + i * 3) % 18))); }
  const crate = (x, y, z) => prop([[new THREE.BoxGeometry(1.2, 1.2, 1.2), COL.wood], [new THREE.BoxGeometry(1.26, 0.22, 1.26), COL.apricot]], new C.Box(new C.Vec3(0.6, 0.6, 0.6)), 1, x, y, z);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) crate(41 + i * 1.3 + r * 0.65, 0.61 + r * 1.21, -16);

  // EMBER café
  t = house(...SITES.ember, 5.6, { stripe: COL.basalt, base: COL.stone, n: 5 }); board(S.ember, -39, t + 1.4, 20.2, 9);
  for (let i = 0; i < 8; i++) put(new THREE.BoxGeometry(1.5, 0.12, 2), i % 2 ? COL.white : COL.red, -44.25 + i * 1.5, 3.9, 20.9, 0, 0.35);
  for (const [x, z] of [[-48, 24.5], [-51, 29], [-46.5, 32]]) {
    prop([[new THREE.CylinderGeometry(0.9, 0.9, 0.12, 14), COL.white, 0, 0.45], [new THREE.CylinderGeometry(0.1, 0.35, 0.95, 8), COL.basalt], [new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), COL.wood, 0, 1.5], [new THREE.ConeGeometry(1.7, 0.7, 8), COL.red, 0, 2.7]], new C.Cylinder(0.9, 0.5, 1, 10), 1.6, x, 0.51, z);
    for (const s of [-1, 1]) prop([[new THREE.CylinderGeometry(0.35, 0.35, 0.6, 10), COL.apricot]], new C.Cylinder(0.35, 0.35, 0.6, 8), 0.5, x + s * 1.6, 0.31, z + 0.4);
  }

  // gym: a giant barbell on the roof, and weights to knock over
  const lying = (r, h, n = 16) => new THREE.CylinderGeometry(r, r, h, n).rotateZ(Math.PI / 2);
  t = house(...SITES.gym, 4.8, { stripe: COL.apricot, base: COL.stone, n: 3 }); board(S.gym, -38, 3.9, -2.3, 7, COL.basalt);
  put(lying(0.16, 9, 8), COL.white, -38, t + 1.75, -4.9); for (const s of [-1, 1]) for (const [d, r, c] of [[3, 1.4, COL.red], [3.6, 1.1, COL.apricot], [4.1, 0.75, COL.cobalt]]) put(lying(r, 0.45), c, -38 + s * d, t + 1.75, -4.9);
  for (const [x, z] of [[-44.5, 1], [-45.5, 4], [-43, 6.6]]) prop([[lying(0.12, 1.5, 8), COL.white], [lying(0.45, 0.35), COL.red, -0.6], [lying(0.45, 0.35), COL.red, 0.6]], new C.Box(new C.Vec3(0.78, 0.42, 0.42)), 1.4, x, 0.44, z);

  // law office: columns, a pediment and a pair of scales
  t = house(...SITES.law, 4.8, { stripe: COL.rose, base: COL.white, n: 3 }); board(S.law, 38, 3.9, -1.7, 7);
  for (const s of [-1, 1]) for (const d of [4.6, 5.3]) { cyl(COL.stone, 38 + s * d, 2.3, -2.2, 0.24, 0.28, 4.6, 10); }
  { const s = new THREE.Shape([[-6, 0], [6, 0], [0, 2]].map((p) => new THREE.Vector2(...p))); put(new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false }), COL.red, 38, t + 0.35, -3.9); }
  cyl(COL.apricot, 38, t + 3.4, -4.9, 0.1, 0.14, 3.6, 8); put(lying(0.09, 4.4, 8), COL.apricot, 38, t + 4.9, -4.9); for (const s of [-1, 1]) { cyl(COL.basalt, 38 + s * 2.1, t + 4.35, -4.9, 0.03, 0.03, 1.1, 5); cyl(COL.apricot, 38 + s * 2.1, t + 3.75, -4.9, 0.8, 0.35, 0.3, 14); }
  for (const [x, z] of [[44.5, 1], [45.5, 4.4]]) for (let i = 0; i < 3; i++) prop([[new THREE.BoxGeometry(1.3, 0.34, 0.95), [COL.red, COL.cobalt, COL.leaf2][i]], [new THREE.BoxGeometry(1.2, 0.22, 0.97), COL.white, 0.08]], new C.Box(new C.Vec3(0.65, 0.17, 0.48)), 0.6, x, 0.18 + i * 0.35, z, i * 0.25);

  // English school: an open book on the roof, and letter blocks
  t = house(...SITES.lms, 4.8, { stripe: COL.apricot, base: COL.white, n: 3 }); board(S.lms, 0, 3.9, 43.2, 7, COL.cobalt);
  for (const s of [-1, 1]) { put(new THREE.BoxGeometry(3.6, 0.2, 2.9), COL.red, s * 1.7, t + 1.05, 40.4, 0, 0.35, s * 0.28); put(new THREE.BoxGeometry(3.3, 0.24, 2.6), COL.white, s * 1.66, t + 1.25, 40.45, 0, 0.35, s * 0.28); }
  [[7.4, 43.6, COL.red], [9, 42.6, COL.cobalt], [8.9, 44.2, COL.apricot]].forEach(([x, z, c]) => prop([[new THREE.BoxGeometry(1.1, 1.1, 1.1), c], [new THREE.BoxGeometry(0.75, 0.75, 1.14), COL.white]], new C.Box(new C.Vec3(0.55, 0.55, 0.55)), 0.9, x, 0.56, z));

  // souq: five striped stalls
  [[COL.red, 30], [COL.cobalt, 34.6], [COL.rose, 39.2], [COL.leaf, 43.8], [COL.apricot, 48.4]].forEach(([c, x]) => {
    for (const a of [-1.7, 1.7]) for (const b of [-1.2, 1.2]) cyl(COL.wood, x + a, 1.4, 18 + b, 0.1, 0.1, 2.8, 6);
    for (let i = 0; i < 6; i++) put(new THREE.BoxGeometry(0.7, 0.14, 3.6), i % 2 ? COL.white : c, x - 1.75 + i * 0.7, 3, 18.2, 0, 0.3);
    box(COL.wood, x, 0.55, 18.6, 3.4, 1.1, 1.4); solid(x, 18.2, 3.8, 3, 3);
    for (let i = 0; i < 6; i++) put(new THREE.IcosahedronGeometry(0.28, 0), [COL.red, COL.apricot, COL.leaf][(i + (x | 0)) % 3], x - 1.3 + i * 0.52, 1.3, 18.6 + (i % 2) * 0.3);
  });
  for (const x of [35, 43.4]) cyl(COL.wood, x, 2.7, 15.6, 0.14, 0.14, 5.4, 6); board(S.souq, 39.2, 5.2, 15.8, 10, COL.cobalt);

  // the road: seven milestones
  S.road.en.jobs.slice().reverse().forEach(([when], i) => { const x = -18 + i * 6; box(COL.basalt, x, 0.2, 22.6, 2.8, 0.4, 1); box(COL.stone, x, 1.4, 22.6, 2.3, 2.1, 0.5); cyl(COL.stone, x, 0, 22.6, 0, 0, 0.01, 3); solid(x, 22.6, 2.8, 1, 2.4); sign(when.match(/20\d\d/)[0], 2.1, 1.1, { x, y: 1.5, z: 22.87, fg: COL.red, bg: COL.stone, size: 0.95 }); });
  sign((l) => S.road[l].sign, 8, 1.7, { x: -9.5, y: 0.07, z: 28, rx: -Math.PI / 2, fg: COL.basalt });

  // post office
  t = house(...SITES.post, 5.6, { stripe: COL.cobalt, n: 3, dome: 1.9 }); board(S.post, 32, 5, 41.75, 8);
  for (const x of [38.6, 40.2]) prop([[new THREE.BoxGeometry(0.9, 1.3, 0.8), COL.red, 0, 0.1], [new THREE.BoxGeometry(0.6, 0.1, 0.05), COL.basalt, 0, 0.4, 0.41], [new THREE.BoxGeometry(0.7, 0.3, 0.6), COL.basalt, 0, -0.65]], new C.Box(new C.Vec3(0.45, 0.78, 0.4)), 1.5, x, 0.79, 44);

  // bug alley
  flat(COL.basalt, -37, 48, 26, 7, 0.02); flat(COL.apricot, -37, 48, 25.4, 6.2, 0.04);
  for (const z of [44.2, 51.8]) { box(COL.stone, -37, 0.35, z, 26, 0.7, 0.6); solid(-37, z, 26, 0.6, 0.7); }
  sign((l) => ui[l].bowling, 7, 1.7, { x: -30, y: 0.07, z: 48, rx: -Math.PI / 2, fg: COL.basalt });
  const pins = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) pins.push(prop([[new THREE.CapsuleGeometry(0.32, 0.8, 4, 10), COL.leaf], [new THREE.SphereGeometry(0.27, 10, 8), COL.basalt, 0, 0.72], [new THREE.SphereGeometry(0.09, 6, 5), COL.white, 0.2, 0.82, 0.14], [new THREE.SphereGeometry(0.09, 6, 5), COL.white, 0.2, 0.82, -0.14], [new THREE.CylinderGeometry(0.4, 0.4, 0.1, 10), COL.red, 0, 0.1]], new C.Cylinder(0.33, 0.36, 1.5, 8), 0.5, -42 - r * 1.25, 0.76, 48 + (i - r / 2) * 1.35));

  // the name, in letters you can knock over
  let x = 0; const run = [...'JAAFAR REZK'].map((c) => { const at = x; x += c === ' ' ? 1.4 : glyphs[c].w * 5.4 + 0.28; return [c, at]; });
  for (const [c, at] of run) if (c !== ' ') {
    const sp = new THREE.ShapePath(); for (const [k, ...a] of glyphs[c].p) k === 'M' ? sp.moveTo(...a) : k === 'L' ? sp.lineTo(...a) : k === 'Q' ? sp.quadraticCurveTo(...a) : k === 'C' ? sp.bezierCurveTo(...a) : 0;
    const area = (s) => THREE.ShapeUtils.area(s.getPoints()), all = sp.subPaths.sort((p, q) => Math.abs(area(q)) - Math.abs(area(p))), solidPart = (p) => area(p) * area(all[0]) > 0; // same direction as the main outline: another solid piece (K). Opposite: a hole (A, R)
    const shape = all.filter(solidPart).map((p) => new THREE.Shape(p.getPoints(6))); shape[0].holes = all.filter((p) => !solidPart(p)).map((p) => new THREE.Path(p.getPoints(6)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.012, bevelSegments: 1 }); geo.scale(5.4, 5.4, 5.4); geo.computeBoundingBox(); geo.center();
    const s = new THREE.Vector3(); geo.boundingBox.getSize(s); const w = s.x, h = s.y;
    prop([[geo, COL.name]], new C.Box(new C.Vec3(w / 2, h / 2, s.z / 2)), 2.5, at - x / 2 + w / 2, h / 2 + 0.01, -1);
  }
  const role = sign('Full-stack engineer', 18, 2.6, { x: 0, y: 0.03, z: 2.3, rx: -Math.PI / 2, fg: '#ffffff', size: 0.85 }).material; // white, so the light can tint it

  // courtyard fountain
  cyl(COL.stone, 0, 0.45, 17, 3.4, 3.6, 0.9, 8); cyl(COL.basalt, 0, 0.92, 17, 3.42, 3.42, 0.1, 8); cyl(COL.water, 0, 0.98, 17, 2.9, 2.9, 0.05, 8); cyl(COL.stone, 0, 1.4, 17, 0.3, 0.5, 1.2, 8); cyl(COL.stone, 0, 2, 17, 1.2, 0.5, 0.3, 8); solid(0, 17, 6, 6, 2);
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), mat(COL.water)); scene.add(m); anim.push((T) => { const p = (T * 0.7 + i / 10) % 1, a = i * 2.4; m.position.set(Math.cos(a) * p * 2.2, 2.1 + 5 * p * (0.75 - p), 17 + Math.sin(a) * p * 2.2); }); }

  // trees, jasmine pots and the old town around the edge
  const cypress = (x, z) => { const h = 4 + rnd() * 2.5; cyl(COL.wood, x, 0.4, z, 0.18, 0.22, 0.8, 6); put(new THREE.ConeGeometry(0.95, h, 7), rnd() > 0.5 ? COL.leaf : COL.leaf2, x, 0.6 + h / 2, z, rnd() * 3); solid(x, z, 0.7, 0.7, 4); };
  const lemon = (x, z) => { cyl(COL.wood, x, 0.8, z, 0.16, 0.22, 1.6, 6); put(new THREE.IcosahedronGeometry(1.4, 1), COL.leaf, x, 2.4, z, rnd() * 3); for (let i = 0; i < 6; i++) put(new THREE.IcosahedronGeometry(0.2, 0), COL.apricot, x + Math.cos(i * 1.05) * 1.2, 2.1 + (i % 3) * 0.5, z + Math.sin(i * 1.05) * 1.2); solid(x, z, 0.7, 0.7, 3); };
  TREES.cypress.forEach(([x, z]) => cypress(x, z));
  TREES.lemon.forEach(([x, z]) => lemon(x, z));
  const pot = (x, z) => prop([[new THREE.CylinderGeometry(0.45, 0.3, 0.7, 8), COL.rose, 0, -0.25], [new THREE.IcosahedronGeometry(0.55, 0), COL.leaf, 0, 0.35], ...[0, 1, 2, 3, 4].map((i) => [new THREE.IcosahedronGeometry(0.13, 0), COL.white, Math.cos(i * 1.26) * 0.45, 0.5 + (i % 2) * 0.25, Math.sin(i * 1.26) * 0.45])], new C.Cylinder(0.45, 0.32, 1.2, 8), 0.7, x, 0.61, z);
  for (const x of [-17, -14, 14, 17]) pot(x, 3.6); for (const x of [-5, 5]) for (const z of [13, 21]) pot(x, z);
  const styles = [{ stripe: COL.basalt, roof: COL.pale }, { stripe: COL.rose, roof: COL.rose }, { stripe: COL.red, base: COL.van, roof: COL.apricot }, { stripe: COL.cobalt, dome: 1.6 }];
  HOUSES.forEach(([x, z], i) => house(x, z, 6 + rnd() * 1.6, 5.5, 3.2 + Math.floor(rnd() * 4) * 0.8, { ...styles[i % 4], n: 3 }));

  for (const [c, list] of Object.entries(buckets)) { const m = new THREE.Mesh(mergeGeometries(list), mat(c)); m.castShadow = true; m.receiveShadow = true; scene.add(m); }

  // requests on the road: out on the right, back on the left, turning round at the layer that answers
  const packets = [], pg = new THREE.BoxGeometry(0.75, 0.75, 0.75), pm = [COL.apricot, COL.red, COL.cobalt].map((c) => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 }));
  const send = (level, big) => { if (level === 1 && gates[1].off) level = 2; const m = new THREE.Mesh(pg, pm[level]); m.castShadow = true; if (big) m.scale.setScalar(1.8); scene.add(m); packets.push({ m, level, d: 0, len: [6, 16, 38][level], speed: big ? 20 : 9 }); };
  const move = (dt) => { for (const p of packets.slice()) { p.d += p.speed * dt; const back = p.d > p.len, k = back ? p.len * 2 - p.d : p.d; if (back && !p.lit) { p.lit = 1; gates[p.level].lit = 0.7; } if (k < 0) { scene.remove(p.m); packets.splice(packets.indexOf(p), 1); } else { p.m.position.set(back ? -1.9 : 1.9, 1 + Math.sin(p.d) * 0.15, -15 - k); p.m.rotation.y = p.d * 0.4; } } };

  // delivery pads
  const pads = Object.fromEntries(stops.map((s) => {
    const [px, pz] = s.pad, ring = new THREE.Mesh(new THREE.RingGeometry(2.7, 3.1, 40), new THREE.MeshBasicMaterial({ color: COL.red })); ring.rotation.x = -Math.PI / 2; ring.position.set(px, 0.08, pz); scene.add(ring);
    const pin = new THREE.Group(), a = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.2, 4), mat(COL.red)), b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(COL.apricot)); a.rotation.x = Math.PI; b.position.y = 1.2; pin.add(a, b); pin.position.set(px, 5, pz); scene.add(pin);
    return [s.id, { ring, pin }];
  }));

  return { send, belt, role, vanMat, dynamic, gates, pads, pins, mat, draw: (l) => signs.forEach((f) => f(l)), tick(T, dt) { belt.at += belt.speed * dt; move(dt); spin.forEach((m) => { m.rotation.y = T * 0.5; m.position.y = 4 + Math.sin(T * 1.5) * 0.3; }); anim.forEach((f) => f(T)); for (const o of dynamic) if (!o.seen || o.b.sleepState !== 2) { o.group.position.copy(o.b.position); o.group.quaternion.copy(o.b.quaternion); o.seen = 1; } for (const k of gates) { k.lit = Math.max(0, k.lit - dt); k.m.material.opacity = k.off ? 0.03 : 0.22 + k.lit * 0.5; } } };
}
