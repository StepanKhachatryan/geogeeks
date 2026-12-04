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

/* ---------- small shared props for the scenes below ---------- */
function mat(color: string, extra: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...extra });
}
function box(s: THREE.Object3D, w: number, h: number, d: number, color: string, x: number, y: number, z: number) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; s.add(m); return m;
}
function person(s: THREE.Object3D, x: number, z: number, y: number, shirt: string, k = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * k, 0.22 * k, 0.7 * k, 8), mat(shirt));
  body.position.y = 0.55 * k;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16 * k, 10, 8), mat('#e2b48f'));
  head.position.y = 1.05 * k;
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * k, 0.14 * k, 0.4 * k, 8), mat('#2f3a40'));
  legs.position.y = 0.2 * k;
  g.add(body, head, legs); g.traverse((o) => (o.castShadow = true));
  g.position.set(x, y, z); s.add(g); return g;
}
function cow(s: THREE.Scene, x: number, z: number, y: number) {
  const g = new THREE.Group(), white = mat('#f4f1ea'), dark = mat('#3b2f2a');
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.5), hash(x, z) > 0.5 ? white : mat('#8a5a3c'));
  body.position.y = 0.65;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.32, 0.3), dark); head.position.set(0.68, 0.8, 0);
  g.add(body, head);
  [[-0.4, -0.18], [-0.4, 0.18], [0.4, -0.18], [0.4, 0.18]].forEach(([a, b]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.1), dark); leg.position.set(a, 0.21, b); g.add(leg);
  });
  g.traverse((o) => (o.castShadow = true)); g.position.set(x, y, z); s.add(g); return g;
}
function pin(color: string) {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6), mat('#ffffff'));
  stick.position.y = 0.5;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mat(color, { emissive: color, emissiveIntensity: 0.25 }));
  ball.position.y = 1.1;
  g.add(stick, ball); return g;
}
function outline(points: [number, number][], y: (x: number, z: number) => number, color: string) {
  const v: THREE.Vector3[] = [];
  for (let i = 0; i < points.length; i++) {
    const [ax, az] = points[i], [bx, bz] = points[(i + 1) % points.length];
    for (let k = 0; k <= 12; k++) { const x = ax + (bx - ax) * k / 12, z = az + (bz - az) * k / 12; v.push(new THREE.Vector3(x, y(x, z) + 0.12, z)); }
  }
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0 }));
}

