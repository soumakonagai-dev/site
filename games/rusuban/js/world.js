'use strict';
/* るすばん：見た目（レンダラ・テクスチャ・家・家具・外の景色・実行役のモデル） */
(function () {
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WALL_H = 2.6, WT = 0.2, GAP = 1.2;

/* ============ レンダラ ============ */
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04060e);
scene.fog = new THREE.FogExp2(0x05070f, 0.03);
const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 160);
camera.rotation.order = 'YXZ'; scene.add(camera);
const hemi = new THREE.HemisphereLight(0x5a6ca8, 0x1a1620, 0.55); scene.add(hemi);
let composer = null, finalPass = null, postTried = false;
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); if (composer) composer.setSize(innerWidth, innerHeight); }
const FinalShader = { uniforms: { tDiffuse: { value: null }, time: { value: 0 }, exposure: { value: 1.25 }, vig: { value: 0.5 }, grain: { value: 0.04 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; uniform float time, exposure, vig, grain; varying vec2 vUv;\n float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }\n void main(){ vec2 d = vUv - 0.5; float r2 = dot(d, d); vec2 off = d * r2 * 0.014; vec3 c = vec3(texture2D(tDiffuse, vUv - off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + off).b); c *= exposure; c = aces(c); c = pow(c, vec3(1.0 / 2.2)); float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(c, c * vec3(0.9, 0.98, 1.1), 1.0 - smoothstep(0.0, 0.45, l)); c *= 1.0 - vig * r2 * 1.7; c += (hash(vUv * vec2(1920.0, 1080.0) + fract(time)) - 0.5) * grain; gl_FragColor = vec4(c, 1.0); }' };
function initPost() {
  postTried = true;
  try {
    if (/[?&]lq/.test(location.search) || !THREE.EffectComposer || !THREE.UnrealBloomPass || !THREE.RenderPass || !THREE.ShaderPass) return;
    const sz = renderer.getSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(sz.x, sz.y, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: THREE.HalfFloatType });
    composer = new THREE.EffectComposer(renderer, rt); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight);
    composer.addPass(new THREE.RenderPass(scene, camera));
    composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.42, 0.65, 0.9));
    finalPass = new THREE.ShaderPass(FinalShader); composer.addPass(finalPass);
    renderer.toneMapping = THREE.NoToneMapping;
  } catch (e) { composer = null; renderer.toneMapping = THREE.ACESFilmicToneMapping; }
}
function renderFrame(t) { if (!postTried) initPost(); if (composer) { finalPass.uniforms.time.value = t % 100; composer.render(); } else renderer.render(scene, camera); }
addEventListener('resize', resize); resize();

