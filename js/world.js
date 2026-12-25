// Inselform, Orte, Lebenskarte (wo ist die Welt noch farbig?) und Kollisionen
import * as THREE from 'three';

export const SIZE = 560, HALF = SIZE / 2, N = 336, CELL = SIZE / N, M = N + 1;

// ---------- Zufall und Rauschen ----------
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const P = new Uint8Array(512);
{ const r = rng(4711), p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const GX = [], GY = []; for (let i = 0; i < 16; i++) { GX.push(Math.cos(i / 16 * 6.283)); GY.push(Math.sin(i / 16 * 6.283)); }
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
export function noise(x, y, per = 256) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, w = v => ((v % per) + per) % per & 255;
  const g = (ix, iy, dx, dy) => { const h = P[P[w(ix)] + w(iy)] & 15; return GX[h] * dx + GY[h] * dy; };
  const u = fade(xf), v = fade(yf);
  const a = g(xi, yi, xf, yf), b = g(xi + 1, yi, xf - 1, yf), c = g(xi, yi + 1, xf, yf - 1), d = g(xi + 1, yi + 1, xf - 1, yf - 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 1.5;
}
export function fbm(x, y, o = 4, per = 0) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < o; i++) { s += a * noise(x * f, y * f, per ? per * f : 256); a *= 0.5; f *= 2; }
  return s;
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- Orte ----------
export const POI = {
  start: { x: 6, z: 171, name: 'Wrack der Halkyon' },
  lake: { x: 30, z: 66, r: 25, name: 'Süßwassersee' },
  tower: { x: 8, z: -142, name: 'Leuchtturm' },
  crater: { x: -120, z: -12, r: 33, gap: 0.55, name: 'Aschekrater' },
  grove: { x: 94, z: -74, r: 30, gap: 2.45, name: 'Stiller Hain' },
  mono: { x: 158, z: 50, name: 'Der Zeiger' },
  islet: { x: 227, z: 42, name: 'Salzinsel' },
  hut: { x: -48, z: 96, name: 'Hütte der Wärterin' },
};
export const TOWER_H = 27, MONO_H = 34;
const PATHS = [[[6, 165], [2, 135], [-6, 105], [2, 72], [0, 30], [-8, -20], [-4, -70], [2, -112], [8, -134]],
  [[-6, 105], [-46, 98]], [[0, 30], [-40, 18], [-78, 12], [-90, 8]], [[-8, -20], [35, -32], [60, -46], [70, -54]], [[2, 72], [58, 34], [100, 40], [150, 48]]];
