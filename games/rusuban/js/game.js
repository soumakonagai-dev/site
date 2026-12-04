'use strict';
/* るすばん（試作）: 1階だけの家・1夜・実行役の侵入・隠れる・反撃・証拠・結末分岐 */
(function () {
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerpAng = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };
const HK = {};                   // roles.js（家・役の選択、親モード）が差しこむ入り口
let PREP = 105;                 // 夜のはじめの「戸締りの時間」(秒)
const SAVEKEY = 'rusuban_save_v1';
const NIGHT_LEN = 720;            // 21:00→6:00 を現実の720秒(12分)で

/* ============ 見た目は world.js ============ */
const { layout: LAY, setClock, hemi, STORE, renderer, scene, camera, M, cols, walls, ROOMS, ENT, roomAt, setRoomOn, WALL_H, GAP, WT, makeIntruder, animIntruder, updateWorld, renderFrame, fp: fpRig, placeBar } = window.WORLD;

/* ============ ナビ（部屋の中心と戸口を結ぶ） ============ */
const nodes = {};
const N = (n, x, z) => { nodes[n] = { n, x, z, adj: [] }; };
const link = (a, b) => { nodes[a].adj.push(b); nodes[b].adj.push(a); };
for (const id in ROOMS) N(id, ROOMS[id].cx, ROOMS[id].cz);
LAY.doors.forEach((d, i) => { N('d' + i, d[2], d[3]); link(d[0], 'd' + i); link('d' + i, d[1]); });
ENT.forEach(e => { N('in' + e.i, e.inX, e.inZ); link('in' + e.i, e.room); });
function bfs(a, b) {
  const prev = { [a]: null }, q = [a];
  while (q.length) { const c = q.shift(); if (c === b) break; for (const n of nodes[c].adj) if (!(n in prev)) { prev[n] = c; q.push(n); } }
  const out = []; for (let c = b; c; c = prev[c]) out.unshift(c); return out;
}
function nearestNode(x, z) {
  let best = null, bd = 1e9;
  for (const k in nodes) { const n = nodes[k]; const d = Math.hypot(n.x - x, n.z - z); if (d < bd && los(x, z, n.x, n.z)) { bd = d; best = k; } }
  return best || 'H';
}
function pathFrom(x, z, to) { return bfs(nearestNode(x, z), to).map(k => ({ x: nodes[k].x, z: nodes[k].z })); }

/* ============ 当たり判定・視線 ============ */
function resolve(x, z, r, pl) {
  for (let k = 0; k < 2; k++) for (const c of cols) {
    if (c.off || (c.fence && !pl)) continue;
    const cx = clamp(x, c.x0, c.x1), cz = clamp(z, c.z0, c.z1), dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      if (d2 > 1e-8) { const d = Math.sqrt(d2); x = cx + dx / d * r; z = cz + dz / d * r; }
      else { const l = x - c.x0, rr = c.x1 - x, t = z - c.z0, b = c.z1 - z, m = Math.min(l, rr, t, b); if (m === l) x = c.x0 - r; else if (m === rr) x = c.x1 + r; else if (m === t) z = c.z0 - r; else z = c.z1 + r; }
    }
  }
  return [x, z];
}
function segBox(ax, az, bx, bz, c) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
  for (const [p, q, lo, hi] of [[ax, dx, c.x0, c.x1], [az, dz, c.z0, c.z1]]) {
    if (Math.abs(q) < 1e-9) { if (p < lo || p > hi) return false; }
    else { let a = (lo - p) / q, b = (hi - p) / q; if (a > b) { const t = a; a = b; b = t; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false; }
  }
  return true;
}
function los(ax, az, bx, bz) { for (const c of walls) if (segBox(ax, az, bx, bz, c)) return false; return true; }

/* ============ 隠れ場所・拾い物 ============ */
const SPOTS = LAY.spots.map(s => Object.assign({ known: 0 }, s));
const pickups = [];
function addPickup(type, x, z) {
  const mat = type === 'ext' ? M.ext : type === 'marble' ? M.marble : M.phone;
  const geo = type === 'ext' ? new THREE.CylinderGeometry(0.07, 0.07, 0.4, 10) : new THREE.BoxGeometry(0.16, 0.05, 0.3);
  const m = new THREE.Mesh(geo, mat); m.position.set(x, type === 'ext' ? 0.2 : 0.03, z); scene.add(m);
  const label = type === 'ext' ? '消火器' : type === 'marble' ? 'ビー玉' : '落ちているスマホ';
  const k = { type, x, z, mesh: m, label }; pickups.push(k); return k;
}
LAY.pickups.forEach(p => addPickup(p[0], p[1], p[2]));
const marbles = [];

/* ============ 音（WebAudio合成） ============ */
let AC = null, master = null, noiseBuf = null;
function initAudio() {
  if (AC) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.85; master.connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const hum = AC.createOscillator(), hg = AC.createGain(); hum.frequency.value = 50; hg.gain.value = 0.018; hum.connect(hg); hg.connect(master); hum.start();
    const hum2 = AC.createOscillator(), hg2 = AC.createGain(); hum2.frequency.value = 100; hg2.gain.value = 0.006; hum2.connect(hg2); hg2.connect(master); hum2.start();
    const rn = AC.createBufferSource(); rn.buffer = noiseBuf; rn.loop = true; const rf = AC.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 2600; rf.Q.value = 0.4; const rgn = AC.createGain(); rgn.gain.value = 0.05; rn.connect(rf); rf.connect(rgn); rgn.connect(master); rn.start();
  } catch (e) { AC = null; }
}
function chain(node, pan, vol) {
  const g = AC.createGain(); g.gain.value = vol; node.connect(g); let t = g;
  if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); t = p; }
  t.connect(master);
}
function nz(dur, o) {
  if (!AC) return; o = Object.assign({ f: 800, q: 1, type: 'lowpass', g: 0.3, pan: 0, vol: 1, att: 0.004 }, o);
  const t = AC.currentTime, s = AC.createBufferSource(); s.buffer = noiseBuf;
  const f = AC.createBiquadFilter(); f.type = o.type; f.frequency.value = o.f; f.Q.value = o.q;
  const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.g, t + o.att); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f); f.connect(g); chain(g, o.pan, o.vol); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function tone(freq, dur, g, o) {
  if (!AC) return; o = Object.assign({ type: 'sine', pan: 0, vol: 1, slide: 0 }, o);
  const t = AC.currentTime, os = AC.createOscillator(); os.type = o.type; os.frequency.setValueAtTime(freq, t);
  if (o.slide) os.frequency.exponentialRampToValueAtTime(Math.max(20, freq + o.slide), t + dur);
  const gn = AC.createGain(); gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  os.connect(gn); chain(gn, o.pan, o.vol); os.start(t); os.stop(t + dur + 0.05);
}
// 位置つきの音：左右・距離・壁ごしのこもり
function sndAt(x, z, kind, vol = 1) {
  if (!AC) return;
  const L = HK.listener ? HK.listener() : P;
  const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz) || 0.01;
  const rx = Math.cos(L.yaw), rz = -Math.sin(L.yaw);
  const pan = (dx * rx + dz * rz) / d * Math.min(1, d / 2.5);
  const v = vol / (1 + d * 0.3), muff = los(x, z, L.x, L.z) ? 1 : 0.35;
  const o = { pan, vol: v * (muff < 1 ? 0.7 : 1) };
  switch (kind) {
    case 'step': nz(0.09, Object.assign({ f: 500 * muff + 120, g: 0.35 }, o)); break;
    case 'pry': nz(0.12, Object.assign({ type: 'bandpass', f: 2200 * muff + 300, q: 3, g: 0.5 }, o)); tone(180, 0.1, 0.12, o); break;
    case 'glass': nz(0.9, Object.assign({ type: 'highpass', f: 2500 * muff + 200, g: 0.55 }, o)); nz(0.4, Object.assign({ f: 700, g: 0.5 }, o)); break;
    case 'thud': tone(70, 0.25, 0.7, o); nz(0.2, Object.assign({ f: 300, g: 0.5 }, o)); break;
    case 'creak': tone(140, 0.7, 0.07, Object.assign({ type: 'sawtooth', slide: 50 }, o)); break;
    case 'radio': nz(0.5, Object.assign({ type: 'bandpass', f: 1500, q: 4, g: 0.12 }, o)); tone(900, 0.2, 0.025, Object.assign({ type: 'square' }, o)); break;
    case 'click': nz(0.03, Object.assign({ type: 'highpass', f: 3000, g: 0.4 }, o)); break;
    case 'knock': for (let i = 0; i < 3; i++) setTimeout(() => { tone(95, 0.22, 0.9, o); nz(0.12, Object.assign({ f: 420 * muff + 90, g: 0.9 }, o)); }, i * 330); break;
    case 'tap': nz(0.05, Object.assign({ type: 'bandpass', f: 2600 * muff + 400, q: 5, g: 0.35 }, o)); setTimeout(() => nz(0.05, Object.assign({ type: 'bandpass', f: 2400 * muff + 400, q: 5, g: 0.3 }, o)), 150); break;
    case 'rattle': for (let i = 0; i < 5; i++) setTimeout(() => nz(0.06, Object.assign({ type: 'bandpass', f: 1700 * muff + 250, q: 4, g: 0.5 }, o)), i * 90); break;
    case 'bark': tone(520, 0.16, 0.5, Object.assign({ type: 'sawtooth', slide: -230 }, o)); setTimeout(() => tone(500, 0.18, 0.5, Object.assign({ type: 'sawtooth', slide: -240 }, o)), 260); nz(0.14, Object.assign({ f: 900, g: 0.25 }, o)); break;
    case 'whisper': nz(0.7, Object.assign({ type: 'bandpass', f: 3200 * muff + 400, q: 1.2, g: 0.07, att: 0.25 }, o)); break;
  }
}
const sndSelf = (kind) => sndAt(P.x, P.z, kind, 0.6);
function heartbeat() { tone(52, 0.14, 0.5, { slide: -8 }); setTimeout(() => tone(46, 0.14, 0.35, { slide: -8 }), 130); }