/* ============ 絵を描いてテクスチャにする ============ */
function ctex(w, h, draw, enc = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (enc) t.encoding = THREE.sRGBEncoding; return t;
}
function speck(x, w, h, n, a, base = 0) { for (let i = 0; i < n; i++) { const v = base + Math.random() * 60; x.fillStyle = `rgba(${v},${v},${v},${a * Math.random()})`; x.fillRect(Math.random() * w, Math.random() * h, rnd(1, 3), rnd(1, 3)); } }
const T = {};
T.wood = ctex(512, 512, (x, w, h) => {
  const pw = 64;
  for (let i = 0; i < 8; i++) {
    const s = rnd(-16, 16); x.fillStyle = `rgb(${118 + s},${80 + s * 0.7},${48 + s * 0.5})`; x.fillRect(i * pw, 0, pw, h);
    for (let k = 0; k < 30; k++) { x.strokeStyle = `rgba(40,22,10,${rnd(0.05, 0.2)})`; x.lineWidth = rnd(0.5, 1.6); const gx = i * pw + rnd(4, pw - 4); x.beginPath(); x.moveTo(gx, 0); x.bezierCurveTo(gx + rnd(-6, 6), h * 0.3, gx + rnd(-6, 6), h * 0.6, gx + rnd(-3, 3), h); x.stroke(); }
    x.fillStyle = 'rgba(18,9,4,0.75)'; x.fillRect(i * pw, 0, 2, h); x.fillRect(i * pw, rnd(80, 440), pw, 2);
  }
  speck(x, w, h, 500, 0.12);
});
T.tatami = ctex(512, 512, (x, w, h) => {
  x.fillStyle = '#9a9c62'; x.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) { x.fillStyle = `rgba(${y % 6 ? '255,255,200' : '60,70,20'},0.08)`; x.fillRect(0, y, w, 1.5); }
  speck(x, w, h, 700, 0.1, 60);
  x.fillStyle = '#23281a'; x.fillRect(0, 0, 7, h); x.fillRect(256, 0, 7, h); x.fillRect(0, 0, w, 3);
});
T.tile = ctex(512, 512, (x, w, h) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const s = rnd(-8, 8); x.fillStyle = `rgb(${176 + s},${184 + s},${186 + s})`; x.fillRect(i * 128, j * 128, 128, 128); }
  x.fillStyle = '#5f6568'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 128 - 2, 0, 4, h); x.fillRect(0, i * 128 - 2, w, 4); }
  speck(x, w, h, 600, 0.15, 40);
});
T.wall = ctex(256, 256, (x, w, h) => {
  x.fillStyle = '#d6ccb4'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 32) { x.fillStyle = 'rgba(255,250,235,0.18)'; x.fillRect(i, 0, 14, h); }
  for (let k = 0; k < 6; k++) { const g = x.createRadialGradient(rnd(0, w), rnd(0, h), 2, rnd(0, w), rnd(0, h), rnd(30, 90)); g.addColorStop(0, 'rgba(120,90,50,0.10)'); g.addColorStop(1, 'rgba(120,90,50,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  speck(x, w, h, 400, 0.1, 80);
});
T.ceil = ctex(256, 256, (x, w, h) => { x.fillStyle = '#b4ac98'; x.fillRect(0, 0, w, h); speck(x, w, h, 500, 0.12, 60); });
T.grass = ctex(512, 512, (x, w, h) => { x.fillStyle = '#1b2a1c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${rnd(20, 60)},${rnd(50, 90)},${rnd(20, 50)},0.5)`; x.fillRect(rnd(0, w), rnd(0, h), 1.5, rnd(2, 6)); } });
T.fabric = ctex(128, 128, (x, w, h) => { x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 4) { x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(i, 0, 1.5, h); x.fillRect(0, i, w, 1.5); } speck(x, w, h, 300, 0.1, 80); });
T.curtain = ctex(128, 128, (x, w, h) => { for (let i = 0; i < w; i += 16) { const g = x.createLinearGradient(i, 0, i + 16, 0); g.addColorStop(0, '#3c1c1e'); g.addColorStop(0.5, '#7a3a3a'); g.addColorStop(1, '#3c1c1e'); x.fillStyle = g; x.fillRect(i, 0, 16, h); } });
T.fusuma = ctex(256, 256, (x, w, h) => { x.fillStyle = '#e4dabd'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3a2a1a'; x.lineWidth = 8; x.strokeRect(2, 2, w - 4, h - 4); x.strokeStyle = 'rgba(140,120,90,0.5)'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(rnd(20, 230), rnd(20, 230)); x.quadraticCurveTo(rnd(20, 230), rnd(20, 230), rnd(20, 230), rnd(20, 230)); x.stroke(); } });
T.door = ctex(256, 512, (x, w, h) => { x.fillStyle = '#5c3b22'; x.fillRect(0, 0, w, h); x.fillStyle = '#4a2e1a'; x.fillRect(30, 40, w - 60, 190); x.fillRect(30, 270, w - 60, 200); speck(x, w, h, 500, 0.12); });
T.dark = ctex(64, 64, (x, w, h) => { x.fillStyle = '#2a2c34'; x.fillRect(0, 0, w, h); speck(x, w, h, 100, 0.2, 20); });
T.news = ctex(256, 160, (x, w, h) => {
  x.fillStyle = '#16335a'; x.fillRect(0, 0, w, h); x.fillStyle = '#c01818'; x.fillRect(0, 100, w, 30);
  x.fillStyle = '#fff'; x.font = 'bold 18px sans-serif'; x.fillText('速報　住宅街で強盗 相次ぐ', 10, 122);
  x.fillStyle = '#7aa'; x.fillRect(20, 24, 60, 60); x.fillStyle = '#334'; x.beginPath(); x.arc(50, 44, 12, 0, 7); x.fill(); x.fillRect(32, 58, 36, 26);
  x.fillStyle = '#fff'; x.font = '14px sans-serif'; x.fillText('同じ手口の被害が続いています', 90, 50); x.fillText('戸締りに注意してください', 90, 72);
});
T.pc = ctex(128, 80, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2a5aa0'); g.addColorStop(1, '#1a2a50'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff8'; x.fillRect(10, 10, 50, 6); x.fillRect(10, 22, 80, 4); x.fillRect(10, 32, 70, 4); });
T.photo = ctex(128, 96, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7aa0c8'); g.addColorStop(1, '#6a8a50'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#3a3040'; [[40, 60, 12], [64, 56, 14], [88, 66, 9]].forEach(([px, py, r]) => { x.beginPath(); x.arc(px, py - r - 4, r * 0.6, 0, 7); x.fill(); x.fillRect(px - r * 0.7, py - r + 2, r * 1.4, r * 2); });
});
T.siding = ctex(128, 128, (x, w, h) => { x.fillStyle = '#6a7078'; x.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 16) { x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, i, w, 2); } speck(x, w, h, 200, 0.1, 50); });

const mat = (map, color = 0xffffff, r = 0.9, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ map, color, roughness: r }, o));
const plain = (c, r = 0.9, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r }, o));
const M = {
  wall: mat(T.wall), ceil: mat(T.ceil), base: plain(0x3a2616, 0.7), frame: plain(0x2f2016, 0.6),
  wood: mat(T.wood), tatami: mat(T.tatami), tile: mat(T.tile, 0xffffff, 0.45), carpet: mat(T.wood, 0xd8c0a0),
  furn: mat(T.wood, 0x9a7a60, 0.6), furnDark: mat(T.wood, 0x6a5040, 0.6), white: plain(0xd8dad8, 0.4), metal: plain(0x7a828a, 0.35, { metalness: 0.6 }),
  fab: mat(T.fabric, 0x3f5a70, 0.95), fab2: mat(T.fabric, 0x5a3a4a, 0.95), cush: mat(T.fabric, 0x7a8a9a, 0.95), bed: mat(T.fabric, 0x8a4a58, 0.95), sheet: mat(T.fabric, 0xe0dccf, 0.95),
  fusuma: mat(T.fusuma), curtain: mat(T.curtain, 0xffffff, 1), door: mat(T.door, 0xffffff, 0.6), dark: mat(T.dark),
  glass: new THREE.MeshStandardMaterial({ color: 0x1a2c48, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.4, emissive: 0x0a1428, emissiveIntensity: 1 }),
  black: plain(0x15151d, 0.95), kidShirt: plain(0x4a82c0, 0.85), kidPants: plain(0x33405e, 0.9), skin: plain(0xe8b898, 0.7), cloth2: plain(0x0b0b10, 0.9), mask: plain(0xcfcfcf, 0.5, { emissive: 0x555555 }), lens: new THREE.MeshBasicMaterial({ color: 0xfff2c0 }),
  ground: mat(T.grass, 0xffffff, 1), out: mat(T.siding, 0x8a8a90, 1), tape: plain(0xd8c020, 0.8, { emissive: 0x403400 }),
  ext: plain(0xcc2222, 0.4, { emissive: 0x440000 }), marble: plain(0x88ccff, 0.2, { emissive: 0x143a55 }), phone: plain(0x66ffee, 0.3, { emissive: 0x44ddcc }),
  tv: new THREE.MeshStandardMaterial({ map: T.news, emissiveMap: T.news, emissive: 0xffffff, emissiveIntensity: 0.9, color: 0x000000 }),
  pc: new THREE.MeshStandardMaterial({ map: T.pc, emissiveMap: T.pc, emissive: 0xffffff, emissiveIntensity: 0.8, color: 0x000000 }),
  photo: mat(T.photo, 0xffffff, 0.6), lampOff: plain(0xcfc6a8, 0.4, { emissive: 0xffe2a8, emissiveIntensity: 0 }),
  trunk: plain(0x2a1f18, 1), leaf: plain(0x0f1f14, 1), road: plain(0x16181c, 1), stone: plain(0x44484c, 1),
};
M.wallPlain = plain(0xcfc5ad, 0.95); M.wall.userData.tile = 1.6; M.ceil.userData.tile = 2; M.base.userData.tile = 0; M.furn.userData.tile = 1; M.furnDark.userData.tile = 1; M.fusuma.userData.tile = 0.9; M.out.userData.tile = 2;
M.cornice = plain(0xe8e2d4, 0.8);
{ const bm = { wall: 0.18, wood: 0.9, tatami: 0.6, tile: 1.1, carpet: 0.6, furn: 0.7, furnDark: 0.7, fab: 0.5, fab2: 0.5, cush: 0.5, bed: 0.5, out: 0.8, door: 0.8, fusuma: 0.3 }; for (const k in bm) { M[k].bumpMap = M[k].map; M[k].bumpScale = bm[k]; } }

/* ============ 部品づくり ============ */
const cols = [], walls = [];
function pickLayoutId() {
  try {
    const p = sessionStorage.getItem('rusuban_house'); if (p && window.LAYOUTS[p]) return p;
    const rt = JSON.parse(sessionStorage.getItem('rusuban_retry') || 'null'); if (rt && rt.house && window.LAYOUTS[rt.house]) return rt.house;
    const sv = JSON.parse(localStorage.getItem('rusuban_save_v1') || 'null'); if (sv && sv.house && window.LAYOUTS[sv.house]) return sv.house;
  } catch (e) {}
  return 'tanaka';
}
const L = window.LAYOUTS[pickLayoutId()];
function scaleUV(g, w, h, d, t) {
  const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
}
function mesh(geo, m, x, y, z, parent, shadow = true) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (shadow) { o.castShadow = true; o.receiveShadow = true; } (parent || scene).add(o); return o; }
function addBox(x0, x1, z0, z1, y0, y1, m, col) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = new THREE.BoxGeometry(w, h, d);
  if (m.userData.tile) scaleUV(g, w, h, d, m.userData.tile);
  const o = mesh(g, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  if (col) { const c = { x0, x1, z0, z1 }; cols.push(c); if (col === 'wall') walls.push(c); }
  return o;
}
const addC = (cx, cy, cz, w, h, d, m, parent) => { const g = new THREE.BoxGeometry(w, h, d); if (m.userData.tile) scaleUV(g, w, h, d, m.userData.tile); return mesh(g, m, cx, cy, cz, parent); };
const addCol = (x0, x1, z0, z1) => cols.push({ x0, x1, z0, z1 });
function cyl(cx, cy, cz, r, h, m, seg = 14) { return mesh(new THREE.CylinderGeometry(r, r, h, seg), m, cx, cy, cz); }

