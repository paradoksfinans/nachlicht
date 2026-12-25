// Bauwerke, Figuren, Wesen und sammelbare Dinge
import * as THREE from 'three';
import { Build, mat4, propMat, creatureMat, ghostMat, U } from './shade.js';
import { POI, TOWER_H, MONO_H, heightAt, solids, rng, noise, fbm } from './world.js';

const Cy = (a, b, h, s = 12, hs = 1, open = false) => new THREE.CylinderGeometry(a, b, h, s, hs, open), Bx = (x, y, z) => new THREE.BoxGeometry(x, y, z, 1, 1, 1), Sp = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b), Cn = (r, h, s = 10) => new THREE.ConeGeometry(r, h, s), Oc = r => new THREE.OctahedronGeometry(r), To = (r, t, a = 8, b = 32, c = 6.2832) => new THREE.TorusGeometry(r, t, a, b, c);
export const COLS = [0xff3b26, 0x52d957, 0x3d8bff];
const mesh = (b, m, cast = true) => { const o = new THREE.Mesh(b.geo(), m); o.castShadow = cast; o.receiveShadow = true; return o; };
const wobble = (k, s = 1) => v => { v.x += noise(v.y * s + 3, v.z * s) * k; v.z += noise(v.x * s, v.y * s + 9) * k; v.y += noise(v.x * s + 5, v.z * s) * k * .6; };

