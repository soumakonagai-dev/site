'use strict';
// しっぽクロー：仕上げ（色の境目をなじませる／しわ）と、てきの攻撃の体の動き

// しわ：輪郭の下がわに沿って、影の線と光の線を1組ずつ入れる
function creases(c, P, seed) {
  const D = dense(P, true, 6), r = rng(seed), [x0, y0, x1, y1] = bbox(D), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const low = D.map((p, i) => i).filter(i => D[i][1] > cy - (y1 - y0) * .05);
  if (low.length < 14) return;
  c.save(); pathOf(c, D); c.clip();
  for (let k = 0; k < 4; k++) {
    const i0 = low[Math.floor((k + r() * .7) / 4 * (low.length - 12))], L = 7 + Math.floor(r() * 7), deep = .07 + r() * .13;
    const pt = (j, d) => { const p = D[(i0 + j) % D.length]; return [p[0] + (cx - p[0]) * d, p[1] + (cy - p[1]) * d]; };
    const A = [pt(0, deep * .4), pt(L >> 1, deep * 1.5), pt(L, deep)], w = Math.min(3.6, (x1 - x0) / 40 + 1);
    pathOf(c, taper(A, .5, .5, w * 2.4, 7)); c.fillStyle = 'rgba(40,6,40,.3)'; c.fill();
    pathOf(c, taper(A.map(p => [p[0] - 1.5, p[1] - 3]), .4, .4, w * 1.8, 7)); c.fillStyle = 'rgba(255,244,214,.34)'; c.fill();
  }
  c.restore();
}
// 色のうつろい：面の中に、あたたかい光と つめたい影を ぼかして重ねる
function tint(c, P) {
  const [x0, y0, x1, y1] = bbox(P), W = x1 - x0, H = y1 - y0, R = Math.max(W, H);
  c.save(); pathOf(c, P); c.clip();
  for (const [x, y, k, col] of [[.3, .22, .55, '255,214,130'], [.82, .5, .45, '255,110,150'], [.55, 1.02, .65, '80,50,190'], [.05, .72, .4, '60,200,190']]) {
    const g = c.createRadialGradient(x0 + W * x, y0 + H * y, 1, x0 + W * x, y0 + H * y, R * k); g.addColorStop(0, `rgba(${col},.2)`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fillRect(x0, y0, W, H);
  }
  c.restore();
}
const sizeOf = P => { const [x0, y0, x1, y1] = bbox(P); return { min: Math.min(x1 - x0, y1 - y0), area: (x1 - x0) * (y1 - y0) }; };
const shapeBase = shape;
shape = function (ctx, pts, fill, lw = 4, stroke = OUT) {
  shapeBase(ctx, pts, fill, lw, stroke);
  const s = sizeOf(pts);
  if (!lw) { // ふちのない色面は、同じ色を うすく はみ出させて なじませる
    if (s.min < 12) return;
    ctx.save(); smooth(ctx, pts); ctx.strokeStyle = fill; ctx.lineJoin = 'round';
    for (const [w, a] of [[9, .16], [5.5, .24], [2.6, .4]]) { ctx.lineWidth = w; ctx.globalAlpha = a; ctx.stroke(); }
    ctx.restore();
  } else if (s.area > 4200 && s.min > 40 && lw >= 3.4) { tint(ctx, dense(pts, true, 4)); creases(ctx, pts, Math.round(s.area) % 97 + 3); smooth(ctx, pts); ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
};
const skinBase = skin;
skin = function (c, P, pal, o = {}) {
  skinBase(c, P, pal, o);
  const s = sizeOf(P); if (s.area < 2600 || s.min < 30) return;
  tint(c, P); creases(c, P, (o.seed || 3) + 11);
  if (o.line !== 0) { pathOf(c, P); c.lineWidth = o.lw || 4.6; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke(); }
};
// てきの絵 全体に、そのてきの色を ぼかして のせる（色の境目が自然になる）
function washEnemy(e, id, S) {
  const col = (typeof FOE !== 'undefined' && FOE[id] && FOE[id].col) || ['#804020', '#c08040', '#f0d090'];
  e.save(); e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'source-atop';
  for (const [x, y, r, c, a] of [[.38, .56, .26, '#ffdc96', .26], [.66, .7, .24, col[2], .22], [.3, .76, .22, col[1], .2], [.52, .92, .28, '#3a2090', .11], [.7, .5, .18, '#ff6a9a', .13]]) {
    const g = e.createRadialGradient(S * x, S * y, 2, S * x, S * y, S * r); g.addColorStop(0, c); g.addColorStop(1, c.slice(0, 7) + '00');
    e.globalAlpha = a; e.fillStyle = g; e.fillRect(0, 0, S, S);
  }
  e.restore();
}

// ---- てきの攻撃：ためて→ふりぬいて→もどる。絵を横の帯に分けて、体をしならせる
function attackPose(m) {
  const p = clamp(m.t / m.dur, 0, 1), k = x => clamp(x, 0, 1);
  const wind = p < .34 ? ease(k(p / .34)) : p < .48 ? 1 - ease(k((p - .34) / .14)) : 0;
  const hit = p < .34 ? 0 : p < .52 ? ease(k((p - .34) / .18)) : 1 - ease(k((p - .52) / .48));
  const P = { p, wind, hit, lean: wind * 1 - hit * 1.7, sx: 1 + wind * .09 - hit * .05, sy: 1 - wind * .12 + hit * .07, rot: 0 };
  if (m.s === 'slam' || m.s === 'jump') { P.sx = 1 + wind * .16 + hit * .1; P.sy = 1 - wind * .2 - hit * .06; P.lean *= .45; }
  else if (m.s === 'swoop') { P.rot = wind * .2 - hit * .34; P.lean *= .7; }
  else if (m.s === 'rush') { P.rot = -hit * .16; P.sx = 1 + hit * .14; P.sy = 1 - hit * .08; }
  else if (m.s === 'lunge') { P.sx = 1 - wind * .06 + hit * .16; }
  else { P.lean *= .5; P.sx = 1 - wind * .05 + hit * .12; P.sy = 1 + wind * .12 - hit * .06; } // まほう・ブレス：のけぞって ふくらむ
  return P;
}
function drawWarp(g, src, X, Y, Dw, A) {
  const S = src.width, n = 30, hh = Dw / n, foot = 400 / 440;
  g.save(); g.translate(X, Y - Dw * .3); g.rotate(A.rot); g.translate(0, Dw * .3); g.scale(A.sx, A.sy);
  for (let i = 0; i < n; i++) {
    const h = clamp((foot - (i + .5) / n) / .6, 0, 1.25), dx = A.lean * h * h * Dw * .075;
    g.drawImage(src, 0, i * S / n, S, S / n, -Dw / 2 + dx, -Dw * foot + i * hh, Dw, hh + .8);
  }
  g.restore();
}
function drawAttack(g, src, X, Y, Dw, sc, m, col, ranged) {
  const A = attackPose(m);
  if (A.hit > .25 && !ranged) { const a0 = g.globalAlpha; for (let i = 2; i >= 1; i--) { g.globalAlpha = a0 * .2 * A.hit; drawWarp(g, src, X + i * 34 * A.hit, Y, Dw, A); } g.globalAlpha = a0; }
  drawWarp(g, src, X, Y, Dw, A);
  const mx = X - Dw * .2 * A.sx + A.lean * Dw * .04, my = Y - 140 * sc;
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  if (ranged) { // 口もとに 力が たまる
    const q = A.p < .5 ? A.p / .5 : 0;
    if (q > 0) { const R = 8 + 34 * q, gr = g.createRadialGradient(mx, my, 1, mx, my, R); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.45, col); gr.addColorStop(1, col.slice(0, 7) + '00'); g.fillStyle = gr; g.beginPath(); g.arc(mx, my, R, 0, TAU); g.fill();
      g.strokeStyle = col; g.lineWidth = 2.4; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + q * 5, r1 = R + 46 * (1 - q) + 14; g.beginPath(); g.moveTo(mx + Math.cos(a) * r1, my + Math.sin(a) * r1); g.lineTo(mx + Math.cos(a) * (R + 4), my + Math.sin(a) * (R + 4)); g.stroke(); } }
  } else if (A.hit > .15) { // ふりぬきの 三日月
    for (let i = 0; i < 3; i++) { const r = (64 + i * 22) * (.6 + sc * .6); g.globalAlpha = A.hit * (.85 - i * .2); g.strokeStyle = i ? col : '#ffffff'; g.lineWidth = (13 - i * 3) * A.hit; g.beginPath(); g.arc(mx + 40, my, r, Math.PI * .68, Math.PI * (.68 + .66 * Math.min(1, A.hit * 1.3))); g.stroke(); }
  }
  g.restore();
}
// かみつきの きば（上下から とじる）
function drawJaws(g, x, y, p, col) {
  const close = p < .45 ? ease(p / .45) : 1, a = p > .7 ? 1 - (p - .7) / .3 : 1, gap = 96 * (1 - close) + 6;
  g.save(); g.globalAlpha = a; g.translate(x, y);
  for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) {
    const bx = i * 22, L = (i === -2 || i === 2) ? 54 : 30, y0 = s * (gap + L + (9 - i * i) * -2);
    g.beginPath(); g.moveTo(bx - 12, y0); g.quadraticCurveTo(bx - 6, y0 - s * L * .5, bx + 2, y0 - s * L); g.quadraticCurveTo(bx + 8, y0 - s * L * .45, bx + 12, y0); g.closePath();
    const gr = g.createLinearGradient(bx, y0, bx, y0 - s * L); gr.addColorStop(0, col); gr.addColorStop(.45, '#f4e6c8'); gr.addColorStop(1, '#ffffff'); g.fillStyle = gr; g.fill(); g.lineWidth = 2.4; g.strokeStyle = '#2a1420'; g.stroke();
  }
  g.restore();
}


