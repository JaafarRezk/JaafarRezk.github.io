// The drivable city. main.js owns the interface and passes in `S` (shared state) and `ui` (things to call when something happens).
import * as THREE from 'three';
import * as C from 'cannon-es';
import { buildWorld, COL } from './world.js';
import { buildVan } from './van.js';
import { buildLife } from './life.js';
import { drawMap } from './map.js';
import { Trip, best } from './trip.js';
import { stops, ui as words } from './content.js';
import { sound } from './audio.js';

const $ = (s) => document.querySelector(s), root = document.documentElement;
// daylight, sunset, night: sky, light from above, light from below, sun, strengths, where the sun stands, how lit the windows are
const LIGHTS = [
  { sky: '#bfe6f2', hemi: '#ffffff', low: '#f0a3bb', sun: '#fff7ee', h: 1.7, s: 1.75, at: [-20, 42, 30], dark: 0 },
  { sky: '#ff9f80', hemi: '#ffe0d2', low: '#c05f9f', sun: '#ffa765', h: 1.5, s: 2.7, at: [-40, 25, 20], dark: 0.45 },
  { sky: '#151a57', hemi: '#8f9cff', low: '#40318f', sun: '#aebcff', h: 1.05, s: 0.8, at: [16, 42, 28], dark: 1 },
].map((l) => ({ ...l, sky: new THREE.Color(l.sky), hemi: new THREE.Color(l.hemi), low: new THREE.Color(l.low), sun: new THREE.Color(l.sun), at: new THREE.Vector3(...l.at) }));

