'use strict';
// しっぽクロー：背景。5かいごとに 場所が変わる（月の森 → 水晶の洞窟 → 雪の遺跡 → 火山）
// 止まっている絵は最初に1回だけ描き、光・雪・火の粉だけを毎フレーム足す
const BG_W = 960, BG_H = 540, BG_CACHE = [];

function bgSoft(g, x, y, R, rgb, a) { const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
function bgFill(g, P, fill, lw, line) { pathOf(g, P); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = line || '#0a0814'; g.lineJoin = 'round'; g.stroke(); } }
// 面の中に 短い線をちらして 質感を出す
function bgGrain(g, P, cols, n, len, ang, seed, w = 1.6) {
  const [x0, y0, x1, y1] = bbox(P), r = rng(seed); g.save(); pathOf(g, P); g.clip(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), a = ang + (r() - .5) * .8, L = len * (.4 + r()); g.strokeStyle = cols[Math.floor(r() * cols.length)]; g.lineWidth = w * (.5 + r()); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * .5 + 2, y + Math.sin(a) * L * .5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  g.restore();
}
// でこぼこの 稜線
function bgRidge(y, amp, step, seed, base = BG_H) { const r = rng(seed), P = [[-20, base]]; for (let x = -20; x <= BG_W + 40; x += step * (.6 + r() * .8)) P.push([x, y - r() * amp]); P.push([BG_W + 40, base]); return P; }
function bgRock(g, x, y, w, h, seed, c0, c1, c2) {
  const r = rng(seed), P = [];
  for (let i = 0; i <= 7; i++) { const a = Math.PI + i / 7 * Math.PI, k = .75 + r() * .45; P.push([x + Math.cos(a) * w * k, y + Math.sin(a) * h * k]); }
  P.push([x + w * .8, y + h * .16], [x - w * .8, y + h * .18]);
  const D = dense(P, true, 3); bgFill(g, D, vg(g, y - h, y + h * .2, c0, c1, c2), 2);
  bgGrain(g, D, ['#ffffff22', '#00000033'], Math.round(w * h / 22), 5, .4, seed + 1, 1.2);
  curve(g, [[x - w * .6, y - h * .35], [x - w * .15, y - h * .72], [x + w * .35, y - h * .55]], 1.6, '#ffffff66');
  curve(g, [[x + w * .1, y - h * .6], [x, y - h * .28], [x + w * .18, y - h * .05]], 1.3, '#00000077');
}
function bgGrass(g, x, y, k, cols, seed) {
  const r = rng(seed); g.lineCap = 'round';
  for (let j = 0; j < 9; j++) { const dx = (j - 4) * 2.4 * k, tx = x + dx * 2.2 + (r() - .5) * 6, ty = y - (7 + r() * 17) * k; const gr = g.createLinearGradient(x, y, tx, ty); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1 + j % 2]); g.strokeStyle = gr; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(x + dx, y + 1); g.quadraticCurveTo(x + dx, (y + ty) / 2, tx, ty); g.stroke(); }
}
// 曲がった幹と枝。根は地面に もぐらせる
function bgTrunk(g, pts, w0, w1, seed, col) {
  const P = taper(pts, w0, w1, .06, 24); bgFill(g, P, vg(g, pts[pts.length - 1][1], pts[0][1], col[0], col[1], col[2]), 3);
  bgGrain(g, P, [col[3], col[3], '#00000055'], Math.round(w0 * 9), 20, -1.57, seed, 2);
  const [x, y] = pts[0];
  for (const [dx, dy, k] of [[-w0 * 1.1, 14, .5], [w0 * 1.15, 12, .5], [-w0 * .4, 22, .36], [w0 * .5, 20, .34]]) { const R = taper([[x + dx * .1, y - 34], [x + dx * .5, y - 2], [x + dx, y + dy]], w0 * k, 2, 0, 10); bgFill(g, R, col[1], 0); curve(g, [[x + dx * .12, y - 26], [x + dx * .52, y - 4], [x + dx * .96, y + dy - 2]], 1.6, col[3]); }
}
function bgGround(g, top, mid, bot, seed, patches) {
  const E = dense([[-20, 348], [150, 336], [330, 350], [520, 334], [720, 346], [860, 332], [980, 344], [980, 560], [-20, 560]], true, 6);
  bgFill(g, E, vg(g, 332, 540, top, mid, bot), 0);
  const r = rng(seed); g.save(); pathOf(g, E); g.clip();
  for (let i = 0; i < 70; i++) { const x = r() * BG_W, y = 345 + r() * 190; g.save(); g.translate(x, y); g.scale(1, .24); bgSoft(g, 0, 0, 30 + r() * 90, patches[i % patches.length], .32); g.restore(); }
  g.restore();
  bgGrain(g, E, ['#ffffff1c', '#00000030', '#ffffff10'], 900, 7, .05, seed + 3, 1.3);
  return E;
}
const bgSky = (g, stops) => { const gr = g.createLinearGradient(0, 0, 0, 380); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, BG_W, BG_H); };
const bgStars = (g, n, h, seed) => { const r = rng(seed); for (let i = 0; i < n; i++) { const x = r() * BG_W, y = r() * h, R = r() * r() * 1.8 + .3; g.fillStyle = ['#ffffff', '#ffeec0', '#c8e0ff', '#ffd8f0'][i % 4]; g.globalAlpha = .35 + r() * .65; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); if (R > 1.5) bgSoft(g, x, y, 7, '255,255,230', .35); } g.globalAlpha = 1; };