function doorFrame(horiz, c, pos) { // 戸口の枠（まぐさと柱）
  const t = 0.07, wd = WT + 0.06;
  if (horiz) { addBox(c - GAP / 2, c + GAP / 2, pos - wd / 2, pos + wd / 2, 2.05, WALL_H, M.frame); addBox(c - GAP / 2 - t, c - GAP / 2, pos - wd / 2, pos + wd / 2, 0, 2.05, M.frame); addBox(c + GAP / 2, c + GAP / 2 + t, pos - wd / 2, pos + wd / 2, 0, 2.05, M.frame); }
  else { addBox(pos - wd / 2, pos + wd / 2, c - GAP / 2, c + GAP / 2, 2.05, WALL_H, M.frame); addBox(pos - wd / 2, pos + wd / 2, c - GAP / 2 - t, c - GAP / 2, 0, 2.05, M.frame); addBox(pos - wd / 2, pos + wd / 2, c + GAP / 2, c + GAP / 2 + t, 0, 2.05, M.frame); }
}
function wallH(z, a, b, gaps, frames) {
  gaps = gaps.slice().sort((p, q) => p - q); let cur = a - WT / 2;
  const seg = (x0, x1) => { if (x1 - x0 > 0.01) { addBox(x0, x1, z - WT / 2, z + WT / 2, 0, WALL_H, M.wall, 'wall'); addBox(x0, x1, z - WT / 2 - 0.02, z + WT / 2 + 0.02, 0, 0.13, M.base); addBox(x0, x1, z - WT / 2 - 0.035, z + WT / 2 + 0.035, WALL_H - 0.11, WALL_H, M.cornice); } };
  for (const g of gaps) { seg(cur, g - GAP / 2); cur = g + GAP / 2; if (frames) doorFrame(true, g, z); }
  seg(cur, b + WT / 2);
}
function wallV(x, a, b, gaps, frames) {
  gaps = gaps.slice().sort((p, q) => p - q); let cur = a - WT / 2;
  const seg = (z0, z1) => { if (z1 - z0 > 0.01) { addBox(x - WT / 2, x + WT / 2, z0, z1, 0, WALL_H, M.wall, 'wall'); addBox(x - WT / 2 - 0.02, x + WT / 2 + 0.02, z0, z1, 0, 0.13, M.base); addBox(x - WT / 2 - 0.035, x + WT / 2 + 0.035, z0, z1, WALL_H - 0.11, WALL_H, M.cornice); } };
  for (const g of gaps) { seg(cur, g - GAP / 2); cur = g + GAP / 2; if (frames) doorFrame(false, g, x); }
  seg(cur, b + WT / 2);
}
for (const wl of L.walls) (wl.t === 'H' ? wallH : wallV)(wl.pos, wl.a, wl.b, wl.gaps, wl.frames);

/* ============ 部屋（床・天井・照明） ============ */
const ROOMS = {};
for (const id in L.rooms) ROOMS[id] = Object.assign({}, L.rooms[id], { mat: M[L.rooms[id].mat] });
for (const id in ROOMS) {
  const r = ROOMS[id]; r.id = id; r.cx = (r.x0 + r.x1) / 2; r.cz = (r.z0 + r.z1) / 2;
  const fm = r.mat.clone(); fm.map = r.mat.map.clone(); fm.map.needsUpdate = true; fm.map.repeat.set((r.x1 - r.x0) / r.tile, (r.z1 - r.z0) / r.tile); fm.bumpMap = fm.map; fm.bumpScale = 0.8;
  const f = mesh(new THREE.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0), fm, r.cx, 0, r.cz); f.rotation.x = -Math.PI / 2; f.castShadow = false;
  const cm = M.ceil.clone(); cm.map = M.ceil.map.clone(); cm.map.needsUpdate = true; cm.map.repeat.set((r.x1 - r.x0) / 2, (r.z1 - r.z0) / 2);
  const c = mesh(new THREE.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0), cm, r.cx, WALL_H, r.cz, null, false); c.rotation.x = Math.PI / 2;
  r.lampMat = M.lampOff.clone(); const lamp = cyl(r.cx, WALL_H - 0.04, r.cz, 0.28, 0.07, r.lampMat, 20); lamp.castShadow = false;
  r.light = new THREE.PointLight(0xffdca0, 0, 12, 1.4); r.light.position.set(r.cx, 2.25, r.cz); scene.add(r.light); r.on = false; r.flick = 0; r.level = 0;
}
function setRoomOn(r, on) { r.on = on; r.flick = on ? 0.7 : 0; }
function roomAt(x, z) { for (const id in ROOMS) { const r = ROOMS[id]; if (x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1) return r; } return null; }