/* ============ プレイヤー ============ */
const P = { x: LAY.start.x, z: LAY.start.z, yaw: Math.PI, pitch: 0, h: 1.6, hidden: null, holding: false, breath: 100, crouch: false, fl: false,
  stam: 100, tired: false, ext: 2, marble: 3, evidence: 0, moving: false, run: false, stepT: 0, atkCD: 0, fear: 0 };
const G = { state: 'title', t: 0, fight: 0, hide: 0, police: false, policeT: 0, paused: false, phoneOpen: false, scoutSeen: 0,
  role: 'son', house: 'tanaka', night: 1, nf: 0, nh: 0, boIdx: 0, blackout: false, jammed: false, spawnT: 70, bell: null, bellsDone: 0, nextBell: 250, braceN: 0, spawned: 0, scoutsDone: 0, msgIdx: 0, hbT: 0, creakT: 20, radioT: 8, scoreTick: 0 };
const keys = {};
const spot = new THREE.SpotLight(0xfff2d0, 0, 22, 0.5, 0.55, 1.2); camera.add(spot); camera.add(spot.target);
spot.position.set(0.1, -0.1, 0); spot.target.position.set(0, 0, -5);
spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0006;

/* ============ 実行役 ============ */
const pool = [];
for (let i = 0; i < 3; i++) pool.push(makeIntruder());
const intr = [];
const isOutside = () => P.x < -0.2 || P.x > 16.2 || P.z < -0.2 || P.z > 10.2;
function grabSlot() {
  let slot = pool.find(p => !p.used); if (slot) return slot;
  let far = null, fd = -1; for (const it of intr) { const d = Math.hypot(it.x - P.x, it.z - P.z); if (d > fd) { fd = d; far = it; } }
  if (!far) return null; const sl = far.slot; releaseIt(far); return sl;
}
// 外に出たとき、うしろから追ってくる実行役
function spawnChaser() {
  const slot = grabSlot(); if (!slot) return null;
  const a = Math.atan2(P.z - STORE.z, P.x - STORE.x) + rnd(-1, 1);   // 行き先の反対がわから
  let x = P.x + Math.cos(a) * rnd(13, 17), z = P.z + Math.sin(a) * rnd(13, 17);
  x = clamp(x, -28, 68); z = clamp(z, -66, 38);
  slot.used = true; slot.g.visible = true; slot.sp.intensity = 1.0; slot.g.scale.setScalar(1); slot.setVariant(Math.floor(Math.random() * 4));
  const it = { slot, type: 'chaser', state: 'chase', x, z, h: 0, path: [], queue: [], linger: 0, alert: 1, entry: ENT[4], breakT: 0, noiseCD: 0, searchT: 0, spotted: true,
    knows: null, stepT: 0, slipT: 0, lastX: P.x, lastZ: P.z, loseT: 0, curItem: null, radioT: rnd(3, 8), visited: new Set() };
  it.h = Math.atan2(P.x - x, P.z - z); intr.push(it); sndAt(x, z, 'radio', 1.6); return it;
}
function spawn(type) {
  const slot = pool.find(p => !p.used); if (!slot) return null;
  let e;
  if (type === 'scout') { e = ENT[Math.floor(Math.random() * ENT.length)]; }
  else {
    // 明かりのついた部屋の入口をねらいやすい
    const w = ENT.map(x => (x.broken ? 1.5 : 1) * (ROOMS[x.room].on ? 3 : 1)); let s = w.reduce((a, b) => a + b), r = Math.random() * s; let i = 0;
    for (; i < w.length; i++) { r -= w[i]; if (r <= 0) break; } e = ENT[Math.min(i, ENT.length - 1)];
  }
  slot.used = true; slot.g.scale.setScalar(1); slot.setVariant(type === 'boss' ? 4 : Math.floor(Math.random() * 4));
  const it = { slot, type, state: 'approach', x: e.outX + e.nx * 11, z: e.outZ + e.nz * 11, h: 0, path: [], queue: [], linger: 0, alert: 0, entry: e,
    breakT: 0, noiseCD: 0, searchT: 0, spotted: false, knows: null, stepT: 0, slipT: 0, lastX: 0, lastZ: 0, loseT: 0, curItem: null, radioT: rnd(3, 8), visited: new Set() };
  it.hp = type === 'boss' ? 3 : 1; slot.g.scale.setScalar(type === 'boss' ? 1.15 : 1);
  slot.g.visible = true; slot.sp.intensity = 1.0;
  if (type === 'scout') {
    const list = ENT.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    it.path = []; list.forEach(en => it.path.push({ x: en.outX, z: en.outZ, en })); it.state = 'scout';
  } else it.path = [{ x: e.outX, z: e.outZ }, { x: e.brkX, z: e.brkZ }];
  it.h = Math.atan2(e.x - it.x, e.z - it.z);
  intr.push(it); return it;
}
function releaseIt(it) { it.slot.used = false; it.slot.g.visible = false; it.slot.sp.intensity = 0; intr.splice(intr.indexOf(it), 1); }

