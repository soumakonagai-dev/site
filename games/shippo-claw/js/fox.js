'use strict';
// しっぽクロー：主人公のキツネ。ふだんは四足、こうげきの時は立ち上がる。
// 輪郭は太さが変わる線。毛の房は、根もとを体に食い込ませて描く。
const FOXC = { d: '#8a3410', m: '#e8792a', l: '#ffc070', cream: '#fff3df', creamD: '#e6c79c', sock: '#3a2430', sockL: '#6e4a52', line: '#2a1420' };
const lp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// 場所によって太さが変わる輪郭線（下と右がわを太く、上は細く）
function inkLoop(c, P, w = 2.6) {
  let cy = 0; for (const p of P) cy += p[1]; cy /= P.length;
  c.strokeStyle = FOXC.line; c.lineCap = 'round'; c.lineJoin = 'round';
  pathOf(c, P); c.lineWidth = w * .75; c.stroke();
  c.beginPath(); let on = false; for (let i = 0; i <= P.length; i++) { const p = P[i % P.length]; if (p[1] > cy + 2) { on ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); on = true; } else on = false; }
  c.lineWidth = w * 1.25; c.stroke();
}
// 毛の模様は 1回だけ描いて、向きを変えて 貼る
const FUR_PAT = new Map();
function furPattern(c, cols, len) {
  const key = cols.join('') + len; let p = FUR_PAT.get(key);
  if (!p) {
    const N = 96, K_ = 3, cv = document.createElement('canvas'); cv.width = cv.height = N * K_; const g = cv.getContext('2d'), r = rng(len * 7 + cols.length); g.scale(K_, K_); g.lineCap = 'round';
    for (let i = 0; i < 430; i++) {
      const x = r() * N, y = r() * N, a = (r() - .5) * .6, L = len * (.6 + r() * .9);
      g.strokeStyle = cols[Math.floor(r() * cols.length)]; g.lineWidth = .5 + r() * .8;
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (x + ox > N + L || x + ox + L < 0 || y + oy > N + L || y + oy < -L) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + L * .5, y + oy + Math.sin(a) * L * .5 - 1.4, x + ox + L * Math.cos(a), y + oy + L * Math.sin(a)); g.stroke(); }
    }
    p = c.createPattern(cv, 'repeat'); p.setTransform(new DOMMatrix([1 / K_, 0, 0, 1 / K_, 0, 0])); FUR_PAT.set(key, p);
  }
  return p;
}
function furIn(c, P, cols, flow, n, len, seed) {
  const pat = furPattern(c, cols, len);
  pat.setTransform(new DOMMatrix().translate(P[0][0], P[0][1]).rotate(flow * 180 / Math.PI).translate(seed * 13 % 96, seed * 29 % 96).scale(1 / 3));
  pathOf(c, P); c.fillStyle = pat; c.fill();
}
function furPart(c, P, seed, flow, o = {}) {
  const [, y0, , y1] = bbox(P);
  pathOf(c, P); c.fillStyle = vg(c, y0, y1, o.top || '#f89a3e', o.mid || FOXC.m, o.bot || '#c2571a'); c.fill();
  furIn(c, P, o.cols || [FOXC.d, '#c85a18', FOXC.m, '#ff9c44', FOXC.l], flow, o.n || 110, o.len || 7, seed);
  if (o.line !== 0) inkLoop(c, P, o.w || 2.8);
}
// 毛の房：根もと(root)は体の中。根もとでは線が消えて、先にいくほど線がはっきりする
function lock(c, root, mid, tip, w, fill, lw = 2.2) {
  const P = taper([root, mid, tip], w, .4, .15, 7), N = P.length / 2;
  pathOf(c, P); c.fillStyle = fill; c.fill();
  c.strokeStyle = FOXC.line; c.lineCap = 'round';
  const edge = E => { const from = Math.floor((E.length - 1) * .34); c.beginPath(); c.moveTo(E[from][0], E[from][1]); for (let i = from + 1; i < E.length - 1; i++) c.lineTo(E[i][0], E[i][1]); c.lineWidth = lw * .85; c.stroke(); };
  edge(P.slice(0, N)); edge(P.slice(N).reverse());
  curve(c, [lp(root, mid, .7), mid, lp(mid, tip, .55)], .9, '#ffffff66');
}
// 輪郭から中へ食い込む、先の細い毛の線
function notch(c, a, b, c2, w = 2.2) { const P = taper([a, b, c2], w, .2, 0, 6); pathOf(c, P); c.fillStyle = FOXC.line; c.fill(); }