export function makeStructures(scene) {
  const stone = propMat({ moss: .8 }), wood = propMat({ moss: .5 }), metal = propMat({ rough: .4, metal: .7 }), glow = propMat({ keep: true, rough: .3 }), S = { glow };
  const put = (o, p, y, ry = 0) => { o.position.set(p.x, y ?? heightAt(p.x, p.z), p.z); o.rotation.y = ry; scene.add(o); return o; };

  // ----- Leuchtturm -----
  { const p = POI.tower, g = new THREE.Group(), b = new Build(), m = new Build(), H = TOWER_H; const y0 = heightAt(p.x, p.z);
    for (let i = 0; i < 9; i++) { const t = i / 9, r0 = 4.6 - t * 1.7, r1 = 4.6 - (t + 1 / 9) * 1.7; b.add(Cy(r1, r0, H / 9, 40, 1), mat4(0, H * (t + 1 / 18), 0), i % 2 ? 0xe9e2d2 : 0xa8372a); }
    b.add(Cy(5.4, 6, 2.2, 40), mat4(0, .2, 0), 0x8b857b); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; b.add(Bx(1.15, .5, .5), mat4(Math.cos(a) * 5.45, 1.25, Math.sin(a) * 5.45, 0, -a + Math.PI / 2, 0), 0x9b948a); }
    b.add(Bx(2.1, 3.6, 1.2), mat4(0, 2.6, 4.7), 0x7d766c); b.add(Bx(1.4, 2.8, 1.3), mat4(0, 2.4, 4.75), 0x3a2417); b.add(Bx(2.6, .35, 2), mat4(0, .9, 5.6), 0x8b857b); b.add(Bx(3, .35, 2.6), mat4(0, .5, 6.1), 0x8b857b);
    for (let i = 0; i < 5; i++) { const a = 1.57 + i * 1.3, y = 6 + i * 3.8, r = 4.55 - y / H * 1.65; b.add(Bx(.9, 1.5, .5), mat4(Math.cos(a) * r, y, Math.sin(a) * r, 0, -a + Math.PI / 2, 0), 0x2b2620); }
    b.add(Cy(4.7, 3.4, 1, 40), mat4(0, H - .5, 0), 0x8f887d); b.add(Cy(4.8, 4.8, .3, 40), mat4(0, H + .02, 0), 0x6c665d);
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; m.add(Cy(.035, .035, 1.15, 5), mat4(Math.cos(a) * 4.55, H + .7, Math.sin(a) * 4.55), 0x35302b); } m.add(To(4.55, .05, 6, 60), mat4(0, H + 1.25, 0, 1.5708), 0x35302b); m.add(To(4.55, .03, 6, 60), mat4(0, H + .75, 0, 1.5708), 0x35302b);
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283; m.add(Cy(.07, .07, 4.2, 6), mat4(Math.cos(a) * 2.35, H + 2.2, Math.sin(a) * 2.35), 0x35302b); } m.add(To(2.35, .09, 8, 40), mat4(0, H + 4.3, 0, 1.5708), 0x35302b);
    m.add(new THREE.SphereGeometry(2.7, 28, 12, 0, 6.2832, 0, 1.45), mat4(0, H + 4.15, 0, 0, 0, 0, [1, .85, 1]), 0x6d2a20); m.add(Sp(.3), mat4(0, H + 6.6, 0), 0x9c7a3a); m.add(Cy(.03, .05, 2.2, 5), mat4(0, H + 7.6, 0), 0x35302b);
    g.add(mesh(b, stone), mesh(m, metal));
    const lens = new THREE.Group(), l = new Build(), lg = new Build(); l.add(Cy(.7, .9, 1, 16), mat4(0, -1.5, 0), 0x9c7a3a); for (let i = -3; i <= 3; i++) lg.add(To(1.02 * Math.cos(i * .36), .085, 6, 28), mat4(0, i * .32, 0, 1.5708), 0xcfe8ee, .12); for (let i = 0; i < 4; i++) { const a = i * 1.5708; lg.add(To(.42, .06, 6, 20), mat4(Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02, 0, -a + 1.5708), 0xcfe8ee, .15); lg.add(new THREE.SphereGeometry(.4, 14, 8), mat4(Math.cos(a) * .98, 0, Math.sin(a) * .98, 0, -a + 1.5708, 0, [1, 1, .28]), 0xe8f6fa, .15); }
    S.lensMat = propMat({ keep: true, rough: .08, metal: .1 }); lens.add(mesh(l, metal), mesh(lg, S.lensMat, false)); lens.position.y = H + 2.2; g.add(lens); S.lens = lens;
    const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 }, uC: { value: new THREE.Color(1, .85, .6) } }, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform float uA;uniform vec3 uC;varying vec2 u;varying vec3 n,v;void main(){float f=pow(abs(dot(n,v)),2.);gl_FragColor=vec4(uC*uA*f*pow(u.y,1.6)*1.1,1.);}' });
    const beam = new THREE.Group(); for (const s of [1, -1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.7, 15, 260, 24, 1, true), bm); c.rotation.z = s * 1.5708; c.position.x = s * 130; c.renderOrder = 4; beam.add(c); } beam.position.y = H + 2.2; beam.visible = false; g.add(beam); S.beam = beam; S.beamMat = bm;
    put(g, p, y0); S.tower = g; S.towerTop = y0 + H + .18; const so = solids.add(p.x, p.z, 5.9); so.top = y0 + H - 2; }

  // ----- Wrack -----
  { const p = POI.start, g = new THREE.Group(), b = new Build(), L = 17; const w = z => 3.4 * Math.sqrt(Math.max(0, 1 - (z / (L * .56)) ** 2)) + .25;
    for (let i = 0; i <= 13; i++) { const z = (i / 13 - .5) * L, r = w(z), broken = i > 7 ? .55 : 1; for (const s of [-1, 1]) if (!(s > 0 && i > 8)) b.tube([[0, 0, z], [s * r * .75, .5, z], [s * r, 2.1 * broken, z], [s * r * 1.04, 3.7 * broken, z]], .15, .1, 0x3c2a1e, 6); }
    for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const y = .35 + k * .4, n = s > 0 ? 6 : 10; if (k > 5 && s > 0) continue; for (let i = 0; i < n - (k > 6 ? 4 : 0); i++) { const z0 = (i / 13 - .5) * L, z1 = ((i + 1) / 13 - .5) * L, f = Math.min(1, .55 + k * .13), x0 = s * w(z0) * f, x1 = s * w(z1) * f; b.add(Bx(.08, .37, Math.hypot(z1 - z0, x1 - x0) + .04), mat4((x0 + x1) / 2, y, (z0 + z1) / 2, 0, Math.atan2(x1 - x0, z1 - z0), -s * .35 * (1 - k / 9)), k % 3 ? 0x5a412d : 0x6f5238); } }
    b.tube([[0, 0, -L * .5], [0, 0, L * .5]], .22, .22, 0x33231a, 6); b.tube([[0, .2, -L * .48], [0, 2, -L * .56], [0, 4.6, -L * .6]], .26, .16, 0x3c2a1e, 6); b.tube([[.3, .5, 1], [2.8, 5, 1.6], [5.3, 9.2, 2.1]], .24, .13, 0x4a3524, 8); b.tube([[2.2, 6.6, -.6], [4.4, 6.9, 1.8], [6, 6.2, 4.6]], .1, .07, 0x4a3524, 6);
    for (let i = 0; i < 5; i++) b.add(Bx(2.4 + i * .3, .08, .5), mat4(-.4, 1.6, -5.6 + i * .62, .05, .06 * i, .08), 0x65492f);
    const sail = new THREE.PlaneGeometry(4.4, 5, 14, 14); const sm = new Build().add(sail, mat4(4.2, 4.3, 2.6, .1, 1.15, .25), 0xbdb29b, 0, v => { v.x += Math.sin(v.y * 1.4) * .35; v.z += Math.cos(v.y * 1.1 + v.x) * .3; });
    const smat = propMat({ side: THREE.DoubleSide }); g.add(mesh(b, wood), mesh(sm, smat)); g.rotation.z = -.2; const y = heightAt(p.x + 11, p.z + 6); put(g, { x: p.x + 11, z: p.z + 6 }, y - .7, .65); for (let i = -3; i <= 3; i++) { const s = solids.add(p.x + 11 + Math.sin(.65) * i * 2.4, p.z + 6 + Math.cos(.65) * i * 2.4, 1.9); s.top = 90; }
    const cr = new Build(), r = rng(6); for (let i = 0; i < 9; i++) { const a = r() * 6.28, q = 5 + r() * 6, s = .5 + r() * .4, x = Math.cos(a) * q, z = Math.sin(a) * q; const X = p.x + x - 6, Z = p.z + z - 4; if (Math.hypot(X - p.x, Z - p.z) < 3) continue; cr.add(Bx(s, s, s), mat4(X, heightAt(X, Z) + s * .3, Z, r() * .4, r() * 3, r() * .3), 0x6a4c31); cr.add(Bx(s * 1.04, s * .12, s * 1.04), mat4(X, heightAt(X, Z) + s * .55, Z, r() * .3, r() * 3, 0), 0x3f2d1f); } scene.add(mesh(cr, wood)); }

  // ----- Hütte -----
  { const p = POI.hut, g = new THREE.Group(), b = new Build(), t = new Build(), r = rng(12); for (const [w, x, z, ry, door] of [[6.4, 0, -2.6, 0], [2.2, -2.1, 2.6, 0], [2.2, 2.1, 2.6, 0], [5.2, -3.2, 0, 1.5708], [5.2, 3.2, 0, 1.5708]]) for (let k = 0; k < 7; k++) { let q = -w / 2; while (q < w / 2) { const l = Math.min(.5 + r() * .5, w / 2 - q); const c = Math.cos(ry), s = Math.sin(ry), m = q + l / 2; if (!(ry && k > 2 && k < 5 && Math.abs(m) < .6)) b.add(Bx(l - .03, .37, .55 + r() * .08), mat4(x + m * c, .1 + k * .38, z - m * s, 0, ry), [0x8d8375, 0x7b7266, 0x9b9182][r() * 3 | 0]); q += l; } }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) t.add(Bx(.76, .09, .95), mat4(-3.05 + i * .76, 4.35 - k * .55, s * (.35 + k * .82), s * .6, (r() - .5) * .1, 0), [0x4b3a2a, 0x57442f, 0x3f3022][r() * 3 | 0]); for (const x of [-3.2, 3.2]) for (let k = 0; k < 4; k++) t.add(Bx(.2, .5, 5 - k * 1.25), mat4(x, 2.75 + k * .46, 0), 0x54402c);
    b.add(Bx(1, 4.6, .9), mat4(2.4, 2.6, -2.8), 0x81776a); t.add(Bx(1.6, .1, .8), mat4(-1.7, .9, -1.6), 0x6b4e33); for (const [x, z] of [[-2.4, -1.9], [-1, -1.9], [-2.4, -1.3], [-1, -1.3]]) t.add(Bx(.08, .9, .08), mat4(x, .45, z), 0x5a412b); t.add(Bx(.9, .4, 2), mat4(2.2, .3, -1), 0x6b4e33); t.add(Bx(.85, .18, 1.9), mat4(2.2, .55, -1), 0xa89a82);
    g.add(mesh(b, stone), mesh(t, wood)); put(g, p, heightAt(p.x, p.z), .5); const rot = (x, z) => [p.x + x * Math.cos(.5) + z * Math.sin(.5), p.z - x * Math.sin(.5) + z * Math.cos(.5)]; for (const [x, z] of [[-3, -2.6], [-1.5, -2.6], [0, -2.6], [1.5, -2.6], [3, -2.6], [-3.2, -1.2], [-3.2, 0], [-3.2, 1.3], [3.2, -1.2], [3.2, 0], [3.2, 1.3], [-3, 2.6], [-1.9, 2.6], [3, 2.6], [1.9, 2.6]]) { const [a, c] = rot(x, z); solids.add(a, c, .7).top = 99; } }

  // ----- Der Zeiger (Sonnenuhr-Monolith) -----
  { const p = POI.mono, b = new Build(), g0 = new Build(), h = MONO_H; b.add(new THREE.CylinderGeometry(1.7, 2.9, h, 4, 24), mat4(0, h / 2 - 1, 0, 0, .785), 0x57535c, 0, wobble(.35, .5)); b.add(Cn(1.75, 3.4, 4), mat4(0, h + .5, 0, 0, .785), 0x6d6873, 0, wobble(.12)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.add(Bx(1.1, 2.2 + (i % 3) * .5, .7), mat4(Math.cos(a) * 9, .7, Math.sin(a) * 9, .05, -a, .06), 0x68646c, 0, wobble(.15)); } for (let i = 0; i < 9; i++) g0.add(To(.4 + (i % 3) * .18, .035, 4, 18), mat4(0, 3 + i * 2.6, 2.33 - i * .085, -.04), 0x8f7bff, 1.6);
    const g = new THREE.Group(); g.add(mesh(b, stone), mesh(g0, glow, false)); put(g, p); solids.add(p.x, p.z, 3).top = 99; }

  // ----- Farbquellen -----
  S.shrines = ['crater', 'grove', 'islet'].map((k, i) => {
    const p = POI[k], g = new THREE.Group(), b = new Build(), c = new Build(), r = rng(i + 40), col = COLS[i]; b.add(Cy(3.4, 3.8, .5, 28), mat4(0, .1, 0), 0x726c66); b.add(Cy(2.4, 2.7, .5, 28), mat4(0, .5, 0), 0x847d75);
    for (let j = 0; j < 5; j++) { const a = j / 5 * 6.283 + .3; b.tube([[Math.cos(a) * 3, 0, Math.sin(a) * 3], [Math.cos(a) * 3.5, 2.6, Math.sin(a) * 3.5], [Math.cos(a) * 2.3, 5, Math.sin(a) * 2.3], [Math.cos(a) * .9, 5.9, Math.sin(a) * .9]], .34, .1, 0x6a645e, 7); }
    c.add(Oc(.95), mat4(0, 0, 0, 0, 0, 0, [.75, 1.7, .75]), col, .5); for (let j = 0; j < 7; j++) { const a = j / 7 * 6.283; c.add(Oc(.2 + r() * .15), mat4(Math.cos(a) * 1.35, (r() - .5) * 1.2, Math.sin(a) * 1.35, r(), r(), r(), [.6, 1.5, .6]), col, .6); }
    const m = propMat({ keep: true, rough: .12 }), cm = mesh(c, m); cm.position.y = 2.9; g.add(mesh(b, stone), cm); m.userData.u.uPulse.value = .15; put(g, p); solids.add(p.x, p.z, 2.6).top = 99; return { i, key: k, p, g, crystal: cm, mat: m, y: heightAt(p.x, p.z) };
  });

  // ----- Kratertor mit zwei Trittplatten -----
  { const p = POI.crater, a = p.gap, gx = p.x + Math.cos(a) * 33, gz = p.z + Math.sin(a) * 33, y = heightAt(gx, gz), g = new THREE.Group(), b = new Build(), d = new Build(); for (const s of [-1, 1]) { b.add(Bx(2.4, 10, 2.6), mat4(s * 5.2, 3, 0), 0x5b4b48, 0, wobble(.2, .4)); b.add(Bx(1.7, 9, 2.2), mat4(s * 7.3, 2, .2, 0, .2 * s, .06 * s), 0x4d403d, 0, wobble(.3, .4)); } b.add(Bx(14, 1.7, 2.9), mat4(0, 8.3, 0, 0, 0, .02), 0x665450, 0, wobble(.18, .5)); for (let i = 0; i < 7; i++) d.add(Bx(1.24, 8.4, .8), mat4(-3.72 + i * 1.24, 3.7, 0), i % 2 ? 0x3f3130 : 0x4a3a38); for (let i = 0; i < 4; i++) d.add(To(.75 + i * .55, .05, 5, 40), mat4(0, 4, .44), 0xff5a2c, 1.1);
    const door = mesh(d, glow); g.add(mesh(b, stone), door); put(g, { x: gx, z: gz }, y, -a + 1.5708); S.door = { mesh: door, x: gx, z: gz, solids: [] }; for (let i = -4; i <= 4; i++) { const s = solids.add(gx - Math.sin(a) * i * 1.3, gz + Math.cos(a) * i * 1.3, .9); s.top = 99; if (Math.abs(i) < 4) S.door.solids.push(s); }
    S.plates = [-1, 1].map(s => { const q = { x: gx + Math.cos(a) * 9 - Math.sin(a) * s * 7, z: gz + Math.sin(a) * 9 + Math.cos(a) * s * 7 }; const c = new Build().add(Cy(1.7, 1.9, .3, 24), mat4(0, .08, 0), 0x6b5a55).add(To(1.25, .06, 5, 32), mat4(0, .25, 0, 1.5708), 0xffb45e, 1).add(To(.55, .05, 5, 24), mat4(0, .25, 0, 1.5708), 0xffb45e, 1); const m = propMat({ keep: true }); m.userData.u.uPulse.value = .3; const o = mesh(c, m); put(o, q); return { ...q, mat: m }; }); }
  { const p = POI.grove; S.bx = p.x + Math.cos(p.gap) * 30; S.bz = p.z + Math.sin(p.gap) * 30; }

  // ----- Boot (erscheint nach dem Bau) -----
  { const b = new Build(), h = new THREE.SphereGeometry(1, 26, 10, 0, 6.2832, 1.5708, 1.5708); b.add(h, mat4(0, .75, 0, 0, 0, 0, [1.15, .85, 2.9]), 0x6d4d31); b.add(new THREE.SphereGeometry(.94, 26, 10, 0, 6.2832, 1.5708, 1.5708).scale(-1, 1, 1), mat4(0, .78, 0, 0, 0, 0, [1.12, .8, 2.85]), 0x4d3624); b.add(To(1, .05, 6, 40), mat4(0, .76, 0, 1.5708, 0, 0, [1.15, 2.9, 1]), 0x84603d); b.add(Bx(2, .07, .4), mat4(0, .55, .7), 0x84603d); b.add(Bx(2, .07, .4), mat4(0, .55, -1), 0x84603d); b.add(Cy(.05, .08, 4.4, 8), mat4(0, 2.6, -.4), 0x5a412b); b.add(Bx(.06, .06, 2.4), mat4(0, 1.3, .8), 0x5a412b);
    const s = new Build(), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 2.3, 0, 3.2, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); tri.computeVertexNormals(); s.add(tri, mat4(.02, 1.45, -.35), 0x171226, .0); const g = new THREE.Group(); g.add(mesh(b, wood), mesh(s, propMat({ side: THREE.DoubleSide, keep: true }))); const q = { x: POI.start.x - 17, z: POI.start.z + 4 }; put(g, q, .25 + Math.max(0, heightAt(q.x, q.z)), 2.6); g.rotation.z = .07; g.visible = false; S.boat = g; S.boatPos = q; }

  S.update = (t, dt) => { for (const s of S.shrines) { s.crystal.rotation.y = t * .35; s.crystal.position.y = 2.9 + Math.sin(t * 1.1 + s.i) * .15; } if (S.door.opening && S.door.mesh.position.y > -9) S.door.mesh.position.y -= dt * 1.4; if (S.beam.visible) { S.beam.rotation.y = t * .22; S.lens.rotation.y = t * .22; } };
  S.openDoor = now => { S.door.opening = true; S.door.solids.forEach(s => s.on = false); if (now) S.door.mesh.position.y = -9; };
  return S;
}

