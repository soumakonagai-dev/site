'use strict';
// しっぽクロー：ぶきの絵。素材の色を使い、柄の革巻き・金具・重ねた甲殻・毛皮・ひも・宝玉を部品ごとに描く
// ぶきは 左下（にぎり -34,38）から 右上へ。u = 先への向き、v = 刃の向きと直角
const WPN_U = [.62, -.785], WPN_V = [.785, .62];
const wp = (u, v) => [-34 + WPN_U[0] * u + WPN_V[0] * v, 38 + WPN_U[1] * u + WPN_V[1] * v];
const WP = list => list.map(([u, v]) => wp(u, v));

function wpPoly(c, pts, c0, c1, c2, lw = 2.2) {
  const P = dense(pts, true, 4), [x0, y0, x1, y1] = bbox(P);
  pathOf(c, P); const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, c2); g.addColorStop(.5, c1); g.addColorStop(1, c0); c.fillStyle = g; c.fill();
  if (lw) { c.lineWidth = lw; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke(); }
}
function wpSharp(c, pts, c0, c1, c2, lw = 2.2) {
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
  const [x0, y0, x1, y1] = bbox(pts), g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, c2); g.addColorStop(.55, c1); g.addColorStop(1, c0); c.fillStyle = g; c.fill();
  c.lineWidth = lw; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke();
}
const wpLine = (c, pts, w, col) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(); };
function wpRivet(c, u, v, r = 1.9) { const [x, y] = wp(u, v); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#ffe9a8'; c.fill(); c.lineWidth = 1.1; c.strokeStyle = OUT; c.stroke(); c.beginPath(); c.arc(x - .5, y - .5, r * .4, 0, TAU); c.fillStyle = '#fff'; c.fill(); }
function wpBand(c, u, half, th = 5) { wpSharp(c, WP([[u, -half], [u + th, -half - 1], [u + th, half + 1], [u, half]]), '#7a5a2a', '#c89a48', '#ffe6a0', 1.8); wpRivet(c, u + th / 2, 0, 1.6); }
// 柄：芯・斜めの革巻き・つか頭・ひも飾り
function wpGrip(c, len, col, w = 4.2) {
  wpSharp(c, WP([[2, -w * .7], [len, -w * .6], [len, w * .6], [2, w * .7]]), '#3a2012', '#7a4a24', '#b88048');
  wpSharp(c, WP([[5, -w], [22, -w], [22, w], [5, w]]), '#24121a', '#4a2a34', '#7a4a54', 1.8);
  for (let u = 6; u < 21; u += 3.6) { wpLine(c, WP([[u, -w + .6], [u + 4, w - .6]]), 1.6, col); wpLine(c, WP([[u + 4, -w + .6], [u, w - .6]]), 1, '#e8c890aa'); }
  wpSharp(c, WP([[-5, 0], [-1, -w - 1], [4, -w], [4, w], [-1, w + 1]]), '#7a5a2a', '#c89a48', '#ffe6a0');
  wpRivet(c, 0, 0, 2.2);
  const [x, y] = wp(-2, w); for (const [dx, dy, k] of [[3, 14, col], [9, 11, '#fff1d0']]) { curve(c, [[x, y], [x + dx * .2, y + dy * .6], [x + dx, y + dy]], 3.4, OUT); curve(c, [[x, y], [x + dx * .2, y + dy * .6], [x + dx, y + dy]], 1.8, k); }
}
// 毛皮のえり（根もとは柄の金具の中）
function wpFur(c, u, col, hi) { for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2) + 1, root = wp(u, 0), tip = wp(u - 3 - k * 2.4, s * (4 + (i % 3) * 3.2)), mid = wp(u - k, s * (5 + (i % 3) * 2)); const P = taper([root, mid, tip], 6.4, .3, .1, 6); pathOf(c, P); c.fillStyle = i % 3 ? col : hi; c.fill(); c.lineWidth = 1; c.strokeStyle = OUT; c.stroke(); } }
function wpGem(c, u, v, col, r = 4.6) {
  const [x, y] = wp(u, v);
  c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 1, x, y, r * 2.6); g.addColorStop(0, col.slice(0, 7) + 'aa'); g.addColorStop(1, col.slice(0, 7) + '00'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.6, 0, TAU); c.fill(); c.restore();
  c.beginPath(); c.arc(x, y, r + 1.8, 0, TAU); c.fillStyle = '#c89a48'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = OUT; c.stroke();
  const g2 = c.createRadialGradient(x - r * .35, y - r * .4, .5, x, y, r); g2.addColorStop(0, '#ffffff'); g2.addColorStop(.45, col); g2.addColorStop(1, mix(col.slice(0, 7), '#000000', .45)); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = g2; c.fill(); c.lineWidth = 1.2; c.stroke();
}
// 重ねた甲殻（1枚ずつ 下の板に かぶさる）
function wpPlates(c, u0, step, n, half, side, d, m, l) {
  for (let i = n - 1; i >= 0; i--) {
    const u = u0 + i * step, h = half * (1 - i * .13);
    wpSharp(c, WP([[u - 3, side * 2], [u + 1, side * (h * .8)], [u + step * .7, side * h], [u + step * 1.5, side * (h * .55)], [u + step, side * 2]]), d, m, l, 1.8);
    wpLine(c, WP([[u + 1, side * (h * .66)], [u + step * .7, side * (h * .82)], [u + step * 1.2, side * (h * .56)]]), 1.2, '#ffffff99');
  }
}

