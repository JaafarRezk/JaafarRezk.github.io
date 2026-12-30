import * as THREE from 'three';
import * as C from 'cannon-es';
import { COL } from './world.js';

// An arcade van: the physics body only turns around the vertical axis, and the lean is visual.
export function buildVan(scene, world, mat, material) {
  const body = new C.Body({ mass: 60, shape: new C.Box(new C.Vec3(1, 0.75, 1.75)), material, allowSleep: false, angularFactor: new C.Vec3(0, 1, 0), linearDamping: 0 });
  world.addBody(body);
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); scene.add(root);
  const add = (g, c, x, y, z, p = tilt) => { const m = new THREE.Mesh(g, mat(c)); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  add(B(2, 0.75, 3.5), COL.van, 0, -0.05, 0); add(B(1.86, 0.8, 2.6), COL.van, 0, 0.7, -0.4); add(B(1.9, 0.14, 2.7), COL.stone, 0, 1.16, -0.4);
  add(B(1.7, 0.55, 0.06), COL.basalt, 0, 0.72, 0.92).rotation.x = -0.12; add(B(1.9, 0.48, 0.9), COL.basalt, 0, 0.74, 0.28); add(B(2.04, 0.16, 3.54), COL.stone, 0, 0.02, 0);
  add(B(2.06, 0.22, 0.2), COL.basalt, 0, -0.36, 1.72); add(B(2.06, 0.22, 0.2), COL.basalt, 0, -0.36, -1.72);
  for (const s of [-1, 1]) { const l = add(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 12), '#fff3c4', s * 0.68, -0.05, 1.76); l.rotation.x = Math.PI / 2; add(B(0.25, 0.3, 0.08), COL.apricot, s * 0.8, -0.05, -1.75); }
  const parcels = Array.from({ length: 10 }, (_, i) => { const g = add(B(0.56, 0.46, 0.6), [COL.red, COL.cobalt, COL.stone][i % 3], i === 9 ? 0 : ((i % 3) - 1) * 0.6, 1.47 + (i === 9 ? 0.94 : i > 5 ? 0.47 : 0), i < 3 ? 0.1 : i < 6 ? -0.65 : -0.25); return g; });
  const wheels = [[-1, 1.1], [1, 1.1], [-1, -1.1], [1, -1.1]].map(([s, z]) => { const h = new THREE.Group(); h.position.set(s * 0.95, -0.38, z); const w = new THREE.Group(); for (const [r, d, c] of [[0.38, 0.3, '#1b2b30'], [0.18, 0.34, COL.stone]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 14), mat(c)); m.rotation.z = Math.PI / 2; m.castShadow = true; w.add(m); } h.add(w); root.add(h); return { h, w, front: z > 0 }; });
  const as = new THREE.Shape([[0, 1.2], [0.95, 0], [0.35, 0], [0.35, -0.9], [-0.35, -0.9], [-0.35, 0], [-0.95, 0]].map((p) => new THREE.Vector2(...p)));
  const ag = new THREE.ExtrudeGeometry(as, { depth: 0.25, bevelEnabled: false }); ag.rotateX(Math.PI / 2); const arrow = new THREE.Mesh(ag, mat(COL.white)); scene.add(arrow);

  const lamp = new THREE.SpotLight('#ffe9b0', 0, 34, 0.55, 0.6, 1.1); lamp.position.set(0, 0.3, 1.9); lamp.target.position.set(0, -1.2, 12); root.add(lamp, lamp.target);

  let yaw = Math.PI, steer = 0, lean = 0, pitch = 0, last = 0;
  const van = {
    body, root, tilt, lamp, parcels, arrow, speed: 0, get yaw() { return yaw; },
    place(x, z, a = Math.PI) { body.position.set(x, 1.3, z); body.velocity.setZero(); body.angularVelocity.setZero(); body.quaternion.setFromEuler(0, (yaw = a), 0); },
    // input: {throttle -1..1, steer -1..1, boost}
    step(inp, dt) {
      const q = body.quaternion; yaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x));
      const fx = Math.sin(yaw), fz = Math.cos(yaw), v = body.velocity; let f = v.x * fx + v.z * fz, l = v.x * fz - v.z * fx;
      const top = inp.boost ? 27 : 17, air = body.position.y > 1.1;
      if (!air) {
        if (inp.throttle) f += inp.throttle * (inp.throttle * f < 0 ? 48 : inp.boost ? 32 : 22) * dt; else f *= Math.exp(-1.6 * dt);
        if (f > top) f = Math.max(top, f - 60 * dt); if (f < -9) f = -9; l *= Math.exp(-(inp.boost ? 5 : 8) * dt);
        v.x = fx * f + fz * l; v.z = fz * f - fx * l;
      }
      steer += (inp.steer - steer) * Math.min(1, 10 * dt); body.angularVelocity.y = steer * 2.7 * Math.max(-1, Math.min(1, f / 6)); van.speed = f;
    },
    hop() { if (body.position.y < 0.95) body.velocity.y = 6.5; },
    draw(dt) {
      root.position.copy(body.position); root.quaternion.copy(body.quaternion); const acc = (van.speed - last) / Math.max(dt, 0.001); last = van.speed;
      lean += (steer * van.speed * 0.008 - lean) * Math.min(1, 8 * dt); pitch += (Math.max(-0.08, Math.min(0.08, -acc * 0.003)) - pitch) * Math.min(1, 8 * dt); tilt.rotation.set(pitch, 0, lean);
      for (const w of wheels) { w.w.rotation.x += van.speed * dt / 0.38; if (w.front) w.h.rotation.y = steer * 0.45; }
    },
  };
  return van;
}