// ---------- Figur im Mantel ----------
const cloak = (() => { let g; return () => g || (g = (() => { const b = new Build(), P = (...a) => a.map(([x, y]) => new THREE.Vector2(x, y));
  b.add(new THREE.LatheGeometry(P([.44, .02], [.42, .25], [.35, .6], [.29, .95], [.27, 1.2], [.25, 1.36], [.13, 1.46]), 26), null, 0xffffff, 0, v => { const a = Math.atan2(v.z, v.x), k = Math.max(0, 1 - v.y / 1.2); const f = 1 + Math.sin(a * 7) * .09 * k; v.x *= f; v.z *= f * .82; });
  b.add(Sp(.155, 18, 14), mat4(0, 1.58, .02, 0, 0, 0, [.92, 1.12, 1]), 0xffffff); b.add(new THREE.SphereGeometry(.205, 20, 14, 0, 6.2832, 0, 2.2), mat4(0, 1.58, -.035, -.42, 0, 0, [.95, 1.1, 1.12]), 0xffffff);
  b.tube([[-.24, 1.32, 0], [-.33, 1.08, .05], [-.27, .86, .2]], .085, .055, 0xffffff, 8); b.tube([[.24, 1.32, 0], [.36, 1.1, .1], [.34, 1.02, .34]], .085, .05, 0xffffff, 8); b.add(Cy(.07, .09, .17, 8), mat4(.34, .84, .4), 0xffffff); b.add(To(.06, .012, 4, 12), mat4(.34, .96, .4), 0xffffff); return b.geo(); })()); })();