const WPN = {
  fang(c, C, gem) { // 大剣：反った牙の刃＋甲殻の峰＋毛皮
    const [d, m, l] = C;
    wpGrip(c, 30, m);
    wpPlates(c, 34, 11, 3, 16, -1, d, m, l);
    const blade = WP([[30, -7], [46, -9], [62, -7], [78, -1], [92, 10], [80, 9], [70, 15], [66, 9], [55, 15], [50, 9], [40, 13], [30, 8]]);
    wpSharp(c, blade, '#8a7a6a', '#efe4cc', '#ffffff', 2.6);
    wpLine(c, WP([[34, 8], [50, 6], [66, 6], [86, 8]]), 1.6, '#a89070'); wpLine(c, WP([[34, -4], [52, -5], [70, -2], [84, 6]]), 2.4, '#ffffff');
    wpSharp(c, WP([[32, -6], [52, -6], [66, -3], [58, 1], [32, 2]]), d, m, l, 1.6);
    for (let u = 38; u < 58; u += 8) wpRivet(c, u, -2, 1.5);
    wpSharp(c, WP([[23, -15], [34, -9], [33, 9], [22, 15], [27, 0]]), d, m, l);
    wpFur(c, 28, m, l); wpBand(c, 27, 6); wpGem(c, 33, 0, gem);
  },
  horn(c, C, gem) { // 槍：ねじれた角の穂先＋返しの刃
    const [d, m, l] = C;
    wpGrip(c, 58, m, 3.6); wpBand(c, 36, 4.4, 3.4);
    wpSharp(c, WP([[54, -4], [62, -17], [50, -13], [60, -7]]), d, m, l, 1.8); wpSharp(c, WP([[54, 4], [62, 17], [50, 13], [60, 7]]), d, m, l, 1.8);
    wpSharp(c, WP([[58, -8], [72, -8], [86, -4], [98, 1], [84, 6], [70, 8], [58, 7]]), '#8a6a4a', '#e8d4a8', '#fffbe8', 2.4);
    for (let u = 63; u < 90; u += 6) { const h = 8 - (u - 60) * .17; wpLine(c, WP([[u, -h], [u + 6, h]]), 1.8, '#9a7a52'); wpLine(c, WP([[u + 1.6, -h + 1], [u + 7, h - 1]]), 1, '#fff6dc'); }
    wpFur(c, 56, m, l); wpBand(c, 55, 8, 6); wpGem(c, 58, 0, gem, 3.8);
  },
  claw(c, C, gem) { // 爪の手甲剣：3本の鉤爪＋節のある甲
    const [d, m, l] = C;
    wpGrip(c, 30, m, 4.8);
    for (const [v, len, bend] of [[-11, 40, -13], [11, 40, 15], [0, 54, -3]]) {
      const P = taper([wp(36, v * .7), wp(36 + len * .55, v + bend * .5), wp(36 + len, v + bend)], 10, .5, .1, 9);
      pathOf(c, P); c.fillStyle = vg(c, -50, 20, '#ffffff', '#e0ccaa', '#8a6a4a'); c.fill(); c.lineWidth = 2.2; c.strokeStyle = OUT; c.stroke();
      wpLine(c, [wp(40, v * .7), wp(36 + len * .55, v + bend * .5 - 1.5), wp(33 + len, v + bend * .9)], 1.3, '#ffffff');
    }
    wpSharp(c, WP([[24, -14], [38, -17], [46, -8], [42, 0], [46, 8], [38, 17], [24, 14], [28, 0]]), d, m, l, 2.4);
    for (const s of [-1, 1]) { wpLine(c, WP([[29, s * 12], [37, s * 13], [42, s * 7]]), 1.4, '#ffffff88'); wpRivet(c, 33, s * 9); }
    wpFur(c, 27, m, l); wpBand(c, 24, 6); wpGem(c, 37, 0, gem);
  },
  wing(c, C, gem) { // 扇刃：翼の骨と膜
    const [d, m, l] = C;
    wpGrip(c, 34, m);
    const root = [38, 0], tips = [[76, -28], [88, -10], [86, 10], [72, 28]];
    const web = [root, tips[0], [68, -15], tips[1], [72, 0], tips[2], [66, 14], tips[3]];
    wpSharp(c, WP(web), d, m, l, 2.2);
    tips.forEach(t => { const P = taper([wp(...root), wp((root[0] + t[0]) / 2 + 2, t[1] * .42), wp(...t)], 6, .8, 0, 8); pathOf(c, P); c.fillStyle = '#efe0bc'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = OUT; c.stroke(); wpSharp(c, WP([[t[0] - 3, t[1] - 2.6], [t[0] + 8, t[1] * 1.12], [t[0] - 3, t[1] + 2.6]]), '#8a7a6a', '#efe4cc', '#ffffff', 1.4); });
    for (const v of [-13, 0, 13]) wpLine(c, WP([[54, v * .5], [66, v]]), 1.2, mix(l, '#ffffff', .4));
    wpFur(c, 33, m, l); wpBand(c, 32, 6.6); wpGem(c, 41, 0, gem);
  },
  core(c, C, gem) { // 杖：宝珠を 爪の台座で つかむ
    const [d, m, l] = C;
    wpGrip(c, 56, m, 3.4); wpBand(c, 34, 4, 3); wpBand(c, 44, 4, 3);
    for (const s of [-1, 1]) { const P = taper([wp(52, s * 3), wp(64, s * 20), wp(84, s * 16), wp(90, s * 5)], 8, .8, .2, 8); pathOf(c, P); c.fillStyle = vg(c, -50, 10, l, m, d); c.fill(); c.lineWidth = 2; c.strokeStyle = OUT; c.stroke(); wpSharp(c, WP([[64, s * 19], [68, s * 28], [72, s * 18]]), d, m, l, 1.4); }
    wpFur(c, 53, m, l); wpBand(c, 52, 7, 6);
    wpGem(c, 72, 0, gem, 10.5);
    const [x, y] = wp(72, 0); c.save(); c.strokeStyle = gem; c.lineWidth = 1.4; c.globalAlpha = .9; c.beginPath(); c.ellipse(x, y, 19, 7, -.5, 0, TAU); c.stroke(); c.restore();
  },
  hide(c, C, gem) { // 盾：重ねた外板・鋲つきの縁・中央の宝玉
    const [d, m, l] = C;
    wpGrip(c, 34, m);
    const o = wp(54, 0), ring = (r, n, j = 0) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU - .9 + j; const k = i % 2 ? .93 : 1; p.push([o[0] + Math.cos(a) * r * k, o[1] + Math.sin(a) * r * k * 1.08]); } return p; };
    for (let i = 0; i < 5; i++) { const a = -2.5 + i * .72; wpSharp(c, [[o[0] + Math.cos(a - .2) * 24, o[1] + Math.sin(a - .2) * 26], [o[0] + Math.cos(a) * 39, o[1] + Math.sin(a) * 41], [o[0] + Math.cos(a + .2) * 24, o[1] + Math.sin(a + .2) * 26]], '#8a7a6a', '#efe4cc', '#ffffff', 1.6); }
    wpSharp(c, ring(29, 16), '#5a4420', '#b8904a', '#ffe6a0', 2.6);
    wpSharp(c, ring(23, 12, .2), d, m, l, 2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; wpPoly(c, [[o[0] + Math.cos(a - .4) * 9, o[1] + Math.sin(a - .4) * 9], [o[0] + Math.cos(a) * 21, o[1] + Math.sin(a) * 22], [o[0] + Math.cos(a + .4) * 9, o[1] + Math.sin(a + .4) * 9]], d, m, l, 1.3); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .3; c.beginPath(); c.arc(o[0] + Math.cos(a) * 26, o[1] + Math.sin(a) * 28, 1.9, 0, TAU); c.fillStyle = '#fff1c0'; c.fill(); c.lineWidth = 1; c.strokeStyle = OUT; c.stroke(); }
    wpGem(c, 54, 0, gem, 7);
  },
  tail(c, C, gem) { // ムチ：節をつないだ 骨と甲殻、先に刃
    const [d, m, l] = C;
    wpGrip(c, 30, m, 4.4);
    const path = dense([wp(30, 0), wp(52, -10), wp(70, -2), wp(78, 16), wp(68, 28), wp(54, 26)], false, 10), n = 11;
    wpLine(c, path, 9, OUT); wpLine(c, path, 6, d); wpLine(c, path, 2.4, m);
    for (let i = 0; i < n; i++) {
      const a = path[Math.floor(i / n * (path.length - 1))], b = path[Math.floor((i + 1) / n * (path.length - 1))];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L; const w = 8 - i * .5, nx = -ty, ny = tx;
      wpSharp(c, [[a[0] + nx * w * .5, a[1] + ny * w * .5], [a[0] + tx * L * .5 - nx * w * 1.5, a[1] + ty * L * .5 - ny * w * 1.5], [b[0] + tx * 2 + nx * w * .4, b[1] + ty * 2 + ny * w * .4], [b[0] - nx * w * .5, b[1] - ny * w * .5]], d, m, l, 1.6);
      wpLine(c, [a, b], 1.2, '#ffffff88');
    }
    const e = path[path.length - 1]; wpSharp(c, [[e[0] + 4, e[1] - 8], [e[0] - 18, e[1] - 6], [e[0] - 4, e[1]], [e[0] - 14, e[1] + 9], [e[0] + 5, e[1] + 5]], '#8a7a6a', '#efe4cc', '#ffffff');
    wpFur(c, 29, m, l); wpBand(c, 28, 6.4); wpGem(c, 31, 0, gem, 3.8);
  },
};
WPN.shell = WPN.hide;