function blend(c, P, inner, outer, flow, len, seed) {
  const D = dense(P, true, 3), r = rng(seed), bag = new Map(); c.lineCap = 'round';
  for (let i = 0; i < D.length; i++) {
    const p = D[i];
    for (const [cols, off] of [[inner, 2.6], [outer, -2.6]]) {
      const x = p[0] + (r() - .5) * 6, y = p[1] + (r() - .5) * 6 + off * .3, a = flow + (r() - .5) * .9, L = len * (.5 + r());
      const col = cols[Math.floor(r() * cols.length)];
      let q = bag.get(col); if (!q) bag.set(col, q = new Path2D());
      q.moveTo(x - Math.cos(a) * L * .5, y - Math.sin(a) * L * .5); q.lineTo(x + Math.cos(a) * L * .5, y + Math.sin(a) * L * .5);
    }
  }
  const keep = c.globalAlpha; c.globalAlpha = keep * .7; c.lineWidth = 1.1; // 同じ色は まとめて 1回で描く
  for (const [col, q] of bag) { c.strokeStyle = col; c.stroke(q); }
  c.globalAlpha = keep;
}
const FUR_O = ['#e8792a', '#f89a3e', '#c85a18', '#ffb060'], FUR_W = ['#fff8ec', '#ffe9c8', '#ffffff'];

function foxLeg(c, A, far, seed, footDir) {
  const P = taper(A, far ? 14 : 17, 5.6, .06, 9);
  furPart(c, P, seed, Math.PI / 2, far ? { top: '#b85418', mid: '#9c4414', bot: '#7a320e', cols: [FOXC.d, '#9c4414', '#b85418', '#c86a26'], n: 45, w: 2.4 } : { n: 55, w: 2.6 });
  // くつした（黒い足さき）
  const k = lp(A[A.length - 2], A[A.length - 1], .35), e = A[A.length - 1];
  const S = taper([k, lp(k, e, .5), e], far ? 6.4 : 7.6, far ? 6 : 7, .05, 6); pathOf(c, S); c.fillStyle = far ? '#2a1a24' : FOXC.sock; c.fill(); inkLoop(c, S, 2.2);
  const paw = dense([[e[0] - 7, e[1] - 4], [e[0] + 1, e[1] - 6], [e[0] + 9 * footDir, e[1] - 2], [e[0] + 9 * footDir, e[1] + 3], [e[0] - 6, e[1] + 3]], true, 5);
  pathOf(c, paw); c.fillStyle = far ? '#2a1a24' : FOXC.sock; c.fill(); inkLoop(c, paw, 2.2);
  for (let q = 0; q < 2; q++) curve(c, [[e[0] + 2 + q * 4, e[1] - 1], [e[0] + 3 + q * 4, e[1] + 3]], 1.1, FOXC.sockL);
  for (let q = 0; q < 3; q++) notch(c, [k[0] - 5 + q * 4, k[1] - 3], [k[0] - 4 + q * 4, k[1] + 1], [k[0] - 3 + q * 4, k[1] + 5], 2);
}