function stepMove(it, tx, tz, speed, dt) {
  const dx = tx - it.x, dz = tz - it.z, d = Math.hypot(dx, dz); if (d < 0.05) return true;
  const s = Math.min(d, speed * dt); const r = resolve(it.x + dx / d * s, it.z + dz / d * s, 0.28);
  it.x = r[0]; it.z = r[1]; it.h = lerpAng(it.h, Math.atan2(dx, dz), Math.min(1, dt * 8)); it.moving = true;
  return d <= s + 0.05;
}
function moveAlong(it, dt, speed) {
  while (it.path.length) { const p = it.path[0]; if (stepMove(it, p.x, p.z, speed, dt)) { it.path.shift(); if (p.en) { it.atEntry = p.en; return 'node'; } } else return false; }
  return true;
}
function nextTarget(it) {
  while (it.queue.length) {
    const q = it.queue.shift(); it.curItem = q;
    if (q.k === 'node') it.path = pathFrom(it.x, it.z, q.n);
    else if (q.k === 'spot') { it.path = pathFrom(it.x, it.z, q.s.room); it.path.push({ x: q.s.ix, z: q.s.iz }); }
    else if (q.k === 'pos') { it.path = pathFrom(it.x, it.z, nearestNode(q.x, q.z)); it.path.push({ x: q.x, z: q.z }); }
    return true;
  }
  return false;
}
function genSearch(it) {
  const names = ['W', 'K', 'L', 'S', 'H', 'B'].sort(() => Math.random() - 0.5), q = names.map(n => ({ k: 'node', n }));
  for (const s of SPOTS) {
    if (s.disabled) continue;
    const pr = Math.min(0.9, CFG.knownW * s.known);
    if (Math.random() < pr) q.unshift({ k: 'spot', s });
    else if (Math.random() < CFG.spotRand) q.splice(Math.floor(Math.random() * q.length), 0, { k: 'spot', s });
  }
  it.queue = q;
}
function onNoise(x, z, r) {
  r *= HK.noiseMul || 1;
  for (const it of intr) {
    if (it.noiseCD > 0 || !['search', 'enter', 'leave'].includes(it.state)) continue;
    const d = Math.hypot(it.x - x, it.z - z), eff = d * (los(it.x, it.z, x, z) ? 1 : 1.6);
    if (eff < r) { it.noiseCD = 4; it.state = 'search'; it.queue.unshift({ k: 'pos', x, z }); it.linger = 0; it.path = []; it.curItem = null; nextTarget(it); }
  }
}
function setFlee(it) {
  it.state = 'flee'; it.alert = 0; it.linger = 0;
  let best = null, bd = 1e9;
  for (const e of ENT) if (e.broken) { const d = Math.hypot(e.inX - it.x, e.inZ - it.z); if (d < bd) { bd = d; best = e; } }
  if (!best) best = ENT[Math.floor(Math.random() * ENT.length)];
  it.path = pathFrom(it.x, it.z, 'in' + best.i); it.path.push({ x: best.x, z: best.z }, { x: best.outX + best.nx * 10, z: best.outZ + best.nz * 10 });
  it.fleeEntry = best;
}
function seesPlayer(it) {
  if (P.hidden) return 0;
  const dx = P.x - it.x, dz = P.z - it.z, d = Math.hypot(dx, dz); if (d > 16) return 0;
  if (!los(it.x, it.z, P.x, P.z)) return 0;
  const cosA = (dx * Math.sin(it.h) + dz * Math.cos(it.h)) / (d || 1);
  const room = roomAt(P.x, P.z), lit = room && room.on;
  let range = 3.2, face = 0.3;
  if (P.fl) { range = 11; face = -1; } else if (lit) { range = 8.5; face = -0.2; }
  if (P.crouch && !P.fl && !lit) range *= 0.7;
  if (P.run) range *= 1.4;
  if (d < 1.6) return 1.5;
  if (cosA < face) return 0;
  return d < range ? 1 + (1 - d / range) * 2 : 0;
}
function updIntruder(it, dt) {
  it.moving = false; it.noiseCD -= dt;
  const dP = Math.hypot(P.x - it.x, P.z - it.z);
  if (it.slipT > 0) { it.slipT -= dt; it.slot.g.rotation.z = 1.3; if (it.slipT <= 0) it.slot.g.rotation.z = 0; return; }
  switch (it.state) {
    case 'scout': {
      if (it.linger > 0) {
        it.linger -= dt; if (it.atEntry) it.h = lerpAng(it.h, Math.atan2(-it.atEntry.nx, -it.atEntry.nz), dt * 3); if (it.atEntry && Math.random() < dt * 0.5) sndAt(it.atEntry.x, it.atEntry.z, 'tap', 1.1);
        const room = roomAt(P.x, P.z); const seen = !P.hidden && ((room && room.on) || P.fl) && dP < 14 && los(it.x, it.z, P.x, P.z);
        if (seen) { G.scoutSeen++; toast('外から、誰かに見られている…！', 'warn'); G.spawnT = Math.min(G.spawnT, 3); sndAt(it.x, it.z, 'radio', 1.2); it.state = 'flee'; it.path = [{ x: it.x + it.atEntry.nx * 14, z: it.z + it.atEntry.nz * 14 }]; it.leaving = true; }
        break;
      }
      const r = moveAlong(it, dt, 1.6);
      if (r === 'node') it.linger = 4.5; else if (r === true) { it.state = 'flee'; it.leaving = true; it.path = [{ x: it.x + 14, z: it.z - 14 }]; }
      break;
    }
    case 'approach': { if (moveAlong(it, dt, 2.4) === true) { it.state = 'break'; it.breakT = Math.max(3.5, 6.5 - 0.5 * G.night) * (it.entry.weak ? 0.5 : 1) + (it.entry.braced ? (it.entry.weak ? 4 : 9) : 0); it.pryT = 0; it.h = Math.atan2(-it.entry.nx, -it.entry.nz); } break; }
    case 'break': {
      if (it.entry.broken) { it.state = 'enter'; it.path = [{ x: it.entry.inX, z: it.entry.inZ }]; break; }
      it.breakT -= dt; it.pryT -= dt;
      if (it.pryT <= 0) { sndAt(it.entry.x, it.entry.z, it.entry.kind === 'door' ? 'rattle' : 'pry', 1.3); onNoise(it.entry.x, it.entry.z, 3); it.pryT = rnd(0.9, 1.6); }
      if (it.breakT <= 0) {
        const e = it.entry; e.broken = true; e.col.off = true; e.mesh.visible = false; if (e.bar) e.bar.visible = false;
        sndAt(e.x, e.z, 'glass', 1.6); toast('どこかで、ガラスの割れる音がした！', 'warn'); G.scoreTick++;
        it.state = 'enter'; it.path = [{ x: e.inX, z: e.inZ }];
      }
      break;
    }
    case 'enter': {
      if (moveAlong(it, dt, 2.2) === true) { it.state = 'search'; it.searchT = 0; genSearch(it); nextTarget(it); }
      vision(it, dt); break;
    }
    case 'search': {
      it.searchT += dt;
      if (it.linger > 0) {
        it.linger -= dt; it.h += Math.sin(G.t * 2 + it.x) * dt * 1.2;
        if (it.linger <= 0 && it.curItem && it.curItem.k === 'spot') {
          const s = it.curItem.s;
          if (P.hidden === s) {
            const caught = it.knows === s || Math.random() < (P.holding ? 0.12 : 0.5);
            if (caught) { die('隠れていたのを見つかった'); return; }
            if (!it.visited.has(s)) { it.visited.add(s); s.known++; G.hide++, G.nh++; toast('…やり過ごした。（相手はこの場所を覚えたかもしれない）', 'msg'); }
          }
        }
      } else {
        const r = moveAlong(it, dt, 1.8);
        if (r === true) { it.linger = rnd(1.6, 3.2); if (!it.queue.length) genSearch(it); const pending = it.queue.length; if (it.curItem && it.curItem.k === 'spot') { /* チェック中 */ } else { it.curItem = null; } if (!(it.curItem && it.curItem.k === 'spot')) { /* 次の目的地は linger 後 */ } it.needNext = true; }
      }
      if (it.linger <= 0 && it.needNext) { it.needNext = false; if (!nextTarget(it)) { genSearch(it); nextTarget(it); } }
      // 隠れている人の近くをうろうろ → 見つかるかも
      if (P.hidden && Math.hypot(P.hidden.hx - it.x, P.hidden.hz - it.z) < 1.7 && it.linger > 0) {
        const p = (P.holding ? 0.04 : 0.28) + 0.12 * P.hidden.known;
        if (Math.random() < p * dt) { die('隠れていたのを見つかった'); return; }
      }
      if (it.searchT > 85 && !it.spotted) { it.state = 'leave'; G.hide++, G.nh++; toast('「…留守か？ 引き上げるぞ」', 'msg'); it.leaving = true; setLeave(it); }
      vision(it, dt); break;
    }
    case 'chase': {
      if (isOutside() && !P.hidden) { it.lastX = P.x; it.lastZ = P.z; stepMove(it, P.x, P.z, it.type === 'chaser' ? 3.9 : 3.6, dt); if (dP < 0.85) { die('つかまった'); return; } break; }
      const s = seesPlayer(it);
      if (P.hidden) { // 隠れた所を見ていた → まっすぐそこへ
        if (it.knows) { it.path = [{ x: it.knows.ix, z: it.knows.iz }]; if (stepMove(it, it.knows.ix, it.knows.iz, 3.3, dt)) { die('隠れ場所を知られていた'); return; } break; }
      }
      if (s > 0 || los(it.x, it.z, P.x, P.z)) { it.loseT = 0; it.lastX = P.x; it.lastZ = P.z; stepMove(it, P.x, P.z, 3.35 + 0.08 * G.night, dt); }
      else {
        it.loseT += dt;
        if (!it.path.length) it.path = pathFrom(it.x, it.z, nearestNode(it.lastX, it.lastZ)).concat([{ x: it.lastX, z: it.lastZ }]);
        moveAlong(it, dt, 3.2);
        if (it.loseT > 4.5) { it.state = 'search'; it.searchT = 0; it.alert = 0; genSearch(it); it.queue.unshift({ k: 'pos', x: it.lastX, z: it.lastZ }); it.curItem = null; it.linger = 0; it.path = []; nextTarget(it); toast('見失ったようだ…まだ探している', 'msg'); }
      }
      if (!P.hidden && dP < 0.85) { die('つかまった'); return; }
      break;
    }
    case 'leave': { if (moveAlong(it, dt, 2.2) === true) {
      const le = ENT.filter(e => e.broken).sort((a, b) => Math.hypot(a.x - it.x, a.z - it.z) - Math.hypot(b.x - it.x, b.z - it.z))[0];
      if (le && G.dropped < 2 && Math.random() < 0.55) { G.dropped++; addPickup('phone', le.inX, le.inZ); toast('逃げ帰る実行役が、何かを落としていった…', 'msg'); }
      releaseIt(it); G.spawnT = Math.max(G.spawnT, spawnInterval() * 0.6); } else vision(it, dt); break; }
    case 'flee': {
      if (moveAlong(it, dt, 3.8) === true) { releaseIt(it); G.spawnT = Math.min(G.spawnT, spawnInterval()); }
      break;
    }
  }
  // 足音・無線
  if (it.moving) { it.stepT -= dt; if (it.stepT <= 0) { it.stepT = it.state === 'chase' ? 0.3 : 0.55; sndAt(it.x, it.z, 'step', 0.9); if (Math.random() < (HK.creakP || 0.06)) sndAt(it.x, it.z, 'creak', 1.0); } }
  { const rr = roomAt(it.x, it.z); if (rr && rr.on && it.state !== 'flee' && Math.random() < dt * 0.5) rr.flick = 0.35; }
  if (['search', 'enter', 'leave'].includes(it.state)) { it.radioT -= dt; if (it.radioT <= 0) { it.radioT = rnd(7, 15); sndAt(it.x, it.z, Math.random() < 0.5 ? 'whisper' : 'radio', 1); } }
}
function setLeave(it) {
  let best = null, bd = 1e9;
  for (const e of ENT) if (e.broken) { const d = Math.hypot(e.inX - it.x, e.inZ - it.z); if (d < bd) { bd = d; best = e; } }
  if (!best) { it.state = 'search'; return; }
  it.path = pathFrom(it.x, it.z, 'in' + best.i); it.path.push({ x: best.x, z: best.z }, { x: best.outX + best.nx * 10, z: best.outZ + best.nz * 10 });
}
function vision(it, dt) {
  const s = seesPlayer(it);
  if (s > 0) { it.alert += dt * s * 1.1; if (it.alert > P.fear) P.fearTarget = Math.max(P.fearTarget || 0, Math.min(1, it.alert)); }
  else it.alert = Math.max(0, it.alert - dt * 0.5);
  if (it.alert >= 1) {
    it.state = 'chase'; it.spotted = true; it.alert = 1; it.path = []; it.lastX = P.x; it.lastZ = P.z; it.loseT = 0;
    toast('見つかった！ 逃げろ！', 'warn'); sndAt(it.x, it.z, 'radio', 1.5); onAlertSound();
  }
}
function onAlertSound() { tone(220, 0.8, 0.07, { slide: -80 }); }

/* ============ 撃退・ビー玉・証拠 ============ */
const fx = [];
function attack() {
  if (P.hidden || P.atkCD > 0 || G.state !== 'play') return;
  if (P.ext <= 0) { toast('消火器がない…', 'msg'); P.atkCD = 0.5; return; }
  P.ext--; P.atkCD = 0.9; P.atkAnim = 0.6; nz(0.6, { type: 'highpass', f: 2500, g: 0.6 }); onNoise(P.x, P.z, 9);
  const fx_ = -Math.sin(P.yaw), fz_ = -Math.cos(P.yaw);
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
    m.position.set(P.x + fx_ * 0.5, 1.2, P.z + fz_ * 0.5); scene.add(m);
    fx.push({ m, vx: fx_ * rnd(3, 5) + rnd(-0.6, 0.6), vz: fz_ * rnd(3, 5) + rnd(-0.6, 0.6), vy: rnd(-0.2, 0.4), life: 0.55 });
  }
  for (const it of intr.slice()) {
    if (['flee'].includes(it.state)) continue;
    const dx = it.x - P.x, dz = it.z - P.z, d = Math.hypot(dx, dz);
    if (d < 3.4 && (dx * fx_ + dz * fz_) / (d || 1) > 0.75 && los(P.x, P.z, it.x, it.z)) repel(it);
  }
}
function repel(it) {
  if (it.type === 'scout') return;
  if (it.type === 'boss') {
    it.hp--; sndAt(it.x, it.z, 'thud', 1.2);
    if (it.hp > 0) { it.slipT = 2.0; toast('まとめ役は、まだ倒れない！（あと ' + it.hp + ' 回）', 'warn'); return; }
    G.fight++, G.nf++; toast('まとめ役がひるんで逃げていく！ 何かを落とした！', 'msg'); const bk = addPickup('phone', it.x, it.z); bk.value = 2; bk.label = '指示役につながるスマホ'; setFlee(it); return;
  }
  G.fight++, G.nf++; it.slot.g.rotation.z = 0; it.slipT = 0; toast('撃退した！ 相手はひるんで逃げていく', 'msg'); sndAt(it.x, it.z, 'thud', 1.2);
  if (G.dropped < 2 && Math.random() < 0.75) { G.dropped++; addPickup('phone', it.x, it.z); }
  setFlee(it);
}
G.dropped = 0;
function dropMarbles() {
  if (P.hidden || P.marble <= 0) return; P.marble--;
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M.marble); m.position.set(P.x, 0.06, P.z); scene.add(m);
  marbles.push({ x: P.x, z: P.z, m }); sndSelf('click'); onNoise(P.x, P.z, 3);
}

