// The parts of the city that react to you: pigeons, a cat, the line your route paints on the ground, and the ghost of your best run.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COL } from './world.js';
import { ghostAt } from './trip.js';
import { stampCanvas } from './stamps.js';

const flatMat = (c, more) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...more });
const part = (geo, x, y, z, rx = 0, rz = 0) => { const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv'); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };

export function buildLife(scene, van, { calm }) {
  // ---- pigeons: they peck in one square, and move to the next when the van or the horn scares them
  const N = 26, perches = [[8, 13.5], [-28, 20], [27, -4], [-9, 45], [-29, -4], [11, 35]];
  const body = mergeGeometries([part(new THREE.IcosahedronGeometry(0.3, 1).scale(0.8, 0.8, 1.35), 0, 0, 0), part(new THREE.IcosahedronGeometry(0.17, 1), 0, 0.27, 0.36), part(new THREE.ConeGeometry(0.06, 0.18, 5), 0, 0.25, 0.56, Math.PI / 2), part(new THREE.BoxGeometry(0.26, 0.05, 0.42), 0, 0.02, -0.5)]);
  const wing = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.28, 0, 0, -0.3, 0.95, 0, -0.22, 0, 0, 0.28, 0.95, 0, -0.22, 0.6, 0, 0.16], 3)); wing.computeVertexNormals();
  const mesh = (g, m) => { const o = new THREE.InstancedMesh(g, m, N); o.castShadow = true; o.frustumCulled = false; scene.add(o); return o; };
  const bodies = mesh(body, flatMat('#fff')), wings = [mesh(wing, flatMat('#fff', { side: 2 })), mesh(wing, flatMat('#fff', { side: 2 }))];
  const spot = (n, i) => { const a = i * 2.4, r = 0.5 + Math.sqrt(i) * 0.62; return new THREE.Vector3(perches[n][0] + Math.cos(a) * r, 0.2, perches[n][1] + Math.sin(a) * r * 0.8); };
  const birds = Array.from({ length: N }, (_, i) => { const c = new THREE.Color(['#ffffff', '#ffffff', '#cfd4ff', '#5a63c9'][i % 4]); for (const m of [bodies, ...wings]) m.setColorAt(i, c); return { from: spot(0, i), to: spot(0, i), yaw: i * 1.7, wait: (i * 0.37 % 1) * 0.35, k: 1, len: 1, turn: i % 2 ? 1 : -1 }; });
  let perch = 0; const m4 = new THREE.Matrix4(), w4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), pos = new THREE.Vector3(), was = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), size = new THREE.Vector3(0.8, 0.8, 0.8);
  const along = (b, k, out) => { const s = k * k * (3 - 2 * k), up = Math.sin(Math.PI * k), a = b.yaw + k * 9 * b.turn; out.lerpVectors(b.from, b.to, s); out.x += Math.cos(a) * up * 5; out.z += Math.sin(a) * up * 4; out.y += Math.pow(up, 0.7) * 9; return out; };
  function scare() {
    if (birds.some((b) => b.k < 1)) return false; perch = (perch + 1) % perches.length;
    birds.forEach((b, i) => { b.from = b.to; b.to = spot(perch, i); b.k = -b.wait / 4; b.len = 3.6 + (i % 5) * 0.35; }); return true;
  }
  function flyBirds(T, dt) {
    birds.forEach((b, i) => {
      let flap, pitch = 0; if (b.k < 1) b.k = Math.min(1, b.k + dt / b.len);
      if (b.k > 0 && b.k < 1) { along(b, Math.max(0, b.k - 0.01), was); along(b, b.k, pos); b.face = Math.atan2(pos.x - was.x, pos.z - was.z); flap = Math.sin(T * 17 + i) * 0.85; }
      else { pos.copy(b.k <= 0 ? b.from : b.to); const beat = (T * 0.7 + i * 0.31) % 2; pitch = !calm && beat < 0.5 ? Math.sin(beat * Math.PI * 4) ** 2 * 0.7 : 0; flap = null; }
      q.setFromEuler(e.set(pitch, b.face ?? b.yaw, 0)); m4.compose(pos, q, size); bodies.setMatrixAt(i, m4);
      wings.forEach((w, s) => { w4.makeRotationZ(flap === null ? -1.25 : flap); if (flap === null) w4.scale(new THREE.Vector3(0.42, 1, 1)); if (s) w4.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1)); w4.premultiply(new THREE.Matrix4().makeTranslation(s ? -0.14 : 0.14, 0.1, 0)); w.setMatrixAt(i, w4.premultiply(m4)); });
    });
    for (const m of [bodies, ...wings]) m.instanceMatrix.needsUpdate = true;
  }

  // ---- the cat: waits somewhere near the start, then rides on the roof
  const cat = new THREE.Group(), fur = flatMat('#1a1f66'), eye = new THREE.MeshBasicMaterial({ color: COL.van });
  const add = (g, m, x, y, z, p = cat) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  add(new THREE.CapsuleGeometry(0.26, 0.34, 3, 8).rotateX(0.5), fur, 0, 0.42, 0); add(new THREE.IcosahedronGeometry(0.27, 1), fur, 0, 0.92, 0.16);
  for (const s of [-1, 1]) { add(new THREE.ConeGeometry(0.1, 0.24, 4), fur, s * 0.15, 1.18, 0.14); add(new THREE.SphereGeometry(0.05, 6, 5), eye, s * 0.11, 0.96, 0.4); add(new THREE.BoxGeometry(0.11, 0.36, 0.13), fur, s * 0.12, 0.18, 0.22); }
  const tail = new THREE.Group(); tail.position.set(0, 0.2, -0.24); add(new THREE.CapsuleGeometry(0.06, 0.6, 3, 6).rotateX(-0.5), fur, 0, 0.32, -0.18, tail); cat.add(tail); cat.scale.setScalar(1.15);
  const beds = [[-6.4, 12.5], [12.5, -6.6], [-13, 24.6]], bed = beds[Math.floor(Math.random() * beds.length)]; let riding = 0; const SEAT = new THREE.Vector3(0, 1.22, -1.35), catFrom = new THREE.Vector3();
  cat.position.set(bed[0], 0, bed[1]); cat.rotation.y = 0.4; scene.add(cat);

  // ---- the trace: dashes the van leaves on the ground
  const MAX = 3000, dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.85).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL.red }), MAX); dash.count = 0; dash.frustumCulled = false; scene.add(dash);
  let laid = 0, lx = null, lz = null;
  function paint(x, z) {
    if (lx === null || Math.hypot(x - lx, z - lz) > 6) { lx = x; lz = z; return; }
    if (Math.hypot(x - lx, z - lz) < 1.5) return;
    m4.compose(pos.set((x + lx) / 2, 0.057, (z + lz) / 2), q.setFromEuler(e.set(0, Math.atan2(x - lx, z - lz), 0)), one); dash.setMatrixAt(laid % MAX, m4); dash.instanceMatrix.needsUpdate = true; dash.count = Math.min(MAX, ++laid); lx = x; lz = z;
  }

  // ---- the ghost: a see-through copy of the van that replays your best run
  const ghost = van.tilt.clone(true), air = new THREE.MeshLambertMaterial({ color: '#5b6bf5', emissive: '#5b6bf5', emissiveIntensity: 0.35, transparent: true, opacity: 0.38, depthWrite: false }); ghost.traverse((o) => { if (o.isMesh) { o.material = air; o.castShadow = false; } }); ghost.visible = false; scene.add(ghost);

  // ---- a big stamp lands on each pad after a delivery
  const landed = [];
  async function land(id, x, z) {
    const tx = new THREE.CanvasTexture(await stampCanvas(id, 512)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 4.62), new THREE.MeshLambertMaterial({ map: tx, transparent: true })); s.rotation.set(-Math.PI / 2, 0, 0.12); s.position.set(x, 0.075, z); s.receiveShadow = true; s.age = calm ? 1 : 0; s.scale.setScalar(calm ? 1 : 0.001); scene.add(s); landed.push(s);
  }

  return {
    scare, land,
    get riding() { return riding > 0; },
    clear() { laid = dash.count = 0; lx = lz = null; for (const s of landed.splice(0)) { scene.remove(s); s.material.map.dispose(); s.material.dispose(); s.geometry.dispose(); } },
    // Returns what happened this frame, so the interface can react.
    tick(T, dt, race) {
      const p = van.body.position; let event = null; paint(p.x, p.z); flyBirds(T, dt);
      if (Math.hypot(p.x - perches[perch][0], p.z - perches[perch][1]) < 5.4 && scare()) event = 'pigeons';
      if (!riding && Math.hypot(p.x - cat.position.x, p.z - cat.position.z) < 3.6) { catFrom.copy(cat.position); riding = 0.001; event = 'cat'; }
      if (riding && riding < 1) { riding = Math.min(1, riding + dt * 2.2); van.tilt.localToWorld(pos.copy(SEAT)); cat.position.lerpVectors(catFrom, pos, riding); cat.position.y += Math.sin(riding * Math.PI) * 2.2; if (riding === 1) { van.tilt.add(cat); cat.position.copy(SEAT); cat.rotation.y = Math.PI; cat.scale.setScalar(0.95); } }
      tail.rotation.z = calm ? 0 : Math.sin(T * 2.4) * 0.5;
      for (const s of landed) if (s.age < 1) { s.age = Math.min(1, s.age + dt * 2.6); s.scale.setScalar(1 + (1 - s.age) ** 2 * 1.4); }
      const g = race && ghostAt(race.path, race.now); ghost.visible = !!g && race.now < race.time; if (g) { ghost.position.set(g[0], 0.76, g[1]); ghost.rotation.set(0, g[2], 0); }
      return event;
    },
  };
}