/* ---------- 2.1 feasibility: rain on a city block, collected and reused in a park ---------- */
export function reuse(canvas: HTMLCanvasElement): Scene3D {
  const st = stage(canvas, { target: [0, 1, 0], radius: 30, height: 19, startAngle: 0.6, orbit: 0.04 });
  const s = st.scene;
  const inPark = (x: number, z: number) => x > -3 && x < 7 && z > -5 && z < 5;
  const h = (x: number, z: number) => (inPark(x, z) ? 0.25 : 0.1) + 0.05 * fbm(x * 0.3, z * 0.3);
  s.add(terrain(48, 96, h, (x, y, z) => (inPark(x, z) ? C.grass : new THREE.Color('#9aa0a2'))));
  for (let x = -18; x <= 18; x += 4.5) for (let z = -18; z <= 18; z += 4.5) {
    if (x > -5 && x < 9 && z > -7 && z < 7) continue;
    const ht = 1.2 + hash(x, z) * 4.5;
    box(s, 3, ht, 3, ['#e8e2d6', '#d9d4cc', '#efe9df', '#cfd6d8'][Math.floor(hash(z, x) * 4)], x, ht / 2, z);
  }
  for (let i = 0; i < 16; i++) tree(s, -2 + hash(i, 1) * 8, -4 + hash(i, 2) * 8, 0.25, 0.8);
  // the cistern, glass so its level shows
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.6, 24, 1, true), mat('#cfe8ec', { transparent: true, opacity: 0.35, side: THREE.DoubleSide, flatShading: false }));
  tank.position.set(5.2, 1.55, 3.2); s.add(tank);
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 1, 24), mat('#2f93a8', { transparent: true, opacity: 0.85, flatShading: false }));
  s.add(fill);
  const r = rain(s, 900, 22, 18);
  // run-off gathering along the streets toward the tank
  const n = 220, pp = new Float32Array(n * 3), from = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, d = 6 + Math.random() * 12; from.set([Math.cos(a) * d, Math.sin(a) * d], i * 2); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pm = new THREE.PointsMaterial({ color: '#7fd0e0', size: 0.22, transparent: true, opacity: 0 });
  s.add(new THREE.Points(pg, pm));
  // sprinklers once the rain has passed
  const sprinklers = [[0, -2], [2, 2], [-1, 3]], m = 150, sp = new Float32Array(sprinklers.length * m * 3);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sm = new THREE.PointsMaterial({ color: '#bfe9f2', size: 0.12, transparent: true, opacity: 0 });
  s.add(new THREE.Points(sg, sm));
  const period = 15;
  st.update = (t, dt) => {
    const p = t % period, rainK = smooth(0.3, 1.5, p) * (1 - smooth(5, 6.5, p));
    r.advance(dt, rainK);
    const level = 0.15 + 2.3 * smooth(1, 7, p) * (1 - smooth(8.5, 14, p));
    fill.scale.y = level; fill.position.set(5.2, 0.25 + level / 2, 3.2);
    pm.opacity = 0.9 * rainK;
    const a = pg.attributes.position.array as Float32Array, k = ((t * 0.35) % 1);
    for (let i = 0; i < n; i++) {
      const f = (k + i / n) % 1, fx = from[i * 2], fz = from[i * 2 + 1];
      a[i * 3] = fx + (5.2 - fx) * f; a[i * 3 + 1] = 0.2; a[i * 3 + 2] = fz + (3.2 - fz) * f;
    }
    pg.attributes.position.needsUpdate = true;
    const sprayK = smooth(8, 9, p) * (1 - smooth(13, 14, p));
    sm.opacity = 0.85 * sprayK;
    const b = sg.attributes.position.array as Float32Array;
    sprinklers.forEach(([sx, sz], j) => {
      for (let i = 0; i < m; i++) {
        const u = ((t * 0.8 + i / m) % 1), ang = (i * 2.399 + t * 0.6) % (Math.PI * 2), d = u * 2.6;
        const o = (j * m + i) * 3;
        b[o] = sx + Math.cos(ang) * d; b[o + 1] = 0.3 + 1.6 * u * (1 - u) * 4 * 0.5; b[o + 2] = sz + Math.sin(ang) * d;
      }
    });
    sg.attributes.position.needsUpdate = true;
  };
  return st;
}

/* ---------- 2.2 site selection: constraints first, then the one site that passes ---------- */
export function siting(canvas: HTMLCanvasElement): Scene3D {
  const st = stage(canvas, { target: [0, 1, 0], radius: 30, height: 20, startAngle: 0.8, orbit: 0.035 });
  const s = st.scene;
  const h = (x: number, z: number) => 0.6 + 2.2 * fbm(x * 0.05 + 7, z * 0.05 + 1) - 1.2 * Math.exp(-((z - 0.25 * x - 2) ** 2) / 3);
  s.add(terrain(56, 110, h, (x, y, z, ny) => (ny < 0.82 ? C.rock : C.dry.clone().lerp(C.grass, smooth(0.6, 2.2, y)))));
  const river = water(56, 0.05, '#3b8fa1', 10); river.scale.set(1, 1, 0.08); river.rotation.y = -0.245; river.position.set(0, 0, 2); s.add(river);
  [[-9, -8], [-11, -6], [-8, -5], [-10, -9], [-7, -9]].forEach(([x, z], i) => house(s, x, z, h(x, z), i));
  const buffers: THREE.Mesh[] = [];
  const disc = (x: number, z: number, r: number, sx = 1, rot = 0) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: '#e0533d', transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.scale.x = sx; m.position.set(x, 2.6, z); s.add(m); buffers.push(m);
  };
  disc(-9, -7, 6.5); disc(0, 2, 4, 6, -0.245);
  const sites: [number, number][][] = [
    [[-4, -11], [1, -11], [1, -7], [-4, -7]],
    [[6, 6], [12, 6], [12, 11], [6, 11]],
    [[-12, 8], [-7, 8], [-7, 12], [-12, 12]],
  ];
  const outlines = sites.map((p) => { const l = outline(p, h, '#f7db5d'); s.add(l); return l; });
  const panels = new THREE.Group(); s.add(panels);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    const x = 6.7 + c * 1.1, z = 6.8 + r * 1.1;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.7), mat('#1f3e5a', { metalness: 0.4, roughness: 0.3 }));
    p.rotation.x = -0.5; p.position.set(x, h(x, z) + 0.5, z); p.castShadow = true; panels.add(p);
  }
  const period = 15;
  st.update = (t) => {
    const p = t % period;
    buffers.forEach((b) => ((b.material as THREE.MeshBasicMaterial).opacity = 0.28 * smooth(0.5, 2.5, p) * (1 - smooth(13.5, 14.8, p))));
    outlines.forEach((l, i) => {
      const lm = l.material as THREE.LineBasicMaterial;
      lm.opacity = smooth(3, 4, p) * (1 - smooth(13.5, 14.8, p));
      lm.color.set(p < 6 ? '#f7db5d' : i === 1 ? '#2fd08f' : '#e0533d');
    });
    panels.children.forEach((c, i) => {
      const k = smooth(7 + i * 0.12, 7.6 + i * 0.12, p) * (1 - smooth(13.5, 14.8, p));
      c.scale.setScalar(Math.max(0.001, k));
    });
  };
  return st;
}

