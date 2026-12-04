/**
 * Live 3D scenes for the services page, one per service that has one.
 *
 * Everything is built from code (terrain from noise, low-poly trees and
 * houses), so a scene costs no downloads beyond three.js itself. Each runs only
 * while on screen; `step` advances a fixed amount, for a still frame when the
 * visitor prefers reduced motion.
 */

import * as THREE from 'three';

export type Scene3D = {
  start: () => void;
  stop: () => void;
  /** Advance by `dt` seconds and draw once. */
  step: (dt: number) => void;
  dispose: () => void;
};

type Stage = Scene3D & {
  scene: THREE.Scene;
  sky: THREE.Color;
  sun: THREE.DirectionalLight;
  time: number;
  update: ((t: number, dt: number) => void) | null;
};

type Water = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial> & { wave: (t: number, amp?: number) => void };
type Rain = THREE.LineSegments & { advance: (dt: number, intensity: number) => void };

/* ---------- shared helpers ---------- */
function hash(x: number, y: number): number { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number): number { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { s += a * noise(x * f, y * f); a *= 0.5; f *= 2; } return s; }

const C = {
  grass: new THREE.Color('#86b35c'), grassDark: new THREE.Color('#5e8f45'), dry: new THREE.Color('#b9a86a'),
  rock: new THREE.Color('#9b917f'), snow: new THREE.Color('#f3f4ef'), soil: new THREE.Color('#8a6e4b'),
};

function terrain(
  size: number,
  seg: number,
  h: (x: number, z: number) => number,
  colorAt: (x: number, y: number, z: number, ny: number) => THREE.Color,
) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col: number[] = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = h(x, z); p.setY(i, y); }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const c = colorAt(p.getX(i), p.getY(i), p.getZ(i), n.getY(i)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; return m;
}
function naturalColor(y: number, ny: number, snowAt = 99, rockSlope = 0.82): THREE.Color {
  if (y > snowAt && ny > 0.7) return C.snow;
  if (ny < rockSlope) return C.rock;
  return C.grass.clone().lerp(C.grassDark, Math.min(1, Math.max(0, (y - 1) / 6)));
}
function tree(s: THREE.Scene, x: number, z: number, y: number, k = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * k, 0.1 * k, 0.5 * k, 5), new THREE.MeshStandardMaterial({ color: '#6b4f33', flatShading: true }));
  trunk.position.y = 0.25 * k;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.45 * k, 1.3 * k, 6), new THREE.MeshStandardMaterial({ color: hash(x, z) > 0.5 ? '#3f7a3a' : '#4f8c3f', flatShading: true }));
  crown.position.y = 1.0 * k; crown.castShadow = true;
  g.add(trunk, crown); g.position.set(x, y, z); s.add(g); return g;
}
function house(s: THREE.Scene, x: number, z: number, y: number, rot = 0, wall = '#efe6d8', roof = '#b5523b') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.9), new THREE.MeshStandardMaterial({ color: wall, flatShading: true }));
  body.position.y = 0.4; body.castShadow = true; body.receiveShadow = true;
  const r = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.6, 4), new THREE.MeshStandardMaterial({ color: roof, flatShading: true }));
  r.rotation.y = Math.PI / 4; r.scale.set(1, 1, 0.75); r.position.y = 1.1; r.castShadow = true;
  g.add(body, r); g.position.set(x, y, z); g.rotation.y = rot; s.add(g); return g;
}
function cloud(s: THREE.Scene, x: number, y: number, z: number, k = 1) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, transparent: true, opacity: 0.92 });
  [[0, 0, 0, 1.2], [1.1, -0.1, 0.2, 0.9], [-1.1, -0.15, -0.1, 0.85], [0.4, 0.5, 0, 0.8]].forEach(([a, b, c, r]) => {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r * k, 0), m); p.position.set(a * k, b * k, c * k); g.add(p);
  });
  g.position.set(x, y, z); s.add(g); return g;
}
function water(size: number, level: number, color = '#2f93a8', seg = 40): Water {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.88 })) as unknown as Water;
  m.position.y = level; m.receiveShadow = true;
  const base = g.attributes.position.array.slice();
  m.wave = (t: number, amp = 0.05) => {
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; a.setY(i, Math.sin(x * 0.9 + t * 1.6) * amp + Math.cos(z * 0.7 + t * 1.2) * amp); }
    a.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}