/* ============ 家具・小物（間取りごとに layouts.js で作る） ============ */
let tvLight = null;
const clocks = [];
function drawClock(c, mins) {
  const x = c.getContext('2d'), s = c.width, hm = Math.floor(mins) % 1440, hh = (hm / 60) % 12, mm = hm % 60;
  x.fillStyle = '#f2efe4'; x.beginPath(); x.arc(s / 2, s / 2, s / 2 - 2, 0, 7); x.fill(); x.strokeStyle = '#2a2a2a'; x.lineWidth = 5; x.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.beginPath(); x.moveTo(s / 2 + Math.sin(a) * s * 0.4, s / 2 - Math.cos(a) * s * 0.4); x.lineTo(s / 2 + Math.sin(a) * s * 0.46, s / 2 - Math.cos(a) * s * 0.46); x.lineWidth = 3; x.stroke(); }
  const hand = (a, len, wd) => { x.beginPath(); x.moveTo(s / 2, s / 2); x.lineTo(s / 2 + Math.sin(a) * len, s / 2 - Math.cos(a) * len); x.lineWidth = wd; x.lineCap = 'round'; x.strokeStyle = '#1a1a1a'; x.stroke(); };
  hand(hh / 12 * Math.PI * 2, s * 0.26, 6); hand(mm / 60 * Math.PI * 2, s * 0.38, 4);
}
function setClock(mins) { for (const k of clocks) { drawClock(k.c, mins); k.t.needsUpdate = true; } }
const api = {
  addBox, addC, addCol, cyl, M, plain, THREE, scene, mesh,
  mat2: hex => mat(T.fabric, hex, 0.95),
  rug: (cx, cz, ww, dd, m) => addC(cx, 0.012, cz, ww, 0.02, dd, m),
  photo: (cx, cy, cz, ww, hh, ry) => { const g = new THREE.Group(); g.position.set(cx, cy, cz); g.rotation.y = ry || 0; scene.add(g); mesh(new THREE.BoxGeometry(ww + 0.06, hh + 0.06, 0.03), M.frame, 0, 0, 0, g); mesh(new THREE.BoxGeometry(ww, hh, 0.012), M.photo, 0, 0, 0.02, g, false); return g; },
  plant: (x, z, s) => { s = s || 1; cyl(x, 0.2 * s, z, 0.17 * s, 0.4 * s, plain(0x8a5a3a, 0.8), 12); for (let i = 0; i < 7; i++) { const l = mesh(new THREE.SphereGeometry(0.14 * s, 7, 6), plain(0x2f6a34, 0.8), x + rnd(-0.14, 0.14) * s, (0.5 + rnd(0, 0.55)) * s, z + rnd(-0.14, 0.14) * s); l.scale.set(1, 1.5, 0.6); l.rotation.y = rnd(0, 6); } },
  wallClock: (x, y, z, ry) => { const c = document.createElement('canvas'); c.width = c.height = 128; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(new THREE.CircleGeometry(0.2, 28), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = ry || 0; scene.add(m); clocks.push({ c, t }); drawClock(c, 21 * 60); t.needsUpdate = true; },
  setTv: (light, x, y, z) => { tvLight = light; light.position.set(x, y, z); scene.add(light); },
};
L.furniture(api);
// インターホンとブレーカー（南の壁）
addC(L.monitor.wx, 1.4, L.monitor.wz, 0.26, 0.2, 0.04, M.dark); addC(L.monitor.wx, 1.4, L.monitor.wz - 0.025, 0.2, 0.14, 0.01, M.pc);
addC(L.breaker.wx, 1.5, L.breaker.wz, 0.3, 0.4, 0.08, M.metal);

/* ============ 入口（窓・勝手口・玄関） ============ */
const ENT = L.entries.map(e => Object.assign({}, e));
ENT.forEach((e, i) => {
  e.i = i; e.broken = false; e.braced = false;
  const hz = e.nz !== 0, w = hz ? GAP : 0.08, d = hz ? 0.08 : GAP;
  const x0 = e.x - w / 2, x1 = e.x + w / 2, z0 = e.z - d / 2, z1 = e.z + d / 2;
  e.mesh = new THREE.Group(); scene.add(e.mesh);
  const part = (y0, y1, m, ww = w, dd = d) => { const o = mesh(new THREE.BoxGeometry(ww, y1 - y0, dd), m, e.x, (y0 + y1) / 2, e.z, e.mesh); return o; };
  const fw = hz ? GAP + 0.14 : 0.3, fd = hz ? 0.3 : GAP + 0.14;
  if (e.kind === 'win') {
    part(0, 0.8, M.wallPlain, w, d); part(2.0, WALL_H, M.wallPlain, w, d); part(0.8, 2.0, M.glass, w, d);
    // 窓枠（残る）と桟・カーテン
    addBox(e.x - fw / 2, e.x + fw / 2, e.z - fd / 2, e.z + fd / 2, 0.76, 0.84, M.frame); addBox(e.x - fw / 2, e.x + fw / 2, e.z - fd / 2, e.z + fd / 2, 1.96, 2.04, M.frame);
    const side = (s) => hz ? [e.x + s * (GAP / 2 + 0.03), 0, 0.16, 1] : [0, e.z + s * (GAP / 2 + 0.03), 0.16, 0];
    const ox = -e.nx * 0.18, oz = -e.nz * 0.18;
    for (const s of [-1, 1]) { const cxz = hz ? [e.x + s * (GAP / 2 - 0.05), e.z + oz] : [e.x + ox, e.z + s * (GAP / 2 - 0.05)]; addC(cxz[0], 1.45, cxz[1], hz ? 0.3 : 0.12, 2.2, hz ? 0.12 : 0.3, M.curtain); }
    addC(hz ? e.x : e.x + ox, 2.55, hz ? e.z + oz : e.z, hz ? GAP + 0.5 : 0.04, 0.05, hz ? 0.04 : GAP + 0.5, M.metal);
    const mid = mesh(new THREE.BoxGeometry(hz ? 0.04 : 0.1, 1.2, hz ? 0.1 : 0.04), M.frame, e.x, 1.4, e.z, e.mesh); mid.castShadow = false;
  } else {
    part(0, WALL_H, M.door, w, d); mesh(new THREE.SphereGeometry(0.045, 8, 8), M.metal, e.x + (hz ? 0.4 : 0) + (hz ? 0 : 0), 1.05, e.z + (hz ? 0 : 0.4), e.mesh).position.add(new THREE.Vector3(-e.nx * 0.07, 0, -e.nz * 0.07));
    addBox(e.x - fw / 2, e.x + fw / 2, e.z - fd / 2, e.z + fd / 2, 2.0, WALL_H, M.frame);
  }
  e.col = { x0: x0 - 0.02, x1: x1 + 0.02, z0: z0 - 0.02, z1: z1 + 0.02 }; cols.push(e.col);
  e.inX = e.x - e.nx * 0.9; e.inZ = e.z - e.nz * 0.9;
  e.brkX = e.x + e.nx * 0.55; e.brkZ = e.z + e.nz * 0.55;
  e.outX = e.x + e.nx * 3; e.outZ = e.z + e.nz * 3;
});

/* ============ 外の景色 ============ */
M.ground.map.repeat.set(30, 30);
const ground = mesh(new THREE.PlaneGeometry(160, 160), M.ground, 8, -0.01, 5, null, false); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
// 道路と門まわり
const road = mesh(new THREE.PlaneGeometry(14, 160), M.road, 31, 0.0, 5, null, false); road.rotation.x = -Math.PI / 2;
for (let z = -50; z < 60; z += 5) { const l = mesh(new THREE.PlaneGeometry(0.2, 2.2), plain(0x888866, 1), 31, 0.01, z, null, false); l.rotation.x = -Math.PI / 2; }
for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(1.1, 0.05, 0.6), M.stone, ENT[4].x, 0.02, 11.2 + i * 1.0, null, false);   // 玄関前の飛び石
// 塀・生け垣
function fence(x0, z0, x1, z1) {
  const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), m = mesh(new THREE.BoxGeometry(len, 1.6, 0.12), plain(0x3a3a3e, 1), (x0 + x1) / 2, 0.8, (z0 + z1) / 2); m.rotation.y = -a;
  cols.push({ x0: Math.min(x0, x1) - 0.06, x1: Math.max(x0, x1) + 0.06, z0: Math.min(z0, z1) - 0.06, z1: Math.max(z0, z1) + 0.06, fence: true });
}
[1.5, 8.5].forEach(z => { cyl(24, 0.9, z, 0.12, 1.8, plain(0x55575c, 0.8)); mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd080 }), 24, 1.9, z, null, false); });
fence(-4.5, -5, 24, -5); fence(24, -5, 24, 1.5); fence(24, 8.5, 24, 15); fence(-4.5, 15, 24, 15); fence(-4.5, -5, -4.5, 15);
// 木
function tree(x, z, s = 1) { cyl(x, 1.2 * s, z, 0.14 * s, 2.4 * s, M.trunk, 8); for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(rnd(0.9, 1.4) * s, 8, 6), M.leaf, x + rnd(-0.5, 0.5), 2.8 * s + rnd(-0.3, 0.9), z + rnd(-0.5, 0.5)); }
[[-2.5, -3, 1], [20, -3, 1.2], [21, 12, 1], [-2, 13, 1.1], [3, 13.5, 0.9], [14, 13.5, 1.2], [22, 6, 0.8]].forEach(a => tree(a[0], a[1], a[2]));
// 街灯
cyl(27, 2.4, 5, 0.06, 4.8, plain(0x2a2c30, 0.6)); mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), 27, 4.8, 5, null, false);
const street = new THREE.PointLight(0xffb868, 0.9, 22, 1.5); street.position.set(26.5, 4.6, 5); scene.add(street);
// 隣の家（事件のあと）
addBox(-17, -7, -2, 12, 0, 5.2, M.out, false); addBox(-17.4, -6.6, -2.4, 12.4, 5.2, 5.6, plain(0x24262c, 1), false);
[[3, 1.4, 0xffc070], [8, 1.4, 0x0a0a0e], [3, 3.6, 0x0a0a0e], [8, 3.6, 0xffc070]].forEach(a => { const p = mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ color: a[2] }), -6.98, a[1] + 0.3, a[0], null, false); p.rotation.y = Math.PI / 2; });
for (let z = -1; z < 11; z += 2) addC(-6.2, 0.9, z, 0.04, 1.2, 0.6, M.tape);        // 立入禁止テープ（棒）
addBox(-6.2, 4, -3.2, -3.1, 0.9, 1.05, M.tape, false); addBox(-6.25, -6.15, -1, 11, 0.95, 1.1, M.tape, false);
// 隣の家の前に止まったままの車（今は光らない）
addBox(-4.8, -2.8, 3.6, 6.0, 0.35, 1.0, plain(0xe8e8ec, 0.4), false); addBox(-4.4, -3.2, 3.9, 5.7, 1.0, 1.5, plain(0x16181e, 0.3), false);
// 通報して しばらくして 家の前の道に来るパトカー
const pcar = new THREE.Group(); scene.add(pcar); pcar.visible = false;
{ const pm = (x0, x1, z0, z1, y0, y1, m) => { const o = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, pcar, false); return o; };
  pm(26.2, 28.4, 7.6, 10.4, 0.35, 1.0, plain(0xe8e8ec, 0.4)); pm(26.6, 28.0, 7.9, 10.1, 1.0, 1.5, plain(0x16181e, 0.3)); }