// o: { s: 立ち上がり 0〜1, swing: うでの角度, w: ぶき, run: はしりの位相 }
function drawFox(c, t, mood = 'idle', hp = 1, o = {}) {
  const s = o.s || 0, run = o.run, br = Math.sin(t * 2.4) * 1.3;
  const bk = mood === 'happy' ? -Math.abs(Math.sin(t * 9)) * 6 : 0;
  c.save(); c.lineJoin = 'round';
  c.beginPath(); c.ellipse(-2, 3, 52 - s * 14, 8, 0, 0, TAU); c.fillStyle = '#0004'; c.fill();
  c.translate(0, bk);
  const hip = lp([-27, -40 + br * .3], [-6, -36 + br * .3], s), ch = lp([16, -43 + br], [5, -70 + br], s), head = lp([36, -70 + br], [13, -106 + br], s);
  let ux = ch[0] - hip[0], uy = ch[1] - hip[1]; const um = Math.hypot(ux, uy); ux /= um; uy /= um; const nx = uy, ny = -ux; // n = せなか側
  const at = (p, u, n) => [p[0] + ux * u + nx * n, p[1] + uy * u + ny * n];
  const g1 = run == null ? 0 : Math.sin(run), g2 = run == null ? 0 : Math.cos(run);
  const hindPaw = dx => lp([-33 + dx + g1 * 12, -3 - Math.max(0, g2) * 9], [-13 + dx * 1.4, -3], s);
  const forePaw = dx => lp([27 + dx - g1 * 12, -3 - Math.max(0, -g2) * 9], [23 + dx * .6, -52], s);
  const sw = o.swing == null ? 0 : o.swing, shoulder = at(ch, -1, -4);
  const reach = a => [shoulder[0] + Math.cos(a) * (o.reach || 27), shoulder[1] + Math.sin(a) * (o.reach || 27)];
  const hand = lp(forePaw(0), reach(sw), o.w != null || o.swing != null ? Math.min(1, s * 1.7) : 0);
  // ---- しっぽを ぬすまれた あと（毛玉とほうたい）
  const stub = at(hip, -24, 6);
  for (let i = 0; i < 4; i++) { const a = 2.6 + i * .5 + Math.sin(t * 6 + i) * .08; lock(c, at(hip, -14, 4), [stub[0] + Math.cos(a) * 6, stub[1] + Math.sin(a) * 6 - 3], [stub[0] + Math.cos(a) * 16, stub[1] + Math.sin(a) * 15 - 4], 13, i % 2 ? FOXC.cream : '#ffdcae'); }
  curve(c, [[stub[0] - 1, stub[1] - 7], [stub[0] + 7, stub[1] + 6]], 6, FOXC.line); curve(c, [[stub[0] - 1, stub[1] - 7], [stub[0] + 7, stub[1] + 6]], 3.8, '#fff'); curve(c, [[stub[0] + 1, stub[1] - 3], [stub[0] + 5, stub[1] + 2]], 1.6, '#e8465a');
  // ---- おくの足（根もとは体の中）
  foxLeg(c, [at(hip, 2, -2), lp([-9, -30], [10, -28], s), lp([-32, -17], [-7, -15], s), hindPaw(9)], true, 31, 1);
  foxLeg(c, [at(ch, -2, -2), lp([22, -22], [20, -52], s), forePaw(9)], true, 37, 1);
  // ---- どう
  const mid = lp(hip, ch, .5);
  const body = dense([at(hip, -6, 17), at(mid, -2, 13 + br * .4), at(ch, -4, 21), at(ch, 12, 16), at(ch, 19, 1), at(ch, 13, -18), at(ch, -4, -22), at(mid, 2, -9), at(hip, 4, -15), at(hip, -15, -10), at(hip, -20, 5)], true, 8);
  furPart(c, body, 5, Math.atan2(-uy, -ux) + .15, { n: 230, len: 8, w: 3.2 });
  // おなかの白い毛（下がわに沿って）
  const belly = dense([at(ch, 14, 0), at(ch, 13, -12), at(ch, -4, -20), at(mid, 0, -15), at(hip, 6, -19), at(hip, 14, -10), at(mid, 6, -5), at(ch, 0, 2)], true, 7);
  c.save(); pathOf(c, body); c.clip(); furPart(c, belly, 8, Math.atan2(-uy, -ux) + .4, { top: FOXC.cream, mid: FOXC.cream, bot: FOXC.creamD, cols: [FOXC.creamD, '#f4ddb8', '#fff8ec', '#ffffff'], n: 90, line: 0 }); blend(c, belly, FUR_W, FUR_O, Math.atan2(-uy, -ux) + .4, 7, 15); c.restore();
  creases(c, body, 21);
  // せなか・おしりの毛の房
  for (let i = 0; i < 4; i++) lock(c, at(hip, 8 + i * 10, 13), at(hip, 1 + i * 10, 21), at(hip, -9 + i * 10, 24 + Math.sin(t * 3 + i) * .8 - (i % 2) * 2), 10, i % 2 ? '#f08a34' : '#e8792a');
  // ---- てまえの後ろ足と もも（ももを上からかぶせて、付け根を体につなげる）
  foxLeg(c, [at(hip, 0, -8), lp([-15, -27], [8, -26], s), lp([-40, -15], [-12, -14], s), hindPaw(0)], false, 41, 1);
  const th = dense([at(hip, -16, 2), at(hip, -5, 14), at(hip, 11, 9), at(hip, 15, -5), at(hip, 9, -17), at(hip, -3, -20), at(hip, -14, -12)], true, 7);
  furPart(c, th, 12, 1.9, { n: 80, len: 8, line: 0 });
  curve(c, [at(hip, -3, 14), at(hip, 9, 11), at(hip, 15, -3), at(hip, 9, -17)], 1.7, '#4a1a08bb');
  curve(c, [at(hip, -15, 4), at(hip, -18, -5), at(hip, -12, -13)], 2.2, FOXC.line);
  curve(c, [at(hip, -6, 7), at(hip, 3, 8), at(hip, 9, 2)], 2.4, '#ffd09088');
  // ---- くび（胸から 頭の中まで）
  const neck = dense([at(ch, -10, 14), lp(at(ch, 2, 20), [head[0] - 16, head[1] - 4], .55), [head[0] - 8, head[1] - 6], [head[0] + 8, head[1] + 14], at(ch, 17, 0), at(ch, 6, -6)], true, 8);
  furPart(c, neck, 17, Math.PI * .65, { n: 80, len: 7, w: 2.4 });
  // ---- むなげ（首もとから 体へ 食い込む房）
  for (let i = 0; i < 5; i++) lock(c, at(ch, 7 - i, 12 - i * 6), at(ch, 14 - i * 1.4, 5 - i * 7), at(ch, 6 - i * 4.5, -7 - i * 5.6 + Math.sin(t * 2.6 + i)), 13, i % 2 ? '#fff8ec' : '#fbe8c8', 2);
  // ---- スカーフ
  const nk = lp(ch, head, .42), fl = Math.sin(t * 5) * 4;
  const tail1 = dense([[nk[0] - 12, nk[1]], [nk[0] - 30, nk[1] - 4 + fl], [nk[0] - 46, nk[1] + 4 - fl], [nk[0] - 36, nk[1] + 7 - fl * .5], [nk[0] - 42, nk[1] + 14 - fl * .5], [nk[0] - 24, nk[1] + 10 + fl * .3], [nk[0] - 9, nk[1] + 9]], true, 6);
  pathOf(c, tail1); c.fillStyle = vg(c, nk[1] - 6, nk[1] + 14, '#3cc8aa', '#157a6c'); c.fill(); inkLoop(c, tail1, 2.4); curve(c, [[nk[0] - 14, nk[1] + 5], [nk[0] - 28, nk[1] + 3 + fl * .5], [nk[0] - 38, nk[1] + 6]], 1.4, '#0d5a50');
  const band = dense([[nk[0] - 19, nk[1] - 7], [nk[0] + 2, nk[1] - 3], [nk[0] + 19, nk[1] - 8], [nk[0] + 21, nk[1] + 2], [nk[0] + 4, nk[1] + 12], [nk[0] - 18, nk[1] + 5]], true, 7);
  pathOf(c, band); c.fillStyle = vg(c, nk[1] - 8, nk[1] + 12, '#5ee8c8', '#189080'); c.fill(); inkLoop(c, band, 2.6);
  for (let i = 0; i < 3; i++) curve(c, [[nk[0] - 14 + i * 11, nk[1] - 3], [nk[0] - 9 + i * 11, nk[1] + 2], [nk[0] - 10 + i * 11, nk[1] + 7]], 1.3, '#0d5a50');
  // ---- あたま
  foxHead(c, t, head, mood, hp, o.w != null && s > .5 && !o.shield);
  // ---- てまえの前足（うで）
  if (o.w && s > .3) {
    foxLeg(c, [shoulder, lp(shoulder, hand, .55), hand], false, 47, 1);
    if (o.shield) drawWeapon(c, o.w, hand[0] + 9, hand[1] + 6, 1.12);
    else { c.save(); c.translate(hand[0], hand[1]); c.rotate(sw + .85); drawWeapon(c, o.w, 29, -32, .92); c.restore(); }
    const grip = dense([[hand[0] - 7, hand[1] - 5], [hand[0] + 6, hand[1] - 6], [hand[0] + 8, hand[1] + 4], [hand[0] - 5, hand[1] + 7]], true, 6); pathOf(c, grip); c.fillStyle = FOXC.sock; c.fill(); inkLoop(c, grip, 2.2);
  } else foxLeg(c, [shoulder, s > .5 ? lp(shoulder, hand, .5) : lp([13 - g1 * 5, -21], [20, -56], s), hand], false, 47, 1);
  // かたの盛り上がり（うでの付け根にかぶせる）
  const sh = dense([at(ch, -13, 3), at(ch, -3, 11), at(ch, 8, 4), at(ch, 8, -9), at(ch, 0, -16), at(ch, -9, -9)], true, 7);
  furPart(c, sh, 26, 1.7, { n: 60, len: 8, line: 0 });
  curve(c, [at(ch, -13, 4), at(ch, -12, -6), at(ch, -5, -14)], 1.5, '#4a1a08aa');
  curve(c, [at(ch, -5, 6), at(ch, 3, 3), at(ch, 5, -5)], 2.2, '#ffd09088');
  for (let i = 0; i < 3; i++) notch(c, at(ch, -10 + i * 4.5, -13 - i), at(ch, -8 + i * 4.5, -8), at(ch, -5 + i * 4.5, -3), 1.8);
  c.restore();
}