function rain(s: THREE.Scene, count: number, half: number, top: number): Rain {
  const pos = new Float32Array(count * 6), speed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const x = (Math.random() * 2 - 1) * half, z = (Math.random() * 2 - 1) * half, y = Math.random() * top;
    pos.set([x, y, z, x + 0.03, y - 0.45, z], i * 6); speed[i] = 14 + Math.random() * 8;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: '#cfe3ea', transparent: true, opacity: 0.0 });
  const l = new THREE.LineSegments(g, mat) as unknown as Rain; s.add(l);
  l.advance = (dt: number, intensity: number) => {
    mat.opacity = 0.55 * intensity; l.visible = intensity > 0.02;
    if (!l.visible) return;
    const a = g.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      let y = a[i * 6 + 1] - speed[i] * dt; if (y < 0) y += top;
      a[i * 6 + 1] = y; a[i * 6 + 4] = y - 0.45;
    }
    g.attributes.position.needsUpdate = true;
  };
  return l;
}
type StageOptions = { sky?: string; fog?: [number, number]; target?: [number, number, number]; radius?: number; height?: number; orbit?: number; startAngle?: number };

function stage(canvas: HTMLCanvasElement, { sky = '#dcecef', fog = [40, 110], target = [0, 1, 0], radius = 32, height = 17, orbit = 0.05, startAngle = 0.7 }: StageOptions = {}): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(sky); scene.fog = new THREE.Fog(sky, fog[0], fog[1]);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 400);
  scene.add(new THREE.HemisphereLight('#ffffff', '#6d7a5a', 1.15));
  const sun = new THREE.DirectionalLight('#fff4e0', 2.0); sun.position.set(-25, 35, 18); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35, far: 120 });
  scene.add(sun);
  const t0 = new THREE.Vector3(...target);
  let angle = startAngle;
  let running = false;
  let last = 0;
  let raf = 0;

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas); resize();

  const advance = (dt: number) => {
    state.time += dt; angle += dt * orbit;
    camera.position.set(t0.x + Math.cos(angle) * radius, t0.y + height, t0.z + Math.sin(angle) * radius); camera.lookAt(t0);
    state.update?.(state.time, dt);
    renderer.render(scene, camera);
  };
  const frame = (now: number) => {
    if (!running) return;
    // Capped so a tab coming back from the background does not jump ahead.
    const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    advance(dt);
    raf = requestAnimationFrame(frame);
  };

  const state: Stage = {
    scene, sun, sky: scene.background as THREE.Color, time: 0, update: null,
    step: advance,
    start: () => { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); },
    stop: () => { running = false; cancelAnimationFrame(raf); },
    dispose: () => {
      running = false; cancelAnimationFrame(raf); observer.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
  return state;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- 1.1 reservoir: hydrology for design ---------- */
export function reservoir(canvas: HTMLCanvasElement): Scene3D {
  const st = stage(canvas, { target: [0, 1.5, -1], radius: 27, height: 12, startAngle: 1.15 });
  const s = st.scene;
  const h = (x: number, z: number) => {
    let y = 0.9 + 0.022 * x * x + 2.6 * fbm(x * 0.07 + 3, z * 0.07);
    if (z < -6) y += (-6 - z) * 0.45 * (0.6 + fbm(x * 0.1, z * 0.1));
    if (z > 7) { y -= (z - 7) * 0.12; y -= 1.6 * Math.exp(-(x * x) / 3); }
    // the basin the dam holds back
    const bz = (z + 2) / 9, bx = x / (7 + 0.15 * (z + 12));
    y -= 2.6 * Math.max(0, 1 - bx * bx - bz * bz);
    return y;
  };
  s.add(terrain(70, 110, h, (x, y, z, ny) => naturalColor(y, ny, 9.5)));
  const lake = water(30, 1.9); lake.scale.z = 0.8; lake.position.z = -5; s.add(lake);
  const dam = new THREE.Mesh(new THREE.BoxGeometry(14, 2.4, 1.2), new THREE.MeshStandardMaterial({ color: '#c9c6bd', flatShading: true }));
  dam.position.set(0, 1.85, 7.4); dam.castShadow = true; s.add(dam);
  const river = water(4, 0.15, '#3a9db1', 10); river.scale.set(0.3, 1, 6); river.position.set(0, -0.35, 19); s.add(river);
  // outflow particles below the dam
  const n = 120, pp = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pp.set([(Math.random() - 0.5) * 1.2, 0.3, 8 + Math.random() * 20], i * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  s.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: '#e8f6f8', size: 0.18 })));
  for (let i = 0; i < 70; i++) { const x = (hash(i, 1) - 0.5) * 50, z = (hash(i, 2) - 0.5) * 50; const y = h(x, z); if (y > 2.6 && y < 7 && Math.abs(x) > 3) tree(s, x, z, y, 0.9 + hash(i, 3) * 0.5); }
  const clouds = [cloud(s, -14, 9, -22, 1.4), cloud(s, 12, 10, -20, 1.1), cloud(s, 0, 9.5, -26, 1.2)];
  st.update = (t, dt) => {
    lake.wave(t, 0.04);
    const a = pg.attributes.position.array as Float32Array; for (let i = 0; i < n; i++) { a[i * 3 + 2] += dt * 3.2; if (a[i * 3 + 2] > 30) a[i * 3 + 2] = 8.5; a[i * 3 + 1] = h(a[i * 3], a[i * 3 + 2]) + 0.25 + 0.6 * Math.exp(-(a[i*3+2]-8)*1.5); }
    pg.attributes.position.needsUpdate = true;
    clouds.forEach((c, i) => { c.position.x += dt * (0.6 + i * 0.2); if (c.position.x > 30) c.position.x = -30; });
  };
  return st;
}