/* ---------- 2.3 agriculture: mountain fields, grazing cows, and an NDVI pass ---------- */
export function farmland(canvas: HTMLCanvasElement): Scene3D {
  const st = stage(canvas, { target: [0, 1.5, 0], radius: 30, height: 15, startAngle: 1.0, orbit: 0.035 });
  const s = st.scene;
  const h = (x: number, z: number) => 0.8 + 1.6 * fbm(x * 0.05, z * 0.05 + 3) + (z < -10 ? (-10 - z) * 0.55 * (0.6 + fbm(x * 0.1, z * 0.1)) : 0);
  const fieldColor = (x: number, z: number) => {
    const fx = Math.floor((x + 40) / 5), fz = Math.floor((z + 40) / 4), v = hash(fx, fz);
    return v < 0.3 ? new THREE.Color('#d8c46a') : v < 0.55 ? new THREE.Color('#8fb85a') : v < 0.8 ? new THREE.Color('#6d9b47') : new THREE.Color('#a88c5c');
  };
  const land = terrain(60, 120, h, (x, y, z, ny) => (z < -10 ? naturalColor(y, ny, 9) : fieldColor(x, z)));
  s.add(land);
  const colors = land.geometry.attributes.color as THREE.BufferAttribute, base = (colors.array as Float32Array).slice();
  const pos = land.geometry.attributes.position as THREE.BufferAttribute;
  const ndvi = (v: number) => new THREE.Color().setHSL(0.02 + 0.3 * v, 0.75, 0.45);
  const nd = new Float32Array(base.length);
  for (let i = 0; i < pos.count; i++) { const c = ndvi(0.25 + 0.75 * hash(Math.floor((pos.getX(i) + 40) / 5), Math.floor((pos.getZ(i) + 40) / 4))); nd.set([c.r, c.g, c.b], i * 3); }
  const cows = [[-4, 4], [-2, 6], [1, 3], [3, 7], [-6, 8], [5, 4]].map(([x, z]) => ({ g: cow(s, x, z, h(x, z)), x, z, a: hash(x, z) * 6 }));
  for (let i = 0; i < 26; i++) { const x = (hash(i, 11) - 0.5) * 50, z = -11 - hash(i, 12) * 12; tree(s, x, z, h(x, z), 0.9); }
  const sat = new THREE.Group();
  sat.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.9), mat('#c9ced2', { metalness: 0.6 })));
  [-1, 1].forEach((side) => { const w = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.7), mat('#24476b', { metalness: 0.4 })); w.position.x = side * 1.2; sat.add(w); });
  s.add(sat);
  const period = 16;
  st.update = (t, dt) => {
    const p = t % period, scanX = -32 + 64 * smooth(2, 9, p), back = smooth(12.5, 15.5, p);
    const arr = colors.array as Float32Array;
    for (let i = 0; i < pos.count; i++) {
      // Fields behind the scan line show NDVI; the mountains are left alone.
      const k = pos.getZ(i) >= -10 && pos.getX(i) < scanX ? 1 - back : 0;
      for (let c = 0; c < 3; c++) arr[i * 3 + c] = base[i * 3 + c] + (nd[i * 3 + c] - base[i * 3 + c]) * k;
    }
    colors.needsUpdate = true;
    sat.position.set(-30 + 60 * ((t * 0.06) % 1), 14, -2); sat.rotation.y = t * 0.2;
    cows.forEach((c) => {
      c.a += dt * 0.25; const x = c.x + Math.cos(c.a) * 0.8, z = c.z + Math.sin(c.a * 0.7) * 0.6;
      c.g.position.set(x, h(x, z), z); c.g.rotation.y = -c.a;
    });
  };
  return st;
}