const barR = new THREE.MeshBasicMaterial({ color: 0xff2020 }), barB = new THREE.MeshBasicMaterial({ color: 0x2040ff });
mesh(new THREE.BoxGeometry(0.5, 0.15, 0.2), barR, 27.3, 1.58, 8.5, pcar, false); mesh(new THREE.BoxGeometry(0.5, 0.15, 0.2), barB, 27.3, 1.58, 9.3, pcar, false);
const siren = new THREE.PointLight(0xff2020, 0, 30, 1.4); siren.position.set(26.0, 2.2, 9); scene.add(siren);
// 逃げ込む先：コンビニ（大人がいる）と、道ぞいの街灯
const STORE = { x: 36, z: -44, r: 6 };
addBox(38, 47, -52, -39, 0, 4, plain(0xd6d8dc, 0.8), false);
mesh(new THREE.PlaneGeometry(13, 2.6), new THREE.MeshBasicMaterial({ color: 0xf2fbff, fog: false }), 37.95, 1.9, -45.5, null, false).rotation.y = -Math.PI / 2;
{ const sg = mesh(new THREE.BoxGeometry(0.4, 1.6, 9), new THREE.MeshBasicMaterial({ color: 0x20c060, fog: false }), 38.2, 4.9, -45.5, null, false); mesh(new THREE.BoxGeometry(0.42, 0.5, 9), new THREE.MeshBasicMaterial({ color: 0xff7a20, fog: false }), 38.2, 4.35, -45.5, null, false); }
const storeLight = new THREE.PointLight(0xfff1dc, 1.3, 34, 1.3); storeLight.position.set(35.5, 3.2, -45); scene.add(storeLight);
[[36.5, -44, 0x3a5a8a], [35.6, -46.2, 0x8a3a3a], [36.8, -41.8, 0x4a4a4a], [35, -43, 0x3a6a4a]].forEach(a => {
  const m = plain(a[2], 0.8); cyl(a[0], 0.65, a[1], 0.22, 1.3, m, 10); mesh(new THREE.SphereGeometry(0.17, 10, 8), plain(0xe0b090, 0.7), a[0], 1.5, a[1]);
});
for (let z = 20; z > -52; z -= 14) { cyl(24.6, 2.2, z, 0.05, 4.4, plain(0x2a2c30, 0.6)); mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), 24.6, 4.4, z, null, false); }
// 向かいに停まる見張りの車
addBox(31, 35, -7, -5.2, 0.3, 1.0, plain(0x15171c, 0.4), false); addBox(31.8, 34.2, -6.8, -5.4, 1.0, 1.5, plain(0x0e1014, 0.3), false);
mesh(new THREE.BoxGeometry(0.1, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: 0xaa1010 }), 30.95, 0.7, -6.5, null, false);
// 月と星
const moon = mesh(new THREE.SphereGeometry(5, 20, 14), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, fog: false }), -45, 55, -90, null, false);
{ const n = 400, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const th = rnd(0, Math.PI * 2), ph = rnd(0.15, 1.3), r = 120; pos[i * 3] = Math.cos(th) * Math.sin(ph) * r + 8; pos[i * 3 + 1] = Math.cos(ph) * r; pos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r + 5; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xaab8ff, size: 1.6, sizeAttenuation: false, fog: false }))); }