/* ---------- 1.2 flood: rain, then the river leaves its banks ---------- */
export function flood(canvas: HTMLCanvasElement): Scene3D {
  const st = stage(canvas, { target: [0, 1, 0], radius: 30, height: 15, startAngle: 0.5 });
  const s = st.scene, skyClear = new THREE.Color('#dcecef'), skyStorm = new THREE.Color('#9aa8ad');
  const bend = (z: number) => Math.sin(z * 0.12) * 3;
  const h = (x: number, z: number) => {
    const d = x - bend(z);
    let y = 0.75 + 0.25 * fbm(x * 0.15, z * 0.15) + 0.004 * d * d - 1.5 * Math.exp(-(d * d) / 4);
    if (Math.abs(d) > 11) y += (Math.abs(d) - 11) * 0.6;
    return y;
  };
  s.add(terrain(64, 110, h, (x, y, z, ny) => (y < 0.2 ? C.soil : naturalColor(y, ny))));
  const w = water(64, 0, '#3b8fa1'); s.add(w);
  const houses = [];
  [[-6, -8], [-7, -2], [-5.5, 4], [6, -6], [7, 1], [5.5, 7], [-8, 10], [8.5, -12], [-9, -13]].forEach(([dx, z], i) => {
    const x = bend(z) + dx; houses.push(house(s, x, z, h(x, z), hash(i, 9) * 3, '#efe6d8', i % 2 ? '#b5523b' : '#6e7f8c'));
  });
  for (let i = 0; i < 60; i++) { const z = (hash(i, 4) - 0.5) * 56, dx = (hash(i, 5) - 0.5) * 26; const x = bend(z) + dx; if (Math.abs(dx) > 3.5) tree(s, x, z, h(x, z), 0.8 + hash(i, 6) * 0.4); }
  const r = rain(s, 1400, 26, 22);
  const clouds = [cloud(s, -6, 14, -6, 1.6), cloud(s, 6, 15, 4, 1.5), cloud(s, 0, 13.5, -14, 1.3)];
  const period = 16, low = -0.1, high = 1.35, clean = new THREE.Color('#3b8fa1'), muddy = new THREE.Color('#8a7350');
  st.update = (t, dt) => {
    const p = t % period;
    const rainK = smooth(0.5, 2.5, p) * (1 - smooth(9, 11, p));
    const level = low + (high - low) * smooth(3, 8.5, p) * (1 - smooth(11.5, 15.5, p));
    w.position.y = level; w.wave(t, 0.03 + 0.03 * rainK);
    w.material.color.copy(clean).lerp(muddy, smooth(0.2, 0.9, (level - low) / (high - low)));
    st.sky.copy(skyClear).lerp(skyStorm, rainK); (s.fog as THREE.Fog).color.copy(st.sky); st.sun.intensity = 2.0 - 1.2 * rainK;
    clouds.forEach((c) => c.children.forEach((m) => ((m as THREE.Mesh).material as THREE.MeshStandardMaterial).color.setRGB(1 - 0.35 * rainK, 1 - 0.33 * rainK, 1 - 0.3 * rainK)));
    r.advance(dt, rainK);
  };
  return st;
}