/* ---------- 2.4 climate: a forest slope moving uphill as it warms ---------- */
export function climate(canvas: HTMLCanvasElement): Scene3D {
  const st = stage(canvas, { target: [0, 6, -6], radius: 30, height: 2, startAngle: 1.45, orbit: 0.02 });
  const s = st.scene, cool = new THREE.Color('#dcecef'), warm = new THREE.Color('#f1dcc2');
  const h = (x: number, z: number) => 0.5 + Math.max(0, -z + 8) * 0.42 + 1.6 * fbm(x * 0.07, z * 0.07);
  s.add(terrain(60, 110, h, (x, y, z, ny) => naturalColor(y, ny, 11.5)));
  const trees: { g: THREE.Group; y: number }[] = [];
  for (let i = 0; i < 160; i++) {
    const x = (hash(i, 21) - 0.5) * 44, z = -14 + hash(i, 22) * 24, y = h(x, z);
    if (y > 2 && y < 11) trees.push({ g: tree(s, x, z, y, 0.9 + hash(i, 23) * 0.4), y });
  }
  const crowns = trees.map((tr) => (tr.g.children[1] as THREE.Mesh).material as THREE.MeshStandardMaterial);
  const greens = crowns.map((m) => m.color.clone()), brown = new THREE.Color('#a0703c');
  const period = 14;
  st.update = (t) => {
    const p = t % period, w = smooth(1.5, 8, p) * (1 - smooth(10.5, 13.5, p));
    st.sky.copy(cool).lerp(warm, w); (s.fog as THREE.Fog).color.copy(st.sky); st.sun.color.set('#fff4e0').lerp(new THREE.Color('#ffd29a'), w);
    const low = 2 + 3.5 * w, high = 7.5 + 3.5 * w;
    trees.forEach((tr, i) => {
      const dry = smooth(low, low - 1.2, tr.y), grow = tr.y > 7.5 ? smooth(high - 1.5, high - 3, tr.y) : 1;
      crowns[i].color.copy(greens[i]).lerp(brown, dry);
      tr.g.scale.setScalar(Math.max(0.001, (1 - 0.6 * dry) * grow));
    });
  };
  return st;
}

/* ---------- 3.1 inventory: walking a canal and logging every outlet and well ---------- */
export function inventory(canvas: HTMLCanvasElement): Scene3D {
  const st = stage(canvas, { target: [0, 1, 0], radius: 26, height: 15, startAngle: 0.5, orbit: 0.035 });
  const s = st.scene;
  const cz = (x: number) => Math.sin(x * 0.12) * 2;
  const h = (x: number, z: number) => 0.8 + 0.8 * fbm(x * 0.08, z * 0.08) - 0.7 * Math.exp(-((z - cz(x)) ** 2) / 0.6);
  s.add(terrain(56, 140, h, (x, y, z) => (Math.abs(z - cz(x)) < 0.9 ? new THREE.Color('#b3ab9a') : C.grass.clone().lerp(C.dry, hash(Math.floor(x / 5), Math.floor(z / 4)) * 0.6))));
  const canal = new THREE.Group(); s.add(canal);
  for (let x = -26; x < 26; x += 0.5) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.8), mat('#2f93a8', { roughness: 0.3 }));
    seg.position.set(x, 0.45, cz(x)); seg.rotation.y = -Math.atan(0.24 * Math.cos(x * 0.12)); canal.add(seg);
  }
  const assets: { x: number; z: number; pin: THREE.Group }[] = [];
  for (let x = -18; x <= 18; x += 6) {
    const z = cz(x) + 1.1; box(s, 0.5, 0.6, 0.5, '#7d8488', x, h(x, z) + 0.3, z);
    assets.push({ x, z, pin: pin('#0c8495') });
  }
  [[-12, 6], [-3, -6], [8, 7], [14, -5]].forEach(([x, z]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.5, 12), mat('#9a9286')); w.position.set(x, h(x, z) + 0.25, z); w.castShadow = true; s.add(w);
    assets.push({ x, z, pin: pin('#f07a3a') });
  });
  assets.forEach((a) => { a.pin.position.set(a.x, h(a.x, a.z) + 0.6, a.z); a.pin.scale.setScalar(0.001); s.add(a.pin); });
  const walker = person(s, -20, 0, 0, '#f7db5d');
  const period = 16;
  st.update = (t) => {
    const p = t % period, x = -20 + 40 * (p / period), z = cz(x) - 1.3;
    walker.position.set(x, h(x, z), z); walker.rotation.y = Math.PI / 2;
    walker.position.y += Math.abs(Math.sin(t * 8)) * 0.06;
    assets.forEach((a) => a.pin.scale.setScalar(Math.max(0.001, smooth(a.x - 1.5, a.x, x))));
  };
  return st;
}