/* ============ 空・月のにじみ・雲・雨・遠くの家 ============ */
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {},
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 top = vec3(0.012, 0.02, 0.05); vec3 hor = vec3(0.07, 0.09, 0.16); vec3 c = mix(hor, top, pow(clamp(h, 0.0, 1.0), 0.45)); gl_FragColor = vec4(c, 1.0); }' });
const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 16, 12), skyMat); sky.renderOrder = -10; scene.add(sky);
{ const mc = document.createElement('canvas'); mc.width = mc.height = 128; const x = mc.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(225,235,255,0.95)'); gr.addColorStop(0.12, 'rgba(190,205,255,0.4)'); gr.addColorStop(1, 'rgba(120,150,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(mc), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); halo.position.copy(moon.position); halo.scale.set(80, 80, 1); scene.add(halo); }
const clouds = [];
{ const cc = document.createElement('canvas'); cc.width = cc.height = 256; const x = cc.getContext('2d');
  for (let i = 0; i < 70; i++) { const gx = rnd(30, 226), gy = rnd(60, 196), r = rnd(20, 62), gr = x.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, 'rgba(255,255,255,0.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); }
  const ct = new THREE.CanvasTexture(cc);
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(170, 90), new THREE.MeshBasicMaterial({ map: ct, transparent: true, opacity: 0.6, depthWrite: false, fog: false, color: 0x5a6a90 })); m.rotation.x = Math.PI / 2; m.rotation.z = rnd(0, 3); m.position.set(rnd(-130, 150), 85 + rnd(0, 25), rnd(-130, 100)); scene.add(m); clouds.push(m); } }
// 雨
const RN = 2400, rp = new Float32Array(RN * 6), rvel = [];
const rainSpot = () => { let x, z; do { x = rnd(-18, 42); z = rnd(-22, 36); } while (x > -0.5 && x < 16.5 && z > -0.5 && z < 10.5); return [x, z]; };
for (let i = 0; i < RN; i++) { const [x, z] = rainSpot(), y = rnd(0, 18); rp[i * 6] = x; rp[i * 6 + 1] = y; rp[i * 6 + 2] = z; rp[i * 6 + 3] = x - 0.05; rp[i * 6 + 4] = y - 0.75; rp[i * 6 + 5] = z; rvel.push(rnd(15, 21)); }
const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x9ab0d8, transparent: true, opacity: 0.3, depthWrite: false })); rain.frustumCulled = false; scene.add(rain);
// 遠くの家並み（窓あかり）
{ const houseM = plain(0x14171e, 1), litM = new THREE.MeshBasicMaterial({ color: 0xffc878 });
  const hs = [[-30, -34, 9, 6, 6], [-14, -40, 11, 7, 7], [4, -38, 8, 5, 5.5], [48, -20, 10, 8, 6], [50, 8, 9, 7, 5.5], [52, 30, 12, 8, 6.5], [-26, 28, 10, 7, 6], [-8, 36, 9, 6, 5.5], [14, 40, 11, 7, 6], [34, 38, 9, 6, 5.5]];
  hs.forEach(h => { addBox(h[0] - h[2] / 2, h[0] + h[2] / 2, h[1] - h[3] / 2, h[1] + h[3] / 2, 0, h[4], houseM, false); if (Math.random() < 0.7) { const p = mesh(new THREE.PlaneGeometry(1.2, 0.9), litM, h[0] + rnd(-2, 2), 2.2, h[1] + h[3] / 2 + 0.02, null, false); } }); }
for (let z = -40; z < 50; z += 22) { cyl(25.6, 3.4, z, 0.1, 6.8, plain(0x2a2018, 1), 6); addC(25.6, 6.3, z, 0.1, 0.1, 2.2, plain(0x2a2018, 1)); }   // 電柱
function envUpdate(t, dt) {
  const pos = rg.attributes.position.array;
  for (let i = 0; i < RN; i++) { const d = rvel[i] * dt; pos[i * 6 + 1] -= d; pos[i * 6 + 4] -= d; if (pos[i * 6 + 4] < 0) { const [x, z] = rainSpot(), y = 17 + rnd(0, 3); pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z; pos[i * 6 + 3] = x - 0.05; pos[i * 6 + 4] = y - 0.75; pos[i * 6 + 5] = z; } }
  rg.attributes.position.needsUpdate = true;
  for (const c of clouds) { c.position.x += 1.4 * dt; if (c.position.x > 160) c.position.x = -160; }
}