/* ---------- 1.3 stormwater: a road, a culvert, and the run-off going under it ---------- */
export function culvert(canvas: HTMLCanvasElement): Scene3D {
  const st = stage(canvas, { target: [0, 1.5, 0], radius: 24, height: 12, startAngle: 0.9, orbit: 0.04 });
  const s = st.scene;
  const h = (x: number, z: number) => 0.6 + 0.05 * x * x + 0.5 * fbm(x * 0.2, z * 0.2) - 1.0 * Math.exp(-(x * x) / 2) + z * 0.04;
  s.add(terrain(50, 100, h, (x, y, z, ny) => (Math.abs(x) < 1.2 ? C.soil : naturalColor(y, ny))));
  // embankment and road across the ravine
  const emb = new THREE.Mesh(new THREE.BoxGeometry(40, 3, 5), new THREE.MeshStandardMaterial({ color: '#a39374', flatShading: true }));
  emb.position.set(0, 1.4, 0); emb.receiveShadow = emb.castShadow = true; s.add(emb);
  const road = new THREE.Mesh(new THREE.BoxGeometry(40, 0.12, 3.4), new THREE.MeshStandardMaterial({ color: '#3d4448' }));
  road.position.set(0, 2.96, 0); road.receiveShadow = true; s.add(road);
  for (let x = -19; x < 20; x += 2.2) { const d = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.12), new THREE.MeshBasicMaterial({ color: '#f2f2ee' })); d.position.set(x, 3.03, 0); s.add(d); }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 5.6, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#7d8488', side: THREE.DoubleSide }));
  pipe.rotation.x = Math.PI / 2; pipe.position.set(0, 0.75, 0); s.add(pipe);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16), new THREE.MeshBasicMaterial({ color: '#1d2427' }));
  mouth.position.set(0, 0.75, 2.81); s.add(mouth);
  const car = new THREE.Group();
  const cb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.8), new THREE.MeshStandardMaterial({ color: '#0c8495', flatShading: true }));
  const ct = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.7), new THREE.MeshStandardMaterial({ color: '#d9eef0', flatShading: true }));
  cb.position.y = 0.35; ct.position.set(-0.1, 0.75, 0); cb.castShadow = true; car.add(cb, ct); car.position.set(-18, 3.0, 0.8); s.add(car);
  // run-off: particles along the ravine floor, squeezing through the culvert
  const n = 260, pp = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pp.set([(Math.random() - 0.5) * 1.4, 0, -22 + Math.random() * 44], i * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  s.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: '#8fd0de', size: 0.2 })));
  const r = rain(s, 900, 20, 16);
  for (let i = 0; i < 50; i++) { const x = (hash(i, 7) - 0.5) * 40, z = (hash(i, 8) - 0.5) * 40; if (Math.abs(x) > 3 && Math.abs(z) > 4) tree(s, x, z, h(x, z), 0.8 + hash(i, 9) * 0.4); }
  st.sky.set('#c7d6da'); (s.fog as THREE.Fog).color.copy(st.sky); st.sun.intensity = 1.3;
  st.update = (t, dt) => {
    r.advance(dt, 0.8);
    car.position.x += dt * 4; if (car.position.x > 19) car.position.x = -19;
    const a = pg.attributes.position.array as Float32Array;
    for (let i = 0; i < n; i++) {
      let z = a[i * 3 + 2] - dt * 3.5; if (z < -22) z = 22;
      a[i * 3 + 2] = z;
      const inPipe = Math.abs(z) < 2.8;
      a[i * 3 + 1] = inPipe ? 0.35 : h(a[i * 3], z) + 0.12;
    }
    pg.attributes.position.needsUpdate = true;
  };
  return st;
}