/* ---------- 3.2 platforms: what happens on the ground, mirrored on a live map ---------- */
export function platform(canvas: HTMLCanvasElement): Scene3D {
  const st = stage(canvas, { target: [0, 4, 0], radius: 30, height: 15, startAngle: 0.7, orbit: 0.04 });
  const s = st.scene;
  const h = (x: number, z: number) => 0.6 + 2.6 * fbm(x * 0.06 + 2, z * 0.06 + 5);
  s.add(terrain(44, 90, h, (x, y, z, ny) => naturalColor(y, ny)));
  for (let i = 0; i < 30; i++) { const x = (hash(i, 31) - 0.5) * 38, z = (hash(i, 32) - 0.5) * 38; tree(s, x, z, h(x, z), 0.8); }
  const H = 10;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshBasicMaterial({ color: '#0c8495', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
  screen.rotation.x = -Math.PI / 2; screen.position.y = H; s.add(screen);
  const grid = new THREE.GridHelper(22, 11, '#7fd0e0', '#7fd0e0'); grid.position.y = H + 0.01;
  (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.45; s.add(grid);
  const points = Array.from({ length: 9 }, (_, i) => [(hash(i, 41) - 0.5) * 18, (hash(i, 42) - 0.5) * 18] as [number, number]);
  const colors = ['#f07a3a', '#f7db5d', '#2fd08f'];
  const items = points.map(([x, z], i) => {
    const p = pin(colors[i % 3]); p.position.set(x, h(x, z), z); s.add(p);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.35, 16), new THREE.MeshBasicMaterial({ color: colors[i % 3], transparent: true }));
    dot.rotation.x = -Math.PI / 2; dot.position.set(x, H + 0.03, z); s.add(dot);
    const link = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, h(x, z) + 1.4, z), new THREE.Vector3(x, H, z)]), new THREE.LineBasicMaterial({ color: '#7fd0e0', transparent: true }));
    s.add(link); return { p, dot, link };
  });
  const period = 14;
  st.update = (t) => {
    const p = t % period;
    items.forEach((it, i) => {
      const k = smooth(1 + i * 0.9, 1.5 + i * 0.9, p) * (1 - smooth(12.5, 13.8, p));
      it.p.scale.setScalar(Math.max(0.001, k));
      (it.dot.material as THREE.MeshBasicMaterial).opacity = k;
      (it.link.material as THREE.LineBasicMaterial).opacity = 0.7 * k * (0.6 + 0.4 * Math.sin(t * 4 + i));
    });
  };
  return st;
}