/* ============ 人物（実行役・子ども）：関節つき・変種あり ============ */
function makeIntruder(kid) {
  const g = new THREE.Group();
  const cl = (hex, r, o) => new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: r || 0.9 }, o || {}));
  const mTop = cl(kid ? 0x3a6aa0 : 0x1a1a20, 1), mPants = cl(kid ? 0x2a3550 : 0x101014, 1), mSkin = cl(0xc89878, 0.85), mGlove = cl(kid ? 0xc89878 : 0x0a0a0c, 0.85), mBoot = cl(kid ? 0xd0d0d0 : 0x0d0d0d, 0.8);
  const mMask = cl(0xdddddd, 0.5, { emissive: 0x555555 }), mDark = cl(0x0a0a0d), mRed = cl(0xb02020, 0.7, { emissive: 0x200404 });
  const add = (geo, m, x, y, z, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; (parent || g).add(o); return o; };
  const pivot = (x, y, z, parent) => { const p = new THREE.Group(); p.position.set(x, y, z); (parent || g).add(p); return p; };
  const hips = pivot(0, 0.95, 0), torso = pivot(0, 0, 0, hips);
  add(new THREE.BoxGeometry(0.46, 0.6, 0.26), mTop, 0, 0.3, 0, torso); add(new THREE.BoxGeometry(0.49, 0.14, 0.29), mTop, 0, 0.03, 0, torso);
  const pack = add(new THREE.BoxGeometry(0.3, 0.38, 0.13), cl(kid ? 0xd0a030 : 0x16181c), 0, 0.32, -0.2, torso);
  const neck = pivot(0, 0.6, 0, torso), head = pivot(0, 0.14, 0, neck);
  add(new THREE.SphereGeometry(0.13, 14, 12), mSkin, 0, 0, 0, head);
  const V = {};
  V.hood = add(new THREE.SphereGeometry(0.155, 14, 12), mTop, 0, 0.01, -0.012, head); V.hood.scale.set(1, 1.05, 1.1);
  V.mask = add(new THREE.BoxGeometry(0.17, 0.2, 0.03), mMask, 0, -0.012, 0.135, head);
  V.bala = add(new THREE.SphereGeometry(0.142, 14, 12), mDark, 0, 0, 0, head);
  V.eye = new THREE.Group(); head.add(V.eye); add(new THREE.BoxGeometry(0.17, 0.05, 0.02), mSkin, 0, 0.02, 0.128, V.eye); add(new THREE.BoxGeometry(0.03, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff }), -0.04, 0.02, 0.14, V.eye); add(new THREE.BoxGeometry(0.03, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.04, 0.02, 0.14, V.eye);
  V.cap = new THREE.Group(); head.add(V.cap); add(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 14), mTop, 0, 0.1, 0, V.cap); add(new THREE.BoxGeometry(0.2, 0.015, 0.12), mTop, 0, 0.075, 0.15, V.cap);
  V.band = add(new THREE.BoxGeometry(0.175, 0.085, 0.032), mRed, 0, -0.06, 0.128, head);
  V.gas = new THREE.Group(); head.add(V.gas); add(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 12), mDark, 0, -0.04, 0.17, V.gas).rotation.x = Math.PI / 2; add(new THREE.SphereGeometry(0.035, 8, 8), cl(0x88aacc, 0.2, { emissive: 0x112233 }), -0.055, 0.03, 0.135, V.gas); add(new THREE.SphereGeometry(0.035, 8, 8), cl(0x88aacc, 0.2, { emissive: 0x112233 }), 0.055, 0.03, 0.135, V.gas);
  V.glass = add(new THREE.BoxGeometry(0.18, 0.04, 0.03), mDark, 0, 0.02, 0.13, head);
  V.hair = add(new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), cl(kid ? 0x2a1c14 : 0x15100c, 0.9), 0, 0.03, -0.015, head);
  const arm = side => { const sh = pivot(side * 0.29, 0.55, 0, torso); add(new THREE.BoxGeometry(0.11, 0.3, 0.11), mTop, 0, -0.15, 0, sh); const el = pivot(0, -0.3, 0, sh); add(new THREE.BoxGeometry(0.1, 0.28, 0.1), mTop, 0, -0.14, 0, el); add(new THREE.BoxGeometry(0.105, 0.1, 0.11), mGlove, 0, -0.32, 0, el); return { sh, el }; };
  const leg = side => { const hp = pivot(side * 0.12, 0, 0, hips); add(new THREE.BoxGeometry(0.17, 0.46, 0.18), mPants, 0, -0.23, 0, hp); const kn = pivot(0, -0.46, 0, hp); add(new THREE.BoxGeometry(0.15, 0.42, 0.16), mPants, 0, -0.21, 0, kn); add(new THREE.BoxGeometry(0.17, 0.1, 0.3), mBoot, 0, -0.45, 0.05, kn); return { hp, kn }; };
  const armL = arm(-1), armR = arm(1), legL = leg(-1), legR = leg(1);
  V.band2 = add(new THREE.BoxGeometry(0.115, 0.07, 0.115), mRed, 0, -0.08, 0, armL.sh);
  let sp = null;
  if (!kid) {
    const bar = add(new THREE.BoxGeometry(0.035, 0.035, 0.6), cl(0x8a8e94, 0.4, { metalness: 0.7 }), 0, -0.34, 0.22, armL.el); add(new THREE.BoxGeometry(0.035, 0.1, 0.035), cl(0x8a8e94, 0.4, { metalness: 0.7 }), 0, -0.3, 0.5, armL.el);
    add(new THREE.CylinderGeometry(0.035, 0.04, 0.2, 8), cl(0x333338, 0.5, { metalness: 0.5 }), 0, -0.34, 0.1, armR.el).rotation.x = Math.PI / 2; add(new THREE.CircleGeometry(0.035, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c0 }), 0, -0.34, 0.205, armR.el);
    sp = new THREE.SpotLight(0xfff0c8, 0, 17, 0.42, 0.5, 1.2); sp.position.set(0.32, 1.35, 0.4); g.add(sp); sp.target.position.set(0.32, 0.55, 6); g.add(sp.target);
    sp.castShadow = true; sp.shadow.mapSize.set(512, 512); sp.shadow.bias = -0.0008;
  } else { g.scale.setScalar(0.85); }
  g.visible = !!kid; scene.add(g);
  const slot = { g, sp, parts: { hips, torso, neck, head, armL, armR, legL, legR, V, pack }, phase: 0, t: 0, used: false, mats: { top: mTop, pants: mPants } };
  slot.setVariant = v => {
    const set = (k, on) => { if (V[k]) V[k].visible = on; };
    ['hood', 'mask', 'bala', 'eye', 'cap', 'band', 'gas', 'glass', 'hair', 'band2'].forEach(k => set(k, false));
    if (kid) { set('hair', true); return; }
    const tops = [0x15151a, 0x1e2024, 0x2e3036, 0x343826, 0x2a1814];
    mTop.color.setHex(tops[v % 5]); mPants.color.setHex(v === 3 ? 0x2a2c20 : 0x101014);
    if (v === 0) { set('hood', true); set('mask', true); }
    else if (v === 1) { set('bala', true); set('eye', true); set('cap', true); }
    else if (v === 2) { set('hood', true); set('band', true); }
    else if (v === 3) { set('hood', true); set('gas', true); }
    else { set('hair', true); set('glass', true); set('band2', true); }
  };
  slot.setVariant(0);
  return slot;
}
function animIntruder(s, mode, dt) {
  const p = s.parts; s.t += dt; const k = Math.min(1, dt * 9), ease = (o, key, tg) => { o[key] += (tg - o[key]) * k; };
  let sp = 0, amp = 0, lean = 0.02, crouch = 0, headY = 0, armLx = 0, elL = -0.1, armRx = -1.15, elR = -0.4, torsoZ = 0;
  switch (mode) {
    case 'walk': sp = 7; amp = 0.55; lean = 0.05; headY = Math.sin(s.t * 0.8) * 0.2; break;
    case 'run': sp = 12; amp = 0.95; lean = 0.34; elL = -1.1; armRx = -1.0; break;
    case 'creep': sp = 4.5; amp = 0.33; lean = 0.3; crouch = 1; headY = Math.sin(s.t * 1.3) * 0.7; break;
    case 'look': lean = 0.06; headY = Math.sin(s.t * 0.9) * 1.0; armRx = -1.15 + Math.sin(s.t * 0.9) * 0.15; break;
    case 'pry': lean = 0.2 + Math.sin(s.t * 8) * 0.07; armLx = -1.15 + Math.sin(s.t * 8) * 0.4; elL = -0.55; armRx = -1.45; elR = -0.2; headY = 0; break;
    case 'brace': lean = 0.3 + Math.sin(s.t * 9) * 0.06; armLx = -1.45; armRx = -1.45; elL = -0.25; elR = -0.25; crouch = 0.4; break;
    case 'slip': lean = -0.3; break;
    default: headY = Math.sin(s.t * 0.5) * 0.25; armLx = Math.sin(s.t * 1.2) * 0.04;
  }
  if (sp) s.phase += dt * sp;
  const sw = sp ? Math.sin(s.phase) * amp : 0, hipsY = 0.95 - 0.13 * crouch;
  ease(p.hips.position, 'y', hipsY);
  ease(p.legL.hp.rotation, 'x', -sw - 0.65 * crouch); ease(p.legR.hp.rotation, 'x', sw - 0.65 * crouch);
  ease(p.legL.kn.rotation, 'x', Math.max(0, sw) * 0.9 + 1.2 * crouch); ease(p.legR.kn.rotation, 'x', Math.max(0, -sw) * 0.9 + 1.2 * crouch);
  ease(p.armL.sh.rotation, 'x', armLx + (sp ? sw * 0.9 : 0)); ease(p.armL.el.rotation, 'x', elL);
  ease(p.armR.sh.rotation, 'x', armRx + (sp ? Math.sin(s.phase * 2) * 0.04 : 0)); ease(p.armR.el.rotation, 'x', elR);
  ease(p.torso.rotation, 'x', lean); ease(p.torso.rotation, 'z', sp ? Math.sin(s.phase) * 0.04 : torsoZ);
  ease(p.neck.rotation, 'y', headY); ease(p.neck.rotation, 'x', -lean * 0.6);
  s.g.position.y = sp ? Math.abs(Math.sin(s.phase)) * 0.025 : 0;
}