/* ---------- 1.4 survey: a drone over a plot, points and contours appearing ---------- */
export function survey(canvas: HTMLCanvasElement): Scene3D {
  const st = stage(canvas, { target: [0, 1.5, 0], radius: 22, height: 13, startAngle: 0.4, orbit: 0.035 });
  const s = st.scene;
  const h = (x: number, z: number) => 0.5 + 5 * fbm(x * 0.07 + 10, z * 0.07 + 4) + (Math.abs(x) > 14 ? (Math.abs(x) - 14) * 0.4 : 0);
  s.add(terrain(60, 120, h, (x, y, z, ny) => (ny < 0.8 ? C.rock : C.dry.clone().lerp(C.grass, smooth(2, 4, y)))));
  const plot = [[-7, -5], [6, -6], [8, 4], [-1, 7], [-8, 3]];
  const ring: THREE.Vector3[] = []; for (let i = 0; i < plot.length; i++) {
    const [ax, az] = plot[i], [bx, bz] = plot[(i + 1) % plot.length];
    for (let k = 0; k <= 20; k++) { const x = ax + (bx - ax) * k / 20, z = az + (bz - az) * k / 20; ring.push(new THREE.Vector3(x, h(x, z) + 0.08, z)); }
  }
  s.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ring), new THREE.LineBasicMaterial({ color: '#f7db5d' })));
  // contours inside the plot's bounding box, by marching squares
  const contours = new THREE.Group(); s.add(contours);
  const N = 60, x0 = -9, z0 = -8, L = 18, step = L / N, val = (i: number, j: number) => h(x0 + i * step, z0 + j * step);
  for (let lv = 1.0; lv < 5.0; lv += 0.3) {
    const segs: THREE.Vector3[] = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const c = [val(i, j), val(i + 1, j), val(i + 1, j + 1), val(i, j + 1)], P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts: THREE.Vector3[] = [];
      for (let e = 0; e < 4; e++) { const a = c[e], b = c[(e + 1) % 4]; if ((a - lv) * (b - lv) < 0) { const t = (lv - a) / (b - a), p0 = P[e], p1 = P[(e + 1) % 4]; pts.push(new THREE.Vector3(x0 + (p0[0] + (p1[0] - p0[0]) * t) * step, lv + 0.18, z0 + (p0[1] + (p1[1] - p0[1]) * t) * step)); } }
      if (pts.length >= 2) segs.push(pts[0], pts[1]);
    }
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), new THREE.LineBasicMaterial({ color: '#21574f', transparent: true, opacity: 0 }));
    contours.add(l);
  }
  // drone
  const drone = new THREE.Group(), dm = new THREE.MeshStandardMaterial({ color: '#2b3236', flatShading: true });
  drone.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.7), dm));
  const rotors: THREE.Mesh[] = [];
  [[-0.55, -0.55], [0.55, -0.55], [0.55, 0.55], [-0.55, 0.55]].forEach(([x, z]) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.8), dm); arm.position.set(x / 2, 0, z / 2); arm.lookAt(0, 0, 0); drone.add(arm);
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.02, 0.08), new THREE.MeshStandardMaterial({ color: '#0c8495' })); r.position.set(x, 0.12, z); drone.add(r); rotors.push(r);
  });
  drone.traverse((o) => (o.castShadow = true)); s.add(drone);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#f7db5d', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
  s.add(beam);
  const pins = new THREE.Group(); s.add(pins);
  const pinGeo = new THREE.SphereGeometry(0.14, 8, 6), pinMat = new THREE.MeshStandardMaterial({ color: '#f07a3a' });
  // lawnmower path across the plot
  const path: [number, number][] = []; for (let k = 0; k < 6; k++) { const z = -6 + k * 2.4; path.push(k % 2 ? [8, z] : [-8, z], k % 2 ? [-8, z] : [8, z]); }
  const segLen = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), total = segLen.reduce((a, b) => a + b, 0);
  const period = 18; let lastPin = 0;
  st.update = (t, dt) => {
    const p = (t % period) / period; let d = p * total, i = 0; while (i < segLen.length - 1 && d > segLen[i]) { d -= segLen[i]; i++; }
    const [ax, az] = path[i], [bx, bz] = path[i + 1], k = d / segLen[i], x = ax + (bx - ax) * k, z = az + (bz - az) * k, ground = h(x, z);
    drone.position.set(x, ground + 5, z); drone.rotation.y = Math.atan2(bx - ax, bz - az);
    rotors.forEach((r) => (r.rotation.y += dt * 40));
    beam.position.set(x, ground + 2.5, z);
    if (p < 0.01) { pins.clear(); lastPin = 0; }
    if (t - lastPin > 0.35) { lastPin = t; const pin = new THREE.Mesh(pinGeo, pinMat); pin.position.set(x, ground + 0.15, z); pins.add(pin); }
    contours.children.forEach((l, j) => (((l as THREE.LineSegments).material as THREE.LineBasicMaterial).opacity = 0.9 * smooth(j * 0.04, 0.1 + j * 0.04, p)));
  };
  return st;
}