/* ============ 入力・操作 ============ */
function hide(s) { G.hidOnce = true; P.hidden = s; P.holding = false; P.x = s.hx; P.z = s.hz; P.yaw = s.look; P.pitch = 0; sndSelf('click');
  for (const it of intr) if (['chase', 'search'].includes(it.state) && Math.hypot(P.x - it.x, P.z - it.z) < 9 && los(it.x, it.z, s.ix, s.iz)) { if (it.state === 'chase' || Math.hypot(s.ix - it.x, s.iz - it.z) < 6) it.knows = s; }
  if (intr.some(i => i.knows === s)) toast('見られていたかもしれない…', 'warn'); }
function unhide() { const s = P.hidden; P.hidden = null; P.x = s.ix; P.z = s.iz; for (const it of intr) it.knows = null; }
function bellDieText() { const t = G.bell && G.bell.type; return t === 'police' ? '偽物の警察を、家に入れてしまった' : t === 'knock' ? '激しいノックに耐えきれず、ドアを開けてしまった' : '約束を破って、知らない人にドアを開けてしまった'; }
function startBrace(e) { if (P.act || P.hidden) return; P.act = { type: 'brace', t: 0, dur: 1.5, e, placed: false }; }
function braceDone(e) { e.braced = true; G.braceN = ENT.filter(x => x.braced).length; toast(e.name + 'を補強した（' + G.braceN + '/6）', 'msg'); for (const it of intr) if (it.entry === e && it.state === 'break') it.breakT += e.weak ? 4 : 9; }
function exitCandidate() {
  if (P.hidden) return null;
  for (const e of ENT) if (e.kind === 'door' && !e.broken && Math.hypot(e.inX - P.x, e.inZ - P.z) < 1.3) return e;
  return null;
}
function leaveHouse(e) {
  if (G.bell && e === ENT[4]) { die(bellDieText()); return; }
  e.broken = true; e.col.off = true; e.mesh.visible = false; if (e.bar) e.bar.visible = false; sndAt(e.x, e.z, 'thud', 1.1); onNoise(e.x, e.z, 9);
  toast('ドアを開けた。外は暗い…。東の門から、道へ逃げ切れ！', 'warn'); G.opened = true;
}
function interactCandidate() {
  if (P.act) return null;
  if (P.hidden) return { text: 'E: 出る　／　Space 長押し: 息を止める', act: unhide };
  let best = null, bd = 1e9; const c = (d, max, text, act) => { if (d < max && d < bd) { bd = d; best = { text, act }; } };
  { const ex = exitCandidate(); if (ex) c(Math.hypot(ex.inX - P.x, ex.inZ - P.z) - 0.4, 1.5, (ex.braced ? '' : 'E: ' + ex.name + 'を補強する　／　') + 'X: ドアを開けて外に出る（やくそく⑥）', () => { if (!ex.braced) startBrace(ex); }); }
  for (const s of SPOTS) if (!s.disabled) c(Math.hypot(s.ix - P.x, s.iz - P.z), 1.3, 'E: ' + s.name + 'に隠れる', () => hide(s));
  for (const e of ENT) if (!e.broken && !e.braced) c(Math.hypot(e.x - P.x, e.z - P.z), 1.5, 'E: ' + e.name + 'を補強する（つっかえ棒）', () => startBrace(e));
  if (G.bell) {
    c(Math.hypot(LAY.monitor.x - P.x, LAY.monitor.z - P.z), 1.5, 'E: インターホンのモニターを見る', () => { G.bell.checked = true; toast(G.bell.type === 'police' ? 'モニター：制服の男。「警察です、開けてください」…通報した警察は、まだ来ないはず。制服が、体に合っていない。' : G.bell.type === 'knock' ? 'モニター：…だれも映っていない。なのに、ドアは叩かれている。画面の外に、いる。' : 'モニター：帽子で顔を隠した男。「宅配でーす」…荷物を持っていない。', 'warn'); });
    c(Math.hypot(ENT[4].x - P.x, ENT[4].z - P.z), 1.6, 'E: ドアを開ける（やくそく：ぜったい開けない）', () => die(bellDieText()));
  }
  if (G.blackout) c(Math.hypot(LAY.breaker.x - P.x, LAY.breaker.z - P.z), 1.7, 'E: ブレーカーを上げる（停電を直す）', () => { G.blackout = false; toast('電気がもどった。', 'msg'); nz(0.2, { f: 500, g: 0.7 }); tone(110, 0.3, 0.4); onNoise(LAY.breaker.x, 9.5, 6); });
  for (const k of pickups) c(Math.hypot(k.x - P.x, k.z - P.z), 1.3, 'E: ' + k.label + 'を拾う', () => {
    scene.remove(k.mesh); pickups.splice(pickups.indexOf(k), 1); sndSelf('click');
    if (k.type === 'ext') { P.ext += 2; toast('消火器を拾った（+2）', 'msg'); } else if (k.type === 'marble') { P.marble += 3; toast('ビー玉を拾った（+3）', 'msg'); }
    else { const v = k.value || 1; P.evidence += v; toast((k.value ? '指示役につながるスマホを手に入れた！' : '実行役のスマホを拾った！') + '（証拠 ' + P.evidence + '/5）', 'msg'); addMsg('（スマホの履歴）', PHONE_LOG[Math.min(P.evidence - 1, PHONE_LOG.length - 1)], true); }
  });
  return best;
}
addEventListener('keydown', e => {
  if (G.state !== 'play') return;
  if (HK.key && HK.key(e)) return;
  keys[e.code] = true;
  if (e.code === 'Tab') { e.preventDefault(); togglePhone(); return; }
  if (G.paused) return;
  if (e.code === 'KeyE') { const c = interactCandidate(); if (c) c.act(); }
  else if (e.code === 'KeyF') { P.fl = !P.fl; sndSelf('click'); }
  else if (e.code === 'KeyL') { if (G.blackout) { toast('停電中だ…電気はつかない', 'warn'); return; } const r = roomAt(P.x, P.z); if (r && !P.hidden) { setRoomOn(r, !r.on); sndSelf('click'); onNoise(P.x, P.z, 4); } }
  else if (e.code === 'KeyX') { const en = exitCandidate(); if (en) leaveHouse(en); }
  else if (e.code === 'KeyP') callPolice();
  else if (e.code === 'KeyQ') dropMarbles();
  else if (e.code === 'KeyC') P.crouch = !P.crouch;
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('mousemove', e => {
  if (document.pointerLockElement !== $('c') || G.paused || P.dead) return;
  const lim = P.hidden ? 0.9 : 99; let yaw = P.yaw - e.movementX * 0.0022;
  if (P.hidden) yaw = P.hidden.look + clamp(((yaw - P.hidden.look + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI, -lim, lim);
  P.yaw = yaw; P.pitch = clamp(P.pitch - e.movementY * 0.0022, -1.2, 1.2);
});
$('c').addEventListener('mousedown', e => { if (G.state !== 'play' || HK.parent) return; if (document.pointerLockElement !== $('c') && !G.phoneOpen) { $('c').requestPointerLock && $('c').requestPointerLock(); return; } if (e.button === 0) attack(); });
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== $('c') && G.state === 'play' && !G.phoneOpen && !HK.parent) { G.paused = true; $('pause').style.display = 'flex'; }
});
$('resumebtn').onclick = () => { G.paused = false; $('pause').style.display = 'none'; $('c').requestPointerLock && $('c').requestPointerLock(); };
/* ---- はじめの会話：親が出かける前の「ぜったいのやくそく」 ---- */
let INTRO = [
  { who: '母', t: 'じゃあ、行ってくるね。5日間だけど、ひとりで大丈夫？' },
  { who: '父', t: 'ニュースは見ただろう。このへんで、強盗が続いている。…だから、これだけは<b>ぜったいに</b>守ってくれ。' },
  { rules: true },
  { who: '母', t: '何かあったら、すぐ電話してね。…いってきます。' },
  { who: '', t: '玄関のドアが閉まって、車の音が遠ざかっていった。', sfx: 'door' },
  { who: '', t: '20:55。しずまりかえった家。…隣の家に、パトカーが止まった。' },
];
const INTRO1 = INTRO;
let introI = -1, ruleI = 0;
function introNext() {
  if (G.state !== 'intro') return;
  const cur = INTRO[introI];
  if (cur && cur.rules && ruleI < RULES.length) { showRule(); return; }
  introI++;
  if (introI >= INTRO.length) { startGame(); return; }
  const st = INTRO[introI]; if (st.all) { st.rules = true; } $('rulebox').style.display = 'none'; $('introtext').style.display = 'block'; $('introname').style.display = st.who ? 'inline-block' : 'none';
  if (st.rules) { ruleI = 0; $('introname').style.display = 'none'; $('introtext').style.display = 'none'; $('rulebox').style.display = 'block'; $('rulelist').innerHTML = ''; showRule(); if (st.all) { while (ruleI < RULES.length) showRule(); } return; }
  $('introname').textContent = st.who; $('introtext').innerHTML = st.t;
  if (st.sfx === 'door') { nz(0.25, { f: 250, g: 0.9 }); tone(80, 0.3, 0.8); setTimeout(() => nz(1.2, { f: 400, g: 0.2 }), 400); }
}
function showRule() {
  const r = RULES[ruleI]; const d = document.createElement('div'); d.className = 'rule'; d.innerHTML = '<span class="no">' + '一二三四五六'[ruleI] + '</span><div><b>' + r[0] + '</b><small>' + r[1] + '</small></div>';
  $('rulelist').appendChild(d); ruleI++; tone(220, 0.15, 0.3, { type: 'square' }); nz(0.08, { f: 700, g: 0.3 });
  $('introhint').textContent = ruleI < RULES.length ? 'クリック／Enter で次の約束' : 'クリック／Enter で、わかったと答える';
}
const SAVE = loadSave(); let RETRY = null; try { RETRY = sessionStorage.getItem('rusuban_retry'); sessionStorage.removeItem('rusuban_retry'); } catch (e) {}
let PENDING = null; try { PENDING = JSON.parse(sessionStorage.getItem('rusuban_pending') || 'null'); } catch (e) { PENDING = null; }
if (PENDING && !SAVE) { RETRY = null; }
if (PENDING) { $('contbtn').style.display = 'inline-block'; $('contbtn').textContent = (PENDING.role === 'parent' ? '親として' : '息子・娘として') + '、' + (window.LAYOUTS[PENDING.house] || {}).name + 'に入る'; $('startbtn').style.display = 'none'; $('howtobtn').style.display = 'none'; }
else if (SAVE || RETRY) { $('contbtn').style.display = 'inline-block'; $('contbtn').textContent = RETRY ? 'もう一度（第' + (SAVE ? SAVE.night : 1) + '夜）' : 'つづきから（第' + SAVE.night + '夜）'; $('startbtn').textContent = '最初から'; }
function begin(mode, opts) {
  if (mode === 'new' && opts && opts.house !== LAY.id) { try { sessionStorage.setItem('rusuban_house', opts.house); sessionStorage.setItem('rusuban_pending', JSON.stringify(opts)); } catch (e) {} location.reload(); return; }
  try { sessionStorage.removeItem('rusuban_house'); sessionStorage.removeItem('rusuban_pending'); } catch (e) {}
  initAudio(); if (AC && AC.state === 'suspended') AC.resume();
  $('title').style.display = 'none'; if ($('select')) $('select').style.display = 'none';
  let rinfo = null; try { rinfo = RETRY ? JSON.parse(RETRY) : null; } catch (e) { rinfo = null; }
  if (mode === 'new') { clearSave(); G.role = opts.role; G.house = opts.house; applyNight(1); }
  else {
    const src = SAVE || rinfo || {}; G.role = src.role || 'son'; G.house = src.house || 'tanaka';
    if (SAVE) { G.hide = SAVE.hide; G.fight = SAVE.fight; P.evidence = SAVE.evidence; SPOTS.forEach((sp, i) => { sp.known = (SAVE.known || [])[i] || 0; }); }
    applyNight(SAVE ? SAVE.night : 1);
  }
  HK.setup && HK.setup(mode === 'new' ? null : SAVE);
  if (G.role === 'parent') { G.state = 'brief'; HK.brief(G.night, () => startGame()); return; }
  if (G.night > 1) INTRO = [{ who: '母（電話）', t: NIGHT_CALL[G.night] }, { rules: true, all: true }, { who: '', t: '第' + G.night + '夜。' + CFG.hint }];
  else INTRO = (HK.houseLabel ? [{ who: '', t: HK.houseLabel() }] : []).concat(INTRO1);
  if (mode === 'retry') { G.state = 'intro'; startGame(); return; }
  $('intro').style.display = 'flex'; G.state = 'intro'; introI = -1; introNext();
}
$('startbtn').onclick = () => { if (HK.openSelect) HK.openSelect(); else begin('new', { role: 'son', house: 'tanaka' }); };
$('contbtn').onclick = () => { if (PENDING) begin('new', PENDING); else begin(RETRY ? 'retry' : 'cont'); };
$('intro').addEventListener('mousedown', introNext);
addEventListener('keydown', e => { if (G.state === 'intro' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); introNext(); } });
function startGame() {
  $('intro').style.display = 'none'; G.state = 'play'; if (HK.parent) { HK.start && HK.start(); return; } try { $('c').requestPointerLock(); } catch (e) {}
  toast('夜のはじまり。まず、窓と玄関の戸締りを。', 'msg'); $('help').style.display = 'block'; setTimeout(() => { $('help').style.display = 'none'; }, 25000);
}
function togglePhone() {
  G.phoneOpen = !G.phoneOpen; $('phone').style.display = G.phoneOpen ? 'block' : 'none';
  if (G.phoneOpen) { document.exitPointerLock && document.exitPointerLock(); renderMsgs(); } else { try { $('c').requestPointerLock(); } catch (e) {} }
}
$('closephone').onclick = () => togglePhone();
const POLICE_ETA = 110, POLICE_MAX = 2, POLICE_SAFE = 100;
const policeBlocked = () => !!(G.police || G.t < (G.safeUntil || 0) || (G.policeCalls || 0) >= POLICE_MAX);
function policeLabel() {
  if (G.police) return '通報ずみ（到着まで ' + Math.ceil(G.policeT) + '秒）';
  if (G.t < (G.safeUntil || 0)) return '警察が来ている（いまは安全）';
  if ((G.policeCalls || 0) >= POLICE_MAX) return '今夜はもう通報できない';
  if (G.jammed) return '圏外（通報できない）';
  return '110番に通報する（あと ' + (POLICE_MAX - (G.policeCalls || 0)) + ' 回）';
}
function callPolice() {
  if (G.state !== 'play') return;
  if (G.police) { toast('もう通報ずみ。警察が向かっている。あと ' + Math.ceil(G.policeT) + ' 秒、見つからずに耐えよう', 'msg'); return; }
  if (G.t < (G.safeUntil || 0)) { toast('警察が来ている最中。いまは安全だ', 'msg'); return; }
  if ((G.policeCalls || 0) >= POLICE_MAX) { toast('今夜はもう2回通報した。これ以上は出動してもらえない…', 'warn'); return; }
  if (G.jammed) { toast('圏外だ…通報できない（電波を妨害されている）', 'warn'); return; }
  G.police = true; G.policeT = POLICE_ETA; G.policeCalls = (G.policeCalls || 0) + 1; G.pLit = false;
  addMsg('110番', '通報を受け付けました。到着まで約 ' + POLICE_ETA + ' 秒です。見つからないように、隠れて待ってください。', false);
  toast('110番した！ 警察が来るまで約' + POLICE_ETA + '秒。パトカーが来れば、実行役は逃げる。それまで隠れて耐えよう', 'msg'); tone(520, 0.3, 0.12);
}
$('call110').onclick = callPolice;