const BG_PAINT = [
  // ---------------- 月の森
  g => {
    bgSky(g, ['#070b24', '#14284a', '#22586a', '#5a9a7a']);
    for (const [x, y, R, c, a] of [[330, 70, 250, '120,70,200', .28], [700, 150, 330, '40,170,180', .22], [930, 30, 220, '220,90,170', .2], [520, 330, 420, '190,235,170', .3]]) bgSoft(g, x, y, R, c, a);
    bgStars(g, 200, 240, 4);
    bgSoft(g, 134, 98, 150, '255,244,190', .6); g.fillStyle = vg(g, 56, 140, '#fffbe0', '#ffe9a8', '#f2c878'); g.beginPath(); g.arc(134, 98, 42, 0, TAU); g.fill();
    const mr = rng(8); for (let i = 0; i < 14; i++) { const a = mr() * TAU, d = mr() * 30, R = 2 + mr() * 8, x = 134 + Math.cos(a) * d, y = 98 + Math.sin(a) * d; g.fillStyle = 'rgba(200,150,90,.3)'; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); curve(g, [[x - R, y], [x, y - R], [x + R, y]], 1, '#ffffff88'); }
    for (const [x, y, s] of [[250, 120, 1], [590, 66, 1.3], [820, 170, .8]]) for (let i = 0; i < 9; i++) { g.save(); g.translate(x + (i - 4) * 24 * s, y + Math.sin(i * 1.9) * 7 * s); g.scale(1, .34); bgSoft(g, 0, 0, 44 * s, '150,180,220', .22); g.restore(); }
    // 遠い山
    const m1 = dense(bgRidge(300, 110, 70, 21), true, 4); bgFill(g, m1, vg(g, 190, 360, '#4a6a9a', '#2e5a6e', '#3c7a70'), 0); bgGrain(g, m1, ['#a8d0e833', '#10203a33'], 700, 22, 1.2, 5);
    bgSoft(g, 480, 330, 380, '170,230,200', .22);
    // 針葉樹（3段）。枝の段を でこぼこにして 明るい先を入れる
    const fir = (x, y, h, w, c0, c1, hi, seed) => {
      const r = rng(seed), L = [], Rt = [];
      for (let k = 0; k < 7; k++) { const t = k / 7, hw = w * (.12 + t * .95) * (.85 + r() * .3), yy = y - h * (1 - t); L.push([x - hw * .45, yy + h * .045], [x - hw, yy + h * .13 + r() * 5]); Rt.push([x + hw * .45, yy + h * .045], [x + hw, yy + h * .13 + r() * 5]); }
      const P = [[x, y - h - 6], ...L, [x - w * .15, y], [x + w * .15, y], ...Rt.reverse()];
      bgFill(g, P, vg(g, y - h, y, c0, c1), 0);
      for (let k = 1; k < 7; k++) { const t = k / 7, hw = w * (.12 + t * .9), yy = y - h * (1 - t) + h * .1; curve(g, [[x - hw * .8, yy], [x - hw * .4, yy - h * .04], [x, yy - h * .02]], 1.6, hi); }
      bgGrain(g, P, [hi, '#04101455'], Math.round(h * .5), 8, 2.3, seed, 1.2);
    };
    const r = rng(31);
    for (let x = 0; x < BG_W; x += 30 + r() * 26) fir(x, 340, 60 + r() * 60, 18 + r() * 10, '#2c6068', '#224c52', '#6ab0a044', Math.round(x) + 1);
    g.save(); g.translate(480, 340); g.scale(1, .2); bgSoft(g, 0, 0, 560, '190,240,220', .42); g.restore();
    for (let x = 14; x < BG_W; x += 58 + r() * 50) fir(x, 358, 100 + r() * 80, 30 + r() * 14, '#1a4648', '#10303a', '#4a9a7a55', Math.round(x) + 2);
    for (let i = 0; i < 10; i++) { g.save(); g.translate(r() * BG_W, 344 + r() * 18); g.scale(1, .22); bgSoft(g, 0, 0, 90 + r() * 90, '180,220,235', .2); g.restore(); }
    bgGround(g, '#4a8a54', '#2a5c40', '#122c2a', 7, ['150,200,80', '30,90,90', '160,130,70', '70,170,130']);
    // 小道
    const path = dense([[120, 560], [260, 460], [230, 412], [420, 392], [560, 370], [640, 348], [700, 352], [650, 384], [790, 406], [860, 450], [800, 560]], true, 8);
    g.globalAlpha = .5; bgFill(g, path, vg(g, 348, 540, '#8a8a60', '#7a6444', '#3a2c2a'), 0); g.globalAlpha = 1; bgGrain(g, path, ['#e8d8a033', '#2a1c1440'], 420, 6, 0, 17, 1.8);
    for (let i = 0; i < 22; i++) bgRock(g, 280 + r() * 480, 372 + r() * 60, 5 + r() * 7, 3 + r() * 5, i + 40, '#c8c8a8', '#8a8a72', '#4a4a3e');
    // 両はしの 大木と 葉の天井
    const bark = ['#1c1420', '#3a2a30', '#6a5448', '#a8886a55'];
    bgTrunk(g, [[26, 424], [6, 300], [46, 170], [18, -20]], 62, 44, 3, bark); bgTrunk(g, [[36, 190], [80, 128], [150, 104], [196, 66]], 20, 3, 6, bark);
    bgTrunk(g, [[944, 430], [962, 290], [920, 170], [950, -20]], 58, 40, 9, bark); bgTrunk(g, [[934, 220], [884, 180], [854, 120], [800, 100]], 18, 3, 12, bark);
    const leaves = (cx, cy, rx, ry, n, seed) => { const q = rng(seed); for (let i = 0; i < n; i++) { const x = cx + (q() - .5) * rx * 2, y = cy + (q() - .5) * ry * 2, a = q() * TAU, L = 8 + q() * 9; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -L * .55, L, 0); g.quadraticCurveTo(0, L * .55, -L, 0); g.fillStyle = ['#0c2a2a', '#154438', '#1f5c44', '#2e7a54', '#0f3438'][Math.floor(q() * 5)]; g.fill(); if (i % 3 === 0) curve(g, [[-L * .7, 0], [0, -1], [L * .7, 0]], .9, '#8adCA055'); g.restore(); } };
    for (const [x, y, rx, ry, n] of [[30, 10, 130, 56, 210], [170, 4, 90, 30, 70], [930, 8, 130, 54, 200], [800, 2, 90, 28, 70], [196, 70, 34, 20, 26], [800, 102, 34, 18, 24]]) leaves(x, y, rx, ry, n, x + 50);
    for (const [x, y, L] of [[118, 40, 70], [852, 34, 88], [884, 60, 52], [72, 54, 46]]) { curve(g, [[x, y], [x + 6, y + L * .6], [x - 2, y + L]], 2, '#2a5a3a'); for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + 3 + (k % 2 ? 4 : -4), y + L * (k + 1) / 7, 5, 2.6, k % 2 ? .6 : -.6, 0, TAU); g.fillStyle = '#3a8a58'; g.fill(); } }
    // 倒木・光るキノコ・草花
    const log = taper([[590, 366], [660, 356], [760, 362]], 26, 20, .08, 20); bgFill(g, log, vg(g, 346, 376, '#7a5a40', '#4a3028', '#22141c'), 2.4); bgGrain(g, log, ['#c8a07055', '#1a0c1066'], 90, 14, 0, 61);
    g.beginPath(); g.ellipse(592, 366, 8, 13, -.14, 0, TAU); g.fillStyle = '#c89a68'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#22141c'; g.stroke(); for (const k of [.66, .34]) { g.beginPath(); g.ellipse(592, 366, 8 * k, 13 * k, -.14, 0, TAU); g.lineWidth = 1; g.strokeStyle = '#7a4a30'; g.stroke(); }
    for (const [x, y, s, c] of [[70, 424, 1.3, '120,240,220'], [94, 430, .8, '120,240,220'], [902, 428, 1.2, '210,150,255'], [878, 434, .7, '210,150,255'], [628, 356, .6, '255,190,120'], [724, 354, .5, '255,190,120'], [152, 372, .6, '120,240,220']]) {
      bgSoft(g, x, y - 16 * s, 46 * s, c, .5); curve(g, [[x, y], [x + 2 * s, y - 10 * s], [x, y - 18 * s]], 5 * s, '#e8e0d0');
      const cap = dense([[x - 16 * s, y - 16 * s], [x - 9 * s, y - 28 * s], [x + 2 * s, y - 31 * s], [x + 13 * s, y - 25 * s], [x + 16 * s, y - 16 * s], [x, y - 19 * s]], true, 5); bgFill(g, cap, `rgb(${c})`, 1.6); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x - 8 * s + k * 5.5 * s, y - (22 + (k % 2) * 4) * s, 1.7 * s, 0, TAU); g.fillStyle = '#ffffffdd'; g.fill(); }
    }
    for (let i = 0; i < 120; i++) { const x = r() * BG_W, y = 352 + r() * 186; bgGrass(g, x, y, .45 + (y - 340) / 240, ['#0e3028', '#76c060', '#4a9a68'], i + 100); }
    for (let i = 0; i < 46; i++) { const x = r() * BG_W, y = 358 + r() * 172, c = ['#ffd0ea', '#fff2a0', '#b8d8ff', '#ffb8a0'][i % 4]; bgSoft(g, x, y, 10, '255,255,220', .18); for (let j = 0; j < 5; j++) { const a = j / 5 * TAU + i; g.beginPath(); g.ellipse(x + Math.cos(a) * 3, y + Math.sin(a) * 2, 2.6, 1.5, a, 0, TAU); g.fillStyle = c; g.fill(); } g.fillStyle = '#e8901a'; g.beginPath(); g.arc(x, y, 1.5, 0, TAU); g.fill(); }
  },
  // ---------------- 水晶の洞窟
  g => {
    bgSky(g, ['#0c0820', '#1c1440', '#2c2c62', '#2a4a6a']);
    bgSoft(g, 500, 230, 330, '110,190,255', .42); bgSoft(g, 500, 200, 130, '220,245,255', .3);
    const strata = (P, c, seed) => { bgFill(g, P, c, 0); bgGrain(g, P, ['#b0a0ff22', '#05021455', '#80c0ff1c'], 700, 26, .1, seed, 2.2); g.save(); pathOf(g, P); g.clip(); const r = rng(seed); for (let i = 0; i < 9; i++) { const y = 40 + i * 40 + r() * 16; curve(g, [[-10, y], [240, y + (r() - .5) * 46], [480, y + (r() - .5) * 46], [720, y + (r() - .5) * 46], [970, y]], 2 + r() * 3, i % 2 ? '#8a7ad833' : '#06031a66'); } g.restore(); };
    strata(dense(bgRidge(250, 150, 90, 41), true, 4), vg(g, 100, 380, '#34305e', '#262650', '#1c2c48'), 3);
    { const q = rng(66);
      for (const [x, w, a] of [[262, 34, .5], [338, 20, .35], [612, 24, .4], [704, 40, .55]]) { const P = dense([[x - w, -10], [x - w * .45, 70], [x - w * .3, 180], [x - w * .55, 270], [x - w * 1.3, 350], [x + w * 1.3, 350], [x + w * .5, 262], [x + w * .28, 170], [x + w * .5, 66], [x + w, -10]], true, 6); g.globalAlpha = a + .35; bgFill(g, P, vg(g, 0, 350, '#241c4a', '#4a4a86', '#30406a'), 0); bgGrain(g, P, ['#b0c0ff33', '#05021455'], w * 9, 18, 1.57, x, 1.6); curve(g, [[x - w * .25, 20], [x - w * .12, 180], [x - w * .6, 320]], 2, '#a8c0ff66'); g.globalAlpha = 1; }
      for (let x = 150; x < 830; x += 22 + q() * 30) { const L = 18 + q() * q() * 90, w = 14 + q() * 20; const P = taper([[x, 356], [x + (q() - .5) * 8, 356 - L * .55], [x + (q() - .5) * 6, 356 - L]], w, 2, .1, 12); bgFill(g, P, vg(g, 356 - L, 356, '#8a90c8', '#3a3a70', '#221c48'), 1.4, '#140e30'); curve(g, [[x - w * .16, 350], [x - w * .06, 356 - L * .6], [x, 358 - L]], 1.1, '#c8d0ff66'); }
    }
    const crystal = (x, y, h, w, ang, rgb) => { g.save(); g.translate(x, y); g.rotate(ang); const P = [[-w, 4], [-w * .85, -h * .72], [0, -h], [w * .8, -h * .7], [w, 4]]; const gr = g.createLinearGradient(-w, -h, w, 0); gr.addColorStop(0, '#f4feff'); gr.addColorStop(.35, `rgb(${rgb})`); gr.addColorStop(1, '#22185a'); g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = gr; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#140c34'; g.stroke(); curve(g, [[0, -h], [w * .08, -h * .5], [0, 2]], 1.2, '#ffffffaa'); curve(g, [[-w * .6, -h * .66], [-w * .55, -h * .2]], 2.2, '#ffffff99'); g.restore(); };
    const cluster = (x, y, s, rgb, seed, flip) => { const r = rng(seed); bgSoft(g, x, y - (flip ? -30 : 30) * s, 90 * s, rgb, .45); for (let i = 0; i < 7; i++) crystal(x + (i - 3) * 9 * s + r() * 5, y, (26 + r() * 56) * s * (1 - Math.abs(i - 3) * .12), (5 + r() * 6) * s, (i - 3) * .22 + (r() - .5) * .2 + (flip ? Math.PI : 0), rgb); bgRock(g, x, y + (flip ? -4 : 6), 38 * s, (flip ? 8 : 12) * s, seed + 5, '#5a5488', '#342e5c', '#1a1434'); };
    for (const [x, y, s, c, d] of [[180, 336, .6, '90,220,255', 1], [420, 330, .45, '200,130,255', 2], [640, 334, .55, '110,240,200', 3], [806, 326, .7, '200,130,255', 4]]) cluster(x, y, s, c, d);
    strata(dense([[-20, -20], [250, -20], [190, 60], [128, 128], [150, 220], [92, 300], [118, 372], [-20, 420]], true, 6), vg(g, 0, 420, '#1a1234', '#2a2250', '#14102a'), 8);
    strata(dense([[720, -20], [980, -20], [980, 430], [846, 376], [874, 280], [816, 210], [850, 110], [760, 60]], true, 6), vg(g, 0, 430, '#1a1234', '#2a2250', '#14102a'), 12);
    // 鍾乳石（天井の岩に 食い込ませる）
    const r = rng(52);
    for (let x = -6; x < BG_W; x += 26 + r() * 34) { const L = 26 + r() * r() * 130 * (x > 330 && x < 640 ? .55 : 1), w = 16 + r() * 26; const P = taper([[x, -12], [x + (r() - .5) * 10, L * .5], [x + (r() - .5) * 8, L]], w, 2, .12, 14); bgFill(g, P, vg(g, 0, L, '#140e2c', '#3a3266', '#7a76b8'), 1.8); bgGrain(g, P, ['#c0b0ff33', '#05021466'], Math.round(L / 3), 12, 1.57, Math.round(x) + 9, 1.4); curve(g, [[x - w * .18, 4], [x - w * .08, L * .5], [x, L - 3]], 1.3, '#b8b0f077'); g.fillStyle = '#c8f0ff'; if (r() < .35) { g.beginPath(); g.ellipse(x, L + 7, 1.8, 3.2, 0, 0, TAU); g.fill(); } }
    strata(dense([[-20, -30], [980, -30], [980, 16], [760, 34], [560, 14], [340, 38], [140, 18], [-20, 30]], true, 8), '#100a24', 15);
    bgGround(g, '#4a4a7a', '#2c2a52', '#100e26', 19, ['90,150,220', '160,90,200', '30,40,90', '90,200,190']);
    for (let i = 0; i < 46; i++) { const x = r() * BG_W, y = 352 + r() * 90; bgRock(g, x, y, 6 + r() * 15, 4 + r() * 9, i + 200, '#7a74a8', '#48427a', '#221c44'); }
    // 水たまり（光を映す）
    for (const [x, y, rx, ry] of [[470, 470, 190, 34], [820, 392, 80, 14], [120, 468, 90, 20]]) { const P = dense(ell(x, y, rx, ry, 11, .35, x), true, 5); bgFill(g, P, vg(g, y - ry, y + ry, '#1a3a6a', '#3a8ab0', '#14204a'), 2, '#9adcf077'); g.save(); pathOf(g, P); g.clip(); for (let i = 0; i < 26; i++) { const xx = x + (r() - .5) * rx * 2, yy = y + (r() - .5) * ry * 2; curve(g, [[xx - 12, yy], [xx, yy - 1], [xx + 12, yy]], 1.4, ['#c8f4ff88', '#c8a0ff66'][i % 2]); } g.restore(); }
    cluster(42, 420, 1.15, '90,220,255', 71); cluster(926, 424, 1.2, '210,120,255', 72); cluster(96, 40, .7, '210,120,255', 73, 1); cluster(872, 70, .8, '90,220,255', 74, 1); cluster(560, 24, .45, '110,240,200', 75, 1);
  },
  // ---------------- 雪の遺跡
  g => {
    bgSky(g, ['#10184a', '#3a3a82', '#9a6aa8', '#f4b8a8']);
    bgStars(g, 130, 190, 61);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [yy, rgb, seed] of [[60, '80,255,190', 2], [100, '120,190,255', 5], [44, '210,120,255', 9]]) { const r = rng(seed); for (let x = 40; x < 940; x += 7) { const y = yy + Math.sin(x * .011 + seed) * 34 + Math.sin(x * .031) * 9, h = 40 + r() * 60; const gr = g.createLinearGradient(0, y - h * .3, 0, y + h); gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(.3, `rgba(${rgb},${.05 + .09 * Math.abs(Math.sin(x * .017 + seed))})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x, y - h * .3, 9, h * 1.3); } }
    g.restore();
    const peak = (x, y, w, h, seed) => { const r = rng(seed), L = [[x - w, y]], R = []; for (let i = 1; i < 5; i++) { L.push([x - w + w * i / 5 + (r() - .5) * 24, y - h * i / 5 + (r() - .5) * 20]); R.push([x + w - w * i / 5 + (r() - .5) * 24, y - h * i / 5 + (r() - .5) * 20]); } const P = [...L, [x, y - h], ...R.reverse(), [x + w, y]]; bgFill(g, P, vg(g, y - h, y, '#f4f0ff', '#8a86c0', '#6a6aa0'), 0);
      g.save(); pathOf(g, P); g.clip(); bgFill(g, [[x, y - h], [x + w * .12, y - h * .66], [x - w * .04, y - h * .45], [x + w * .2, y - h * .2], [x + w * .06, y], [x + w, y]], 'rgba(50,50,120,.45)', 0); for (let i = 0; i < 8; i++) { const sx = x + (r() - .5) * w * .7, sy = y - h * (.3 + r() * .55); curve(g, [[sx, sy], [sx + (r() - .5) * 30, sy + h * .12], [sx + (r() - .5) * 50, sy + h * .28]], 2 + r() * 3, i % 2 ? '#ffffffaa' : '#3a3a7a66'); } g.restore(); };
    peak(170, 352, 220, 190, 3); peak(520, 352, 260, 150, 7); peak(830, 352, 230, 210, 11);
    bgSoft(g, 480, 330, 430, '255,220,220', .3);
    // 石づみの柱・アーチ
    const r = rng(83);
    const block = (x, y, w, h, seed) => { const q = rng(seed), j = () => (q() - .5) * 5; const P = dense([[x + j(), y + j()], [x + w * .5, y + j() * .6], [x + w + j(), y + j()], [x + w + j() * .6, y + h * .5], [x + w + j(), y + h + j()], [x + w * .5, y + h + j() * .6], [x + j(), y + h + j()], [x + j() * .6, y + h * .5]], true, 3); bgFill(g, P, vg(g, y, y + h, '#b8b0d0', '#7a749a', '#4a4668'), 2.2, '#22203a'); bgGrain(g, P, ['#ffffff33', '#1a183055'], Math.round(w * h / 40), 6, .5, seed, 1.3); curve(g, [[x + 4, y + 3], [x + w * .5, y + 2], [x + w - 5, y + 3]], 1.6, '#eae4ff99'); if (q() < .5) curve(g, [[x + w * q(), y + 2], [x + w * q(), y + h * .5], [x + w * q(), y + h - 2]], 1.2, '#22203acc'); };
    const snow = (x, y, w, seed) => { const q = rng(seed), P = dense([[x - 6, y + 4], [x + w * .12, y - 8 - q() * 4], [x + w * .5, y - 12], [x + w * .86, y - 7 - q() * 4], [x + w + 6, y + 4], [x + w * .72, y + 9 + q() * 6], [x + w * .5, y + 4], [x + w * .26, y + 12 + q() * 6]], true, 6); bgFill(g, P, vg(g, y - 12, y + 14, '#ffffff', '#e4ecff', '#a8b0e0'), 1.4, '#6a6a9a'); };
    const icicle = (x, y, L) => { const P = taper([[x, y - 4], [x + 1, y + L * .5], [x, y + L]], 7, .4, .1, 8); bgFill(g, P, vg(g, y, y + L, '#ffffff', '#b8e0ff', '#7ab0e8'), 0); curve(g, [[x - 1.6, y], [x - 1, y + L * .7]], 1, '#fff'); };
    const column = (x, base, n, w, seed) => { for (let i = 0; i < n; i++) block(x + Math.sin(i * 2.1 + seed) * 4, base - (i + 1) * 34, w, 35, seed + i); const top = base - n * 34; block(x - 9, top - 16, w + 18, 18, seed + 20); snow(x - 9, top - 16, w + 18, seed + 3); for (let k = 0; k < 4; k++) icicle(x - 2 + k * (w / 3.4), top + 2, 10 + r() * 22); };
    column(300, 356, 4, 34, 101); column(360, 354, 2, 30, 131); column(596, 352, 3, 30, 151);
    column(30, 396, 8, 62, 201); column(872, 398, 7, 60, 231);
    for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI * .62, x = 120 + Math.cos(a) * 92, y = 118 + Math.sin(a) * 74; g.save(); g.translate(x + 66, y + 14); g.rotate(a + Math.PI / 2); block(-19, -15, 38, 30, 300 + i); if (i % 2) snow(-19, -15, 38, 320 + i); g.restore(); }
    // 枯れ木
    for (const [x, y, s] of [[214, 362, 1], [758, 358, .85]]) { const bk = ['#2a1c34', '#4a3450', '#6a5070', '#c8b0d055']; bgTrunk(g, [[x, y], [x - 6 * s, y - 50 * s], [x + 4 * s, y - 96 * s], [x - 8 * s, y - 130 * s]], 15 * s, 3, x, bk); for (const [a, b, c] of [[[0, -52], [-26, -70], [-42, -104]], [[0, -74], [22, -96], [46, -100]], [[-2, -100], [-20, -118], [-22, -144]]]) { const P = taper([a, b, c].map(p => [x + p[0] * s, y + p[1] * s]), 7 * s, 1, 0, 12); bgFill(g, P, '#3a2844', 0); curve(g, [a, b, c].map(p => [x + p[0] * s, y + p[1] * s - 3]), 2.4 * s, '#eef2ff'); } }
    bgGround(g, '#f2f4ff', '#c4c8f0', '#7a7ab8', 23, ['255,255,255', '130,140,230', '255,200,220', '170,220,255']);
    // ふきだまりと足あと
    for (let i = 0; i < 16; i++) { const x = r() * BG_W, y = 356 + r() * 170, w = 40 + r() * 100; const P = dense([[x - w, y + 6], [x - w * .4, y - 9 - r() * 7], [x + w * .25, y - 6], [x + w, y + 6], [x, y + 11]], true, 6); bgFill(g, P, vg(g, y - 14, y + 11, '#ffffff', '#dce0fc', '#a0a4dc'), 0); curve(g, [[x - w * .7, y], [x - w * .2, y - 8], [x + w * .5, y - 2]], 1.6, '#ffffff'); }
    for (let i = 0; i < 13; i++) { const x = 90 + i * 30, y = 512 - i * 9 + (i % 2) * 9; g.beginPath(); g.ellipse(x, y, 7, 3.4, -.3, 0, TAU); g.fillStyle = '#7a7ec099'; g.fill(); curve(g, [[x - 5, y + 2], [x + 5, y + 1]], 1.2, '#ffffff'); }
    for (const [x, y, w] of [[96, 408, 30], [140, 396, 18], [842, 410, 26], [806, 396, 16], [520, 352, 18]]) { block(x - w, y - w * .6, w * 2, w * .8, x); snow(x - w, y - w * .6, w * 2, x + 2); }
    for (let i = 0; i < 40; i++) bgGrass(g, r() * BG_W, 360 + r() * 165, .5, ['#6a5a8a', '#c8b890', '#a89ab8'], i + 400);
  },
  // ---------------- 火山
  g => {
    bgSky(g, ['#120410', '#3a0c20', '#8a2418', '#f07828']);
    bgStars(g, 50, 120, 90);
    bgSoft(g, 610, 170, 260, '255,110,40', .55);
    const r = rng(97);
    const smoke = (x, y, s, seed) => { const q = rng(seed); for (let i = 0; i < 24; i++) { const t = i / 24, X = x + Math.sin(t * 5 + seed) * 40 * s + t * 120 * s + (q() - .5) * 40, Y = y - t * 180 * s + (q() - .5) * 24, R = (16 + t * 52) * s; bgSoft(g, X, Y, R, i % 3 ? '40,18,34' : '110,50,54', .6); bgSoft(g, X - R * .2, Y + R * .3, R * .55, '255,120,60', .22 * (1 - t)); } };
    smoke(610, 150, 1.1, 3); smoke(120, 260, .7, 8);
    const vol = dense([[300, 360], [420, 290], [500, 214], [560, 156], [588, 164], [610, 148], [638, 162], [668, 150], [720, 220], [800, 296], [920, 360]], true, 4);
    bgFill(g, vol, vg(g, 150, 360, '#4a1a20', '#2a1020', '#3a1420'), 0); bgGrain(g, vol, ['#ff805022', '#0a020866'], 520, 34, 1.4, 6, 2.4);
    bgSoft(g, 612, 152, 90, '255,200,90', .9);
    const lava = (pts, w) => { g.save(); g.globalCompositeOperation = 'lighter'; curve(g, pts, w * 3.4, '#ff300022'); curve(g, pts, w * 1.9, '#ff500055'); g.restore(); curve(g, pts, w, '#ff7a18'); curve(g, pts, w * .45, '#ffe27a'); };
    lava([[596, 162], [570, 214], [588, 250], [540, 306], [548, 356]], 6); lava([[628, 160], [656, 206], [646, 248], [700, 300], [690, 356]], 5); lava([[612, 156], [616, 200], [602, 226]], 4);
    const cliff = (P, seed, c0, c1) => { bgFill(g, P, vg(g, 180, 400, c0, c1), 2.4, '#0a0308'); bgGrain(g, P, ['#ff603028', '#00000070', '#a8404022'], 320, 26, 1.57, seed, 2.6); const q = rng(seed), [x0, y0, x1] = bbox(P); g.save(); pathOf(g, P); g.clip(); for (let x = x0; x < x1; x += 18 + q() * 20) curve(g, [[x, y0 + q() * 50], [x + (q() - .5) * 14, y0 + 100 + q() * 40], [x + (q() - .5) * 18, 400]], 1.6 + q() * 2.4, '#0a0208aa'); bgSoft(g, (x0 + x1) / 2, 400, (x1 - x0) * .8, '255,100,30', .4); g.restore(); };
    cliff([[-20, 400], [-20, 92], [34, 110], [52, 170], [96, 158], [112, 232], [168, 250], [190, 318], [252, 362], [252, 400]], 14, '#2a0c18', '#4a1a1c');
    cliff([[700, 400], [736, 340], [780, 302], [796, 226], [846, 214], [860, 140], [906, 150], [926, 76], [980, 60], [980, 400]], 18, '#2a0c18', '#4a1a1c');
    g.save(); g.translate(480, 350); g.scale(1, .12); bgSoft(g, 0, 0, 520, '255,190,70', .9); g.restore();
    bgGround(g, '#6a2a26', '#3a1620', '#14060e', 29, ['255,110,40', '20,4,12', '150,60,50', '110,40,90']);
    // 地面のひび割れ（中が光る）：折れ線で、先は細く、枝分かれさせる
    const crack = (P, k) => { const line = (w, col) => { for (let j = 0; j < P.length - 1; j++) { g.lineWidth = w * (1 - j / P.length * .8); g.strokeStyle = col; g.beginPath(); g.moveTo(P[j][0], P[j][1]); g.lineTo(P[j + 1][0], P[j + 1][1]); g.stroke(); } }; g.save(); g.globalCompositeOperation = 'lighter'; line(10 * k, '#ff40002a'); g.restore(); line(5 * k, '#160306'); line(2.4 * k, '#ff6a18'); line(.9 * k, '#ffe080'); };
    for (let i = 0; i < 17; i++) { let x = r() * BG_W, y = 370 + r() * 160; const P = [[x, y]], k = .6 + (y - 360) / 220, dir = r() < .5 ? -1 : 1; for (let j = 0; j < 6; j++) { x += dir * (7 + r() * 15); y += (j % 2 ? 1 : -1) * (2 + r() * 8); P.push([x, y]); } crack(P, k); const q = P[2]; crack([q, [q[0] + dir * 6, q[1] + 9 + r() * 6], [q[0] + dir * 17, q[1] + 12], [q[0] + dir * 22, q[1] + 22]], k * .6); }
    // 溶岩の池
    for (const [x, y, rx, ry] of [[480, 356, 150, 13], [70, 456, 110, 22], [900, 446, 100, 20]]) { bgSoft(g, x, y, rx * 1.1, '255,110,20', .45); const P = dense(ell(x, y, rx, ry, 11, .4, x + 3), true, 5); bgFill(g, P, vg(g, y - ry, y + ry, '#ffb030', '#ff6a14', '#c8280c'), 4, '#2a0a10'); g.save(); pathOf(g, P); g.clip(); for (let i = 0; i < 16; i++) { const X = x + (r() - .5) * rx * 1.8, Y = y + (r() - .5) * ry * 1.6; bgFill(g, dense(ell(X, Y, 8 + r() * 18, 3 + r() * 4, 7, .5, i + 5), true, 3), i % 3 ? '#5a1a18cc' : '#ffee90cc', 0); } g.restore(); }
    for (const [x, y, w, h] of [[40, 410, 46, 40], [132, 392, 24, 22], [918, 408, 48, 44], [826, 392, 26, 20], [360, 362, 18, 14], [680, 360, 22, 16]]) bgRock(g, x, y, w, h, x + y, '#7a3a34', '#3a1620', '#16060e');
    for (let i = 0; i < 30; i++) bgRock(g, r() * BG_W, 362 + r() * 74, 4 + r() * 9, 3 + r() * 6, i + 500, '#8a4a3a', '#4a2024', '#1c0a10');
    // こげた木と 骨
    for (const [x, y, s] of [[196, 370, .9], [792, 366, 1]]) { const bk = ['#0c0408', '#22101a', '#3a1c22', '#ff804055']; bgTrunk(g, [[x, y], [x + 8 * s, y - 44 * s], [x - 8 * s, y - 80 * s], [x + 2 * s, y - 112 * s]], 14 * s, 2, x, bk); for (const [a, b, c] of [[[4, -44], [30, -62], [36, -92]], [[-4, -72], [-28, -82], [-46, -108]]]) bgFill(g, taper([a, b, c].map(p => [x + p[0] * s, y + p[1] * s]), 7 * s, 1, 0, 12), '#22101a', 0); }
    for (const [x, y, a] of [[268, 470, .3], [650, 500, -.4], [560, 388, .15]]) { g.save(); g.translate(x, y); g.rotate(a); curve(g, [[-24, 0], [0, -3], [24, 1]], 8, '#2a0c10'); curve(g, [[-24, 0], [0, -3], [24, 1]], 5, '#d8c0a0'); for (const s of [-24, 24]) for (const d of [-3.6, 3.6]) { g.beginPath(); g.arc(s, d, 4, 0, TAU); g.fillStyle = '#d8c0a0'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#2a0c10'; g.stroke(); } g.restore(); }
  },
];
const stageOf = floor => clamp(Math.floor((floor || 0) / 5), 0, 3);
function bgBuild(i) {
  const c = document.createElement('canvas'); c.width = BG_W * 2; c.height = BG_H * 2; const g = c.getContext('2d'); g.scale(2, 2); g.lineJoin = 'round'; g.lineCap = 'round';
  BG_PAINT[i](g);
  // キャラが見やすいように、ふちと下を少し暗くする
  const v = g.createRadialGradient(BG_W / 2, BG_H * .55, BG_H * .4, BG_W / 2, BG_H * .55, BG_H * 1.1); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(6,2,20,.46)'); g.fillStyle = v; g.fillRect(0, 0, BG_W, BG_H);
  const d = g.createLinearGradient(0, 430, 0, BG_H); d.addColorStop(0, 'rgba(6,2,20,0)'); d.addColorStop(1, 'rgba(6,2,20,.4)'); g.fillStyle = d; g.fillRect(0, 430, BG_W, BG_H - 430);
  return c;
}
// ---- 動くもの（軽いものだけ）
let BG_DOT = null;
function bgGlow(c, x, y, R, col, a) {
  if (!BG_DOT) BG_DOT = {};
  let d = BG_DOT[col];
  if (!d) { d = BG_DOT[col] = document.createElement('canvas'); d.width = d.height = 32; const g = d.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.25, col); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
  c.globalAlpha = clamp(a, 0, 1); c.drawImage(d, x - R, y - R, R * 2, R * 2);
}
function drawStage(c, floor, t) {
  const i = stageOf(floor), img = BG_CACHE[i] || (BG_CACHE[i] = bgBuild(i));
  c.drawImage(img, 0, 0, BG_W, BG_H);
  c.save();
  if (i === 0) { // ほたると 落ち葉
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 26; k++) bgGlow(c, (k * 137 + Math.sin(t * .5 + k) * 34) % BG_W, 250 + (k * 53) % 180 + Math.sin(t * .8 + k * 2) * 14, 5 + k % 3 * 2, '#c8ff70', .35 + .5 * Math.sin(t * 2 + k * 1.7));
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = .8;
    for (let k = 0; k < 9; k++) { const y = (t * (18 + k * 3) + k * 97) % 470 - 20, x = (k * 191 + Math.sin(t + k) * 40) % BG_W; c.save(); c.translate(x, y); c.rotate(t * 1.3 + k); c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(0, -4, 6, 0); c.quadraticCurveTo(0, 4, -6, 0); c.fillStyle = k % 2 ? '#6ac478' : '#c8b050'; c.fill(); c.restore(); }
  } else if (i === 1) { // 水晶のまたたきと ただよう光
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, R, col] of [[42, 380, 76, '#50c8ff'], [926, 384, 80, '#c070ff'], [806, 310, 40, '#c070ff'], [180, 318, 34, '#50c8ff'], [640, 316, 30, '#60f0c0']]) bgGlow(c, x, y, R, col, .16 + .12 * Math.sin(t * 1.6 + x));
    for (let k = 0; k < 24; k++) bgGlow(c, (k * 113 + Math.sin(t * .4 + k) * 22) % BG_W, 420 - ((t * (8 + k % 5 * 3) + k * 71) % 380), 4 + k % 3, k % 2 ? '#80d8ff' : '#d0a0ff', .4 + .3 * Math.sin(t * 3 + k));
  } else if (i === 2) { // ふる雪
    for (let k = 0; k < 70; k++) bgGlow(c, ((k * 83 + Math.sin(t + k) * 26 - t * 12) % BG_W + BG_W) % BG_W, (t * (24 + k % 6 * 9) + k * 61) % BG_H, 2 + k % 4, '#eef4ff', .85);
  } else { // 火の粉と 溶岩の脈打ち
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, R] of [[480, 356, 170], [70, 456, 120], [900, 446, 110], [612, 152, 90]]) bgGlow(c, x, y, R, '#ff6a10', .12 + .1 * Math.sin(t * 2.2 + x));
    for (let k = 0; k < 40; k++) { const ph = (t * (.12 + k % 5 * .03) + k * .137) % 1; bgGlow(c, (k * 97 + Math.sin(t * 2 + k) * 24 + ph * 50) % BG_W, 490 - ph * 440, 2 + k % 3 * 1.6, k % 3 ? '#ff8a20' : '#ffd050', (1 - ph) * .9); }
  }
  c.restore();
}