function drawWeapon(c, w, x, y, s) {
  const b = w.base, kind = b.kind, col = (FOE[b.foe] || FOE.wood).col;
  const gem = (w.elem && ELEM[w.elem]) ? ELEM[w.elem].col : col[2];
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  (WPN[kind] || WPN.fang)(c, col, gem);
  // 組み合わせた素材は、柄に ひもで くくりつける
  w.parts.slice(1).forEach((p, i) => { const [px, py] = wp(16 + i * 9, i % 2 ? 9 : -9); drawPart(c, p.foe, p.kind, px, py, -1.2 + i, .19); wpLine(c, [wp(16 + i * 9, 0), [px, py]], 2.4, OUT); wpLine(c, [wp(16 + i * 9, 0), [px, py]], 1.1, '#f0d890'); });
  c.restore();
}

// 毎フレーム描くと重いので、1回描いた絵を使いまわす
const WPN_CACHE = new Map(), drawWeaponRaw = drawWeapon;
drawWeapon = function (c, w, x, y, s) {
  const key = [w.base.foe, w.base.kind, w.elem, ...w.parts.map(p => p.foe + p.kind)].join('|');
  let cv = WPN_CACHE.get(key);
  if (!cv) {
    cv = document.createElement('canvas'); cv.width = cv.height = 560; const g = cv.getContext('2d'); g.scale(3.6, 3.6); drawWeaponRaw(g, w, 76, 80, 1);
    WPN_CACHE.set(key, cv); if (WPN_CACHE.size > 60) WPN_CACHE.delete(WPN_CACHE.keys().next().value);
  }
  c.drawImage(cv, x - 76 * s, y - 80 * s, 560 / 3.6 * s, 560 / 3.6 * s);
};