/* ---------- 3.3 automation: shapes in, drawings out ---------- */
export function automation(canvas: HTMLCanvasElement): Scene3D {
  const st = stage(canvas, { sky: '#eef3f2', fog: [60, 140], target: [0, 1.4, 0], radius: 17, height: 9, startAngle: 1.2, orbit: 0.03 });
  const s = st.scene;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat('#e3e8e6')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  box(s, 26, 0.3, 2.2, '#3d4448', 0, 0.9, 0);
  for (let x = -12; x <= 12; x += 1.2) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 8), mat('#7d8488')); r.rotation.x = Math.PI / 2; r.position.set(x, 0.85, 0); s.add(r); }
  box(s, 4, 3.4, 3.2, '#0c8495', 0, 2.2, 0);
  const gears = [new THREE.Vector3(-0.9, 2.6, 1.65), new THREE.Vector3(0.75, 2.1, 1.65)].map((p, i) => {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(i ? 0.55 : 0.8, i ? 0.55 : 0.8, 0.2, i ? 10 : 14), mat('#f7db5d'));
    g.rotation.x = Math.PI / 2; g.position.copy(p); s.add(g); return g;
  });
  const shapes: { solid: THREE.Mesh; lines: THREE.LineLoop; off: number }[] = [];
  for (let i = 0; i < 7; i++) {
    const pts: THREE.Vector2[] = [], n = 5 + (i % 3);
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, r = 0.55 + hash(i, k) * 0.35; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
    const shape = new THREE.Shape(pts);
    const solid = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }), mat(['#2fd08f', '#86b35c', '#f7db5d', '#7fd0e0'][i % 4]));
    solid.rotation.x = -Math.PI / 2; solid.castShadow = true; s.add(solid);
    const lines = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map((v) => new THREE.Vector3(v.x, 0, -v.y))), new THREE.LineBasicMaterial({ color: '#16302c' }));
    s.add(lines); shapes.push({ solid, lines, off: i / 7 });
  }
  st.update = (t, dt) => {
    gears[0].rotation.y += dt * 2; gears[1].rotation.y -= dt * 2.9;
    shapes.forEach((sh) => {
      const x = -12 + 24 * ((t * 0.07 + sh.off) % 1);
      sh.solid.position.set(x, 1.06, 0); sh.lines.position.set(x, 1.1, 0);
      sh.solid.visible = x < 0; sh.lines.visible = x >= 0;
    });
  };
  return st;
}

/* ---------- 3.4 training: a room, laptops, a big screen and a model of the land ---------- */
export function training(canvas: HTMLCanvasElement): Scene3D {
  const st = stage(canvas, { sky: '#f1f4f3', fog: [60, 140], target: [0, 1.4, 0], radius: 15, height: 8.5, startAngle: 1.75, orbit: 0.025 });
  const s = st.scene;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mat('#d9d2c4')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  box(s, 16, 6, 0.3, '#eef2f1', 0, 3, -6.5);
  // the screen, with a map drawn on it
  const tex = document.createElement('canvas'); tex.width = 512; tex.height = 288;
  const g = tex.getContext('2d');
  if (g) {
    g.fillStyle = '#e9f0ee'; g.fillRect(0, 0, 512, 288);
    for (let i = 0; i < 40; i++) { g.fillStyle = ['#86b35c', '#b9a86a', '#6d9b47', '#d8c46a'][i % 4]; g.beginPath(); g.arc(hash(i, 1) * 512, hash(i, 2) * 288, 20 + hash(i, 3) * 40, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#2f93a8'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 200); g.bezierCurveTo(150, 120, 300, 260, 512, 150); g.stroke();
    g.fillStyle = '#16302c'; g.fillRect(0, 0, 512, 26); g.fillStyle = '#0c8495'; g.fillRect(0, 26, 70, 262);
  }
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.94), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tex) }));
  screen.position.set(0, 3.3, -6.3); s.add(screen);
  // a little model of the terrain on the centre table
  box(s, 3, 0.9, 2, '#8a6e4b', 0, 0.45, 0);
  const model = terrain(2.6, 40, (x, z) => 1.0 + 0.5 * fbm(x * 1.2 + 3, z * 1.2), (x, y, z, ny) => naturalColor(y * 4, ny, 6));
  model.position.y = 0; s.add(model);
  const people: THREE.Group[] = [];
  [[-4, 2], [-1.5, 3], [1.5, 3], [4, 2], [-4, -1.5], [4, -1.5]].forEach(([x, z], i) => {
    box(s, 1.6, 0.8, 1, '#efe9df', x, 0.4, z);
    box(s, 0.7, 0.04, 0.5, '#2b3236', x, 0.82, z - 0.1);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.03), mat('#2b3236', { emissive: '#7fd0e0', emissiveIntensity: 0.25 }));
    lid.position.set(x, 1.05, z - 0.36); lid.rotation.x = -0.25; s.add(lid);
    people.push(person(s, x, z + (z > 0 ? 0.9 : -0.9), 0, ['#0c8495', '#00a97a', '#f7db5d', '#e0533d', '#6e7f8c', '#86b35c'][i]));
  });
  const trainer = person(s, -3, -5, 0, '#16302c', 1.1);
  st.update = (t) => {
    model.rotation.y = t * 0.25;
    trainer.position.x = -3 + Math.sin(t * 0.4) * 1.5;
    people.forEach((p, i) => (p.rotation.y = Math.sin(t * 0.7 + i) * 0.25));
  };
  return st;
}