/* ============ 一人称の腕（懐中電灯・消火器・つっかえ棒） ============ */
function makeFP() {
  const g = new THREE.Group(); camera.add(g);
  const fm = (hex, r, o) => new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: r || 0.85, depthTest: false, emissive: 0x0a0a0a }, o || {}));
  const sleeve = fm(0x3a4048), skin = fm(0xe0b090, 0.7), red = fm(0xcc2222, 0.4, { emissive: 0x330000 }), metal = fm(0x8a8e94, 0.4, { metalness: 0.6 }), wood = fm(0x9a7448, 0.8), dark = fm(0x222226, 0.5);
  const lens = new THREE.MeshBasicMaterial({ color: 0xfff2c0, depthTest: false });
  const part = (geo, m, x, y, z, p) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.renderOrder = 999; o.frustumCulled = false; (p || g).add(o); return o; };
  const mkArm = side => { const a = new THREE.Group(); a.position.set(side * 0.3, -0.36, -0.45); g.add(a); part(new THREE.BoxGeometry(0.075, 0.075, 0.28), sleeve, 0, 0, 0.0, a); part(new THREE.SphereGeometry(0.048, 10, 8), skin, 0, 0, -0.17, a); return a; };
  const R = mkArm(1), Lf = mkArm(-1);
  const ext = new THREE.Group(); R.add(ext); ext.position.set(0.02, -0.07, -0.2); ext.scale.setScalar(0.62); part(new THREE.CylinderGeometry(0.055, 0.055, 0.3, 12), red, 0, 0.1, 0, ext); part(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 8), dark, 0, 0.27, 0, ext); const hose = part(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 6), dark, 0, 0.3, -0.12, ext); hose.rotation.x = Math.PI / 2 + 0.3;
  ext.rotation.x = -0.3;
  const fl = new THREE.Group(); Lf.add(fl); fl.position.set(0, -0.01, -0.2); part(new THREE.CylinderGeometry(0.035, 0.04, 0.2, 10), dark, 0, 0, -0.06, fl).rotation.x = Math.PI / 2; const lenS = part(new THREE.CircleGeometry(0.034, 10), lens, 0, 0, -0.165, fl);
  const plank = new THREE.Group(); g.add(plank); part(new THREE.BoxGeometry(0.95, 0.12, 0.035), wood, 0, 0, 0, plank); part(new THREE.BoxGeometry(0.05, 0.13, 0.04), metal, -0.35, 0, 0, plank); part(new THREE.BoxGeometry(0.05, 0.13, 0.04), metal, 0.35, 0, 0, plank); plank.visible = false;
  const fp = { g, t: 0 };
  fp.update = (st, dt) => {
    fp.t += dt; g.visible = st.show; if (!st.show) return;
    const bob = st.moving ? Math.sin(fp.t * (st.run ? 12 : 7)) : 0, a = st.moving ? (st.run ? 0.03 : 0.015) : 0.004 * Math.sin(fp.t * 1.6);
    R.position.set(0.3, -0.36 + bob * a, -0.45); Lf.position.set(-0.3, -0.36 - bob * a, -0.45); R.rotation.set(0, 0, 0); Lf.rotation.set(0, 0, 0);
    ext.visible = st.ext > 0; fl.visible = st.fl; lenS.visible = st.fl;
    Lf.rotation.x = st.fl ? 0.25 : -0.15; Lf.position.y += st.fl ? 0.06 : -0.02;
    if (st.atk > 0) { const u = st.atk; R.rotation.x = 0.45 * Math.sin(u * Math.PI); R.position.z = -0.42 - 0.1 * Math.sin(u * Math.PI); R.position.y += 0.1; ext.rotation.x = -0.1; }
    else ext.rotation.x = -0.3 + (st.run ? 0.05 * bob : 0);
    plank.visible = st.brace >= 0;
    if (st.brace >= 0) {
      const u = st.brace; // 0..1: 持ち上げる→窓へ押しつける
      const lift = Math.min(1, u / 0.35), slam = Math.max(0, (u - 0.45) / 0.35);
      plank.position.set(0, -0.28 + 0.34 * lift - 0.02 * slam, -0.55 - 0.45 * slam); plank.rotation.set(0, 0, 0.08 * (1 - lift) + 0.5 * (1 - slam) * lift * 0 );
      R.position.set(0.5, -0.24 + 0.16 * lift, -0.5 - 0.3 * slam); Lf.position.set(-0.5, -0.24 + 0.16 * lift, -0.5 - 0.3 * slam); R.rotation.set(0.1, -0.25, 0); Lf.rotation.set(0.1, 0.25, 0);
      ext.visible = false; fl.visible = false;
    }
  };
  return fp;
}
const fpRig = makeFP();

/* ============ バリケード（補強したときに見える） ============ */
function placeBar(e) {
  if (e.bar) { e.bar.visible = true; return e.bar; }
  const g = new THREE.Group(); const hz = e.nz !== 0, ox = -e.nx * 0.2, oz = -e.nz * 0.2;
  g.position.set(e.x + ox, 0, e.z + oz); g.rotation.y = hz ? 0 : Math.PI / 2; scene.add(g);
  const wood = M.wood, nailM = M.metal;
  const plank = (y, ry, rz, len) => { const m = mesh(new THREE.BoxGeometry(len, 0.13, 0.045), wood, 0, y, 0, g); m.rotation.z = rz; m.rotation.y = ry; return m; };
  if (e.kind === 'win') { plank(1.15, 0, 0.42, 1.5); plank(1.15, 0, -0.42, 1.5); plank(1.4, 0, 0, 1.4); plank(0.95, 0, 0, 1.4); }
  else { plank(1.0, 0, 0, 1.55); plank(1.55, 0, 0, 1.55); mesh(new THREE.BoxGeometry(0.05, 1.6, 0.06), wood, 0.58, 1.0, 0, g); mesh(new THREE.BoxGeometry(0.05, 1.6, 0.06), wood, -0.58, 1.0, 0, g); const chair = mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), M.furn, 0.1, 0.25, -0.35, g); }
  for (const [x, y] of [[-0.6, 1.15], [0.6, 1.15], [0, 1.4], [0, 0.95]]) mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 6), nailM, x, y, 0.03, g).rotation.x = Math.PI / 2;
  e.bar = g; return g;
}

/* ============ 毎フレームの演出 ============ */
function updateWorld(t, dt, policeOn) {
  envUpdate(t, dt);
  for (const id in ROOMS) {
    const r = ROOMS[id];
    let lv = r.on ? 1 : 0;
    if (r.on && r.flick > 0) { r.flick -= dt; lv = Math.random() < 0.5 ? 0.15 : 1; }
    else if (r.on && Math.random() < 0.003) lv = 0.6;
    r.level += (lv - r.level) * Math.min(1, dt * 30);
    r.light.intensity = 1.4 * r.level; r.lampMat.emissiveIntensity = 2.2 * r.level;
  }
  const fl = 0.75 + 0.25 * Math.sin(t * 11) * Math.sin(t * 3.7) + (Math.random() < 0.03 ? 0.3 : 0);
  M.tv.emissiveIntensity = fl; if (tvLight) tvLight.intensity = 0.55 * fl; M.pc.emissiveIntensity = 0.7 + 0.1 * Math.sin(t * 5);
  pcar.visible = !!policeOn; const sr = policeOn ? Math.floor(t * 3) % 2 : -1;
  siren.color.setHex(sr ? 0x2040ff : 0xff2020); siren.intensity = sr >= 0 ? 1.6 : 0; barR.color.setHex(sr === 0 ? 0xff2020 : 0x300808); barB.color.setHex(sr === 1 ? 0x2040ff : 0x080818);
}

window.WORLD = { renderFrame, fp: fpRig, placeBar, layout: L, setClock, hemi, STORE, renderer, scene, camera, M, cols, walls, ROOMS, ENT, roomAt, setRoomOn, addBox, addC, WALL_H, GAP, WT, makeIntruder, animIntruder, updateWorld, mesh };
})();