/* ============ メッセージ ============ */
const msgs = [];
function addMsg(from, text, unk) { if (HK.addMsg && HK.addMsg(from, text, unk)) return; const m = { from, text, unk: unk || from === '不明', time: fmtClock(540 * G.t / NIGHT_LEN) }; msgs.push(m); renderMsgs(); toast('📱 ' + from + 'からメッセージ', 'msg'); tone(880, 0.12, 0.06); }
function renderMsgs() { $('msgs').innerHTML = msgs.map(m => `<div class="${m.unk ? 'u' : ''}"><b>${m.from}　${m.time}</b>${m.text}</div>`).join(''); $('msgs').scrollTop = 1e6; }
const RULES = [
  ['夜は、窓と玄関を補強して戸締りする', 'E キーで「つっかえ棒」。暗くなる前に6か所ぜんぶ。'],
  ['知らない人には、ぜったいにドアを開けない', 'チャイムでも、強いノックでも、「警察です」でも。モニターで見るだけ。'],
  ['見つかったら、戦わずに隠れる', '隠れ場所で E。息を止めるのは Space。消火器は最後の手段。'],
  ['危なくなったら、警察を呼ぶ（P キー）', '通報から約110秒で警察が来て、実行役は逃げる。そのあと約100秒は安全。1夜に2回まで。'],
  ['電気をつけっぱなしにしない。夜は静かに歩く', '明かりは外から見える。足音は中の相手にも聞こえる（C：しゃがみ）。'],
  ['朝になるまで、家から出ない', '外のほうが危ない。（どうしても出るなら、玄関で X キー。東の門から北のコンビニまで逃げ切るしかない）']
];
const PHONE_LOG = [
  '指示役「全員で行け。あの家の親は5日戻らない」',
  '指示役「実行役は使い捨てだ。捕まっても、何も話すな」',
  '指示役「次の家は、あの住宅街の端。となりと同じ手口だ」',
  '指示役「ボスが直接行く。現金より、家の中の情報を取れ」',
  '指示役「全員、顔を見られるな。ボスの名前は絶対に出すな」',
  '指示役「ボス」…それが、あのメッセージの送り主の名前だった。',
];
const NIGHTS = {
  1: { prep: 105, capBase: 1, capStep: 200, capMax: 3, interval: 26, spotRand: 0.3, knownW: 0.4, bells: [[250, 'stranger'], [520, 'knock']], blackouts: [], jam: [], watcher: false, boss: 0, ext: 2, extra: [], hint: '',
    msgs: [
      [0.5, 'お父さん', '【ぜったいのやくそく】<br>' + RULES.map((r, i) => (i + 1) + '. ' + r[0]).join('<br>')],
      [20, '不明', 'となりは終わった。次はお前の番だ。'], [26, '不明', '[写真] うちの玄関の写真'],
      [50, 'お母さん', 'ニュース見たよ。隣の家、大丈夫？ ちゃんと戸締りしてる？'],
      [200, '不明', '電気がついてる部屋は外から丸見えだ。逃げても無駄だ。人はいくらでもいる。'],
      [330, '不明', '取引しよう。玄関の鍵を開けろ。そうすれば見逃してやる。'],
      [430, 'お母さん', '電波が悪くてごめん。警察には連絡した？ 無理はしないで。'],
      [540, '不明', '警察は来ない。誰も助けには来ない。'], [650, 'お母さん', 'もうすぐ朝だね。もう少しだよ。']] },
  2: { prep: 100, capBase: 1, capStep: 150, capMax: 3, interval: 24, spotRand: 0.35, knownW: 0.45, bells: [[200, 'stranger'], [380, 'knock'], [560, 'stranger']], blackouts: [[300, 0]], jam: [], watcher: true, boss: 0, ext: 2,
    extra: [['ext', 9.0, 4.7]], hint: '今夜の注意：停電。ブレーカーは玄関ホールの奥（E）。向かいの車が、明かりを見ている。',
    msgs: [
      [0.5, 'お母さん', '昨日は大丈夫だった？ 窓と玄関、今夜もちゃんと閉めてね。やくそく、覚えてる？'],
      [25, '不明', '昨日は様子見だ。今夜は、全員で行く。'], [150, '不明', 'ブレーカーの場所は、もう分かってるぞ。'],
      [380, 'お母さん', '…電話が遠い。声が、聞こえにくいの。'], [560, '不明', 'となりの次は、お前だと言ったはずだ。'], [680, 'お母さん', '朝まで、あと少し。']] },
  3: { prep: 95, capBase: 2, capStep: 220, capMax: 3, interval: 22, spotRand: 0.4, knownW: 0.5, bells: [[180, 'police'], [380, 'knock'], [540, 'stranger']], blackouts: [[260, 0]], jam: [[330, 440]], watcher: true, boss: 0, ext: 2,
    extra: [['marble', 13.4, 5.7]], hint: '今夜の注意：「警察」を名乗るチャイム。電波の妨害。どちらも、ドアは開けない。',
    msgs: [
      [0.5, 'お母さん', '警察の人が、念のため見回りに行くかもしれないって。でも、本物か分からないから、ドアは開けないでね。'],
      [30, '不明', '警察が来たら、開けてやれよ。…きっと本物だ。'], [250, '不明', '電波、悪いだろう。'],
      [520, 'お母さん', '…（メッセージが届かない）'], [620, '不明', '隠れ場所は、全部知っている。']] },
  4: { prep: 90, capBase: 2, capStep: 260, capMax: 3, interval: 20, spotRand: 0.5, knownW: 0.6, bells: [[150, 'police'], [330, 'knock'], [560, 'police']], blackouts: [[220, 0], [500, 0]], jam: [[300, 420]], watcher: true, boss: 0, ext: 3,
    extra: [['ext', 2.5, 6.0]], hint: '今夜の注意：相手は、前の夜に隠れた場所を覚えている。同じ場所に隠れつづけるな。',
    msgs: [
      [0.5, 'お母さん', 'ちゃんと眠れた？ 今日も、やくそくを守ってね。'],
      [30, '不明', 'あいつらは、昨日までに隠れた場所を覚えている。同じ手は通用しない。'], [200, '不明', '取引だ。ドアを開ければ、もう来ない。'],
      [400, 'お父さん', '出張先で聞いた。あの集団は、リーダー格が現場に来ることがあるそうだ。'], [600, '不明', '次が最後の夜だ。']] },
  5: { prep: 90, capBase: 2, capStep: 240, capMax: 3, interval: 19, spotRand: 0.5, knownW: 0.6, bells: [[140, 'police'], [300, 'knock'], [470, 'stranger']], blackouts: [[200, 0], [450, 0]], jam: [[260, 380]], watcher: true, boss: 380, ext: 4,
    extra: [['ext', 14, 2.0], ['ext', 7, 6.0], ['marble', 11, 2.0]], hint: '最後の夜。「まとめ役」が来る。証拠を5つそろえて、警察に渡せ。',
    msgs: [
      [0.5, 'お父さん', '明日の朝には帰る。今夜だけだ。ぜったいに、無茶はするな。'],
      [30, '不明', '最後の夜だ。今夜は、ボス自身が行く。'], [300, '不明', '集めた証拠は、ぜんぶ消す。ぜんぶだ。'],
      [500, 'お母さん', '警察の人に、渡せるものがあれば渡して。'], [660, '不明', '朝までは、長いぞ。']] },
};
let CFG = NIGHTS[1];
const NIGHT_CALL = {
  2: 'きのうは大丈夫だった？ 今日もやくそくを守ってね。…電話の声が、遠いの。',
  3: '警察の人が見回りに行くかもしれないって。でも本物かどうか分からないから、ドアは開けないで。',
  4: 'あなたの声、つかれてる。あと少しだから…。やくそく、覚えてる？',
  5: '最後の夜ね。明日の朝には帰るから。お願い、無理だけはしないで。',
};
function loadSave() { try { const v = JSON.parse(localStorage.getItem(SAVEKEY)); if (v && v.night >= 2 && v.night <= 5) return v; } catch (e) {} return null; }
function writeSave(o) { try { localStorage.setItem(SAVEKEY, JSON.stringify(o)); } catch (e) {} }
function clearSave() { try { localStorage.removeItem(SAVEKEY); } catch (e) {} }
function applyNight(n) {
  CFG = Object.assign({}, NIGHTS[n]); CFG.blackouts = CFG.blackouts.slice(); G.night = n; PREP = CFG.prep; G.spawnT = n === 1 ? 70 : CFG.prep + 8; G.scoutsDone = n === 1 ? 0 : 1;
  P.ext = CFG.ext; P.marble = 3; G.msgIdx = 0; G.dropped = 0; G.nf = 0; G.nh = 0; G.boIdx = 0; G.bellsDone = 0;
  for (const x of (LAY.extras[n] || [])) addPickup(x[0], x[1], x[2]);
  HK.applyMods && HK.applyMods(n);
}
function fmtClock(min) { const t = Math.floor(21 * 60 + min) % 1440; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); }
function toast(text, cls) { const d = document.createElement('div'); d.textContent = text; if (cls === 'msg') d.className = 'msg'; $('toast').appendChild(d); setTimeout(() => d.remove(), 4500); while ($('toast').children.length > 5) $('toast').firstChild.remove(); }