export function makeGhost(col, s = 1) { const m = ghostMat(col), o = new THREE.Mesh(cloak(), m); o.scale.setScalar(s); o.frustumCulled = false; o.renderOrder = 4; return o; }

// ---------- Bleichlinge ----------
export function makeCreature(kind) {
  const mat = creatureMat(), g = new THREE.Group(), body = new THREE.Group(); g.add(body); mat.userData.u.uTint.value.set(...[[1, .13, .05], [.16, .85, .2], [.08, .36, 1]][kind]); const W = 0xe9e6e0, b = new Build();
  b.add(Sp(1, 28, 18), mat4(0, 1.72, -.05, 0, 0, 0, [.36, .42, .82]), W, 0, v => { const z = v.z + .05; v.y += z > 0 ? z * z * .18 : -.05 * z * z; v.x *= 1 - .25 * Math.max(0, -z); }); b.tube([[0, 1.85, .55], [0, 2.2, .85], [0, 2.75, 1.02]], .3, .14, W, 14); b.tube([[0, 1.9, -.75], [0, 1.95, -1.05], [0, 1.6, -1.25]], .1, .02, W, 7);
  const h = new THREE.Group(), hb = new Build(); hb.add(Sp(1, 20, 14), mat4(0, .06, .16, .45, 0, 0, [.145, .17, .33]), W); hb.add(Cn(.1, .34, 8), mat4(-.15, .22, -.06, -.3, 0, .7), W); hb.add(Cn(.1, .34, 8), mat4(.15, .22, -.06, -.3, 0, -.7), W); hb.add(Sp(.06, 10, 8), mat4(0, .13, .38, 0, 0, 0, [1.5, .55, .6]), COLS[kind], 1.6);
  const T = (...a) => hb.tube(a, .045, .014, COLS[kind], 6, .5);
  for (const s of [-1, 1]) if (kind === 0) { T([s * .07, .2, 0], [s * .35, .55, -.1], [s * .3, 1.05, .05], [s * .12, 1.3, .2]); } else if (kind === 1) { T([s * .07, .2, 0], [s * .28, .6, -.12], [s * .55, 1.05, -.2]); T([s * .2, .45, -.08], [s * .5, .62, .12]); T([s * .33, .68, -.13], [s * .28, 1.05, .05]); T([s * .43, .86, -.17], [s * .78, .95, -.05]); } else { for (let i = 0; i < 4; i++) T([s * .05, .2, -.02 - i * .03], [s * (.12 + i * .12), .75 - i * .07, -.2 - i * .1], [s * (.18 + i * .2), 1.15 - i * .16, -.12 - i * .2]); }
  h.add(mesh(hb, mat)); h.position.set(0, 2.72, 1.02); body.add(mesh(b, mat), h);
  const legs = [[-.2, .5], [.2, .5], [-.2, -.55], [.2, -.55]].map(([x, z], i) => { const up = new THREE.Group(), lo = new THREE.Group(); up.position.set(x, 1.62, z); const u = new Build().tube([[0, .1, 0], [0, -.35, i > 1 ? -.06 : .04], [0, -.8, 0]], .15, .06, W, 9), l = new Build().tube([[0, 0, 0], [0, -.42, 0], [0, -.8, .02]], .055, .035, W, 8).add(Cy(.045, .065, .09, 8), mat4(0, -.8, .03), 0x8f8a84); lo.position.y = -.8; lo.add(mesh(l, mat)); up.add(mesh(u, mat), lo); body.add(up); return { up, lo, ph: [0, .5, .5, 0][i] }; });
  let ph = 0; g.userData = { mat, head: h, anim(dt, sp, t, asleep) { ph += dt * sp * .62; const k = Math.min(1, sp / 1.2); for (const l of legs) { const a = (ph + l.ph) * 6.283; l.up.rotation.x = Math.sin(a) * .52 * k; l.lo.rotation.x = Math.max(0, Math.cos(a)) * .85 * k; } body.position.y = Math.abs(Math.sin(ph * 6.283)) * .07 * k + (asleep ? -.02 : Math.sin(t * 1.3) * .015); const gz = asleep ? .95 : 0; h.rotation.x += ((sp > 3 ? -.15 : gz + Math.sin(t * .7) * .12) - h.rotation.x) * Math.min(1, dt * 3); h.rotation.y = asleep ? 0 : Math.sin(t * .5) * .3 * (1 - k); } };
  return g;
}