function pathDist(x, z) {
  let best = 1e9;
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function rawHeight(x, z) {
  const wx = x + fbm(x * 0.012 + 9, z * 0.012, 3) * 34, wz = z + fbm(x * 0.012, z * 0.012 + 31, 3) * 34;
  const d = Math.hypot(wx, wz * 1.02);
  const m = 1 - smooth(142, 224, d);
  let h = lerp(-11, 5.4, m);
  const inl = smooth(0.62, 1, m);
  h += inl * (fbm(x * 0.013 + 3, z * 0.013 + 8, 4) * 13 + 2.5) + m * fbm(x * 0.05, z * 0.05, 3) * 1.6;
  const ridge = 1 - Math.abs(fbm(x * 0.009 + 50, z * 0.009, 3)) * 3;
  h += inl * Math.max(0, ridge) ** 3 * 9 * smooth(-10, -90, z);
  // Startstrand
  let q = Math.hypot(x - 6, (z - 168) * 1.1); h = lerp(h, 1.7 - (z - 168) * 0.075, 1 - smooth(16, 46, q));
  // See
  q = Math.hypot(x - POI.lake.x, z - POI.lake.z) + fbm(x * 0.06, z * 0.06, 2) * 9;
  h = lerp(h, 2.6, 1 - smooth(34, 56, q)); h = lerp(h, -4.2, 1 - smooth(8, 33, q));
  // Turmhügel mit Klippe im Norden
  q = Math.hypot(x - POI.tower.x, z - POI.tower.z);
  h = lerp(h, 32 - 25 * smooth(8, 66, q) + fbm(x * .05, z * .05, 3) * 2.5 * smooth(12, 30, q), 1 - smooth(46, 78, q));
  h = lerp(h, -12, smooth(-164, -174, z) * (1 - smooth(60, 100, Math.abs(x - 8))));
  // Ringwälle um Krater und Hain
  for (const [k, H, floor] of [['crater', 21, 7.5], ['grove', 17, 6]]) {
    const o = POI[k]; q = Math.hypot(x - o.x, z - o.z);
    if (q > 90) continue;
    const a = Math.atan2(z - o.z, x - o.x), wob = fbm(a * 2 + 5, o.x, 2) * 5 * smooth(0.25, .5, angDiff(a, o.gap));
    h = lerp(h, floor + (q > o.r ? fbm(x * .04, z * .04, 2) * 2 : 0), 1 - smooth(o.r + 6, o.r + 30, q));
    const g = smooth(0.12, 0.27, angDiff(a, o.gap));
    h += H * (0.75 + 0.5 * noise(a * 3, o.x)) * Math.exp(-(((q - o.r - wob) / 4.6) ** 2)) * g;
    h += g * Math.exp(-(((q - o.r - 1) / 7) ** 2)) * fbm(x * .11 + 4, z * .11, 4) * 11;
    if (k === 'crater') h -= 3.2 * (1 - smooth(4, 15, q));
  }
  // Zeiger und Salzinsel
  q = Math.hypot(x - POI.mono.x, z - POI.mono.z); h = lerp(h, 3.6, 1 - smooth(10, 24, q));
  if (x > 160) { const c = smooth(168, 180, x) * (1 - smooth(50, 85, Math.abs(z - 44))); h = lerp(h, Math.min(h, -8), c); }
  q = Math.hypot(x - POI.islet.x, z - POI.islet.z) + fbm(x * .1, z * .1, 2) * 5; h = Math.max(h, lerp(-9, 2.8, 1 - smooth(13, 25, q)));
  q = Math.hypot(x - POI.hut.x, z - POI.hut.z); h = lerp(h, 6, 1 - smooth(7, 20, q));
  // Wege etwas glätten
  return h;
}

export const H = new Float32Array(M * M), NX = new Float32Array(M * M), NZ = new Float32Array(M * M);
export const bio = { forest: new Float32Array(M * M), path: new Float32Array(M * M) };
export async function buildWorld(progress) {
  for (let j = 0; j < M; j++) {
    for (let i = 0; i < M; i++) {
      const x = i * CELL - HALF, z = j * CELL - HALF, k = j * M + i;
      H[k] = rawHeight(x, z);
      const p = pathDist(x, z); bio.path[k] = 1 - smooth(1, 3.2, p + noise(x * .3, z * .3) * 1.4);
      bio.forest[k] = smooth(-0.05, 0.22, fbm(x * 0.017 + 70, z * 0.017 + 20, 3)) * smooth(3, 9, p);
    }
    if (j % 56 === 0) await progress(j / M);
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const a = H[j * M + Math.max(0, i - 1)], b = H[j * M + Math.min(N, i + 1)], c = H[Math.max(0, j - 1) * M + i], d = H[Math.min(N, j + 1) * M + i];
    const nx = a - b, nz = c - d, ny = 2 * CELL, l = Math.hypot(nx, ny, nz); NX[j * M + i] = nx / l; NZ[j * M + i] = nz / l;
  }
}
function samp(A, x, z) {
  const fx = clamp((x + HALF) / CELL, 0, N - .001), fz = clamp((z + HALF) / CELL, 0, N - .001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * M + i;
  // gleiche Diagonale wie im Netz
  return u + v < 1 ? A[k] + (A[k + 1] - A[k]) * u + (A[k + M] - A[k]) * v
    : A[k + M + 1] + (A[k + M] - A[k + M + 1]) * (1 - u) + (A[k + 1] - A[k + M + 1]) * (1 - v);
}
export const heightAt = (x, z) => samp(H, x, z);
export const forestAt = (x, z) => samp(bio.forest, x, z);
export const pathAt = (x, z) => samp(bio.path, x, z);
export const slopeAt = (x, z) => 1 - Math.sqrt(Math.max(0, 1 - samp(NX, x, z) ** 2 - samp(NZ, x, z) ** 2));

// ---------- Texturen für die GPU ----------
export function heightTexture() {
  const d = new Uint16Array(M * M * 4), f = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const k = j * M + i, x = i * CELL - HALF, z = j * CELL - HALF, h = H[k], ny = Math.sqrt(1 - NX[k] ** 2 - NZ[k] ** 2);
    const g = smooth(1.5, 2.8, h) * smooth(.8, .9, ny) * (1 - bio.path[k] * .95) * clamp(.75 + fbm(x * .05, z * .05, 2)) * (1 - bio.forest[k] * .45);
    d.set([f(h), f(NX[k]), f(NZ[k]), f(g)], k * 4);
  }
  const t = new THREE.DataTexture(d, M, M, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export const deadZone = (x, z) => {
  const n = fbm(x * .03, z * .03, 3) * 22;
  const c = 1 - smooth(48, 66, Math.hypot(x - POI.crater.x, z - POI.crater.z) + n);
  const g = 1 - smooth(42, 60, Math.hypot(x - POI.grove.x, z - POI.grove.z) + n);
  const s = Math.max(1 - smooth(36, 58, Math.hypot(x - POI.mono.x, z - POI.mono.z) + n), smooth(196, 204, x));
  return [c, g, s];
};
export function biomeTexture() {
  const d = new Uint8Array(M * M * 4);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const k = j * M + i, [c, , s] = deadZone(i * CELL - HALF, j * CELL - HALF);
    d.set([bio.forest[k] * 255, c * 255, s * 255, bio.path[k] * 255], k * 4);
  }
  const t = new THREE.DataTexture(d, M, M); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export function noiseTexture(n = 256) {
  const d = new Uint8Array(n * n * 4), r = rng(99);
  const cells = []; const C = 12; for (let i = 0; i < C * C; i++) cells.push([r(), r()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n; let best = 9, sec = 9; const cx = Math.floor(u * C), cy = Math.floor(v * C);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const c = cells[((cy + b + C) % C) * C + (cx + a + C) % C], q = Math.hypot(cx + a + c[0] - u * C, cy + b + c[1] - v * C);
      if (q < best) { sec = best; best = q; } else if (q < sec) sec = q;
    }
    d.set([clamp(fbm(u * 5, v * 5, 5, 5) * .75 + .5) * 255, clamp(sec - best) * 255, clamp(fbm(u * 24 + 3, v * 24, 3, 24) * .8 + .5) * 255, clamp(1 - Math.abs(fbm(u * 4 + 9, v * 4, 4, 4)) * 2.4) * 255], (y * n + x) * 4);
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---------- Lebenskarte ----------
const LN = 160;
export const life = {
  base: new Float32Array(LN * LN), data: new Uint8Array(LN * LN), tex: null, blooms: [], dirty: true,
  init() {
    for (let j = 0; j < LN; j++) for (let i = 0; i < LN; i++) { const [c, g, s] = deadZone((i + .5) / LN * SIZE - HALF, (j + .5) / LN * SIZE - HALF); this.base[j * LN + i] = 1 - Math.max(c, g, s); }
    this.tex = new THREE.DataTexture(this.data, LN, LN, THREE.RedFormat); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.blooms = []; this.dirty = true; this.update(0);
  },
  // Farbe breitet sich als Kreis aus
  bloom(x, z, R, instant) { this.blooms.push({ x, z, R, r: instant ? R : 0 }); this.dirty = true; },
  update(dt) {
    let ch = this.dirty; for (const b of this.blooms) if (b.r < b.R) { b.r = Math.min(b.R, b.r + dt * (4 + b.R * .22)); ch = true; }
    if (!ch) return false; this.dirty = false;
    for (let j = 0; j < LN; j++) for (let i = 0; i < LN; i++) {
      const x = (i + .5) / LN * SIZE - HALF, z = (j + .5) / LN * SIZE - HALF; let v = this.base[j * LN + i];
      if (v < 1) for (const b of this.blooms) { const q = Math.hypot(x - b.x, z - b.z); if (q < b.r) v = Math.max(v, smooth(b.r, b.r * .75, q)); }
      this.data[j * LN + i] = v * 255;
    }
    this.tex.needsUpdate = true; return true;
  },
  at(x, z) { const i = clamp(Math.floor((x + HALF) / SIZE * LN), 0, LN - 1), j = clamp(Math.floor((z + HALF) / SIZE * LN), 0, LN - 1); return this.data[j * LN + i] / 255; },
};

// ---------- Kreis-Kollision ----------
const grid = new Map(), GS = 8, key = (a, b) => a * 1000 + b;
export const solids = {
  add(x, z, r, h = 99) { const s = { x, z, r, h, on: true }; const k = key(Math.floor(x / GS), Math.floor(z / GS)); (grid.get(k) || grid.set(k, []).get(k)).push(s); return s; },
  push(p, rad) {
    const a = Math.floor(p.x / GS), b = Math.floor(p.z / GS);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of grid.get(key(a + i, b + j)) || []) {
      if (!s.on || p.y > s.top) continue; const dx = p.x - s.x, dz = p.z - s.z, q = Math.hypot(dx, dz), m = s.r + rad;
      if (q < m && q > 1e-4) { p.x = s.x + dx / q * m; p.z = s.z + dz / q * m; }
    }
  },
};