// ---- うろこ・はね：波打つ流れにそって、大きさと色を少しずつ変える（レンガのように並ばせない）
const paintSkinBase = paintSkin;
paintSkin = function (c, kind, d, m, l, o, W, Hh, r, p5) {
  if (kind !== 'scale' && kind !== 'feather') return paintSkinBase(c, kind, d, m, l, o, W, Hh, r, p5);
  const sz = (o.sz || (kind === 'scale' ? 17 : 15)), tone = [d, mix(d, m, .5), m, mix(m, l, .45), l];
  const warm = mix(m, '#ffb050', .45), cool = mix(m, '#6a40c0', .4);
  let row = 0;
  for (let y0 = -sz * 2; y0 < Hh + sz; y0 += sz * .56, row++) {
    for (let x = -sz + (row % 2) * sz * .5 + r() * 4; x < W + sz; ) {
      const y = y0 + Math.sin(x / (sz * 3.2) + row * .35) * sz * .7 + (r() - .5) * sz * .25;
      // 上ほど小さく明るい／下の腹がわほど大きく
      const ny = clamp(y / Hh, 0, 1), s = sz * (.62 + ny * .6) * (.85 + r() * .3), wave = Math.sin(x / 41 + y / 29) + Math.sin(x / 17 - y / 53);
      let col = tone[clamp(Math.round((1 - ny) * 3.2 + wave * .7 + (r() - .5) * .8), 0, 4)];
      if (wave > 1.15) col = mix(col, warm, .5); else if (wave < -1.15) col = mix(col, cool, .45);
      const tipY = y + s * (kind === 'scale' ? .95 : 1.45), lean = Math.sin(x / 60 + row * .2) * s * .25;
      c.beginPath(); c.moveTo(x - s * .55, y); c.quadraticCurveTo(x - s * .45 + lean, tipY, x + lean, tipY); c.quadraticCurveTo(x + s * .45 + lean, tipY, x + s * .55, y); c.quadraticCurveTo(x, y - s * .35, x - s * .55, y); c.closePath();
      const g = c.createLinearGradient(x, y - s * .2, x, tipY); g.addColorStop(0, mix(col, d, .35)); g.addColorStop(.55, col); g.addColorStop(1, mix(col, l, .35)); c.fillStyle = g; c.fill();
      c.beginPath(); c.moveTo(x - s * .48, y + s * .2); c.quadraticCurveTo(x - s * .4 + lean, tipY, x + lean, tipY); c.quadraticCurveTo(x + s * .4 + lean, tipY, x + s * .48, y + s * .2); c.lineWidth = .9; c.strokeStyle = mix(d, '#000000', .3) + '88'; c.stroke();
      if (kind === 'feather') { c.beginPath(); c.moveTo(x, y); c.lineTo(x + lean, tipY - 2); c.lineWidth = .8; c.strokeStyle = mix(col, '#ffffff', .5) + 'aa'; c.stroke(); }
      x += s * (kind === 'scale' ? .9 : .82);
    }
  }
};