// ---------- Sammelbares ----------
export function pickupGeos() {
  const G = {}, r = rng(77), leaf = (b, a, l, w, y, c, tilt = .9) => b.add(new THREE.SphereGeometry(1, 8, 5), mat4(Math.cos(a) * l * .45, y, Math.sin(a) * l * .45, 0, -a, tilt - 1, [l * .55, .015, w]), c);
  let b = new Build(); for (let i = 0; i < 3; i++) { const a = r() * 3, x = (r() - .5) * .3; b.tube([[x - Math.cos(a) * .55, .05 + i * .03, -Math.sin(a) * .55], [x, .1 + i * .04, 0], [x + Math.cos(a) * .55, .06 + i * .03, Math.sin(a) * .55]], .05, .035, 0x6b4d33, 6); } G.holz = b;
  b = new Build(); for (let i = 0; i < 3; i++) b.add(new THREE.IcosahedronGeometry(.17 + r() * .09, 1), mat4((i - 1) * .27, .09, (r() - .5) * .3, r(), r(), r(), [1.2, .75, 1]), 0x99938a, 0, wobble(.05, 5)); G.stein = b;
  b = new Build(); for (let i = 0; i < 26; i++) { const a = r() * 6.283, l = .7 + r() * .55, q = r() * .13; b.tube([[Math.cos(a) * q, 0, Math.sin(a) * q], [Math.cos(a) * (q + .1), l * .6, Math.sin(a) * (q + .1)], [Math.cos(a) * (q + .38), l * .9, Math.sin(a) * (q + .38)]], .02, .005, i % 3 ? 0x9aa84a : 0xc4b46a, 4); } G.faser = b;
  const bush = b2 => { for (let i = 0; i < 190; i++) { const d = new THREE.Vector3(r() - .5, r() - .25, r() - .5).normalize(), q = .55 + r() * .16; b2.add(new THREE.PlaneGeometry(.2, .13), mat4(d.x * q, .5 + d.y * q * .8, d.z * q, r() * 3, r() * 6, r() * 3), [0x3c5a20, 0x4c6d27, 0x2f4a1c][i % 3]); } for (let i = 0; i < 6; i++) { const a = i * 1.05; b2.tube([[0, 0, 0], [Math.cos(a) * .2, .35, Math.sin(a) * .2], [Math.cos(a) * .4, .75, Math.sin(a) * .4]], .03, .01, 0x4a3827, 4); } return b2; };
  G.busch = bush(new Build()); b = new Build(); for (let i = 0; i < 26; i++) { const d = new THREE.Vector3(r() - .5, r() - .2, r() - .5).normalize(); b.add(Sp(.062, 9, 7), mat4(d.x * .7, .5 + d.y * .57, d.z * .7), 0x8fe04a, .28); } G.beeren = b;
  b = new Build(); for (let i = 0; i < 5; i++) { const x = (r() - .5) * .4, z = (r() - .5) * .4, h = .14 + r() * .16; b.tube([[x, 0, z], [x + .02, h, z]], .035, .028, 0xe6dcc6, 7); b.add(new THREE.SphereGeometry(.09 + r() * .05, 14, 7, 0, 6.2832, 0, 1.7), mat4(x + .02, h - .02, z, 0, 0, 0, [1, .75, 1]), 0xd08a4e, .12); } G.pilz = b;
  b = new Build(); for (let i = 0; i < 4; i++) { const x = (r() - .5) * .45, z = (r() - .5) * .45, h = .45 + r() * .3; b.tube([[x, 0, z], [x + .05, h * .6, z], [x + .02, h, z + .03]], .014, .01, 0x4d6b2c, 5); for (let j = 0; j < 5; j++) { const a = j * 1.257; b.add(new THREE.SphereGeometry(1, 8, 6), mat4(x + .02 + Math.cos(a) * .07, h + .03, z + .03 + Math.sin(a) * .07, 0, -a, .5, [.09, .018, .06]), 0xff4a1e, .75); } b.add(Sp(.03, 7, 5), mat4(x + .02, h + .04, z + .03), 0x2a0d08); } G.mohn = b;
  b = new Build(); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.add(new THREE.CylinderGeometry(.0, .07, .5 + r() * .5, 6), mat4(Math.cos(a) * .13, .22, Math.sin(a) * .13, Math.sin(a) * .45, 0, -Math.cos(a) * .45), 0xbfe9ff, .35); } b.add(new THREE.CylinderGeometry(0, .1, 1, 6), mat4(0, .4, 0), 0xd8f3ff, .4); G.glas = b;
  b = new Build(); for (const s of [0, 1, 2]) b.add(new THREE.SphereGeometry(.13, 12, 8, 0, 6.2832, 0, 1.57), mat4((s - 1) * .25, .02, (r() - .5) * .3, r() * .6, r() * 3, r() * .5, [1, .5, 1.2]), [0xe8d2c0, 0xc9a392, 0xf3e8dc][s]); G.muschel = b;
  // Lichtplatte auf Stativ
  b = new Build(); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; b.tube([[Math.cos(a) * .45, 0, Math.sin(a) * .45], [0, 1.15, 0]], .03, .025, 0x4d3a28, 6); } b.add(Bx(.66, .86, .05), mat4(0, 1.6, 0, -.12), 0x7a5a34); b.add(Bx(.54, .74, .07), mat4(0, 1.6, 0, -.12), 0xffd89a, .85); G.platte = b;
  for (const k in G) G[k] = G[k].geo(); return G;
}