/* ============ スポーン調整 ============ */
function cap() { return Math.min(CFG.capMax, CFG.capBase + Math.floor(G.t / CFG.capStep)); }
function spawnInterval() { return clamp((CFG.interval - G.nf * 3 + G.nh * 3.5) * (HK.intervalMul || 1), 7, 58); }

/* ============ 終了 ============ */
function die(why) {
  if (G.state !== 'play') return; G.state = 'over'; P.dead = true; document.exitPointerLock && document.exitPointerLock();
  tone(50, 3, 0.22, { slide: -12 });
  const kid = isOutside(); $('overh').textContent = kid ? '連れ去られた' : 'つかまった'; $('overp').innerHTML = (kid ? '外で追いつかれて、車に押し込まれた。…大人のいるところまで、あと少しだったのに。' : why + '。') + '<br>（隠れ度 ' + G.hide + ' ／ 反撃度 ' + G.fight + ' ／ 証拠 ' + P.evidence + '）';
  $('overbtn').textContent = 'もう一度'; $('overbtn').onclick = () => { try { sessionStorage.setItem('rusuban_retry', JSON.stringify({ role: G.role, house: G.house })); } catch (e) {} location.reload(); };
  $('over').style.display = 'none'; $('fade').style.opacity = 1; setTimeout(() => { $('over').style.display = 'flex'; }, 2200);
  HK.onDie && HK.onDie(why, kid);
}
function nightClear(kind) {
  const n = G.night; writeSave(Object.assign({ night: n + 1, hide: G.hide, fight: G.fight, evidence: P.evidence, known: SPOTS.map(x => x.known), role: G.role, house: G.house }, HK.saveExtra ? HK.saveExtra() : {}));
  $('overh').style.color = '#e9d9b8'; $('overh').textContent = '第' + n + '夜 おわり';
  $('overp').innerHTML = (kind === 'police' ? '警察が到着して、実行役は散っていった。' : '朝6時。外が明るくなって、気配は消えた。') + ' 5日間のうち、' + n + '日がおわった。<br>両親が帰るまで、あと ' + (5 - n) + ' 夜。<br><br><small>隠れ度 ' + G.hide + ' ／ 反撃度 ' + G.fight + ' ／ 集めた証拠 ' + P.evidence + '/5</small>';
  $('overbtn').textContent = '第' + (n + 1) + '夜へ'; $('overbtn').onclick = () => location.reload(); $('over').style.display = 'flex';
  HK.afterClear && HK.afterClear(kind);
}
function finish(kind) {
  if (G.state !== 'play') return; G.state = 'over'; document.exitPointerLock && document.exitPointerLock();
  $('overbtn').textContent = 'タイトルへ'; $('overbtn').onclick = () => { clearSave(); location.reload(); };
  let h, p;
  if (HK.onFinish && HK.onFinish(kind)) return;
  if ((kind === 'morning' || kind === 'police') && G.night < 5) { nightClear(kind); return; }
  if (kind === 'escape') { h = '夜を抜けて'; p = '家を捨てて、暗い道を走りつづけた。コンビニの明かりと、大人たちの姿。「たすけてください」と言えた。店員が警察を呼んでくれた。……家は荒らされるだろう。でも、命は助かった。';
    $('overh').style.color = '#e9d9b8'; $('overh').textContent = h; $('overp').innerHTML = p + '<br><br><small>隠れ度 ' + G.hide + ' ／ 反撃度 ' + G.fight + ' ／ 集めた証拠 ' + P.evidence + '/5</small><br><br><small>第一章 完　— 第二章へ、つづく。</small>'; $('over').style.display = 'flex'; return; }
  if (G.handed && P.evidence >= 5) { h = '本当のエンド'; p = '警察に、拾ったスマホを全部渡した。メッセージの履歴から指示役が特定され、集団は摘発された。ニュースは「主犯逮捕」を伝えている。'; }
  else if (G.fight >= 20) { h = 'やりすぎ'; p = '何度も撃退して朝を迎えた。でも、こちらの手も震えが止まらない。あいつらを追い払うたびに、自分も何かをすり減らしていた。'; }
  else if (G.fight >= 9) { h = '迎え撃つ'; p = '家を砦にして、次々と来る相手を撃退しきった。夜は明けた。…でも集団は、もっと大勢を連れて、また来るだろう。'; }
  else if (G.hide >= 9 && G.fight <= 4) { h = '息をひそめて'; p = '息を殺して朝まで隠れ通した。相手は「留守だ」と判断して去った。誰も捕まっていない。あいつらは、次の家へ行く。'; }
  else { h = '朝になった'; p = (kind === 'police' ? '警察が到着して、実行役は散っていった。' : '朝6時。外が明るくなって、気配は消えた。') + 'でも、あのメッセージの送り主は、まだ誰にも分かっていない。'; }
  $('overh').style.color = '#e9d9b8'; $('overh').textContent = h;
  $('overp').innerHTML = p + '<br><br><small>隠れ度 ' + G.hide + ' ／ 反撃度 ' + G.fight + ' ／ 集めた証拠 ' + P.evidence + '/5 ／ 通報 ' + (G.police ? 'した' : 'しない') + '</small><br><br><small>第一章 完　— 第二章へ、つづく。</small>';
  $('over').style.display = 'flex';
}

