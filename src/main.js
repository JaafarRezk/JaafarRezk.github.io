import { ui, stops, links } from './content.js';
import { page, stopHead, stopBody, contact } from './render.js';
import { mountDemos } from './demos.js';
import { sound } from './audio.js';

const $ = (s) => document.querySelector(s), root = document.documentElement;
const touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lang = 'en';
const hour = new Date().getHours(); let night = hour >= 19 || hour < 6, game = null, noGl = false, current = null, near = null, done = new Set(), t0 = 0, booting = null;

// ---------- interface
function fillText() {
  const t = ui[lang];
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t[e.dataset.t]; });
  $('#sound').textContent = t[$('#sound').ariaPressed === 'true' ? 'soundOn' : 'soundOff'];
  $('.keys').textContent = touch ? t.touch : t.keys; $('#page').innerHTML = page(lang); mountDemos($('#page')); setNight(night); $('.nogl').hidden = !noGl; $('#stops').ariaLabel = t.stops;
  drawStops(); drawPrompt();
}
function setNight(v) { night = v; const b = $('#night'); b.ariaPressed = v; b.textContent = ui[lang][v ? 'day' : 'night']; }
function drawStops() { $('#stops').innerHTML = stops.map((s) => `<button data-go="${s.id}" ${done.has(s.id) ? `aria-label="${s[lang].sign}, ${ui[lang].delivered}"` : ''} class="${done.has(s.id) ? 'done' : ''}"><i></i>${s[lang].sign}</button>`).join(''); }
function drawPrompt() { $('#pad').hidden = !touch || !!current || !$('#intro').hidden; const p = $('#prompt'); p.hidden = !near || !!current || !$('#intro').hidden; if (near) p.innerHTML = `${ui[lang].open}: ${near[lang].sign}${touch ? '' : '<small>Enter</small>'}`; }
function openPanel(s, focus = true) {
  current = s; const t = ui[lang], p = $('#panel');
  p.innerHTML = `<div class="x"><button class="btn" data-close>${t.close}</button></div>` + (s === 'done' ? `<h2>${t.allDone}</h2><p class="lead">${t.allDoneText(game.time)}</p>${contact(lang)}` : stopHead(s, lang) + stopBody(s, lang)); mountDemos(p);
  p.hidden = false; root.classList.add('paneled'); p.scrollTop = 0; if (focus) p.focus(); drawPrompt();
}
function closePanel() { current = null; $('#panel').hidden = true; root.classList.remove('paneled'); drawPrompt(); if ($('#panel').contains(document.activeElement)) document.activeElement.blur(); }
let toastTimer; function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 2200); }
function begin() { if ($('#intro').hidden) return; $('#intro').hidden = true; t0 = performance.now(); drawPrompt(); }
async function mode() {
  const read = location.hash.startsWith('#read') || noGl; root.classList.toggle('reading', read); if (read) { if (location.hash.length > 5) document.getElementById(location.hash.slice(1))?.scrollIntoView(); return; }
  try { game ??= await (booting ??= boot()); } catch (e) { console.warn('3D view unavailable:', e); noGl = true; root.classList.add('reading'); $('.nogl').hidden = false; $('[data-mode=drive]').hidden = true; }
}
addEventListener('hashchange', mode);
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.mode) { location.hash = d.mode === 'read' ? 'read' : ''; scrollTo(0, 0); }
  else if ('close' in d) closePanel();
  else if ('copy' in d) { try { await navigator.clipboard.writeText(links.email); b.textContent = ui[lang].copied; } catch { getSelection().selectAllChildren(b.closest('.contact').querySelector('.mail')); } }
  else if (d.go) { begin(); game?.go(stops.find((s) => s.id === d.go)); }
  else if (b.id === 'start') { begin(); b.blur(); }
  else if (b.id === 'prompt') openPanel(near);
  else if (b.id === 'night') { setNight(!night); b.blur(); }
  else if (b.id === 'sound') { const on = sound.toggle(); b.ariaPressed = on; b.textContent = ui[lang][on ? 'soundOn' : 'soundOff']; b.blur(); }
});