export async function boot(S, ui, { touch, calm, lang }) {
  await document.fonts.load('40px Rakkas', 'JR').catch(() => {});
  const canvas = $('#gl'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(); scene.fog = new THREE.Fog('#fff', 55, 120);
  const cam = new THREE.PerspectiveCamera(38, 1, 1, 220), hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); scene.add(hemi, sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 130 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;

  const world = new C.World({ gravity: new C.Vec3(0, -18, 0) }); world.allowSleep = true; world.broadphase = new C.NaiveBroadphase(); // sweep-and-prune misses sleeping bodies here
  world.defaultContactMaterial.friction = 0.35; world.defaultContactMaterial.restitution = 0.1; world.solver.iterations = 8;
  const city = buildWorld(scene, world), van = buildVan(scene, world, city.mat, city.vanMat); van.place(0, 11); city.draw(lang); const life = buildLife(scene, van, { calm });

  // ---------- controls
  const keys = new Set(), map = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ShiftLeft: 'b', ShiftRight: 'b' };
  const horn = () => { sound.notes([392, 330], 'square', 0.14, 0.06); life.scare(); };
  addEventListener('keydown', (e) => {
    if (root.classList.contains('reading') || e.ctrlKey || e.metaKey || e.altKey) return; const inUi = e.target.closest?.('button,a,#panel'), k = map[e.code];
    if (e.code === 'Escape' && S.current) return ui.close();
    if (k && !(e.code.startsWith('Arrow') && e.target.closest?.('#panel'))) { keys.add(k); if (k !== 'b') ui.begin(); if (e.code.startsWith('Arrow')) e.preventDefault(); }
    if (e.repeat) return;
    if (e.code === 'Enter' && !inUi) { if (!S.started) ui.begin(); else if (S.near && !S.current) { e.preventDefault(); ui.open(S.near); } }
    if (e.code === 'Space' && !inUi) { e.preventDefault(); van.hop(); }
    if (e.code === 'KeyH') horn();
    if (e.code === 'KeyR') reset();
    if (e.code === 'KeyN') ui.light();
  });
  addEventListener('keyup', (e) => keys.delete(map[e.code])); addEventListener('blur', () => { keys.clear(); ptr = null; });
  let ptr = null; const at = (e) => ({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 });
  canvas.addEventListener('pointerdown', (e) => { ui.begin(); ptr = at(e); try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic */ } }); canvas.addEventListener('pointermove', (e) => { if (ptr) ptr = at(e); }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { ptr = null; });
  const pad = $('#pad'), press = { hop: () => van.hop(), horn: () => { if ($('#sound').ariaPressed !== 'true') $('#sound').click(); horn(); }, reset };
  pad.addEventListener('pointerdown', (e) => { if (e.target.dataset.key === 'boost') keys.add('b'); }); for (const n of ['pointerup', 'pointercancel', 'pointerout']) pad.addEventListener(n, () => keys.delete('b'));
  pad.addEventListener('click', (e) => press[e.target.dataset.key]?.());
  let zoom = 1; canvas.addEventListener('wheel', (e) => { zoom = Math.max(0.65, Math.min(1.5, zoom + e.deltaY * 0.0008)); }, { passive: true });

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function input() {
    const i = { throttle: keys.has('u') - keys.has('d'), steer: keys.has('l') - keys.has('r'), boost: keys.has('b') };
    if (ptr) { ray.setFromCamera(ptr, cam); if (ray.ray.intersectPlane(plane, hit)) { const dx = hit.x - van.body.position.x, dz = hit.z - van.body.position.z, dist = Math.hypot(dx, dz); let a = Math.atan2(dx, dz) - van.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (dist > 2.5) { i.steer = Math.max(-1, Math.min(1, a * 2)); i.throttle = Math.min(1, dist / 9) * (Math.abs(a) > 1.8 ? 0.45 : 1); } } }
    return i;
  }

  // ---------- one run: ten parcels, one trip recording, and maybe a ghost to race
  let snap = true, bugs = 0, lastZ = 11, rival = null, endTimer = 0; const flying = [], petals = [];
  function reset() { van.place(0, 11); lastZ = 11; for (const o of city.dynamic) { o.b.position.copy(o.home); o.b.quaternion.copy(o.rot); o.b.velocity.setZero(); o.b.angularVelocity.setZero(); o.b.sleep(); o.group.position.copy(o.home); o.group.quaternion.copy(o.rot); } snap = true; }
  const game = {
    city, van, world, life, trip: new Trip(), record: best.load(), reset,
    go(s) { game.trip.assisted = true; van.place(s.pad[0], s.pad[1] + 0.5, s.id === 'cache' ? Math.PI : Math.PI / 2); lastZ = s.pad[1]; snap = true; S.near = s; deliver(s); ui.open(s); },
    restart() {
      clearTimeout(endTimer); S.done.clear(); S.near = null; game.trip = new Trip(); rival = game.record; life.clear(); for (const p of van.parcels) p.visible = true; for (const f of flying.splice(0)) scene.remove(f.m); for (const q of petals.splice(0)) scene.remove(q);
      for (const { ring, pin } of Object.values(city.pads)) { ring.material.color.set(COL.red); pin.visible = true; } reset(); ui.stops(); ui.prompt();
    },
  };
  function deliver(s) {
    if (S.done.has(s.id)) return; const p = van.parcels[stops.length - 1 - S.done.size], { ring, pin } = city.pads[s.id]; game.trip.deliver(s.id); ui.stops(s.id);
    const from = p.getWorldPosition(new THREE.Vector3()); p.visible = false; ring.material.color.set(COL.van); pin.visible = false; life.land(s.id, ...s.pad);
    if (!calm) { const m = new THREE.Mesh(p.geometry, p.material); m.castShadow = true; scene.add(m); flying.push({ m, from, to: new THREE.Vector3(s.pad[0], 0.4, s.pad[1] - 4.2), t: 0 }); }
    ui.toast(`${words[lang].ok}, ${s[lang].sign}, ${S.done.size} of ${stops.length}`); sound.notes([523, 659, 784]);
    if (S.done.size === stops.length) finish();
  }
  function finish() {
    const t = game.trip, slowest = t.spans.reduce((a, b) => (b.to - b.from > a.to - a.from ? b : a)), sign = (id) => stops.find((s) => s.id === id)[lang].sign;
    t.finished = true; t.first = sign(t.spans[0].id); t.longest = sign(slowest.id); t.cat = life.riding; t.isRecord = t.beats(game.record); t.previous = game.record?.time ?? null; if (t.isRecord) { game.record = { time: t.time, path: t.path }; best.save(t); }
    endTimer = setTimeout(() => { ui.open('done'); sound.notes([523, 659, 784, 1047, 784, 1047]); }, 1800); if (!calm) party();
  }
  function party() { const g = new THREE.CircleGeometry(0.22, 5), m = [COL.white, COL.van, COL.red].map((c) => new THREE.MeshBasicMaterial({ color: c, side: 2 })); for (let i = 0; i < 160; i++) { const p = new THREE.Mesh(g, m[i % 3]), b = van.body.position; p.position.set(b.x + (Math.random() - 0.5) * 34, 8 + Math.random() * 16, b.z + (Math.random() - 0.5) * 26); p.s = 1 + Math.random() * 1.5; scene.add(p); petals.push(p); } }

  // ---------- light: drifts from the current one to the chosen one
  const glass = city.mat(COL.window), name = city.mat(COL.name); glass.emissive.set('#ffc65c'); name.emissive.set('#ff9fb6'); const paint = city.mat(COL.van), INK = new THREE.Color(COL.window), PALE = new THREE.Color('#ffd3dd'); paint.emissive.set(COL.van); const now = { h: 0, s: 0, dark: 0, at: new THREE.Vector3() }; let lit = -1, settle = 0;
  function light(dt) {
    if (lit !== S.light) { settle = lit < 0 || calm ? 1 : 0; lit = S.light; } else if (settle >= 1) return;
    const to = LIGHTS[lit], k = settle >= 1 ? 1 : 1 - Math.exp(-3.5 * dt); settle = settle >= 1 ? 2 : settle + dt / 2.5;
    scene.background.lerp(to.sky, k); scene.fog.color.copy(scene.background); hemi.color.lerp(to.hemi, k); hemi.groundColor.lerp(to.low, k); sun.color.lerp(to.sun, k); now.at.lerp(to.at, k); for (const n of ['h', 's', 'dark']) now[n] += (to[n] - now[n]) * k;
    hemi.intensity = now.h; sun.intensity = now.s; glass.emissiveIntensity = now.dark * 1.1; name.emissiveIntensity = now.dark ** 3 * 0.75; paint.emissiveIntensity = now.dark ** 2 * 0.3; city.role.color.lerpColors(INK, PALE, now.dark ** 2); van.lamp.intensity = now.dark ** 2 * 60;
  }
  document.addEventListener('trace', (e) => city.send(e.detail, true)); document.addEventListener('burst', (e) => { city.belt.speed = e.detail ? 2.2 + e.detail * 1.6 : 2.2; }); document.addEventListener('redis', (e) => { city.gates[1].off = e.detail; });

  const look = new THREE.Vector3(), want = new THREE.Vector3(), off = new THREE.Vector3(); let T = 0, prev = 0, acc = 0, slow = 0, nextReq = 0, nextMap = 0, ratio = Math.min(devicePixelRatio, 2);
  function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); snap = true; } addEventListener('resize', resize); resize();
  const small = $('#map'), sg = small.getContext('2d'); small.width = small.height = 340;

  game.sim = (dt) => { // physics and rules for one fixed step
    van.step(input(), dt); world.step(dt); const p = van.body.position, trip = game.trip;
    if (p.y < -3 || Math.abs(p.x) > 62 || Math.abs(p.z) > 62) van.place(0, 11);
    if (S.started && !trip.finished && !(S.current && Math.abs(van.speed) < 1)) trip.tick(dt, p.x, p.z, van.yaw); // the clock stops while you read
    for (const g of city.gates) if (Math.abs(p.x) < 4 && (lastZ - g.z) * (p.z - g.z) < 0) { g.lit = 1; ui.toast(g.name); sound.notes([g.name === 'LRU' ? 880 : g.name === 'Redis' ? 660 : 440]); } lastZ = p.z;
    const n = stops.find((s) => Math.hypot(p.x - s.pad[0], p.z - s.pad[1]) < 3.6) ?? null;
    if (n !== S.near) { S.near = n; if (n && S.started) deliver(n); ui.prompt(); }
    if (S.current && S.current !== 'done' && Math.hypot(p.x - S.current.pad[0], p.z - S.current.pad[1]) > 9) ui.close();
    let f = 0; for (const o of city.pins) if (o.b.position.y < 0.6 || o.b.position.distanceTo(o.home) > 1) f++; if (f > bugs) ui.toast(words[lang].bugs(f)); bugs = f;
  };
  function frame(time) {
    requestAnimationFrame(frame); const real = (time - prev) / 1000; prev = time; if (root.classList.contains('reading')) return; const dt = Math.min(real, 0.1), p = van.body.position; T += dt; acc += dt;
    while (acc >= 1 / 60) { game.sim(1 / 60); acc -= 1 / 60; }
    if (real < 0.2 && ratio > 1) { slow = real > 0.028 ? slow + 1 : Math.max(0, slow - 1); if (slow > 60) { ratio = Math.max(1, ratio - 0.5); slow = 0; resize(); } } // keep weak GPUs smooth
    light(dt); if (!calm && T > nextReq) { const r = Math.random(); city.send(r < 0.45 ? 0 : r < 0.7 ? 1 : 2); nextReq = T + 1.1; } // about 7 in 10 requests stop at a cache, as in the real system
    van.draw(dt); city.tick(T, dt); sound.engine(van.speed);
    const racing = rival && S.started && !game.trip.finished ? { ...rival, now: game.trip.time } : null, event = life.tick(T, dt, racing); if (event === 'cat') { ui.toast(words[lang].catOn); sound.notes([880, 1175, 990], 'sine', 0.12, 0.08); } if (event === 'pigeons') sound.notes([1400, 1650, 1500, 1750], 'sine', 0.05, 0.03);
    if (T > nextMap) { nextMap = T + 0.12; ui.race(racing); if (small.offsetParent) { drawMap(sg, { size: 340, path: game.trip.path, done: S.done, van: { x: p.x, z: p.z, yaw: van.yaw } }); } }
    let next = null, bd = 1e9; for (const s of stops) { const { pin } = city.pads[s.id]; pin.position.y = 4.5 + Math.sin(T * 2.5) * 0.35; pin.rotation.y = T; if (!S.done.has(s.id)) { const d = Math.hypot(p.x - s.pad[0], p.z - s.pad[1]); if (d < bd) { bd = d; next = s; } } }
    van.arrow.visible = !!next && bd > 6; if (next) { van.arrow.position.set(p.x, p.y + 3.4, p.z); van.arrow.rotation.y = Math.atan2(next.pad[0] - p.x, next.pad[1] - p.z); }
    for (const f of flying.slice()) { f.t += dt * 1.4; const k = Math.min(1, f.t); f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y += Math.sin(k * Math.PI) * 4; f.m.rotation.set(k * 6.28, k * 6.28, 0); if (k === 1) { flying.splice(flying.indexOf(f), 1); scene.remove(f.m); } }
    for (const q of petals) if (q.position.y > 0.1) { q.position.y -= q.s * dt * 1.6; q.position.x += Math.sin(T * q.s + q.s * 9) * dt; q.rotation.set(T * q.s, T, 0); }
    // camera: fixed angle like a model on a table, shifted so an open panel never covers the van
    const id = S.current?.id, portrait = cam.aspect < 0.8, dist = zoom * (portrait ? 1.3 : 1) * (id === 'cache' ? 1.35 : 1) * (S.started ? 1 : portrait ? 2.45 : 1.2), wide = S.current && innerWidth > 760, side = wide ? 6.5 : 0;
    want.set(p.x + van.body.velocity.x * 0.22 + side + (portrait && !S.started ? 2.5 : 0), 0.5, p.z + van.body.velocity.z * 0.16 + (S.current && !wide ? 14 : 0) + (S.started ? -1 : portrait ? 22 : 4.5)); if (id === 'cache') want.z += 15; snap ? look.copy(want) : look.lerp(want, 1 - Math.exp(-4 * dt)); snap = false;
    cam.position.copy(look).add(off.set(7, 24, 27).multiplyScalar(dist)); cam.lookAt(look); scene.fog.near = 55 * dist; scene.fog.far = 120 * dist; sun.position.copy(look).add(now.at); sun.target.position.copy(look); renderer.render(scene, cam);
  }
  requestAnimationFrame(frame); if (import.meta.env.DEV) window.__game = Object.assign(game, { S, keys, info: renderer.info }); return game;
}