// ---------- Baubares ----------
export function makeBuild(kind) {
  const wood = propMat({}), g = new THREE.Group(), b = new Build(), r = rng(5);
  if (kind === 'feuer') { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; b.add(new THREE.IcosahedronGeometry(.2, 1), mat4(Math.cos(a) * .68, .08, Math.sin(a) * .68, r(), r(), r()), 0x7f7870, 0, wobble(.06, 4)); } for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.tube([[Math.cos(a) * .5, .06, Math.sin(a) * .5], [0, .55, 0]], .075, .05, i % 2 ? 0x2a1c13 : 0x5a3f29, 7); } b.add(Cy(.48, .5, .06, 14), mat4(0, .05, 0), 0xff5a1e, .8); g.add(mesh(b, wood)); const f = flame(); f.position.y = .12; g.add(f); }
  if (kind === 'dach') { for (const x of [-1.3, 1.3]) for (const s of [-1, 1]) b.tube([[x, 0, s * 1.35], [x, 1.9, 0]], .07, .06, 0x5e4630, 6); b.tube([[-1.7, 1.88, 0], [1.7, 1.88, 0]], .075, .07, 0x5e4630, 6); for (const s of [-1, 1]) for (let i = 0; i < 90; i++) { const t = r(); b.add(new THREE.PlaneGeometry(.75, .3), mat4((r() - .5) * 3.2, 1.9 - t * 1.75, s * t * 1.32, s * .95 + (r() - .5) * .2, (r() - .5) * .3, 1.4 + r() * .3), [0x7c7a35, 0x94863f, 0x5f6a2c][i % 3]); } b.add(Bx(1.9, .12, .95), mat4(0, .1, 0), 0xa5925a); const m = propMat({ side: THREE.DoubleSide }); g.add(mesh(b, m)); }
  if (kind === 'stele') { b.add(Bx(.7, 1.3, .5), mat4(0, .5, 0), 0x7d776e, 0, wobble(.1, 2)); b.add(To(.48, .06, 8, 30), mat4(0, 1.75, 0), 0x9c7a3a); const l = new Build().add(new THREE.SphereGeometry(.42, 20, 12), mat4(0, 1.75, 0, 0, 0, 0, [1, 1, .22]), 0xffe2a8, 1); const m = propMat({ keep: true, rough: .1 }); g.userData.mat = m; g.add(mesh(b, wood), mesh(l, m)); }
  if (kind === 'beet') { b.add(Bx(2.2, .3, 1.3), mat4(0, .06, 0), 0x3a281b, 0, wobble(.08, 2)); for (const z of [-.7, .7]) b.tube([[-1.2, .15, z], [1.2, .17, z]], .09, .09, 0x5e4630, 6); for (const x of [-1.15, 1.15]) b.tube([[x, .15, -.75], [x, .17, .75]], .09, .09, 0x5e4630, 6); g.add(mesh(b, wood)); const G = pickupGeos(), bm = propMat({ side: THREE.DoubleSide }); const s = new THREE.Group(); for (const x of [-.6, .6]) { const a = new THREE.Mesh(G.busch, bm), c = new THREE.Mesh(G.beeren, bm); a.position.set(x, .15, 0); a.scale.setScalar(.75); c.position.copy(a.position); c.scale.copy(a.scale); a.castShadow = true; s.add(a, c); g.userData.fruit = g.userData.fruit || []; g.userData.fruit.push(c); } g.add(s); }
  return g;
}
export function flame() {
  const g = new THREE.PlaneGeometry(1.5, 2.1); g.translate(0, .95, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 u;void main(){u=uv;vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-c));vec3 p=c+r*position.x+vec3(0.,position.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: 'uniform sampler2D uNoise;uniform float uTime;varying vec2 u;void main(){vec2 p=vec2((u.x-.5)*2.,u.y);float n=texture2D(uNoise,vec2(p.x*.22,p.y*.28-uTime*.42)).r,n2=texture2D(uNoise,vec2(p.x*.5+.3,p.y*.5-uTime*.8)).r;p.x+=(n-.5)*p.y*1.4;float w=.62*(1.-pow(p.y,.9))*smoothstep(-.02,.12,p.y)+.02;float f=smoothstep(w,w*.15,abs(p.x))*smoothstep(p.y*.62,p.y*.62+.25,n*.55+n2*.55);vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.72,.25),smoothstep(.2,.95,f*(1.2-p.y)));gl_FragColor=vec4(c*f*3.6*(1.-p.y*.6),1.);}' });
  const o = new THREE.Mesh(g, m); o.renderOrder = 5; o.frustumCulled = false; return o;
}