/* ============ メインループ ============ */
const _fx = new THREE.Vector3();
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.state === 'play' && !G.paused) update(dt);
  render(dt);
}
function update(dt) {
  G.t += dt;
  while (G.msgIdx < CFG.msgs.length && G.t >= CFG.msgs[G.msgIdx][0]) { const s = CFG.msgs[G.msgIdx++]; addMsg(s[1], s[2]); }
  if (G.t >= NIGHT_LEN) { finish('morning'); return; }
  if (G.police) { G.policeT -= dt; if (G.policeT <= 0) {
    G.police = false; G.safeUntil = G.t + POLICE_SAFE; G.policeArrived = (G.policeArrived || 0) + 1; G.handed = P.evidence >= 5;
    for (const it of intr.slice()) { if (it.state !== 'flee') setFlee(it); }
    toast('警察が到着した！ 実行役は逃げていく。約' + POLICE_SAFE + '秒は安全だ' + (G.handed ? '。集めた証拠を警察に渡した！' : ''), 'msg'); tone(660, 0.25, 0.12); setTimeout(() => tone(880, 0.35, 0.12), 260);
  } }
  // 移動
  const out = isOutside();
  if (P.stam <= 0) P.tired = true; else if (P.tired && P.stam > 25) P.tired = false;
  P.run = !P.crouch && (keys.ShiftLeft || keys.ShiftRight) && !P.hidden && !P.tired;
  const spd = P.crouch ? 1.4 : P.run ? 4.6 : 2.6;
  if (HK.drive) { HK.drive(dt); }
  else if (!P.hidden && !G.phoneOpen && !P.act) {
    let mx = 0, mz = 0;
    if (keys.KeyW || keys.ArrowUp) mz -= 1; if (keys.KeyS || keys.ArrowDown) mz += 1; if (keys.KeyA) mx -= 1; if (keys.KeyD) mx += 1;
    if (keys.ArrowLeft) P.yaw += dt * 1.8; if (keys.ArrowRight) P.yaw -= dt * 1.8;
    const l = Math.hypot(mx, mz); P.moving = l > 0;
    if (l > 0) {
      mx /= l; mz /= l; const c = Math.cos(P.yaw), s = Math.sin(P.yaw);
      const wx = mx * c + mz * s, wz = -mx * s + mz * c;
      const r = resolve(P.x + wx * spd * dt, P.z + wz * spd * dt, 0.3, true); P.x = clamp(r[0], -28, 68); P.z = clamp(r[1], -66, 38);
      P.stepT -= dt; if (P.stepT <= 0) { P.stepT = P.crouch ? 0.75 : P.run ? 0.3 : 0.5; sndSelf('step'); onNoise(P.x, P.z, P.crouch ? 2.5 : P.run ? 12 : 6); if (Math.random() < (HK.creakP || 0.05)) sndSelf('creak'); }
    }
  } else P.moving = false;
  if (P.run && P.moving) P.stam = Math.max(0, P.stam - (out ? 8 : 14) * dt); else P.stam = Math.min(100, P.stam + (out ? 9 : 14) * dt);
  const targetH = P.hidden ? 0.5 : P.crouch ? 1.05 : 1.6; P.h += (targetH - P.h) * Math.min(1, dt * 8);
  // 息止め
  P.holding = !!P.hidden && !!keys.Space && P.breath > 0;
  if (P.holding) P.breath = Math.max(0, P.breath - 22 * dt); else P.breath = Math.min(100, P.breath + (P.hidden ? 14 : 30) * dt);
  if (P.hidden && keys.Space && P.breath <= 0 && !P.gasp) { P.gasp = true; nz(0.5, { f: 900, g: 0.4 }); onNoise(P.x, P.z, 6); toast('息が…！', 'warn'); }
  if (!keys.Space) P.gasp = false;
  P.atkCD -= dt; if (P.atkAnim > 0) P.atkAnim -= dt;
  if (P.act) { const a = P.act; a.t += dt; P.moving = false; P.yaw = lerpAng(P.yaw, Math.atan2(-(a.e.x - P.x), -(a.e.z - P.z)), Math.min(1, dt * 6)); P.pitch += (-0.12 - P.pitch) * Math.min(1, dt * 5);
    if (!a.placed && a.t > a.dur * 0.55) { a.placed = true; placeBar(a.e); sndSelf('thud'); onNoise(P.x, P.z, 4); }
    if (a.t >= a.dur) { braceDone(a.e); P.act = null; } }
  if (Math.hypot(P.x - STORE.x, P.z - STORE.z) < STORE.r) { finish('escape'); return; }
  if (isOutside()) {
    G.outT = (G.outT || 0) + dt; G.chaserT = (G.chaserT || 0) - dt;
    if (G.outT > 2.5 && G.chaserT <= 0 && intr.filter(i => i.type === 'chaser').length < 3) { if (spawnChaser()) { G.chaserT = 9; if (!G.warned) { G.warned = true; toast('うしろから足音！ 追ってくる！ 大人のいる場所まで走れ！', 'warn'); } } }
  } else G.outT = 0;
  // 夜のはじめの戸締りの時間
  if (!G.prepDone && G.t >= PREP) { G.prepDone = true; toast('外が静かになった…。ここからが本番だ', 'warn'); if (G.braceN < 6) toast('補強していない入口があと ' + (6 - G.braceN) + ' か所', 'warn'); }
  // チャイム（やくそく：ぜったいにドアを開けない）
  if (!G.bell && G.bellsDone < CFG.bells.length && G.t >= CFG.bells[G.bellsDone][0]) { const bt = CFG.bells[G.bellsDone][1]; G.bell = { until: G.t + 30, next: 0, checked: false, type: bt }; G.bellsDone++; toast(bt === 'police' ? 'ピンポーン。「警察です」…？（本物とは限らない。ドアは開けない！）' : bt === 'knock' ? 'ドン、ドン、ドン…！ 玄関が強く叩かれている！（ドアは開けない！）' : 'ピンポーン…。だれか来た。（ドアは開けない！）', 'warn'); }
  if (G.bell) {
    G.bell.next -= dt; if (G.bell.next <= 0) {
      if (G.bell.type === 'knock') { G.bell.next = Math.max(2.2, 4.5 - (G.t - (G.bell.until - 30)) * 0.06); sndAt(ENT[4].x, 10, 'knock', 1.6); G.shake = 0.7; onNoise(ENT[4].x, 9, 8); if (Math.random() < 0.4) setTimeout(() => sndAt(ENT[4].x, 10, 'whisper', 1.4), 1100); }
      else { G.bell.next = 8; tone(880, 0.5, 0.35, { vol: 0.9 }); setTimeout(() => tone(660, 0.8, 0.35, { vol: 0.9 }), 450); onNoise(ENT[4].x, 8, 5); }
    }
    if (G.t >= G.bell.until) { G.bell = null; G.hide++, G.nh++; toast('チャイムが止まった。約束どおり、開けなかった。', 'msg'); G.spawnT = Math.min(G.spawnT, 14); }
  }
  // 停電・電波妨害・見張り・まとめ役
  if (!G.blackout && G.boIdx < CFG.blackouts.length && G.t >= CFG.blackouts[G.boIdx][0]) { G.boIdx++; G.blackout = true; for (const id in ROOMS) setRoomOn(ROOMS[id], false); toast('停電だ！ 家じゅうの電気が消えた…（ブレーカーは玄関ホールの奥）', 'warn'); nz(0.4, { f: 200, g: 0.8 }); tone(60, 0.5, 0.6); onNoise(LAY.breaker.x, 9.5, 5); }
  G.jammed = CFG.jam.some(j => G.t >= j[0] && G.t < j[1]); if (G.jammed && !G.jamToast) { G.jamToast = true; toast('スマホが圏外になった…電波を妨害されている', 'warn'); } if (!G.jammed) G.jamToast = false;
  if (CFG.watcher) { const wr = roomAt(P.x, P.z); if (wr && wr.on) G.litT = (G.litT || 0) + dt; else G.litT = Math.max(0, (G.litT || 0) - dt * 2); if (G.litT > 22 && G.t > PREP) { G.litT = 0; toast('向かいの車が動いた。明かりを見られていた…！', 'warn'); G.spawnT = Math.min(G.spawnT, 4); } }
  if (CFG.boss && !G.bossSpawned && G.t >= CFG.boss && G.t >= (G.safeUntil || 0)) { G.bossSpawned = true; spawn('boss'); spawn('invader'); toast('車から、ひとりだけ堂々と降りてきた…「まとめ役」だ！', 'warn'); }
  // スポーン
  if (!isOutside()) G.spawnT -= dt;
  if (G.spawnT <= 0 && !isOutside() && G.t >= (G.safeUntil || 0) && intr.filter(i => i.type !== 'scout').length < cap()) {
    const scout = G.scoutsDone < 1 || (G.scoutsDone < 2 && G.t > 150 && Math.random() < 0.3);
    if (scout) { G.scoutsDone++; spawn('scout'); G.spawnT = 40; } else { spawn('invader'); G.spawnT = spawnInterval(); }
  } else if (G.spawnT <= 0) G.spawnT = 3;
  for (const it of intr.slice()) updIntruder(it, dt);
  // ビー玉
  for (const mb of marbles.slice()) for (const it of intr) {
    if (['flee', 'scout', 'approach', 'break'].includes(it.state) || it.slipT > 0) continue;
    if (Math.hypot(it.x - mb.x, it.z - mb.z) < 0.6) { it.slipT = 2.8; scene.remove(mb.m); marbles.splice(marbles.indexOf(mb), 1); sndAt(it.x, it.z, 'thud', 1.3); toast('足もとのビー玉で、相手が転んだ！', 'msg'); break; }
  }
  // 恐怖
  let ft = 0.05;
  for (const it of intr) { const d = Math.hypot(it.x - P.x, it.z - P.z); if (d < 9 && it.state !== 'flee') ft = Math.max(ft, (1 - d / 9) * (it.state === 'chase' ? 1.1 : 0.7) * (los(it.x, it.z, P.x, P.z) ? 1 : 0.6)); if (it.state === 'chase') ft = Math.max(ft, 0.85); }
  P.fear += (ft - P.fear) * Math.min(1, dt * (ft > P.fear ? 3 : 0.6));
  G.hbT -= dt; if (G.hbT <= 0 && P.fear > 0.12) { heartbeat(); G.hbT = 60 / (62 + P.fear * 120); }
  // 犬（佐藤家）：外の気配に吠えて知らせる
  if (HK.dog) { G.dogT = (G.dogT || 0) - dt; if (G.dogT <= 0) { G.dogT = rnd(1.6, 3.4); const near = intr.some(i => ['approach', 'break', 'scout'].includes(i.state) && Math.hypot(i.x - 8, i.z - 5) < 19); if (near) { sndAt(LAY.dog.x, LAY.dog.z, 'bark', 1.5); if (!G.dogToast) { G.dogToast = true; toast('犬のポチが吠えている…外に誰かいる！', 'warn'); } } } }
  if (G.shake > 0) { G.shake -= dt; ENT[4].mesh.position.x = Math.sin(G.t * 90) * 0.02 * Math.min(1, G.shake * 2); } else if (ENT[4].mesh.position.x) ENT[4].mesh.position.x = 0;
  // 家のきしみ（ニセの異変）
  G.creakT -= dt; if (G.creakT <= 0) { G.creakT = rnd(14, 30); const r = ROOMS[Object.keys(ROOMS)[Math.floor(Math.random() * 6)]]; sndAt(r.cx, r.cz, 'creak', 1.4); }
  // パトカーのランプ（最初の3分）
  const pLights = (G.police && (POLICE_ETA - G.policeT) >= 45) || G.t < (G.safeUntil || 0); if (pLights && !G.pLit) { G.pLit = true; toast('外の道が、赤と青に光りはじめた。警察が近づいている！', 'msg'); tone(700, 1.2, 0.12, { slide: 300, type: 'sawtooth', vol: 0.5 }); }
  updateWorld(G.t, dt, pLights); if (!G.clkT || G.t - G.clkT > 1) { G.clkT = G.t; setClock(21 * 60 + 540 * G.t / NIGHT_LEN); }
  // 発射エフェクト
  for (const f of fx.slice()) { f.life -= dt; f.m.position.x += f.vx * dt; f.m.position.z += f.vz * dt; f.m.position.y += f.vy * dt; f.m.material.opacity = Math.max(0, f.life * 1.4); f.m.scale.setScalar(1 + (0.55 - f.life) * 4); if (f.life <= 0) { scene.remove(f.m); fx.splice(fx.indexOf(f), 1); } }
  // 拾い物のきらめき
  for (const k of pickups) if (k.type === 'phone') k.mesh.position.y = 0.05 + Math.sin(G.t * 4) * 0.015;
  hud();
}
function goalText() {
  if (HK.goal) { const gt = HK.goal(); if (gt) return gt; }
  if (P.x < -0.2 || P.x > 16.2 || P.z < -0.2 || P.z > 10.2) return P.x < 25 ? '外に出た！ 東の門から道へ。北の遠くに見える明るいコンビニ（大人がいる）まで逃げ切れ！' : '北の遠くの明るいコンビニまで走れ！ 追いつかれたら連れ去られる（あと ' + Math.round(Math.hypot(P.x - STORE.x, P.z - STORE.z)) + ' m）';
  if (intr.some(i => i.state === 'chase')) return '見つかった！ 壁のかげで視線を切って、隠れろ（E）';
  if (G.bell) return 'チャイムが鳴っている。ドアは開けない（やくそく②）。モニターは見てもいい';
  if (G.blackout) return '停電！ ブレーカー（玄関ホールの奥）を上げるか、暗闇にひそんで耐えよう';
  if (G.jammed && !G.police) return '電波が妨害されている。今は通報できない。身をひそめて耐えろ';
  if (G.t < PREP) return '【戸締り】窓と玄関を補強しよう（E） ' + G.braceN + '/6　　暗くなるまで あと ' + Math.ceil(PREP - G.t) + ' 秒';
  if (G.t < (G.safeUntil || 0)) return '警察が来ている。いまは安全。次にそなえよう（あと ' + Math.ceil(G.safeUntil - G.t) + ' 秒）';
  if (G.police) return '警察を待つ。見つからないように隠れて…（到着まで あと ' + Math.ceil(G.policeT) + ' 秒）';
  return '朝6:00まで生き延びる。危なくなったら隠れる（E）／警察を呼ぶ（P）';
}
function uiExtra() {
  const pb = $('police'); let txt, cls;
  if (G.police) { txt = '🚓 警察が向かっています… 到着まで ' + Math.ceil(G.policeT) + ' 秒。見つからないように耐えろ！'; cls = 'go'; }
  else if (G.t < (G.safeUntil || 0)) { txt = '🚓 警察が来ている。実行役は逃げた。安全：あと ' + Math.ceil(G.safeUntil - G.t) + ' 秒'; cls = 'ok'; }
  else if ((G.policeCalls || 0) >= POLICE_MAX) { txt = '🚓 今夜はもう通報できません（1夜に2回まで）'; cls = 'off'; }
  else if (G.jammed) { txt = '🚓 圏外：電波を妨害されていて、通報できない'; cls = 'off'; }
  else { txt = HK.parent ? '🚓 下の「110番」ボタンで通報（あと ' + (POLICE_MAX - (G.policeCalls || 0)) + ' 回）→ 約' + POLICE_ETA + '秒で警察が来る' : '🚓 [P] 110番：危なくなったら押す。約' + POLICE_ETA + '秒で警察が来て、敵が逃げる（あと ' + (POLICE_MAX - (G.policeCalls || 0)) + ' 回）'; cls = ''; }
  pb.textContent = txt; pb.className = 'hud ' + cls;
  $('nightfill').style.width = clamp(G.t / NIGHT_LEN * 100, 0, 100) + '%';
  if (!HK.parent) {
    const lit = Object.values(ROOMS).some(r => r.on), prepOver = G.t >= PREP;
    const li = (ok, t) => '<div class="' + (ok ? 'ok' : '') + '">' + (ok ? '✔ ' : '□ ') + t + '</div>';
    $('todo').innerHTML = '<b>やること</b>' + li(G.braceN >= 6, '窓・玄関を補強（E） ' + G.braceN + '/6') + li(!lit, '電気を消す（L）外から見える') + li(!!G.hidOnce, '隠れ場所に一度入ってみる（E）') + li((G.policeCalls || 0) > 0, '警察を呼ぶ（P）' + (G.police ? ' 到着まで' + Math.ceil(G.policeT) + '秒' : '')) + '<div class="dim">' + (prepOver ? '敵がうろついている。音に注意' : 'あと ' + Math.ceil(PREP - G.t) + ' 秒で本番') + '</div>';
  }
}
function hud() {
  $('goal').textContent = goalText(); $('call110').textContent = policeLabel(); $('call110').disabled = policeBlocked();
  $('clock').textContent = fmtClock(540 * G.t / NIGHT_LEN);
  $('stats').innerHTML = '第' + G.night + '夜　撃退 ' + G.fight + '　証拠 ' + P.evidence + '/5';
  $('items').innerHTML = '🧯 ' + P.ext + '　⚪ ビー玉 ' + P.marble + '<br>' + (P.fl ? '🔦 ON' : '🔦 off') + '　' + (P.crouch ? '🧎 しゃがみ' : '');
  $('fearbar').firstChild.style.width = (P.fear * 100) + '%';
  $('vig').style.opacity = clamp(P.fear * 1.1, 0, 1);
  $('breathwrap').style.display = P.hidden ? 'block' : 'none'; $('breathbar').firstChild.style.width = P.breath + '%';
  $('stamwrap').style.display = P.stam < 99 ? 'block' : 'none'; $('stambar').firstChild.style.width = P.stam + '%'; $('stambar').firstChild.style.background = P.tired ? '#c84' : '#9c6';
  $('hideov').style.display = P.hidden ? 'block' : 'none';
  const c = HK.parent ? null : interactCandidate(); $('prompt').textContent = c ? c.text : '';
  uiExtra();
  HK.hud && HK.hud();
}
function modeOf(it) {
  if (it.slipT > 0) return 'slip';
  switch (it.state) {
    case 'break': return 'pry';
    case 'chase': case 'flee': return 'run';
    case 'search': case 'enter': return it.moving ? 'creep' : 'look';
    case 'scout': return it.linger > 0 ? 'look' : 'walk';
    default: return it.moving ? 'walk' : 'idle';
  }
}
function render(dt) {
  const shake = P.fear * 0.012;
  if (HK.cam) HK.cam(dt); else {
  camera.position.set(P.x + (Math.random() - 0.5) * shake, P.h + (P.moving && !P.hidden ? Math.sin(G.t * (P.run ? 12 : 7)) * 0.025 : 0) + (Math.random() - 0.5) * shake, P.z);
  camera.rotation.set(P.pitch, P.yaw, 0); }
  spot.intensity = P.fl ? 1.6 : 0;
  fpRig.update({ show: !HK.parent && !P.hidden && G.state === 'play', moving: P.moving, run: P.run, fl: P.fl, ext: P.ext, atk: P.atkAnim > 0 ? 1 - P.atkAnim / 0.6 : 0, brace: P.act ? P.act.t / P.act.dur : -1 }, dt);
  // 実行役の見た目
  for (const it of intr) {
    it.slot.g.position.x = it.x; it.slot.g.position.z = it.z; it.slot.g.rotation.y = it.h; animIntruder(it.slot, modeOf(it), dt);
    if (it.entry && it.entry.bar && it.entry.bar.visible) it.entry.bar.rotation.z = it.state === 'break' ? Math.sin(G.t * 45) * 0.012 : 0;
    it.slot.sp.intensity = it.slipT > 0 ? 0.3 : 1.05;
  }
  renderFrame(G.t);
}
requestAnimationFrame(frame);

window.CORE = { placeBar, LAY, M, hemi, policeLabel: () => policeLabel(), policeBlocked: () => policeBlocked(), HK, P, G, intr, ENT, SPOTS, ROOMS, STORE, keys, camera, scene, renderer, pathFrom, nearestNode, resolve, los, hide, unhide, leaveHouse, attack, setRoomOn, onNoise, sndAt, toast, tone, nz, fmtClock, die, finish, isOutside, callPolice, makeIntruder, animIntruder, clamp, rnd, NIGHT_LEN, NIGHTS, getCFG: () => CFG, begin, startGame, SAVE_get: () => SAVE };
window.__g = { P, G, intr, ENT, ROOMS, SPOTS, spawn, pickups, camera, scene, repel, die, finish, keys, los, update, attack, dropMarbles };
})();
