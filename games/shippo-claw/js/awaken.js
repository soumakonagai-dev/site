'use strict';
// しっぽクロー：覚醒の演出（復活の光・キャラごとのオーラ・背景の異変）
const AURA_COL = { fire: '#ff7a22', ice: '#8fe8ff', poison: '#8ee04a', heavy: '#ffbe50', swift: '#6dffc4', shock: '#ffee50', guard: '#ffe6a0', heal: '#b8ff8a' };
const charElem = f => FOE[f.def.id].elem[0] || 'heavy';
const charCol = f => AURA_COL[charElem(f)] || '#ffbe50';

// ---- 復活の光：上からひろがる 青白い光のすじと きらきら（敵の後ろに 3秒）
let PILLAR = null;
function makePillar() {
  const w = 360, h = 480, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), r = rng(12);
  const ray = (x0, x1, half0, half1, rgb, a) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(.65, `rgba(${rgb},${a * .6})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - half0, 0); g.lineTo(x0 + half0, 0); g.lineTo(x1 + half1, h); g.lineTo(x1 - half1, h); g.closePath(); g.fill(); };
  g.filter = 'blur(5px)';
  ray(w / 2, w / 2, 70, 172, '150,214,255', .62); ray(w / 2, w / 2, 40, 110, '205,240,255', .6);
  for (let i = 0; i < 24; i++) { const k = (r() - .5) * 2; ray(w / 2 + k * 55, w / 2 + k * 160, 1 + r() * 3, 4 + r() * 13, i % 3 ? '235,250,255' : '130,190,255', .2 + r() * .32); }
  g.filter = 'none';
  const top = g.createRadialGradient(w / 2, 0, 0, w / 2, 0, 190); top.addColorStop(0, 'rgba(255,255,255,.95)'); top.addColorStop(1, 'rgba(190,230,255,0)'); g.fillStyle = top; g.fillRect(0, 0, w, 200);
  return c;
}
function twinkle(c, x, y, R, a) {
  c.globalAlpha = a; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x, y - R);
  for (const [px, py] of [[R, 0], [0, R], [-R, 0], [0, -R]]) c.quadraticCurveTo(x, y, x + px, y + py);
  c.fill();
}
function drawPillar(c, f, x, y) {
  const t = time - (f.lightAt || -99); if (t < 0 || t > 3.2 || f.dead) return;
  const a = clamp(t / .3, 0, 1) * clamp((3.2 - t) / .9, 0, 1);
  if (!PILLAR) PILLAR = makePillar();
  c.save();
  c.globalAlpha = a * .22; c.fillStyle = '#cfd8e8'; c.fillRect(-20, -20, W + 40, H + 40); // まわりが うすく白む
  c.globalAlpha = a; const sw = 1 + Math.sin(t * 9) * .03, w = 330 * sw, h = y + 40;
  c.drawImage(PILLAR, x - w / 2, -20, w, h);
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * .35; c.drawImage(PILLAR, x - w * .3, -20, w * .6, h);
  c.translate(x, y + 4); c.scale(1, .2); bgSoft(c, 0, 0, 190, '210,240,255', .9 * a); c.scale(1, 5); c.translate(-x, -y - 4);
  for (let i = 0; i < 18; i++) { const ph = (t * .45 + i * .173) % 1, px = x + Math.sin(i * 4.7) * (40 + ph * 120), py = y - 20 - ((i * 67) % 300) + ph * 40; twinkle(c, px, py, (4 + (i % 4) * 3) * (.5 + .5 * Math.abs(Math.sin(t * 6 + i))), a * Math.sin(ph * Math.PI)); }
  c.restore();
}

// ---- 強くなった敵のオーラ：ゆらぐ炎の形の光と、せいしつごとの粒
function auraShape(c, x, y, rx, ry, seed, spike) {
  const P = [];
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * TAU, up = Math.max(0, -Math.sin(a)), k = 1 + (i % 2 ? spike * up : 0) + Math.sin(time * 5 + i * 1.9 + seed) * .08;
    P.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k * (1 + up * .2)]);
  }
  smooth(c, P);
}
function drawFormAura(c, f, x, y, sc) {
  if (!f.form || f.dead) return;
  const el = charElem(f), col = charCol(f), cy = y - 110 * sc, R = 130 * sc * (1 + .05 * f.stacks);
  const fade = f.lightAt ? clamp((time - f.lightAt - 1.8) / 1.2, 0, 1) : 1; if (!fade) return; // 復活の光が 引いてから
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = fade;
  for (const [k, a, sp, seed] of [[1.12, '55', .3, 1], [.92, '66', .22, 4]]) {
    const g = c.createRadialGradient(x, cy + R * .3, R * .2, x, cy, R * 1.5); g.addColorStop(0, col + a); g.addColorStop(1, col + '12');
    c.fillStyle = g; auraShape(c, x, cy, R * k * .95, R * k, seed + time, sp); c.fill();
  }
  c.strokeStyle = col; c.globalAlpha = .55 * fade; c.lineWidth = 2.5; auraShape(c, x, cy, R * 1.05, R * 1.1, 2 - time, .3); c.stroke();
  c.fillStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 0; i < 9; i++) {
    const ph = (time * (el === 'swift' ? 1.3 : .6) + i * .137) % 1, a = Math.sin(ph * Math.PI), px = x + Math.sin(i * 7.3) * R, py = y - ph * R * 2.1, s = (5 + (i % 3) * 3) * sc * 1.2;
    c.globalAlpha = a * .9 * fade;
    if (el === 'fire') { c.beginPath(); c.moveTo(px, py - s * 2.4); c.quadraticCurveTo(px + s, py, px, py + s); c.quadraticCurveTo(px - s, py, px, py - s * 2.4); c.fill(); }
    else if (el === 'ice') { c.beginPath(); c.moveTo(px, py - s * 2); c.lineTo(px + s * .6, py); c.lineTo(px, py + s); c.lineTo(px - s * .6, py); c.closePath(); c.fill(); }
    else if (el === 'poison') { c.lineWidth = 2.4; c.strokeStyle = col; c.beginPath(); c.arc(px + Math.sin(ph * 8 + i) * 8, py, s, 0, TAU); c.stroke(); c.beginPath(); c.arc(px - s * .3, py - s * .3, s * .25, 0, TAU); c.fill(); }
    else if (el === 'heavy' || el === 'guard') { c.globalCompositeOperation = 'source-over'; c.globalAlpha = a; c.beginPath(); for (let k = 0; k < 6; k++) { const q = k / 6 * TAU + time + i, rr = s * (el === 'guard' ? 1.2 : .9 + .5 * Math.sin(k * 2.7 + i)); k ? c.lineTo(px + Math.cos(q) * rr, py + Math.sin(q) * rr) : c.moveTo(px + Math.cos(q) * rr, py + Math.sin(q) * rr); } c.closePath(); c.fillStyle = el === 'guard' ? col + 'aa' : '#8a6a48'; c.fill(); c.lineWidth = 2; c.strokeStyle = col; c.stroke(); c.globalCompositeOperation = 'lighter'; c.fillStyle = col; }
    else if (el === 'swift') { c.lineWidth = 3; c.strokeStyle = col; c.beginPath(); c.arc(x, y - ph * R * 2, R * (.7 + .3 * Math.sin(i)), i + time * 7, i + time * 7 + 1.1); c.stroke(); }
    else if (el === 'shock') { if ((Math.floor(time * 14) + i) % 3 === 0) { let X = px, Y = cy + Math.sin(i * 3) * R; c.lineWidth = 3; c.strokeStyle = col; c.beginPath(); c.moveTo(X, Y); for (let k = 0; k < 4; k++) { X += rand(-18, 18); Y += rand(6, 20); c.lineTo(X, Y); } c.stroke(); } }
    else { c.save(); c.translate(px, py); c.rotate(time * 2 + i); c.beginPath(); c.moveTo(-s * 1.4, 0); c.quadraticCurveTo(0, -s, s * 1.4, 0); c.quadraticCurveTo(0, s, -s * 1.4, 0); c.fill(); c.restore(); }
  }
  c.restore();
}

// ---- 背景の異変。場所ごと：森＝草が枯れて動物が逃げる／洞窟＝落石／雪＝雪崩と吹雪／火山＝噴火
const AW = { k: 0, since: 0, last: 0, col: '#ffbe50', x: 700, stage: -1 }, SICK = [];
function sickBG(i) { // 異変後の景色は 1回だけ作る
  const src = BG_CACHE[i], c = document.createElement('canvas'); c.width = src.width / 2; c.height = src.height / 2; const g = c.getContext('2d');
  g.drawImage(src, 0, 0, c.width, c.height);
  const fill = (op, col, y = 0, h = 540) => { g.globalCompositeOperation = op; g.fillStyle = col; g.fillRect(0, y, 960, h); };
  if (i === 0) {
    fill('color', 'rgba(150,110,60,.85)'); fill('multiply', '#c8a890');
    g.globalCompositeOperation = 'source-over'; const r = rng(44);
    for (let n = 0; n < 130; n++) { const x = r() * 960, y = 350 + r() * 180, k = .5 + (y - 340) / 240; g.strokeStyle = ['#b89858', '#8a6a3a', '#5a4026'][n % 3]; g.lineWidth = 1.8 * k; g.lineCap = 'round'; for (let j = -2; j <= 2; j++) { g.beginPath(); g.moveTo(x + j * 2, y); g.quadraticCurveTo(x + j * 6 * k, y - 12 * k, x + j * 13 * k, y - (3 + r() * 6) * k); g.stroke(); } }
  } else if (i === 1) { fill('multiply', '#b08a90'); }
  else if (i === 2) { fill('multiply', '#8a93b8'); }
  else { fill('multiply', '#e0a090'); }
  if (i !== 2) { g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, 0, 0, 360); gr.addColorStop(0, 'rgba(90,10,0,.25)'); gr.addColorStop(1, 'rgba(150,50,0,.18)'); g.fillStyle = gr; g.fillRect(0, 0, 960, 360); }
  return c;
}
const CRACKS = (() => {
  const r = rng(77), out = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU + r() * .4, P = [[0, 0]]; let x = 0, y = 0;
    for (let j = 0; j < 9; j++) { const q = a + (r() - .5) * 1.3, L = 24 + r() * 30; x += Math.cos(q) * L; y += Math.sin(q) * L * .34; P.push([x, y]); if (j === 3) out.push([P[3], [x + (r() - .5) * 50, y + 14 + r() * 14], [x + (r() - .5) * 90, y + 24 + r() * 22]]); }
    out.push(P);
  }
  return out;
})();
function drawCracks(c, k, t) {
  c.save(); c.beginPath(); c.rect(0, 356, W, H - 356); c.clip(); c.translate(AW.x, ENEMY_POS.y + 8); c.lineCap = 'round'; c.lineJoin = 'round';
  const grow = clamp(t / 1.6, 0, 1), path = new Path2D();
  for (const P of CRACKS) { const n = grow * (P.length - 1); path.moveTo(P[0][0], P[0][1]); for (let j = 1; j <= Math.ceil(n); j++) { const q = Math.min(1, n - (j - 1)); path.lineTo(mixN(P[j - 1][0], P[j][0], q), mixN(P[j - 1][1], P[j][1], q)); } }
  c.globalAlpha = k * (.3 + .12 * Math.sin(t * 5)); c.strokeStyle = AW.col; c.lineWidth = 13; c.stroke(path);
  c.globalAlpha = k; c.strokeStyle = '#140808'; c.lineWidth = 6; c.stroke(path); c.strokeStyle = AW.col; c.lineWidth = 2; c.stroke(path);
  c.restore();
}
function bird(c, x, y, s, flap, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x - s * 1.6, y - flap * s); c.quadraticCurveTo(x - s * .6, y - s * .5 - flap * s * .4, x, y); c.quadraticCurveTo(x + s * .6, y - s * .5 - flap * s * .4, x + s * 1.6, y - flap * s); c.quadraticCurveTo(x + s * .5, y + s * .1, x, y + s * .55); c.quadraticCurveTo(x - s * .5, y + s * .1, x - s * 1.6, y - flap * s); c.fill(); }
// 走って逃げる動物（左へ向いた 1本の輪郭）
const BEAST = {
  rabbit: [[-17, -12], [-11, -19], [-8, -20], [-2, -33], [1, -33], [-2, -20], [4, -30], [7, -29], [0, -17], [9, -17], [16, -11], [19, -13], [20, -8], [15, -5], [19, 0], [10, 0], [6, -4], [-4, -3], [-11, 1], [-13, -2], [-8, -7]],
  deer: [[-30, -38], [-24, -46], [-30, -62], [-25, -56], [-23, -66], [-21, -54], [-15, -62], [-18, -46], [-12, -34], [10, -35], [24, -32], [29, -38], [28, -26], [22, -20], [30, -2], [26, 0], [16, -16], [8, -18], [-4, -17], [-14, -3], [-19, -4], [-13, -20], [-19, -30], [-22, -36]],
};
function beast(c, kind, x, y, s, hop) {
  const P = BEAST[kind].map(([px, py]) => [x + px * s, y + py * s]);
  c.save(); c.translate(x, y - hop); c.rotate(-hop * .006); c.translate(-x, -y);
  pathOf(c, dense(P, true, 3)); c.fillStyle = '#1c1418'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#c89870'; c.stroke(); c.restore();
}
function flee(c, i, t) {
  if (i === 1) { for (let n = 0; n < 16; n++) { const p = t - n * .1; if (p < 0 || p > 3) continue; bird(c, 620 - p * 260 - n * 14 + Math.sin(p * 7 + n) * 20, 90 + (n * 37) % 150 - p * 26 + Math.sin(p * 9 + n) * 12, 7 + n % 3 * 2, Math.sin(p * 24 + n), '#0c0618'); } return; }
  for (let n = 0; n < 14; n++) { const p = t - n * .12; if (p < 0 || p > 3.6) continue; bird(c, 560 + (n % 5) * 70 - p * (170 + n * 9), 250 - (n * 29) % 110 - p * (50 + n % 4 * 14), 6 + n % 3 * 2.5, Math.sin(p * 15 + n), '#161020'); }
  if (i !== 0) return;
  for (let n = 0; n < 6; n++) {
    const p = t - .2 - n * .28; if (p < 0 || p > 4) continue;
    const kind = n % 3 === 1 ? 'deer' : 'rabbit', x = 900 - p * (kind === 'deer' ? 310 : 260), y = 366 + (n % 3) * 17;
    beast(c, kind, x, y, kind === 'deer' ? .95 : .9 + (n % 2) * .2, Math.abs(Math.sin(p * 9 + n)) * (kind === 'deer' ? 20 : 15));
  }
}
function drawAwakenBG(c) {
  const on = !!(B && mode === 'play' && B.foes.some((f, i) => { const v = foeView(i); return v.form && !v.dead; }));
  const dt = clamp(time - AW.last, 0, .05), stage = stageOf(G ? G.floor : 0); AW.last = time;
  if (!B || mode !== 'play' || AW.battle !== B) { AW.k = 0; AW.battle = B; AW.on = false; }
  if (on && !AW.on) { AW.since = time; const i = B.foes.findIndex((f, n) => foeView(n).form && !foeView(n).dead), f = foeView(i); AW.col = charCol(f); AW.x = f.x || ENEMY_POS.x; }
  AW.on = on; AW.k = clamp(AW.k + (on ? dt / 1.6 : -dt / 1.2), 0, 1);
  const k = AW.k; if (k <= 0) return;
  const t = time - AW.since, sick = SICK[stage] || (SICK[stage] = sickBG(stage));
  c.save();
  c.globalAlpha = k; c.drawImage(sick, 0, 0, W, H); // 草が枯れる・空の色が変わる
  if (stage === 0) { // 落ちる かれ葉
    for (let n = 0; n < 22; n++) { const y = (t * (50 + n % 5 * 18) + n * 53) % 420, x = (n * 101 + Math.sin(t * 2 + n) * 50) % W; c.save(); c.translate(x, y); c.rotate(t * 3 + n); c.fillStyle = ['#c87a28', '#8a5a20', '#d8a840'][n % 3]; c.beginPath(); c.moveTo(-7, 0); c.quadraticCurveTo(0, -5, 7, 0); c.quadraticCurveTo(0, 5, -7, 0); c.fill(); c.restore(); }
  } else if (stage === 1) { // 落石と 砂ぼこり
    for (let n = 0; n < 9; n++) { const ph = (t * (.55 + n % 3 * .12) + n * .217) % 1, x = 70 + (n * 193) % 540, y = -30 + ph * ph * 420, s = 15 + n % 3 * 8; c.globalAlpha = k; bgFill(c, Array.from({ length: 6 }, (_, q) => [x + Math.cos(q + ph * 7) * s * (1 + .4 * Math.sin(q * 3 + n)), y + Math.sin(q + ph * 7) * s]), '#9a92c8', 2.6); c.strokeStyle = '#e8e0ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - s - 6); c.lineTo(x, y - s - 6 - 40 * ph); c.stroke(); if (ph > .85) bgSoft(c, x, 390, 46 * (ph - .7) * 4, '200,190,230', (1 - ph) * 3 * k); }
  } else if (stage === 2) { // 雪崩と 吹雪
    const p = clamp(t / 2.6, 0, 1); for (let n = 0; n < 16; n++) { const q = clamp(p * 1.5 - n * .03, 0, 1); if (q > 0) bgSoft(c, 510 - q * 60 + Math.sin(n * 5) * 110 * q, 210 + q * q * 160 + Math.cos(n * 3) * 18, 20 + q * 68, '250,252,255', .95 * k); }
    c.globalAlpha = k * .8; c.strokeStyle = '#eef4ff'; c.lineWidth = 2; c.beginPath(); for (let n = 0; n < 60; n++) { const x = W - ((t * (420 + n % 5 * 60) + n * 89) % (W + 80)), y = (n * 47 + t * 90) % 430; c.moveTo(x, y); c.lineTo(x + 26, y - 7); } c.stroke();
  } else { // 噴火
    c.globalAlpha = k; const up = clamp(t / .5, 0, 1);
    for (let n = 0; n < 16; n++) { const ph = (t * .3 + n / 16) % 1; bgSoft(c, 610 + Math.sin(n * 4) * 40 * ph + ph * 90, 140 - ph * 170, 20 + ph * 70, n % 3 ? '30,16,30' : '90,40,40', .75 * k * up); }
    c.globalCompositeOperation = 'lighter';
    bgGlow(c, 612, 130, 90 + Math.sin(t * 14) * 14, '#ff7010', .85 * k);
    for (let n = 0; n < 34; n++) { const ph = (t * (.5 + n % 4 * .09) + n * .137) % 1, vx = Math.sin(n * 12.9) * 260, vy = 260 + (n % 5) * 55, x = 612 + vx * ph, y = 150 - vy * ph * up + 420 * ph * ph; if (y > 360) continue; bgGlow(c, x, y, 5 + n % 4 * 2.5, n % 3 ? '#ff6a10' : '#ffd040', k * (1 - ph * .6)); bgGlow(c, x - vx * .02, y + 9, 4, '#ff3a00', k * .5); }
    c.globalCompositeOperation = 'source-over';
  }
  drawCracks(c, k, t);
  c.globalAlpha = k; flee(c, stage, t);
  c.restore();
}