// ---------- Partikel ----------
export class Sparks {
  constructor(scene, n = 700) {
    this.n = n; this.i = 0; this.v = new Float32Array(n * 3); this.l = new Float32Array(n); this.L = new Float32Array(n); this.gr = new Float32Array(n); this.s0 = new Float32Array(n);
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: this.px = { value: 800 } }, vertexShader: 'attribute vec3 color;attribute float size;uniform float uPx;varying vec3 c;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(90.,size*uPx/max(.3,-p.z));gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(c*a*2.2,1.);}' });
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; scene.add(p);
  }
  add(x, y, z, vx, vy, vz, life, size, col, grav = 0) { const i = this.i = (this.i + 1) % this.n, a = this.g.attributes; a.position.setXYZ(i, x, y, z); this.v.set([vx, vy, vz], i * 3); this.l[i] = this.L[i] = life; this.gr[i] = grav; this.s0[i] = size; const c = _c.set(col); a.color.setXYZ(i, c.r, c.g, c.b); }
  burst(p, n, col, sp = 3, size = .12, life = 1.2, grav = -5) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - .4, s = sp * (.4 + Math.random() * .8); this.add(p.x, p.y, p.z, Math.cos(a) * s, u * s, Math.sin(a) * s, life * (.5 + Math.random()), size * (.6 + Math.random()), col, grav); } }
  update(dt) { const a = this.g.attributes; for (let i = 0; i < this.n; i++) { if (this.l[i] <= 0) { a.size.array[i] = 0; continue; } this.l[i] -= dt; const j = i * 3; this.v[j + 1] += this.gr[i] * dt; for (let k = 0; k < 3; k++) a.position.array[j + k] += this.v[j + k] * dt; a.size.array[i] = this.s0[i] * Math.min(1, this.l[i] / this.L[i] * 2); } a.position.needsUpdate = a.size.needsUpdate = a.color.needsUpdate = true; }
}
const _c = new THREE.Color();
export function makeRain(n = 1500) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0], 3)); const o = new Float32Array(n * 3), r = rng(1); for (let i = 0; i < n * 3; i++) o[i] = r(); g.setAttribute('off', new THREE.InstancedBufferAttribute(o, 3)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uA: { value: 0 } }, vertexShader: 'attribute vec3 off;uniform vec3 uCam;uniform float uTime;varying float a;void main(){vec3 s=vec3(34.,22.,34.);vec3 q=off*s;q.y-=uTime*(19.+off.x*6.);q.xz+=uTime*vec2(2.,1.);vec3 p=mod(q-uCam,s)-s*.5+uCam;vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-p));a=1.-position.y;p+=r*position.x*.009+vec3(-.06,.75,-.03)*position.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float uA;uniform vec3 uHor;varying float a;void main(){gl_FragColor=vec4(uHor*.8+.12,a*.42*uA);}' });
  const o2 = new THREE.Mesh(g, m); o2.frustumCulled = false; o2.renderOrder = 7; o2.visible = false; return o2;
}