function foxHead(c, t, p, mood, hp, fierce) {
  c.save(); c.translate(p[0], p[1]); c.scale(.94, .94); if (mood === 'hurt') c.rotate(Math.sin(t * 40) * .06);
  const tw = Math.sin(t * 1.7) > .96 ? .14 : 0;
  // みみ（根もとは頭の中）
  for (const [sg, bx] of [[-1, -16], [1, 18]]) {
    c.save(); c.translate(bx, -14); c.rotate(sg * (.16 + tw)); const E = dense([[-13, 6], [-11, -14], [sg * 2, -34], [9, -16], [13, 6]], true, 8);
    furPart(c, E, 60 + sg, -Math.PI / 2, { n: 45, len: 6, w: 2.8 });
    const In = dense([[-7, 3], [-5, -11], [sg * 1.4, -24], [5, -11], [7, 3]], true, 6); pathOf(c, In); c.fillStyle = vg(c, -24, 3, '#7a2a30', '#ffb0a0'); c.fill();
    const tip = dense([[-6, -21], [sg * 2, -34], [6, -23], [1, -25]], true, 5); pathOf(c, tip); c.fillStyle = FOXC.sock; c.fill(); inkLoop(c, tip, 1.8);
    for (let i = -1; i <= 1; i++) lock(c, [i * 3.4, 6], [i * 4.6 - sg, -3], [i * 6 - sg * 3, -12 - (i ? 0 : 4)], 5, FOXC.cream, 1);
    c.restore();
  }
  // ほおの毛の房（顔の下に食い込む）
  for (const sg of [-1, 1]) for (let i = 0; i < 3; i++) lock(c, [sg * 12, 2 + i * 3], [sg * 26, 3 + i * 5], [sg * (38 - i * 4) + (sg < 0 ? -1 : 0), -1 + i * 9], 13 - i * 1.5, i === 2 ? FOXC.cream : '#ee8630');
  const H = dense([[-26, 0], [-23, -13], [-12, -21], [2, -23], [15, -19], [23, -9], [33, -3], [46, 2], [50, 7], [46, 12], [32, 16], [20, 19], [6, 21], [-9, 18], [-21, 11]], true, 8);
  furPart(c, H, 9, Math.PI * .8, { n: 190, len: 5.5, w: 2.8 });
  // くちもと〜あごの白い毛
  const M = dense([[-22, 4], [-10, 3], [0, 8], [12, 5], [24, 1], [36, 6], [50, 8], [44, 16], [24, 20], [6, 23], [-10, 20]], true, 7);
  c.save(); pathOf(c, H); c.clip(); furPart(c, M, 14, Math.PI * .8, { top: '#fffaf0', mid: FOXC.cream, bot: FOXC.creamD, cols: [FOXC.creamD, '#f4ddb8', '#fff8ec', '#ffffff'], n: 90, len: 4.5, line: 0 }); blend(c, M, FUR_W, FUR_O, Math.PI * .85, 5, 23); c.restore();
  // 目のまわりと はなすじの 色のうつり
  c.save(); pathOf(c, H); c.clip();
  for (const [x, y, rr, col] of [[10, -2, 17, '255,214,150'], [30, 0, 15, '150,50,20'], [-6, -20, 20, '120,36,16'], [-20, 6, 14, '255,200,120']]) { const g = c.createRadialGradient(x, y, 1, x, y, rr); g.addColorStop(0, `rgba(${col},.42)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  c.restore();
  inkLoop(c, H, 2.2);
  // 鼻づらのしわ（こうげきの時は 深くなる）
  for (let i = 0; i < (fierce ? 3 : 2); i++) curve(c, [[27 + i * 4.5, -2 + i], [29 + i * 4.5, 2 + i * .5], [28 + i * 4, 5 + i * .6]], fierce ? 1.4 : .9, '#7a2a1088');
  // 目じりの黒いすじ（きつねの くまどり）
  notch(c, [13, -5], [17, 1], [27, 5], 2.6);
  // め
  if (mood === 'hurt') { curve(c, [[3, -10], [11, -6]], 2.8, FOXC.line); curve(c, [[3, -2], [11, -6]], 2.8, FOXC.line); }
  else if (mood === 'happy') curve(c, [[2, -5], [8, -10], [15, -6]], 3, FOXC.line);
  else {
    const bl = Math.sin(t * .9) > .985 ? .15 : 1;
    c.save(); c.translate(8, -6); c.rotate(.18); c.scale(1, bl * (fierce ? .82 : 1));
    const E = dense([[-7.5, 0], [-3, -4.6], [3, -4.8], [8, -1.6], [3, 3.2], [-3, 3.4]], true, 7); pathOf(c, E); c.fillStyle = vg(c, -5, 4, '#7a3a08', '#ffc030'); c.fill();
    c.save(); c.clip(); c.beginPath(); c.ellipse(1.4, -.4, 1.5, 4.6, 0, 0, TAU); c.fillStyle = '#14060c'; c.fill(); c.restore();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-.6, -2, 1.3, 0, TAU); c.fill();
    const lid = taper([[-10, 1.6], [-3, -5.2], [3, -5.6], [10, -1.4]], 1.2, 2, 1.2, 7); pathOf(c, lid); c.fillStyle = FOXC.line; c.fill(); curve(c, [[-7, 1], [-1, 3.8], [6, 2]], .9, FOXC.line);
    c.restore();
    notch(c, [-3, -14 - (fierce ? 0 : 2)], [6, -14], [16, -9 + (fierce ? 3 : -2)], fierce ? 3 : 1.8);
  }
  // はな（鼻づらの先）・くち
  const N = dense([[44, 1], [49, 2], [52.5, 6], [50, 10], [45, 9], [42.5, 5]], true, 6); pathOf(c, N); c.fillStyle = FOXC.line; c.fill(); c.beginPath(); c.ellipse(47, 4, 2.2, 1.1, .3, 0, TAU); c.fillStyle = '#fff9'; c.fill();
  if (mood === 'happy' || fierce) {
    const Mo = dense([[21, 11], [33, 12], [46, 11], [40, 17], [29, 21], [22, 17]], true, 6); pathOf(c, Mo); c.fillStyle = vg(c, 11, 21, '#5a0c1c', '#c02a40'); c.fill(); inkLoop(c, Mo, 1.6);
    curve(c, [[26, 18], [33, 16], [40, 16]], 3.4, '#e8607a');
    for (const [x, y, d] of [[24, 11.4, 6], [31, 12, 2.6], [36, 12, 2.6], [42, 11.4, 5]]) poly(c, [[x - 1.6, y], [x + .4, y + d], [x + 2, y]], '#fff', .5);
    poly(c, [[26, 19], [28, 14.5], [30, 19.4]], '#fff', .5);
  } else curve(c, [[46, 10], [45, 12.5], [38, 14], [30, 14.5], [22, hp < .35 ? 17 : 13]], 1.6, FOXC.line);
  // ひげと ひげの根もと
  for (const [x, y] of [[34, 7], [38, 9], [32, 10]]) { c.beginPath(); c.arc(x, y, .8, 0, TAU); c.fillStyle = FOXC.line; c.fill(); }
  for (let i = 0; i < 3; i++) curve(c, [[35, 7 + i * 2], [50, 4 + i * 8], [62, 6 + i * 11]], .65, '#fffc');
  if (hp < .35 || mood === 'hurt') { const D = dense([[-6, -22], [-2, -14], [-6, -10], [-10, -14]], true, 6); pathOf(c, D); c.fillStyle = '#bfe8ff'; c.fill(); inkLoop(c, D, 1.6); }
  c.restore();
}