// ---- 素材ごとの質感。体の形を塗った直後に描くので、顔や持ちものは上に乗る
const MATERIAL = { golem: 'stone', rockwyvern: 'stone', skeleton: 'bone', slime: 'gel', blueslime: 'gel', knightslime: 'gel', goldslime: 'gel', frog: 'skin', goblin: 'skin', tongue: 'skin', minotaur: 'hair', weasel: 'hair', bat: 'hair', owl: 'hair', yamata: 'hair', fanbeast: 'hair', mushroom: 'skin', lich: 'cloth', crab: 'stone', beetle: 'stone', scorpion: 'stone' };
let CUR_MAT = null;
function material(c, pts, kind, seed, straight) {
  const D = straight ? pts : dense(pts, true, 4), [x0, y0, x1, y1] = bbox(D), W = x1 - x0, H = y1 - y0, r = rng(seed), at = () => [x0 + r() * W, y0 + r() * H];
  const n = Math.min(90, Math.round(W * H / 190));
  c.save(); pathOf(c, D); c.clip(); c.lineCap = 'round'; c.lineJoin = 'round';
  const line = (P, w, col) => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
  const dot = (x, y, rx, ry, col, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fillStyle = col; c.fill(); };
  if (kind === 'stone') {
    for (let i = 0; i < n; i++) { const [x, y] = at(); dot(x, y, .6 + r() * 2, .5 + r() * 1.6, ['#00000030', '#ffffff38', '#6a3a2030', '#3a5a9028'][i % 4]); }
    for (let k = 0; k < 4; k++) { let [x, y] = at(); const P = [[x, y]]; let a = r() * TAU; for (let j = 0; j < 4; j++) { a += (r() - .5) * 1.4; x += Math.cos(a) * W * .08; y += Math.sin(a) * H * .08; P.push([x, y]); } line(P, 2, '#1c0c2488'); line(P.map(p => [p[0] + 1.4, p[1] + 1.6]), 1.1, '#ffffff77'); }
    for (let k = 0; k < 3; k++) { const x = x0 + r() * W, y = y0 + r() * H * .35; for (let j = 0; j < 14; j++) dot(x + (r() - .5) * W * .22, y + (r() - .5) * H * .1, 1 + r() * 2.6, 1 + r() * 2, ['#4f8a3ab0', '#77aa48b0', '#2f6a44b0'][j % 3]); }
  } else if (kind === 'gel') {
    for (let k = 0; k < 7; k++) { const [x, y] = at(), R = 2 + r() * W * .05; dot(x, y, R, R, '#ffffff22'); c.beginPath(); c.arc(x, y, R, 0, TAU); c.lineWidth = 1.2; c.strokeStyle = '#ffffff77'; c.stroke(); dot(x - R * .35, y - R * .35, R * .25, R * .2, '#ffffffdd'); }
    for (let k = 0; k < 4; k++) { const y = y0 + H * (.45 + k * .13); curve(c, [[x0 + W * r() * .2, y], [x0 + W * .35, y + H * .07 * (r() + .3)], [x0 + W * .65, y - H * .02], [x0 + W * (.85 + r() * .15), y + H * .04]], 1.6 + r() * 2.4, ['#ffffff3a', '#20104a2c'][k % 2]); }
  } else if (kind === 'skin') {
    for (let i = 0; i < n * .7; i++) { const [x, y] = at(), R = 1 + r() * r() * 6; dot(x, y, R, R * (.6 + r() * .3), ['#1a3a1036', '#7a2a5030', '#ffe6a040', '#20408030'][i % 4], r() * 3); if (R > 3.4) dot(x - R * .3, y - R * .3, R * .3, R * .2, '#ffffff66'); }
  } else if (kind === 'hair') {
    for (let i = 0; i < n * 2.6; i++) { const [x, y] = at(), L = 4 + r() * 7, a = 1.2 + (x - (x0 + W / 2)) / W * -1.1 + (r() - .5) * .5; line([[x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L]], .5 + r(), ['#ffe0b055', '#2a0c1850', '#ffffff44', '#8a3a1855'][i % 4]); }
  } else if (kind === 'cloth') {
    for (let k = 0; k < 6; k++) { const x = x0 + W * (.12 + k * .15) + (r() - .5) * 6, P = [[x, y0 + H * r() * .3], [x + (r() - .5) * 10, y0 + H * .65], [x + (k - 2.5) * 5, y1]]; curve(c, P, 4 + r() * 3, '#10002455'); curve(c, P.map(p => [p[0] + 4, p[1]]), 1.6, '#d8c0ff55'); }
  } else if (kind === 'bone') {
    for (let i = 0; i < n * .5; i++) { const [x, y] = at(); dot(x, y, .5 + r() * 1.4, .4 + r(), '#7a5a3055'); }
    for (let k = 0; k < 3; k++) { const [x, y] = at(); line([[x, y], [x + r() * 8 - 4, y + r() * 8], [x + r() * 12 - 6, y + 10 + r() * 6]], 1.1, '#5a3a2088'); }
  }
  c.restore();
}
const shapeTinted = shape;
shape = function (ctx, pts, fill, lw = 4, stroke = OUT) {
  shapeTinted(ctx, pts, fill, lw, stroke);
  if (!CUR_MAT || lw < 3) return;
  const s = sizeOf(pts); if (s.area < 1100 || s.min < 22) return;
  material(ctx, pts, CUR_MAT, Math.round(s.area) % 101 + pts.length);
  smooth(ctx, pts); ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke();
};