// ---------- the city
async function boot() {
  const [THREE, C, { buildWorld, COL }, { buildVan }] = await Promise.all([import('three'), import('cannon-es'), import('./world.js'), import('./van.js')]);
  await document.fonts.load('40px Lalezar', 'JR').catch(() => {});
  const canvas = $('#gl'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(COL.sky); scene.fog = new THREE.Fog(COL.sky, 55, 120);
  const cam = new THREE.PerspectiveCamera(38, 1, 1, 220);
  const hemi = new THREE.HemisphereLight('#fff4e2', '#5fa6a4', 1.9); scene.add(hemi); const sun = new THREE.DirectionalLight('#ffe2b8', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 120 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);

  const world = new C.World({ gravity: new C.Vec3(0, -18, 0) }); world.allowSleep = true; world.broadphase = new C.NaiveBroadphase(); // sweep-and-prune misses sleeping bodies here
  world.defaultContactMaterial.friction = 0.35; world.defaultContactMaterial.restitution = 0.1; world.solver.iterations = 8;
  const city = buildWorld(scene, world), van = buildVan(scene, world, city.mat, city.vanMat); van.place(0, 11); city.draw(lang);

  const keys = new Set(), map = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ShiftLeft: 'b', ShiftRight: 'b' };
  addEventListener('keydown', (e) => {
    if (root.classList.contains('reading') || e.ctrlKey || e.metaKey || e.altKey) return; const inUi = e.target.closest?.('button,a,#panel'), k = map[e.code];
    if (e.code === 'Escape' && current) return closePanel();
    if (k && !(e.code.startsWith('Arrow') && e.target.closest?.('#panel'))) { keys.add(k); if (k !== 'b') begin(); if (e.code.startsWith('Arrow')) e.preventDefault(); }
    if (e.repeat) return;
    if (e.code === 'Enter' && !inUi) { if (!$('#intro').hidden) begin(); else if (near && !current) { e.preventDefault(); openPanel(near); } }
    if (e.code === 'Space' && !inUi) { e.preventDefault(); van.hop(); }
    if (e.code === 'KeyH') horn();
    if (e.code === 'KeyR') reset();
    if (e.code === 'KeyN') setNight(!night);
  });
  addEventListener('keyup', (e) => keys.delete(map[e.code])); addEventListener('blur', () => { keys.clear(); ptr = null; });
  let ptr = null; const at = (e) => ({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 });
  canvas.addEventListener('pointerdown', (e) => { begin(); ptr = at(e); try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic */ } }); canvas.addEventListener('pointermove', (e) => { if (ptr) ptr = at(e); }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { ptr = null; });
  const horn = () => sound.notes([392, 330], 'square', 0.14, 0.06), pad = $('#pad'), press = { boost: () => keys.add('b'), hop: () => van.hop(), horn: () => { if ($('#sound').ariaPressed !== 'true') $('#sound').click(); horn(); }, reset };
  pad.addEventListener('pointerdown', (e) => { if (e.target.dataset.key === 'boost') press.boost(); }); for (const n of ['pointerup', 'pointercancel', 'pointerout']) pad.addEventListener(n, () => keys.delete('b'));
  pad.addEventListener('click', (e) => { const k = e.target.dataset.key; if (k && k !== 'boost') press[k](); });
  let zoom = 1; canvas.addEventListener('wheel', (e) => { zoom = Math.max(0.65, Math.min(1.5, zoom + e.deltaY * 0.0008)); }, { passive: true });

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function input() {
    const i = { throttle: keys.has('u') - keys.has('d'), steer: keys.has('l') - keys.has('r'), boost: keys.has('b') };
    if (ptr) { ray.setFromCamera(ptr, cam); if (ray.ray.intersectPlane(plane, hit)) { const dx = hit.x - van.body.position.x, dz = hit.z - van.body.position.z, dist = Math.hypot(dx, dz); let a = Math.atan2(dx, dz) - van.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (dist > 2.5) { i.steer = Math.max(-1, Math.min(1, a * 2)); i.throttle = Math.min(1, dist / 9) * (Math.abs(a) > 1.8 ? 0.45 : 1); } } }
    return i;
  }
  function reset() { van.place(0, 11); for (const o of city.dynamic) { o.b.position.copy(o.home); o.b.quaternion.copy(o.rot); o.b.velocity.setZero(); o.b.angularVelocity.setZero(); o.b.sleep(); o.group.position.copy(o.home); o.group.quaternion.copy(o.rot); } snap = true; }
  let snap = true, bugs = 0, lastZ = 11; const flying = [], petals = [];
  const game = {
    city, van, world, time: '', reset,
    go(s) { van.place(s.pad[0], s.pad[1] + 0.5, s.id === 'cache' ? Math.PI : Math.PI / 2); lastZ = s.pad[1]; snap = true; near = s; deliver(s); openPanel(s); },
  };
  function deliver(s) {
    if (done.has(s.id)) return; const p = van.parcels[6 - done.size]; done.add(s.id); drawStops();
    const from = p.getWorldPosition(new THREE.Vector3()); p.visible = false; const { ring, pin } = city.pads[s.id]; ring.material.color.set(COL.white); pin.visible = false;
    if (!calm) { const m = new THREE.Mesh(p.geometry, p.material); m.castShadow = true; scene.add(m); flying.push({ m, from, to: new THREE.Vector3(s.pad[0], 0.4, s.pad[1] - 4.2), t: 0 }); }
    toast(`\u2066${ui[lang].ok}\u2069 · ${s[lang].sign} · \u2066${done.size}/7\u2069`); sound.notes([523, 659, 784]);
    if (done.size === 7) { const n = Math.round((performance.now() - t0) / 1000); game.time = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; setTimeout(() => { openPanel('done'); sound.notes([523, 659, 784, 1047, 784, 1047]); }, 1800); if (!calm) party(); }
  }
  function party() { const g = new THREE.CircleGeometry(0.22, 5), m = new THREE.MeshBasicMaterial({ color: '#fff', side: 2 }); for (let i = 0; i < 140; i++) { const p = new THREE.Mesh(g, m), b = van.body.position; p.position.set(b.x + (Math.random() - 0.5) * 34, 8 + Math.random() * 16, b.z + (Math.random() - 0.5) * 26); p.s = 1 + Math.random() * 1.5; scene.add(p); petals.push(p); } }

  const look = new THREE.Vector3(), want = new THREE.Vector3(), off = new THREE.Vector3(); let T = 0, prev = 0, acc = 0, slow = 0, ratio = Math.min(devicePixelRatio, 2);
  // day and night are two ends of one blend
  const pair = (a, b) => [new THREE.Color(a), new THREE.Color(b)], tone = { sky: pair(COL.sky, '#122347'), hemi: pair('#fff4e2', '#8aa6ff'), low: pair('#5fa6a4', '#1b3f66'), sun: pair('#ffe2b8', '#a9c2ff') }, glass = city.mat(COL.window); glass.emissive.set('#ffbe55'); const name = city.mat(COL.name); name.emissive.set('#ffb765'); let dark = -1;
  function light(dt) { const to = night ? 1 : 0; if (dark === to) return; dark = dark < 0 || calm ? to : to > dark ? Math.min(to, dark + dt * 1.2) : Math.max(to, dark - dt * 1.2); const mix = (c, k) => c.lerpColors(tone[k][0], tone[k][1], dark); mix(scene.background, 'sky'); scene.fog.color.copy(scene.background); mix(hemi.color, 'hemi'); mix(hemi.groundColor, 'low'); mix(sun.color, 'sun'); hemi.intensity = 1.9 - dark * 0.9; sun.intensity = 2.5 - dark * 1.7; glass.emissiveIntensity = dark * 1.1; name.emissiveIntensity = dark * 0.6; van.lamp.intensity = dark * 60; }
  document.addEventListener('trace', (e) => city.send(e.detail, true)); document.addEventListener('burst', (e) => { city.belt.speed = e.detail ? 2.2 + e.detail * 1.6 : 2.2; });
  let nextReq = 0; // about 7 in 10 requests stop at a cache, as in the real system
  function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); snap = true; } addEventListener('resize', resize); resize();

  game.sim = (dt) => { // physics and rules for one fixed step
    van.step(input(), dt); world.step(dt); const p = van.body.position;
    if (p.y < -3 || Math.abs(p.x) > 62 || Math.abs(p.z) > 62) van.place(0, 11);
    for (const g of city.gates) if (Math.abs(p.x) < 4 && (lastZ - g.z) * (p.z - g.z) < 0) { g.lit = 1; toast(g.name); sound.notes([g.name === 'LRU' ? 880 : g.name === 'Redis' ? 660 : 440]); } lastZ = p.z;
    const n = stops.find((s) => Math.hypot(p.x - s.pad[0], p.z - s.pad[1]) < 3.6) ?? null;
    if (n !== near) { near = n; if (n && $('#intro').hidden) deliver(n); drawPrompt(); }
    if (current && current !== 'done' && Math.hypot(p.x - current.pad[0], p.z - current.pad[1]) > 9) closePanel();
    let f = 0; for (const o of city.pins) if (o.b.position.y < 0.6 || o.b.position.distanceTo(o.home) > 1) f++; if (f > bugs) toast(ui[lang].bugs(f)); bugs = f;
  };
  function frame(now) {
    requestAnimationFrame(frame); const real = (now - prev) / 1000; prev = now; if (root.classList.contains('reading')) return; const dt = Math.min(real, 0.1); T += dt; acc += dt;
    while (acc >= 1 / 60) { game.sim(1 / 60); acc -= 1 / 60; }
    if (real < 0.2 && ratio > 1) { slow = real > 0.028 ? slow + 1 : Math.max(0, slow - 1); if (slow > 60) { ratio = Math.max(1, ratio - 0.5); slow = 0; resize(); } } // keep weak GPUs smooth
    light(dt); if (!calm && T > nextReq) { const r = Math.random(); city.send(r < 0.45 ? 0 : r < 0.7 ? 1 : 2); nextReq = T + 1.1; } van.draw(dt); city.tick(T, dt); sound.engine(van.speed); const p = van.body.position;
    let best = null, bd = 1e9; for (const s of stops) { city.pads[s.id].pin.position.y = 4.5 + Math.sin(T * 2.5) * 0.35; city.pads[s.id].pin.rotation.y = T; if (!done.has(s.id)) { const d = Math.hypot(p.x - s.pad[0], p.z - s.pad[1]); if (d < bd) { bd = d; best = s; } } }
    van.arrow.visible = !!best && bd > 6; if (best) { van.arrow.position.set(p.x, p.y + 3.4, p.z); van.arrow.rotation.y = Math.atan2(best.pad[0] - p.x, best.pad[1] - p.z); }
    for (const f of flying.slice()) { f.t += dt * 1.4; const k = Math.min(1, f.t); f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y += Math.sin(k * Math.PI) * 4; f.m.rotation.set(k * 6.28, k * 6.28, 0); if (k === 1) flying.splice(flying.indexOf(f), 1); }
    for (const q of petals) if (q.position.y > 0.1) { q.position.y -= q.s * dt * 1.6; q.position.x += Math.sin(T * q.s + q.s * 9) * dt; q.rotation.set(T * q.s, T, 0); }
    // camera: fixed angle like a model on a table, shifted so an open panel never covers the van
    const portrait = cam.aspect < 0.8, dist = zoom * (portrait ? 1.3 : 1) * (current?.id === 'cache' ? 1.35 : 1) * ($('#intro').hidden ? 1 : portrait ? 2.4 : 1.12), wide = current && innerWidth > 760, side = wide ? 6.5 : 0;
    want.set(p.x + van.body.velocity.x * 0.22 + side, 0.5, p.z + van.body.velocity.z * 0.16 + (current && !wide ? 14 : 0) + ($('#intro').hidden ? -1 : -2 + (portrait ? 3 : 4))); if (current?.id === 'cache') want.z += 15; snap ? look.copy(want) : look.lerp(want, 1 - Math.exp(-4 * dt)); snap = false;
    cam.position.copy(look).add(off.set(7, 24, 27).multiplyScalar(dist)); cam.lookAt(look); scene.fog.near = 55 * dist; scene.fog.far = 120 * dist; sun.position.set(look.x - 20, 42, look.z + 32); sun.target.position.copy(look); renderer.render(scene, cam);
  }
  requestAnimationFrame(frame); if (import.meta.env.DEV) window.__game = Object.assign(game, { keys, done, info: renderer.info }); return game;
}
if (touch) $('#pad').prepend($('#sound')); // the top bar has no room for it on phones
fillText(); mode();