const polyBase = poly;
poly = function (ctx, pts, fill, lw = 4) {
  polyBase(ctx, pts, fill, lw);
  if (!CUR_MAT || lw < 3) return;
  const s = sizeOf(pts); if (s.area < 900 || s.min < 18) return;
  material(ctx, pts, CUR_MAT, Math.round(s.area) % 101 + pts.length * 7, true);
  if (CUR_MAT === 'stone') { // 角ばった面の へりに 欠けと光
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.save(); ctx.clip(); ctx.translate(2.6, 3.4); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff88'; ctx.stroke(); ctx.restore();
  }
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke();
};


// ---- 小さい敵の描き込み（元の絵の上に重ねる。顔はさける）
const EXTRA = {
  mushroom(c, t) {
    const b = Math.sin(t * 3) * 3;
    for (let i = -8; i <= 8; i++) { if (!i) continue; curve(c, [[i * 5.4, -91 + b], [i * 7.6, -95 + b], [i * 9.8, -101 + b - Math.abs(i) * .2]], 1.4, '#7a4a2a99'); } // かさのひだ
    for (const [x, y] of [[-28, -96], [30, -94], [-32, -28], [34, -34]]) { curve(c, [[x, y], [x * 1.04, y + 14], [x * 1.1, y + 24]], 2, '#b08a5a99'); curve(c, [[x + 3, y], [x * 1.04 + 3, y + 13]], 1.2, '#ffffffcc'); }
    for (const [x, y] of [[-70, -124], [-30, -176], [22, -182], [66, -140], [30, -108], [-40, -112]]) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(x + j * 4 - 6, y + b + (j % 2) * 5, 1.2 + j % 2, 0, TAU); c.fillStyle = j % 2 ? '#ffd8b0cc' : '#7a101c99'; c.fill(); }
  },
  bat(c, t) {
    const f = Math.sin(t * 9), y = -130 + Math.sin(t * 3) * 10;
    for (const s of [-1, 1]) { c.save(); c.translate(s * 26, y - 6); c.scale(s, 1);
      for (const [a, m, e] of [[[30, -20 - f * 18], [56, -22 - f * 26], [72, -6 - f * 20]], [[44, -28 - f * 22], [76, -34 - f * 34], [94, -18 - f * 34]], [[20, -8 - f * 8], [36, 4 - f * 8], [50, 14 - f * 10]]]) { curve(c, [a, m, e], 1.8, '#d9a0ffaa'); curve(c, [m, [m[0] + 6, m[1] + 11]], 1.1, '#d9a0ff88'); }
      poly(c, [[90, -50 - f * 40], [99, -62 - f * 41], [97, -46 - f * 39]], '#f2ead2', 2); c.restore(); }
    for (let i = 0; i < 46; i++) { const r = rng(i + 3), x = (r() - .5) * 62, yy = y + 6 + r() * 34; curve(c, [[x, yy], [x + x * .08, yy + 6 + r() * 4]], 1.2, i % 3 ? '#3a1c6a99' : '#d9c2ffaa'); }
    for (const x of [-9, 0, 9]) lockTuft(c, x, y + 16, x * 1.5, y + 34 - Math.abs(x) * .4, '#d9c2ff');
  },
  goblin(c, t) {
    const b = Math.sin(t * 3.2) * 3;
    for (const [x, y] of [[-27, -108], [-13, -116], [13, -116], [27, -108], [-28, -66], [28, -66]]) { c.beginPath(); c.arc(x, y + b * .6, 2.4, 0, TAU); c.fillStyle = '#ffe9a8'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = OUT; c.stroke(); } // びょう
    for (let i = 0; i < 9; i++) curve(c, [[-30 + i * 7.5, -97 + b], [-28 + i * 7.5, -90 + b]], 1.6, '#f0c89099'); // ぬい目
    for (const s of [-1, 1]) { curve(c, [[s * 40, -163 + b], [s * 60, -172 + b], [s * 80, -182 + b]], 2.4, '#c8607099'); curve(c, [[s * 48, -154 + b], [s * 60, -163 + b]], 1.6, '#3a6a1c99'); } // みみのすじ
    curve(c, [[-22, -176 + b], [0, -181 + b], [22, -176 + b]], 1.6, '#3a6a1c99'); curve(c, [[-16, -183 + b], [0, -187 + b], [16, -183 + b]], 1.3, '#3a6a1c88');
    for (let i = 0; i < 6; i++) curve(c, [[-92 + i * 8, -102 + b + (i % 3) * 8], [-86 + i * 8, -66 + b - (i % 2) * 7]], 1.2, '#3a1e0c77'); // たての木目
    c.beginPath(); c.arc(-72, -84 + b, 21, 0, TAU); c.lineWidth = 3; c.strokeStyle = '#c9ccd4'; c.stroke();
  },
  skeleton(c, t) {
    const b = Math.sin(t * 3) * 2;
    for (const [x, y] of [[-16, -34], [16, -34], [-64, -120 + b], [64, -132 + b], [-36, -150 + b], [36, -150 + b]]) { shape(c, ell(x, y, 7, 7, 8), '#fffaf0', 2.6); c.beginPath(); c.arc(x + 1.6, y + 1.6, 2.4, 0, TAU); c.fillStyle = '#c8b890'; c.fill(); } // 関節
    for (const P of [[[-6, -216 + b], [-2, -207 + b], [-9, -201 + b], [-5, -195 + b]], [[18, -208 + b], [14, -201 + b], [19, -196 + b]]]) curve(c, P, 1.7, '#5a3a20');
    shape(c, [[-40, -146 + b], [-52, -166 + b], [-24, -164 + b], [-20, -150 + b]], vg(c, -166, -146, '#a87850', '#5a3418'), 3.2); // さびた肩あて
    shape(c, [[40, -146 + b], [52, -166 + b], [24, -164 + b], [20, -150 + b]], vg(c, -166, -146, '#a87850', '#5a3418'), 3.2);
    for (const x of [-38, 38]) { c.beginPath(); c.arc(x, -157 + b, 2.6, 0, TAU); c.fillStyle = '#e8d090'; c.fill(); }
    shape(c, [[-24, -68], [-30, -30], [-16, -40], [-8, -22], [0, -46], [10, -26], [18, -42], [28, -32], [22, -68]], vg(c, -68, -22, '#7a2a3a', '#3a1020'), 3); // ぼろ布
    for (const x of [-14, 2, 15]) curve(c, [[x, -62], [x - 3, -40]], 1.4, '#c86a7a88');
    curve(c, [[72, -228 + b], [72, -162 + b]], 1.6, '#8a9ab0'); poly(c, [[66, -200 + b], [71, -196 + b], [66, -191 + b]], '#8a9ab0', 0);
  },
};
function lockTuft(c, x0, y0, x1, y1, col) { const P = taper([[x0, y0], [(x0 + x1) / 2 + 2, (y0 + y1) / 2], [x1, y1]], 9, .5, .3, 7); pathOf(c, P); c.fillStyle = col; c.fill(); c.lineWidth = 1.3; c.strokeStyle = OUT; c.stroke(); }
for (const [id, fn] of Object.entries(EXTRA)) { const base = ENEMY_ART[id]; ENEMY_ART[id] = (c, t, g) => { base.call(ENEMY_ART, c, t, g); fn(c, t); }; }
