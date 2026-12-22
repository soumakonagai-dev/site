'use strict';
// しっぽクロー：新しい部位の絵・あたらしいモンスターたち・そうしょくひん
// 体のかたち（テンプレート）× 色・つの・つばさ などの設計図(SPEC)で、たくさんのモンスターを描きわける

// ---------------------------------------------------------------- 部位の絵（つの・つめ・はね・こうら・かくせき）
const NEWPART = {
  horn(g, c0, c1, c2) {
    g.rotate(.35);
    const pts = [[-22, 44], [-26, 10], [-14, -22], [8, -52], [40, -72], [28, -40], [20, -8], [20, 44]];
    g.save(); g.translate(2, 4); smooth(g, pts); g.fillStyle = '#0003'; g.fill(); g.restore();
    const gr = g.createLinearGradient(-26, 0, 24, 0); gr.addColorStop(0, mix(c2, '#000000', .15)); gr.addColorStop(.45, mix(c2, '#ffffff', .45)); gr.addColorStop(1, mix(c1, c2, .3));
    shape(g, pts, gr, 3.8);
    g.strokeStyle = c0 + '88'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-24 + i * 1.5, 36 - i * 13); g.quadraticCurveTo(-4, 30 - i * 13, 17, 36 - i * 13 - 5); g.stroke(); }
    shape(g, [[-26, 34], [22, 34], [24, 50], [-28, 50]], vg(g, 34, 50, c1, c0), 3.4);
    g.beginPath(); g.moveTo(32, -62); g.lineTo(38, -70); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
  },
  claw(g, c0, c1, c2) {
    g.rotate(-.1);
    shape(g, [[-40, 36], [-34, 20], [34, 20], [40, 36], [30, 50], [-30, 50]], vg(g, 20, 50, c1, c0), 3.6);
    for (let k = -1; k <= 1; k++) {
      g.save(); g.translate(k * 24, 24); g.rotate(k * .28);
      const p = [[-10, 0], [-12, -22], [-2, -52], [20, -74], [14, -44], [12, -20], [12, 0]];
      g.save(); g.translate(2, 3); smooth(g, p); g.fillStyle = '#0003'; g.fill(); g.restore();
      shape(g, p, (() => { const q = g.createLinearGradient(-12, 0, 14, 0); q.addColorStop(0, mix(c2, '#000', .1)); q.addColorStop(.5, mix(c2, '#fff', .55)); q.addColorStop(1, mix(c1, c2, .3)); return q; })(), 3.4);
      g.restore();
    }
    for (let k = -1; k <= 1; k++) { g.beginPath(); g.arc(k * 22, 40, 3.4, 0, TAU); g.fillStyle = c2; g.fill(); g.lineWidth = 2; g.strokeStyle = OUT; g.stroke(); }
  },
  wing(g, c0, c1, c2) {
    g.rotate(-.15); g.translate(0, 8);
    const tips = [[-52, -26], [-24, -62], [14, -66], [50, -38]], piv = [-26, 40];
    const pts = [piv]; tips.forEach((p, i) => { pts.push(p); if (i < 3) { const q = tips[i + 1]; pts.push([(p[0] + q[0]) / 2 + 2, (p[1] + q[1]) / 2 + 20]); } }); pts.push([36, 6]);
    g.save(); g.translate(2, 4); poly(g, pts, '#0003', 0); g.restore();
    poly(g, pts, vg(g, -66, 40, mix(c2, '#fff', .2), c1, c0), 3.8);
    tips.forEach(p => { curve(g, [piv, [(piv[0] + p[0]) / 2 - 4, (piv[1] + p[1]) / 2 - 4], p], 6.5, OUT); curve(g, [piv, [(piv[0] + p[0]) / 2 - 4, (piv[1] + p[1]) / 2 - 4], p], 3, c0); });
    g.beginPath(); g.arc(piv[0], piv[1], 8, 0, TAU); g.fillStyle = c0; g.fill(); g.lineWidth = 3; g.strokeStyle = OUT; g.stroke();
  },
  shell(g, c0, c1, c2) {
    const pts = [[-50, 28], [-46, -10], [-26, -38], [0, -48], [26, -38], [46, -10], [50, 28], [0, 42]];
    g.save(); g.translate(2, 4); smooth(g, pts); g.fillStyle = '#0003'; g.fill(); g.restore();
    shape(g, pts, rg(g, -10, -22, 6, 64, mix(c2, '#fff', .35), mix(c1, c0, .35)), 4);
    g.save(); smooth(g, pts); g.clip(); g.strokeStyle = c0 + 'aa'; g.lineWidth = 2.4;
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(0, 40); g.quadraticCurveTo(i * 12, -4, i * 17, -50); g.stroke(); }
    for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(0, 40, 54 - k * 8, 28 + k * 18, 0, Math.PI, TAU); g.stroke(); }
    g.beginPath(); g.ellipse(-16, -26, 14, 7, -.6, 0, TAU); g.fillStyle = '#ffffff77'; g.fill(); g.restore();
  },
  core(g, c0, c1, c2) {
    ctx2glow(g, 0, 0, c2, 4);
    const outer = [[0, -56], [32, -24], [24, 36], [0, 54], [-24, 36], [-32, -24]];
    g.save(); g.translate(2, 4); poly(g, outer, '#0003', 0); g.restore();
    poly(g, outer, vg(g, -56, 54, mix(c2, '#fff', .5), c1, c0), 4);
    poly(g, [[0, -56], [32, -24], [0, -6]], mix(c2, '#fff', .75), 2); poly(g, [[0, -56], [-32, -24], [0, -6]], mix(c2, '#fff', .35), 2);
    poly(g, [[-32, -24], [0, -6], [-24, 36]], mix(c1, c0, .3), 2); poly(g, [[32, -24], [0, -6], [24, 36]], mix(c1, '#fff', .15), 2); poly(g, [[-24, 36], [0, -6], [24, 36], [0, 54]], mix(c1, c0, .6), 2);
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-10, -26, 5, 9, .5, 0, TAU); g.fill();
  },
};

// ---------------------------------------------------------------- 輪郭・質感の道具
// ぜんぶ「なめらかな曲線の輪郭」から作る。毛・うろこ・こうらは、色ちがいの細かいストロークで質感をつける。
function dense(pts, closed = true, n = 7) {
  const L = pts.length, out = [], g = i => closed ? pts[((i % L) + L) % L] : pts[Math.max(0, Math.min(L - 1, i))], segs = closed ? L : L - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = j => .5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3); out.push([f(0), f(1)]); }
  }
  if (!closed) out.push(pts[L - 1]);
  return out;
}
function pathOf(c, P) { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
// 中心線から、根もとが太く先が細い「しっぽ・つの・あし」の輪郭をつくる
function taper(center, w0, w1, bulge = 0, n = 8) {
  const C = dense(center, false, n), N = C.length, Lf = [], Rt = [];
  for (let i = 0; i < N; i++) {
    const a = C[Math.max(0, i - 1)], b = C[Math.min(N - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
    const t = i / (N - 1), w = (w0 + (w1 - w0) * t) * (1 + bulge * Math.sin(Math.PI * t)) / 2;
    Lf.push([C[i][0] - ty * w, C[i][1] + tx * w]); Rt.push([C[i][0] + ty * w, C[i][1] - tx * w]);
  }
  return Lf.concat(Rt.reverse());
}
const bbox = P => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; } return [x0, y0, x1, y1]; };
const interp = (pts, x) => { for (let i = 0; i < pts.length - 1; i++) if (x <= pts[i + 1][0]) { const a = pts[i], b = pts[i + 1], k = (x - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * clamp(k, 0, 1); } return pts[pts.length - 1][1]; };
function paintSkin(c, kind, d, m, l, o, W, Hh, r, p5) {
  const x0 = 0, y0 = 0, x1 = W, y1 = Hh, n = Math.min(1100, Math.round(W * Hh / (o.den || 34)));
  c.lineCap = 'round';
  if (kind === 'fur') {
    const fa = o.flow == null ? .3 : o.flow, len = o.len || 13;
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * W, y = y0 + r() * Hh, ny = (y - y0) / Hh; let ci = Math.floor((1 - ny) * 3.4 + r() * 2.4 - .8); ci = clamp(ci, 0, 4);
      const ln = len * (.55 + r() * .95), a = fa + (r() - .5) * .7, ex = x + Math.cos(a) * ln, ey = y + Math.sin(a) * ln;
      c.strokeStyle = p5[ci]; c.lineWidth = (o.w || 1.9) * (.7 + r() * .7); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2 + Math.sin(a) * 3, (y + ey) / 2 - Math.cos(a) * 3, ex, ey); c.stroke();
    }
  } else if (kind === 'scale') {
    const sz = o.sz || 17, SCOL = [], SLINE = mix(d, '#000000', .35) + 'aa', SHI = mix(l, '#ffffff', .5) + 'bb';
    for (let row = 0, yy = y0 - sz; yy < y1 + sz; yy += sz * .7, row++) for (let xx = x0 - sz + (row % 2) * sz / 2; xx < x1 + sz; xx += sz * .98) {
      const jx = xx + (r() - .5) * 3, jy = yy + (r() - .5) * 3, ny = clamp((jy - y0) / Hh, 0, 1), sh = clamp((1 - ny) * .8 + (r() - .5) * .55, 0, 1), s2 = sz * (.9 + r() * .25);
      c.beginPath(); c.moveTo(jx - s2 * .52, jy); c.bezierCurveTo(jx - s2 * .6, jy + s2 * .5, jx - s2 * .2, jy + s2 * .95, jx, jy + s2 * 1.0); c.bezierCurveTo(jx + s2 * .2, jy + s2 * .95, jx + s2 * .6, jy + s2 * .5, jx + s2 * .52, jy); c.closePath();
      c.fillStyle = SCOL[Math.round(sh * 11)] || (SCOL[Math.round(sh * 11)] = sh > .5 ? mix(m, l, (sh - .4) * 1.4) : mix(d, m, sh * 1.9 + .1)); c.fill();
      c.lineWidth = 1.3; c.strokeStyle = SLINE; c.stroke();
      c.beginPath(); c.arc(jx - s2 * .12, jy + s2 * .3, s2 * .26, 3.6, 5.2); c.strokeStyle = SHI; c.lineWidth = 1.7; c.stroke();
    }
  } else if (kind === 'plate') {
    for (let i = 0; i < n * .5; i++) { const x = x0 + r() * W, y = y0 + r() * Hh, ny = (y - y0) / Hh; c.fillStyle = p5[clamp(Math.floor((1 - ny) * 3 + r() * 2), 0, 4)]; c.beginPath(); c.arc(x, y, 1.4 + r() * 3.4, 0, TAU); c.fill(); }
    c.lineWidth = 2.4; for (let i = 0; i < 9; i++) { c.strokeStyle = mix(d, m, .5) + 'aa'; c.beginPath(); c.moveTo(x0 + W * (.1 + i * .1), y0); c.quadraticCurveTo(x0 + W * (.1 + i * .1) + (i - 4) * 6, y0 + Hh * .5, x0 + W * (.1 + i * .1) + (i - 4) * 12, y1); c.stroke(); }
    const g = c.createRadialGradient(x0 + W * .35, y0 + Hh * .22, 2, x0 + W * .35, y0 + Hh * .22, Math.max(8, W * .45)); g.addColorStop(0, '#ffffffaa'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(x0, y0, W, Hh);
  } else if (kind === 'grain') {
    for (let i = 0; i < n * .35; i++) { const x = x0 + r() * W, y = y0 + r() * Hh, ln = 30 + r() * 80, sw = (r() - .5) * 8; c.strokeStyle = p5[clamp(Math.floor(r() * 5), 0, 4)] + 'cc'; c.lineWidth = 1.4 + r() * 2.2; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + sw, y + ln * .3, x - sw, y + ln * .7, x + sw * .4, y + ln); c.stroke(); }
    for (let i = 0; i < 3; i++) { const x = x0 + r() * W, y = y0 + r() * Hh; c.beginPath(); c.ellipse(x, y, 7, 11, 0, 0, TAU); c.strokeStyle = mix(d, '#000000', .3); c.lineWidth = 2.4; c.stroke(); c.beginPath(); c.ellipse(x, y, 3.4, 6, 0, 0, TAU); c.stroke(); }
  } else if (kind === 'feather') {
    const sz = o.sz || 15;
    for (let row = 0, yy = y0 - sz; yy < y1 + sz; yy += sz * .55, row++) for (let xx = x0 - sz + (row % 2) * sz / 2; xx < x1 + sz; xx += sz) {
      const ny = clamp((yy - y0) / Hh, 0, 1), sh = clamp((1 - ny) * .85 + (r() - .5) * .4, 0, 1);
      c.beginPath(); c.moveTo(xx - sz * .5, yy); c.quadraticCurveTo(xx - sz * .55, yy + sz * .9, xx, yy + sz * 1.05); c.quadraticCurveTo(xx + sz * .55, yy + sz * .9, xx + sz * .5, yy); c.closePath();
      c.fillStyle = sh > .5 ? mix(m, l, (sh - .5) * 1.6) : mix(d, m, sh * 1.9); c.fill(); c.lineWidth = 1.4; c.strokeStyle = mix(d, '#000000', .3); c.stroke();
      c.beginPath(); c.moveTo(xx, yy + 1); c.lineTo(xx, yy + sz * .8); c.lineWidth = 1.1; c.strokeStyle = mix(m, l, .5) + 'aa'; c.stroke();
    }
  }
}
const SKINCACHE = {};
// 質感つきの塗り。kind: fur(毛) scale(うろこ) plate(こうら・つや) grain(木目) feather(はね) plain
function skin(c, P, pal, o = {}) {
  const { d, m, l } = pal, [x0, y0, x1, y1] = bbox(P), W = x1 - x0, Hh = y1 - y0, r = rng(o.seed || 3), kind = o.kind || 'fur';
  const p5 = [mix(d, '#000000', .25), d, m, mix(m, l, .5), l];
  c.save(); pathOf(c, P); c.fillStyle = vg(c, y0, y1, o.top || mix(m, l, .4), m, o.bot || mix(m, d, .75)); c.fill(); c.clip();
  // 重いので、質感の絵は大きさごとに1回だけ描いて使いまわす
  const Wr = Math.ceil(W / 24) * 24, Hr = Math.ceil(Hh / 24) * 24;
  const key = [kind, d, m, l, Wr, Hr, o.sz, o.len, o.den, o.flow, o.seed, o.w].join('|');
  let tex = SKINCACHE[key];
  if (!tex) {
    tex = SKINCACHE[key] = document.createElement('canvas'); tex.width = Wr + 2; tex.height = Hr + 2; const tc = tex.getContext('2d');
    paintSkin(tc, kind, d, m, l, o, Wr, Hr, rng(o.seed || 3), p5);
  }
  c.drawImage(tex, x0, y0);
  if (o.shade !== 0) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#ffffff22'); g.addColorStop(.55, '#00000000'); g.addColorStop(1, '#10002a44'); c.fillStyle = g; c.fillRect(x0, y0, W, Hh); }
  c.restore();
  if (o.line !== 0) { pathOf(c, P); c.lineWidth = o.lw || 4.6; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke(); }
}
// ふちの毛ぶさ（輪郭の外へ、毛の流れにそって）。体より先に描く
function tufts(c, P, pal, o = {}) {
  const r = rng(o.seed || 9), step = o.step || 5, len = o.len || 14; let cx = 0, cy = 0; P.forEach(p => { cx += p[0]; cy += p[1]; }); cx /= P.length; cy /= P.length;
  for (let i = 0; i < P.length; i += step) {
    const p = P[i], a = P[(i - 2 + P.length) % P.length], b = P[(i + 2) % P.length]; let tx = b[0] - a[0], ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
    let nx = ty, ny = -tx; if ((p[0] - cx) * nx + (p[1] - cy) * ny < 0) { nx = -nx; ny = -ny; }
    if (o.skip && o.skip(p, nx, ny)) continue;
    const L = len * (.5 + r() * .95), bw = 4.5 + r() * 3, s = tx >= 0 ? 1 : -1, lean = o.lean == null ? .6 : o.lean;
    poly(c, [[p[0] - tx * bw - nx * 4, p[1] - ty * bw - ny * 4], [p[0] + nx * L + s * tx * L * lean, p[1] + ny * L + s * ty * L * lean], [p[0] + tx * bw - nx * 4, p[1] + ty * bw - ny * 4]], r() < .5 ? pal.m : mix(pal.m, pal.l, .45), 2.4);
  }
}
function slitEye(c, x, y, r, col, ang = 0) {
  c.save(); c.translate(x, y); c.rotate(ang);
  shape(c, [[-r * 1.2, .1 * r], [-r * .4, -r * .8], [r * .9, -r * .6], [r * 1.35, .1 * r], [r * .3, r * .7], [-r * .5, r * .6]], vg(c, -r, r, '#ffffff', col), 3);
  c.beginPath(); c.ellipse(r * .1, 0, r * .28, r * .62, 0, 0, TAU); c.fillStyle = OUT; c.fill(); c.beginPath(); c.arc(-r * .1, -r * .25, r * .16, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.restore();
}
const BONE = { d: '#a89870', m: '#e8dcb8', l: '#fffaf0' };
function flameAt(c, x, y, s, t, a = '#ff8a2b', b = '#ffe27a') {
  for (let i = 0; i < 3; i++) { const k = 1 - i * .28, w = Math.sin(t * 9 + i * 2) * 4 * s; shape(c, [[x - 14 * s * k, y], [x - 10 * s * k + w, y - 26 * s * k], [x + w * 1.4, y - 52 * s * k], [x + 10 * s * k + w, y - 26 * s * k], [x + 14 * s * k, y]], i ? b : a, i ? 0 : 3); }
}
// 角・牙・つめ：根もとを体の中に食い込ませて、骨いろの質感で描く
function boneTaper(c, center, w0, w1, bulge = .1, rings = 0) {
  const P = taper(center, w0, w1, bulge); skin(c, P, BONE, { kind: 'plate', den: 80, shade: 1, lw: 3.6 });
  if (rings) { const C = dense(center, false, 6); for (let i = 1; i <= rings; i++) { const q = C[Math.floor(C.length * (i / (rings + 1)) * .9)], w = (w0 + (w1 - w0) * i / (rings + 1)) * .5; c.beginPath(); c.arc(q[0], q[1], w * .9, 0, TAU); c.strokeStyle = '#8a7a50aa'; c.lineWidth = 2; c.stroke(); } }
}

// ---------------------------------------------------------------- よつあしのけもの・ドラゴン（左向き）
function quadBeast(c, t, id, s) {
  const [d, m, l] = FOE[id].col, pal = { d, m, l }, far = { d: mix(d, '#000000', .35), m: mix(d, m, .4), l: mix(m, d, .35) };
  const b = Math.sin(t * 2.2) * 2, w = Math.sin(t * 3) * 7, k = s.k || 1, scaly = s.skin === 'scale', kind = scaly ? 'scale' : 'fur';
  const hump = s.hump || 0, sn = s.snout || 0, slim = s.slim || 0, flow = scaly ? 0 : .32, sd = id.length * 7;
  const SK = (P, p, o) => skin(c, P, p, { kind, flow, sz: s.sz || 15, seed: sd, ...o });
  c.save(); c.scale(k * .86, k);
  // あし：根もとは体のなかへ（体より奥に描く）
  const hind = [[78, -122], [118, -108], [130, -72], [108, -46], [104, -22], [112, -8], [108, 3], [70, 3], [72, -12], [80, -34], [56, -62], [52, -104]];
  const fore = [[-74, -118], [-30, -116], [-18, -72], [-30, -34], [-26, -10], [-30, 3], [-68, 3], [-68, -10], [-64, -34], [-78, -70]];
  const shift = (P, dx, dy = 0) => P.map(p => [p[0] + dx, p[1] + dy]);
  const claws = (x, y, col) => { for (let q = 0; q < 3; q++) poly(c, [[x - 6 + q * 9 - 4, y], [x - 9 + q * 9, y + 11], [x - 6 + q * 9 + 4, y]], col, 2.2); };
  for (const [P, dx, p, cx0] of [[hind, -26, far, 76], [fore, 24, far, -30], [hind, 0, pal, 90], [fore, 0, pal, -48]]) {
    const Q = dense(shift(P, dx), true, 6); if (!scaly) tufts(c, Q, p, { step: 6, len: 8, seed: dx + 3, skip: (pt, nx, ny) => pt[1] < -90 || ny < -0.2 }); SK(Q, p, { seed: sd + dx });
    claws(cx0 + dx, 0, '#f2ead2');
  }
  c.save(); c.translate(0, b - 26);
  // しっぽ：付け根はおしりの中
  if (s.tail) {
    const tc = [[112, -104], [156, -96 + w], [196, -72 + w * 1.4], [220, -104 + w * 2]];
    const tw = s.tail === 'fluff' ? 34 : 26, TP = taper(tc, tw, s.tail === 'fluff' ? 20 : 7, .15); SK(TP, pal, { seed: sd + 5, len: 10 });
    const e = tc[3];
    if (s.tail === 'flame') flameAt(c, e[0], e[1] + 6, 1.5, t);
    else if (s.tail === 'club') { const q = dense([[e[0] - 18, e[1] + 8], [e[0] - 22, e[1] - 22], [e[0] + 8, e[1] - 38], [e[0] + 34, e[1] - 14], [e[0] + 26, e[1] + 18], [e[0] - 2, e[1] + 26]]); skin(c, q, { d: mix(d, '#000000', .2), m: l, l: mix(l, '#ffffff', .4) }, { kind: 'plate', lw: 4.4 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; boneTaper(c, [[e[0] + 6 + Math.cos(a) * 18, e[1] - 6 + Math.sin(a) * 18], [e[0] + 6 + Math.cos(a) * 36, e[1] - 6 + Math.sin(a) * 36]], 12, 2); } }
    else { const q = dense([[e[0] - 14, e[1] + 10], [e[0] - 10, e[1] - 18], [e[0] + 14, e[1] - 38], [e[0] + 34, e[1] - 12], [e[0] + 12, e[1] + 16]], true, 5); tufts(c, q, pal, { step: 3, len: 10, seed: 6 }); skin(c, q, { d, m: mix(m, l, .45), l: mix(l, '#ffffff', .3) }, { flow: -.6, len: 10, den: 20, lw: 3.8 }); }
  }
  // つばさ（背中のうしろ側から生える）
  if (s.wing) drakeWing(c, t, pal, s, b);
  // 背びれ・たてがみ（根もとは背中の中）
  const backPts = [[-60, -146 - hump], [-8, -143 - hump * .6], [50, -141], [104, -134], [132, -108]];
  if (s.mane) for (let i = 0; i < 9; i++) { const x = -96 + i * 15, y = interp(backPts, x) + (x < -60 ? 22 + (x + 96) * -.3 : 0), hh = 36 + (i % 3) * 12 + (i < 3 ? 14 : 0); const P = taper([[x + 8, y + 22], [x + 4, y - hh * .5 + w * .2], [x - 16 - i, y - hh]], 22, 2, .1); skin(c, P, { d: mix(s.maneCol || l, '#000000', .35), m: s.maneCol || l, l: mix(s.maneCol || l, '#ffffff', .5) }, { flow: -1.6, len: 9, w: 1.6, den: 22, lw: 3.4 }); }
  if (s.spikes) for (let i = 0; i < 7; i++) { const x = -34 + i * 21, y = interp(backPts, x), hh = 36 - Math.abs(i - 2.6) * 3; const P = taper([[x + 2, y + 14], [x + 2, y - hh * .5], [x + 14, y - hh]], 20, 1.5, .1); skin(c, P, { d: mix(s.spikeCol || l, '#000000', .4), m: s.spikeCol || l, l: mix(s.spikeCol || l, '#ffffff', .5) }, { kind: 'plate', lw: 3.6, den: 70 }); }
  // あたまの飾り（根もとは頭の中に食い込ませる）
  const hn = s.horns, ehx = -104;
  if (hn === 'curved') for (const q of [0, 1]) boneTaper(c, [[ehx + 18 + q * 22, -138], [ehx - 6 + q * 30, -188], [ehx - 26 + q * 34, -226 + q * 6], [ehx - 14 + q * 34, -252 + q * 8]], 20, 3, .1, 4);
  if (hn === 'bull') for (const q of [0, 1]) boneTaper(c, [[-96 + q * 26, -140], [-126 + q * 26, -156], [-148 + q * 24, -178], [-146 + q * 24, -210]], 24, 4, .05, 3);
  if (hn === 'antler') for (const q of [0, 1]) { const o = q * 26; boneTaper(c, [[-100 + o, -138], [-110 + o, -186], [-96 + o * 1.2, -240]], 14, 4); boneTaper(c, [[-106 + o, -180], [-132 + o, -204]], 9, 2); boneTaper(c, [[-100 + o, -216], [-76 + o, -236]], 8, 2); boneTaper(c, [[-104 + o, -160], [-80 + o, -172]], 8, 2); }
  if (hn === 'crown') for (let i = 0; i < 5; i++) { const x = -138 + i * 18; const P = taper([[x + 4, -134], [x, -168 - (2 - Math.abs(i - 2)) * 10], [x - 4, -190 - (2 - Math.abs(i - 2)) * 14]], 16, 2); skin(c, P, { d: '#a8741a', m: '#ffd84a', l: '#fff6b0' }, { kind: 'plate', lw: 3.4, den: 80 }); }
  // みみ
  const ears = s.ears || 'point';
  if (ears === 'point') { const P = taper([[-92, -138], [-90, -170], [-76, -194]], 26, 3, .15); skin(c, P, pal, { flow: -1.4, len: 8, lw: 3.8 }); const P2 = taper([[-90, -146], [-88, -168], [-80, -182]], 12, 2, .1); pathOf(c, P2); c.fillStyle = mix('#ff9ab0', m, .35); c.fill(); }
  else if (ears === 'round') { for (const dx of [-14, 12]) { const P = dense([[-92 + dx, -130], [-100 + dx, -158], [-80 + dx, -170], [-62 + dx, -156], [-64 + dx, -134]]); skin(c, P, pal, { flow: -1.4, len: 7, lw: 4 }); pathOf(c, dense([[-90 + dx, -138], [-90 + dx, -156], [-78 + dx, -160], [-70 + dx, -150]])); c.fillStyle = mix(d, '#000000', .35) + 'cc'; c.fill(); } }
  // きば（口から下へ）
  if (s.tusks) for (const q of [0, 1]) boneTaper(c, [[-148 - sn + q * 20, -96], [-158 - sn + q * 22, -70], [-146 - sn + q * 20, -50], [-130 - sn + q * 20, -44]], 14, 2, .05);
  // ---- からだ（くび・あたままで一本の輪郭）
  const O = dense([[-172 - sn, -104], [-162 - sn, -122], [-134 - sn * .4, -140], [-108, -151], [-82, -152 - hump * .3], [-52, -146 - hump], [-8, -143 - hump * .6], [50, -141], [104, -134], [132, -108], [134, -76 + slim], [112, -54 + slim * .5], [70, -50 + slim], [20, -48 + slim], [-26, -52 + slim], [-62, -58], [-88, -78], [-108, -84], [-132, -76], [-158, -80], [-172 - sn, -92]], true, 8);
  if (!scaly) tufts(c, O, pal, { step: 5, len: s.fluff || 12, seed: 3, skip: (p) => p[1] > -60 && p[0] > -60 });
  SK(O, pal, { seed: sd + 2, top: mix(m, l, .5), len: s.len || 14 });
  if (scaly) {
    c.save(); pathOf(c, O); c.clip(); const bx = -176 - sn, lt = mix(l, '#ffffff', .45);
    const g = c.createLinearGradient(0, -96, 0, -54); g.addColorStop(0, lt + '00'); g.addColorStop(.55, mix(l, m, .25) + 'cc'); g.addColorStop(1, lt); c.fillStyle = g; c.fillRect(bx, -96, 320 + sn, 76);
    for (let i = 0; i < 15; i++) { const x = bx + 14 + i * 20, y = -76 + Math.sin(i * .55) * 7 + Math.min(i, 5) * 1.6; const P = dense([[x - 12, y + 2], [x, y - 5], [x + 13, y + 1], [x + 11, y + 20], [x, y + 26], [x - 10, y + 20]], true, 5); pathOf(c, P); c.fillStyle = vg(c, y - 5, y + 26, lt, mix(l, m, .2), mix(m, d, .35)); c.globalAlpha = .88; c.fill(); c.globalAlpha = 1; curve(c, [[x - 10, y + 3], [x, y - 3], [x + 11, y + 2]], 1.4, '#ffffff99'); curve(c, [[x + 13, y + 2], [x + 11, y + 19], [x + 1, y + 25]], 1.6, mix(d, '#000000', .25) + 'aa'); }
    c.restore(); pathOf(c, O); c.lineWidth = 4.6; c.strokeStyle = OUT; c.stroke();
  }
  // きんにくの流れ
  c.save(); pathOf(c, O); c.clip(); c.lineCap = 'round';
  for (const [P, col] of [[[[76, -122], [112, -100], [118, -66]], mix(d, m, .5)], [[[-72, -116], [-40, -100], [-34, -70]], mix(d, m, .5)], [[[-34, -140], [-6, -120], [20, -80]], mix(d, m, .3)]]) { curve(c, P, 3.4, col + 'aa'); curve(c, P.map(p => [p[0] - 4, p[1] - 3]), 2, mix(l, '#ffffff', .3) + '88'); }
  c.restore();
  // あたま：かお
  const ex = -118, ey = -126;
  slitEye(c, ex, ey, 11.5, s.eye || '#fff3a0', -.15); curve(c, [[ex - 20, ey - 14], [ex, ey - 15], [ex + 18, ey - 7]], 4.6);
  if (s.scar) curve(c, [[ex - 14, ey - 24], [ex - 4, ey + 6], [ex + 2, ey + 26]], 3, '#ffffffaa');
  c.beginPath(); c.ellipse(-166 - sn, -108, 6, 4.4, .3, 0, TAU); c.fillStyle = OUT; c.fill();
  curve(c, [[-171 - sn, -94], [-148, -89], [-122, -96], [-106, -108]], 4.2);
  for (let i = 0; i < 3; i++) poly(c, [[-160 - sn * .5 + i * 14 - 4, -92], [-158 - sn * .5 + i * 14, -80 - (i % 2) * 3], [-154 - sn * .5 + i * 14 + 4, -92]], '#fffaf0', 1.8);
  c.restore(); c.restore();
}
function drakeWing(c, t, pal, s, b) {
  const { d, m, l } = pal, fl = Math.sin(t * 2) * .12, sh = [24, -138];
  const el = [64 + fl * 40, -250 - fl * 30], wr = [166 + fl * 60, -306 - fl * 40];
  const tips = [[262 + fl * 60, -262 - fl * 20], [262 + fl * 30, -190], [218, -128], [160, -102]], wc = s.wingCol || mix(m, l, .15);
  const edge = [wr, tips[0], [tips[0][0] - 54, tips[0][1] + 52], tips[1], [tips[1][0] - 44, tips[1][1] + 48], tips[2], [tips[2][0] - 40, tips[2][1] + 14], tips[3], [100, -112], [sh[0] + 20, sh[1] + 10], sh, el];
  const P = dense(edge, true, 6); skin(c, P, { d, m: wc, l: mix(wc, '#ffffff', .35) }, { kind: 'scale', sz: 10, lw: 4.4, den: 60 });
  for (const tp of tips) { const q = taper([wr, [(wr[0] + tp[0]) / 2 - 6, (wr[1] + tp[1]) / 2 - 8], tp], 8, 2); skin(c, q, { d: mix(d, '#000000', .3), m: d, l: m }, { kind: 'plain', lw: 3, shade: 0 }); }
  const arm = taper([[sh[0], sh[1] + 8], el, wr], 20, 11, .1); skin(c, arm, pal, { kind: 'scale', sz: 9, lw: 4.2, den: 60 });
  poly(c, [[wr[0] - 6, wr[1] - 2], [wr[0] + 18, wr[1] - 30], [wr[0] + 10, wr[1] + 8]], '#f2ead2', 3);
}

// ---------------------------------------------------------------- とり（左向き）
function birdBeast(c, t, id, s) {
  const [d, m, l] = FOE[id].col, pal = { d, m, l }, f = Math.sin(t * 3.2), b = f * 4 - 4, sd = id.length * 5;
  const FE = (P, p, o) => skin(c, P, p, { kind: 'feather', sz: 13, seed: sd, ...o });
  c.save(); c.translate(0, -34);
  // 尾羽（根もとは おしりの中）
  for (let i = -2; i <= 2; i++) { const an = .5 + i * .2, L = 130 - Math.abs(i) * 10; const P = taper([[54, -76], [54 + Math.cos(an) * L * .5, -76 + Math.sin(an) * L * .5 - 8], [54 + Math.cos(an) * L, -76 + Math.sin(an) * L]], 40, 22, .25); skin(c, P, { d, m: i % 2 ? (s.tailCol || l) : m, l: s.tailCol || l }, { kind: 'feather', sz: 9, lw: 3.8, den: 40 }); curve(c, dense([[54, -76], [54 + Math.cos(an) * L, -76 + Math.sin(an) * L]], false, 3), 1.6, mix(l, '#ffffff', .4) + 'aa'); }
  // あし（太ももは体の中）
  for (const x of [-6, 26]) { const P = taper([[x, -48], [x - 6, -18], [x - 10, 2]], 20, 9, .2); skin(c, P, { d, m: '#e8a838', l: '#ffd070' }, { kind: 'scale', sz: 7, lw: 3.6, den: 40 }); for (let q = -1; q <= 1; q++) boneTaper(c, [[x - 10, 0], [x - 22 + q * 9, 10], [x - 32 + q * 12, 12 + Math.abs(q) * 2]], 9, 3); }
  // かんむりの羽
  if (s.crest) for (let i = 0; i < 5; i++) { const P = taper([[-24 + i * 8, -170], [-22 + i * 12, -206 - i * 3], [-14 + i * 18, -236 - i * 6 + Math.sin(t * 4 + i) * 3]], 16, 2, .1); skin(c, P, { d: mix(s.crest, '#000000', .4), m: s.crest, l: '#ffffff' }, { kind: 'plain', lw: 3.4 }); }
  // からだ・あたま（ひとつながり）
  const O = dense([[-34, -202 + b], [-62, -190 + b], [-70, -168 + b], [-60, -146 + b], [-62, -118], [-70, -84], [-48, -38], [8, -30], [58, -48], [72, -86], [74, -120], [52, -154 + b], [14, -176 + b], [-10, -198 + b]], true, 8);
  FE(O, pal, { top: mix(m, l, .4) });
  c.save(); pathOf(c, O); c.clip(); const br = dense([[-58, -142 + b], [-60, -100], [-46, -56], [-14, -50], [-6, -100], [-22, -146 + b]]); skin(c, br, { d: mix(m, l, .3), m: mix(l, '#ffffff', .3), l: '#ffffff' }, { kind: 'feather', sz: 11, line: 0, shade: 0 }); c.restore();
  pathOf(c, O); c.lineWidth = 4.8; c.strokeStyle = OUT; c.stroke();
  // はね（肩のおおい羽が根もとをかくす）：長い羽を重ねて、たたんだ翼の形に
  const sw = f * .16;
  for (const [row, n, L0, w0, col] of [[0, 6, 176, 34, mix(m, d, .35)], [1, 6, 148, 34, m]]) for (let i = 0; i < n; i++) {
    const an = (row ? .42 : .26) + i * .13 + sw + (row ? 0 : -.04 * i), L = L0 - i * 8, sx = 30 + row * 6, sy = -120 + row * 10;
    const P = taper([[sx, sy], [sx + Math.cos(an - .12) * L * .5, sy + Math.sin(an - .12) * L * .5], [sx + Math.cos(an) * L, sy + Math.sin(an) * L]], w0, w0 * .55, .1);
    skin(c, P, { d, m: col, l: mix(col, l, .5) }, { kind: 'feather', sz: 10, lw: 3.8, den: 40 }); curve(c, dense([[sx, sy], [sx + Math.cos(an) * L, sy + Math.sin(an) * L]], false, 3), 1.8, mix(l, '#ffffff', .5) + 'aa');
  }
  const cov = dense([[-10, -112], [-6, -144], [18, -164], [48, -160], [80, -138], [122, -98], [98, -102], [100, -84], [76, -94], [68, -72], [50, -90], [30, -74], [20, -96], [2, -88], [2, -106]], true, 8); FE(cov, { d, m, l: mix(l, '#ffffff', .2) }, { sz: 12, lw: 4.2 });
  for (const [row, n, x0, y0, len, col] of [[0, 5, 10, -108, 54, mix(m, d, .25)], [1, 4, 4, -126, 46, m], [2, 3, 6, -143, 38, mix(m, l, .45)]]) for (let i = 0; i < n; i++) {
    const sx = x0 + i * 15, sy = y0 + i * (3 + row), tip = [sx + len, sy + len * .5 + f * 1.5];
    const P = taper([[sx, sy], [(sx + tip[0]) / 2, (sy + tip[1]) / 2 - 6], tip], 3, .6, 5.5, 10); pathOf(c, P); c.fillStyle = vg(c, sy - 6, tip[1] + 6, mix(col, l, .4), col, mix(col, d, .5)); c.fill(); c.lineWidth = 1.5; c.strokeStyle = mix(d, '#000000', .4); c.stroke(); curve(c, [[sx + 3, sy + 1], [(sx + tip[0]) / 2, (sy + tip[1]) / 2 - 2], [tip[0] - 4, tip[1] - 2]], .9, mix(col, '#ffffff', .55));
  }
  // くちばし
  const bk = taper([[-66, -166 + b], [-90, -160 + b], [-114, -146 + b]], 20, 3, .1); skin(c, bk, { d: '#a8601c', m: '#f0a838', l: '#ffe27a' }, { kind: 'plate', lw: 3.8, den: 70 });
  const bk2 = taper([[-64, -154 + b], [-84, -148 + b], [-100, -138 + b]], 14, 3); skin(c, bk2, { d: '#7a3a14', m: '#c8741c', l: '#f0a838' }, { kind: 'plain', lw: 3.4 });
  slitEye(c, -40, -172 + b, 8.5, s.eye || '#fff3a0', .1); curve(c, [[-60, -186 + b], [-40, -184 + b], [-26, -178 + b]], 4.4);
  if (s.fire) flameAt(c, -26, -198 + b, .9, t, '#ff7a2a', '#ffe27a');
  c.restore();
}

// ---------------------------------------------------------------- カニ・クモ・カブト・サソリ（正面）
function crawler(c, t, id, s) {
  const [d, m, l] = FOE[id].col, pal = { d, m, l }, b = Math.sin(t * 3) * 2.5, n = s.legs || 3, step = Math.sin(t * 5), sd = id.length * 3;
  const legPal = { d: mix(d, '#000000', .2), m: mix(m, d, .35), l: mix(l, m, .2) };
  const LK = s.hairy ? 'fur' : 'plate';
  // あし（付け根は からだの中）
  for (const sg of [-1, 1]) for (let i = 0; i < n; i++) {
    const w = Math.sin(t * 5 + i * 1.3 + (sg > 0 ? 0 : 3)) * 5;
    const A = [[sg * (30 + i * 4), -66 + i * 7 + b], [sg * (86 + i * 12), -128 + i * 12 + w], [sg * (122 + i * 20), -52 + i * 8], [sg * (132 + i * 22), -2]];
    skin(c, taper(A, s.legW || 12, 3.5, .1), legPal, { kind: LK, flow: sg * 1.2, len: 7, w: 1.4, den: 18, lw: 3.8, seed: sd + i });
    boneTaper(c, [[A[3][0], A[3][1] - 4], [A[3][0] + sg * 4, A[3][1] + 8]], 7, 2);
  }
  // はさみ・うで
  if (s.claws) for (const sg of [-1, 1]) {
    const sw = Math.sin(t * 2.4 + sg) * 8, W1 = [sg * 118, -128 + sw];
    skin(c, taper([[sg * 54, -84 + b], [sg * 108, -100 + sw * .5], W1], 26, 20, .1), pal, { kind: 'plate', lw: 4.2, seed: sd + sg });
    const fx = W1[0], fy = W1[1] - 26 + sw * .2;
    skin(c, dense([[fx - 34, fy + 40], [fx - 38, fy - 4], [fx - 20, fy - 30], [fx + 20, fy - 30], [fx + 38, fy - 4], [fx + 34, fy + 40], [fx, fy + 52]], true, 6), pal, { kind: 'plate', lw: 4.6, seed: sd + 9 });
    const open = .18 + (Math.sin(t * 2.4 + sg) * .5 + .5) * .35;
    for (const [dir, col] of [[-1, legPal], [1, pal]]) { const P = taper([[fx + dir * 10, fy - 8], [fx + dir * (22 + open * 30), fy - 52], [fx + dir * (10 + open * 70) , fy - 98]], 30, 4, .25); skin(c, P, col, { kind: 'plate', lw: 4.2, den: 60 }); }
  }
  if (s.tail === 'sting') {
    const tp = [[0, -84 + b], [80, -138], [76, -230 + step * 4], [30, -276 + step * 8], [-22, -258 + step * 8]];
    const p = dense(tp, false, 6);
    for (let i = 0; i < 4; i++) { const q = p[Math.floor(p.length * (i + .6) / 4.4)], r = 28 - i * 3; skin(c, dense([[q[0] - r, q[1] + 4], [q[0] - r * .8, q[1] - r * .9], [q[0] + r * .8, q[1] - r * .9], [q[0] + r, q[1] + 4], [q[0], q[1] + r * .9]]), pal, { kind: 'plate', lw: 4.2, den: 60, seed: i }); }
    boneTaper(c, [[-22, -258 + step * 8], [-44, -246 + step * 8], [-56, -222 + step * 8]], 20, 3, .1);
  }
  if (s.spider) {
    skin(c, dense([[-70, -112 + b], [-86, -182 + b], [-40, -244 + b], [30, -250 + b], [80, -190 + b], [74, -118 + b], [0, -92 + b]], true, 7), { d, m, l: mix(l, m, .3) }, { kind: 'fur', flow: 1.4, len: 12, lw: 4.8, seed: sd });
    poly(c, [[-8, -222 + b], [18, -194 + b], [-4, -164 + b], [-28, -194 + b]], s.mark || '#ff4f6a', 2.8); poly(c, [[-4, -160 + b], [10, -144 + b], [-4, -128 + b], [-16, -144 + b]], s.mark || '#ff4f6a', 2.4);
  }
  const body = s.body === 'round' ? [[-104, -66 + b], [-92, -112 + b], [-46, -142 + b], [0, -148 + b], [46, -142 + b], [92, -112 + b], [104, -66 + b], [84, -38 + b], [40, -26 + b], [0, -24 + b], [-40, -26 + b], [-84, -38 + b]] : [[-96, -64 + b], [-84, -108 + b], [-40, -132 + b], [0, -136 + b], [40, -132 + b], [84, -108 + b], [96, -64 + b], [70, -34 + b], [0, -26 + b], [-70, -34 + b]];
  const BP = dense(body, true, 7);
  if (s.hairy) tufts(c, BP, pal, { step: 4, len: 12, seed: 2, lean: 0 });
  skin(c, BP, pal, { kind: s.hairy ? 'fur' : 'plate', flow: 1.5, len: 11, lw: 5, seed: sd + 1, den: 30 });
  if (s.shell) { curve(c, [[0, -146 + b], [0, -30 + b]], 3.4, mix(d, '#000000', .3)); for (const sg of [-1, 1]) for (let i = 1; i <= 2; i++) curve(c, [[sg * 6, -142 + b], [sg * (30 + i * 18), -100 + b], [sg * (24 + i * 20), -40 + b]], 2.4, mix(d, m, .4) + 'cc'); }
  if (s.spots) { const r = rng(5); for (let i = 0; i < 9; i++) { c.beginPath(); c.arc((r() - .5) * 150, -108 + r() * 50 + b, 3.4 + r() * 4, 0, TAU); c.fillStyle = mix(l, '#ffffff', .3) + 'aa'; c.fill(); } }
  const fy = -78 + b;
  if (s.eyes === 'stalk') for (const sg of [-1, 1]) { skin(c, taper([[sg * 22, -112 + b], [sg * 28, -150 + b], [sg * 32, -168 + b]], 14, 10), pal, { kind: 'plate', lw: 3.6 }); eye(c, sg * 32, -176 + b, 12, -sg * .4, '#fff3a0'); }
  else if (s.eyes === 'many') for (const [x, y, r] of [[-24, -96, 8], [24, -96, 8], [-10, -110, 5], [10, -110, 5], [-40, -84, 4.6], [40, -84, 4.6]]) { c.beginPath(); c.arc(x, y + b, r * 1.4, 0, TAU); c.fillStyle = OUT; c.fill(); ctx2glow(c, x, y + b, '#ff4f4f', r * .7); }
  else { for (const sg of [-1, 1]) slitEye(c, sg * 28, fy - 16, 10, '#fff3a0', sg * .3); curve(c, [[-46, fy - 36], [-14, fy - 26]], 4.4); curve(c, [[46, fy - 36], [14, fy - 26]], 4.4); }
  shape(c, [[-24, fy + 6], [0, fy + 12], [24, fy + 6], [14, fy + 28], [-14, fy + 28]], '#5a1d22', 3.2);
  for (const sg of [-1, 1]) boneTaper(c, [[sg * 16, fy + 8], [sg * 22, fy + 24 + Math.abs(step) * 5], [sg * 12, fy + 40]], 14, 3, .05);
  if (s.horn) { boneTaper(c, [[0, -132 + b], [-6, -190 + b], [-2, -250 + b], [14, -296 + b]], 34, 5, .05, 4); for (const sg of [-1, 1]) boneTaper(c, [[sg * 54, -120 + b], [sg * 78, -150 + b], [sg * 82, -190 + b]], 20, 4, .05, 2); }
}

// ---------------------------------------------------------------- ふわふわ浮くもの
function floater(c, t, id, s) {
  const [d, m, l] = FOE[id].col, pal = { d, m, l }, hv = Math.sin(t * 2) * 10, y0 = -150 + hv;
  c.save(); c.translate(0, y0);
  if (s.kind === 'ghost') {
    const w = n => Math.sin(t * 4 + n) * 6;
    for (const sg of [-1, 1]) skin(c, taper([[sg * 60, -6], [sg * 100, 12 + Math.sin(t * 3 + sg) * 8], [sg * 112, 40 + Math.sin(t * 3 + sg) * 10]], 30, 12, .2), pal, { flow: 1.4, len: 14, lw: 4.2, den: 24 });
    const P = dense([[-76, 72 + w(0)], [-82, 10], [-68, -60], [-30, -100], [0, -108], [30, -100], [68, -60], [82, 10], [76, 72 + w(1)], [52, 44 + w(2)], [26, 80 + w(3)], [0, 46 + w(4)], [-26, 80 + w(5)], [-52, 44 + w(6)]], true, 7);
    skin(c, P, { d: mix(m, d, .6), m: mix(l, m, .4), l: '#ffffff' }, { flow: 1.5, len: 20, w: 2.2, den: 26, lw: 5, top: '#ffffff', bot: mix(m, d, .3) });
    for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sg * 26, -30, 13, 19, 0, 0, TAU); c.fillStyle = '#10051c'; c.fill(); ctx2glow(c, sg * 26, -26, s.glow || '#9fe8ff', 5); }
    shape(c, ell(0, 14, 12, 18, 8), '#10051c', 3);
    c.beginPath(); c.ellipse(-52, 0, 9, 5, 0, 0, TAU); c.ellipse(52, 0, 9, 5, 0, 0, TAU); c.fillStyle = '#ff9ab266'; c.fill();
  } else if (s.kind === 'jelly') {
    for (let i = 0; i < 7; i++) { const x = -60 + i * 20, A = [[x, 6], [x + Math.sin(t * 3 + i) * 12, 66], [x - Math.sin(t * 3 + i) * 12, 130], [x + Math.sin(t * 2 + i) * 10, 196]]; skin(c, taper(A, i % 2 ? 12 : 16, 3, .05), { d, m: mix(m, d, .3), l }, { kind: 'plate', lw: 3.4, den: 36, seed: i }); }
    for (let i = 0; i < 3; i++) { const x = -34 + i * 34, A = [[x, 16], [x + Math.sin(t * 2 + i) * 16, 90], [x - Math.sin(t * 2.4 + i) * 16, 170], [x, 232]]; skin(c, taper(A, 24, 5, .2), { d: mix(d, m, .3), m: mix(l, m, .4), l: '#ffffff' }, { kind: 'plain', lw: 3.4, seed: i }); }
    const P = dense([[-86, 22], [-92, -40], [-62, -104], [0, -134], [62, -104], [92, -40], [86, 22], [62, 4], [36, 28], [10, 6], [-12, 28], [-36, 6], [-62, 28]], true, 7);
    skin(c, P, { d, m: mix(m, l, .3), l: '#ffffff' }, { kind: 'plain', lw: 5, top: mix(l, '#ffffff', .6), bot: mix(m, d, .3) });
    c.save(); pathOf(c, P); c.clip(); c.lineCap = 'round'; for (let i = 0; i < 14; i++) { const a = -Math.PI + (i + .5) / 14 * Math.PI; curve(c, [[Math.cos(a) * 20, -2], [Math.cos(a) * 60, Math.sin(a) * 60 - 20], [Math.cos(a) * 84, Math.sin(a) * 96 - 10]], 2.6, i % 2 ? mix(d, m, .5) + '88' : '#ffffff88'); } const r = rng(4); for (let i = 0; i < 18; i++) { c.beginPath(); c.arc((r() - .5) * 150, -r() * 90, 2 + r() * 3, 0, TAU); c.fillStyle = '#ffffffaa'; c.fill(); } c.restore();
    for (const sg of [-1, 1]) slitEye(c, sg * 28, -50, 10, '#ffffff', 0);
    curve(c, [[-12, -22], [0, -14], [12, -22]], 3.4);
  } else if (s.kind === 'wisp') {
    for (let i = 0; i < 3; i++) { const k = 1 - i * .27, w = Math.sin(t * 7 + i * 1.7) * 7 * k; const P = dense([[0, -146 * k + 10], [30 * k + w, -70 * k], [64 * k, 10], [44 * k, 54 * k], [0, 66 * k], [-44 * k, 54 * k], [-64 * k, 10], [-30 * k - w, -70 * k]], true, 7); if (i === 0) skin(c, P, pal, { flow: -1.5, len: 22, w: 2.4, den: 20, lw: 5, top: m, bot: d }); else skin(c, P, { d: mix(m, '#ffffff', i * .2), m: mix(l, '#ffffff', i * .3), l: '#ffffff' }, { flow: -1.5, len: 16, den: 26, line: 0, top: '#ffffff', bot: mix(l, m, .3) }); }
    for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sg * 18, 12, 8, 13, 0, 0, TAU); c.fillStyle = OUT; c.fill(); c.beginPath(); c.arc(sg * 18 - 2, 7, 3, 0, TAU); c.fillStyle = '#fff'; c.fill(); }
    curve(c, [[-12, 36], [0, 44], [12, 36]], 3.4);
    for (let i = 0; i < 5; i++) { const a = t * 1.8 + i * 1.3; ctx2glow(c, Math.cos(a) * 90, Math.sin(a * 1.4) * 70 - 20, '#ffb04a', 3); }
  } else { // eyeball
    for (let i = 0; i < 6; i++) { const x = -60 + i * 24, A = [[x, 60], [x + Math.sin(t * 3 + i) * 12, 104], [x - Math.sin(t * 3 + i) * 12, 148], [x + Math.sin(t * 2 + i) * 10, 190]]; skin(c, taper(A, 14, 3, .05), { d, m: mix(m, d, .3), l }, { kind: 'plate', lw: 3.4, den: 36, seed: i }); }
    for (const sg of [-1, 1]) { const fl = Math.sin(t * 5) * .5; const tp = [[sg * 150, -60 - fl * 30], [sg * 170, 10], [sg * 120, 40]]; const P = dense([[sg * 70, -20], [sg * 120, -90 - fl * 30], tp[0], [sg * 140, -30], tp[1], [sg * 110, 8], tp[2], [sg * 76, 24]], true, 6); skin(c, P, { d, m: mix(m, d, .2), l: mix(m, l, .4) }, { kind: 'scale', sz: 10, lw: 4.4, den: 50 }); for (const q of tp) curve(c, [[sg * 70, -10], [(sg * 70 + q[0]) / 2, (-10 + q[1]) / 2 - 10], q], 3, mix(l, '#ffffff', .3)); }
    const P = dense([[-90, -8], [-84, -56], [-42, -84], [8, -90], [56, -78], [88, -34], [90, 20], [56, 70], [0, 88], [-52, 72], [-86, 30]], true, 7);
    skin(c, P, { d: '#a89aae', m: '#f0e6ee', l: '#ffffff' }, { kind: 'plain', lw: 5, top: '#ffffff', bot: '#b8a8c0' });
    c.save(); pathOf(c, P); c.clip(); c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .2; curve(c, [[Math.cos(a) * 92, Math.sin(a) * 90], [Math.cos(a + .25) * 66, Math.sin(a + .25) * 64], [Math.cos(a + .1) * 48, Math.sin(a + .1) * 46]], 2.2, '#d6405a99'); } c.restore();
    const lx = Math.sin(t * 1.3) * 12, ly = Math.cos(t * 1.7) * 6;
    c.beginPath(); c.arc(lx, ly, 48, 0, TAU); c.fillStyle = rg(c, lx, ly, 4, 48, mix(l, '#ffffff', .3), m); c.fill();
    c.save(); c.beginPath(); c.arc(lx, ly, 48, 0, TAU); c.clip(); c.lineCap = 'round'; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; c.strokeStyle = [d, m, l, mix(l, '#ffffff', .5)][i % 4]; c.lineWidth = 2.2; c.beginPath(); c.moveTo(lx + Math.cos(a) * 16, ly + Math.sin(a) * 16); c.lineTo(lx + Math.cos(a) * 48, ly + Math.sin(a) * 48); c.stroke(); } c.restore();
    c.beginPath(); c.arc(lx, ly, 48, 0, TAU); c.lineWidth = 4.4; c.strokeStyle = OUT; c.stroke();
    c.beginPath(); c.ellipse(lx, ly, 14, 36, 0, 0, TAU); c.fillStyle = OUT; c.fill(); c.beginPath(); c.arc(lx - 14, ly - 18, 8, 0, TAU); c.fillStyle = '#fff'; c.fill();
    skin(c, dense([[-102, -24], [-62, -92], [0, -110], [62, -92], [102, -24], [60, -58], [0, -68], [-60, -58]], true, 6), { d: mix(d, '#000000', .3), m: d, l: m }, { kind: 'plate', lw: 4.6, den: 40 });
  }
  c.restore();
}

// ---------------------------------------------------------------- ミミック・ウッドマン（木目の質感）
ENEMY_ART.mimic = (c, t) => {
  const o = (Math.sin(t * 3) + 1) * .5, lid = 20 + o * 14, W = { d: '#3a2410', m: '#a8693a', l: '#e0a468' }, GD = { d: '#a8741a', m: '#ffd84a', l: '#fff3a0' };
  for (const sg of [-1, 1]) { skin(c, taper([[sg * 66, -40], [sg * 74, -16], [sg * 76, 2]], 36, 22, .1), { d: '#2a1a0c', m: '#6a4426', l: '#a8693a' }, { kind: 'grain', lw: 3.8 }); for (let q = -1; q <= 1; q++) poly(c, [[sg * 76 + q * 10 - 4, 0], [sg * 76 + q * 10, 12], [sg * 76 + q * 10 + 4, 0]], '#f2ead2', 2); }
  shape(c, [[-104, -118], [-108, -26], [0, -14], [108, -26], [104, -118]], '#3a0a14', 4);
  skin(c, dense([[-70, -52], [-40, -86 - o * 10], [0, -96 - o * 14], [40, -86 - o * 10], [70, -52], [0, -30]], true, 6), { d: '#8a1a30', m: '#d8405a', l: '#ff8aa0' }, { kind: 'plain', lw: 3.6 });
  for (let i = -4; i <= 4; i++) { poly(c, [[i * 22 - 9, -112], [i * 22, -112 + 24 + (i % 2) * 9], [i * 22 + 9, -112]], '#fff', 2.8); poly(c, [[i * 22 - 9, -34], [i * 22, -34 - 16 - (i % 2) * 7], [i * 22 + 9, -34]], '#fff', 2.8); }
  skin(c, dense([[-116, -34], [-120, -104], [120, -104], [116, -34], [60, -18], [-60, -18]], true, 5), W, { kind: 'grain', lw: 5, seed: 2, den: 24 });
  for (const x of [-92, 0, 92]) skin(c, [[x - 12, -102], [x + 12, -102], [x + 12, -34], [x - 12, -34]], GD, { kind: 'plain', lw: 3.6 });
  for (const x of [-92, 92]) for (const y of [-92, -50]) { c.beginPath(); c.arc(x, y, 3.4, 0, TAU); c.fillStyle = '#7a5410'; c.fill(); }
  c.save(); c.translate(0, -112);
  skin(c, dense([[-122, 0], [-126, -lid - 40], [-104, -lid - 82], [0, -lid - 98], [104, -lid - 82], [126, -lid - 40], [122, 0]], true, 6), W, { kind: 'grain', lw: 5.2, seed: 5, den: 22 });
  for (const x of [-94, 0, 94]) skin(c, [[x - 12, -2], [x + 12, -2], [x + 12, -lid - 84], [x - 12, -lid - 84]], GD, { kind: 'plain', lw: 3.6 });
  for (const sg of [-1, 1]) { slitEye(c, sg * 46, -lid - 42, 16, '#fff3a0', sg * .2); curve(c, [[sg * 74, -lid - 66], [sg * 26, -lid - 54]], 5.4); }
  skin(c, dense([[-14, -lid - 66], [-12, -lid - 82], [12, -lid - 82], [14, -lid - 66], [0, -lid - 56]], true, 5), GD, { kind: 'plain', lw: 3 });
  c.restore();
};
ENEMY_ART.treant = (c, t) => {
  const b = Math.sin(t * 2) * 3, sw = Math.sin(t * 2.5) * 6, B = { d: '#2a160a', m: '#7a4c26', l: '#c08850' };
  for (const [x, dx] of [[-62, -44], [-24, -22], [30, 26], [66, 48]]) skin(c, taper([[x * .6, -64], [x, -22], [x + dx, 2]], 34, 8, .1), B, { kind: 'grain', lw: 4.2, den: 26, seed: x });
  for (const sg of [-1, 1]) { const A = [[sg * 46, -184 + b], [sg * 104, -200 + b + sw * sg], [sg * 142, -252 + b + sw * sg]]; skin(c, taper(A, 30, 12, .05), B, { kind: 'grain', lw: 4.4, den: 24, seed: sg + 4 }); for (let q = 0; q < 3; q++) skin(c, taper([[sg * (118 + q * 6), -230 + b + sw * sg], [sg * (140 + q * 14), -250 - q * 16 + b + sw * sg], [sg * (150 + q * 20), -272 - q * 22 + b + sw * sg]], 12, 2), B, { kind: 'grain', lw: 3.4, den: 40, seed: q + 9 }); }
  const T = dense([[-74, -8], [-66, -110 + b], [-54, -212 + b], [-22, -254 + b], [24, -254 + b], [58, -212 + b], [68, -110 + b], [74, -8], [0, 0]], true, 7);
  skin(c, T, B, { kind: 'grain', lw: 5.4, den: 18, seed: 1 });
  c.save(); pathOf(c, T); c.clip(); for (let i = 0; i < 5; i++) curve(c, [[-60 + i * 30, -80], [-52 + i * 30, -40], [-60 + i * 30, 0]], 7, '#5a9a3a66'); c.restore();
  for (let i = 0; i < 10; i++) { const a = -Math.PI + (i + .5) / 10 * Math.PI, x = Math.cos(a) * 62, y = -246 + b + Math.sin(a) * 36; const P = taper([[x * .6, -226 + b], [x, y], [x * 1.25, y - 28]], 30, 3, .4); skin(c, P, { d: '#1a5a1a', m: i % 2 ? '#5ab83a' : '#7ad04a', l: '#c8ff7a' }, { kind: 'plain', lw: 3.2 }); }
  skin(c, dense([[-48, -150 + b], [-32, -186 + b], [32, -186 + b], [48, -150 + b], [32, -116 + b], [-32, -116 + b]], true, 6), { d: '#7a4a24', m: '#c89a64', l: '#ecc890' }, { kind: 'grain', lw: 4.2, den: 40 });
  for (const sg of [-1, 1]) { shape(c, [[sg * 36, -168 + b], [sg * 12, -160 + b], [sg * 14, -142 + b], [sg * 36, -146 + b]], '#10050a', 2.4); ctx2glow(c, sg * 22, -154 + b, '#9fff6a', 4.4); curve(c, [[sg * 42, -182 + b], [sg * 10, -168 + b]], 4.6); }
  shape(c, [[-20, -130 + b], [0, -122 + b], [20, -130 + b], [10, -114 + b], [-10, -114 + b]], '#2a0a10', 3);
  shape(c, [[-6, -138 + b], [8, -152 + b], [12, -136 + b]], '#7a4a24', 2.4);
  for (let i = 0; i < 4; i++) { const x = -50 + i * 34, y = -70 + b; shape(c, [[x, y - 12], [x + 10, y], [x, y + 12], [x - 10, y]], '#9fff6a', 2); }
};

// ---------------------------------------------------------------- モンスターの設計図
const SPEC = {
  boar: { plan: quadBeast, horns: 'bull', tusks: 1, tail: 'tuft', spikes: 1, spikeCol: '#3a2010', k: 1, eye: '#ffd0a0', hump: 14, snout: 2, len: 16, fluff: 15 },
  bear: { plan: quadBeast, tail: 'tuft', ears: 'round', k: 1.05, eye: '#ffe27a', hump: 8, fluff: 16, len: 15 },
  lightcat: { plan: quadBeast, tail: 'long', mane: 1, maneCol: '#fff6a0', eye: '#9ff4ff', k: .95, slim: -6, fluff: 11 },
  firedrake: { plan: quadBeast, skin: 'scale', wing: 1, horns: 'curved', tail: 'flame', spikes: 1, spikeCol: '#ffd070', eye: '#ffe27a', k: .95, snout: 12, scar: 1, wingCol: '#e8602c', sz: 14 },
  frostdrake: { plan: quadBeast, skin: 'scale', wing: 1, horns: 'antler', tail: 'long', spikes: 1, spikeCol: '#e8fbff', eye: '#9ff4ff', k: .95, snout: 10, wingCol: '#9ad0f0', sz: 14 },
  dragonking: { plan: quadBeast, skin: 'scale', wing: 1, horns: 'crown', tail: 'club', spikes: 1, spikeCol: '#ffd84a', mane: 1, maneCol: '#ff5f3a', eye: '#ffd84a', k: 1.2, scar: 1, snout: 14, wingCol: '#a8201c', sz: 18 },
  thunderbird: { plan: birdBeast, crest: '#fff060', acc: '#fff060', tailCol: '#fff060', eye: '#ffffff' },
  phoenix: { plan: birdBeast, crest: '#ffe27a', acc: '#ffe27a', tailCol: '#ff4f2a', fire: 1, eye: '#fff3a0' },
  crab: { plan: crawler, claws: 1, eyes: 'stalk', legs: 3, shell: 1, body: 'round', legW: 17 },
  spider: { plan: crawler, spider: 1, legs: 4, eyes: 'many', mark: '#ff4f6a', legW: 9, hairy: 1 },
  beetle: { plan: crawler, legs: 3, horn: 1, shell: 1, body: 'round', legW: 12 },
  scorpion: { plan: crawler, legs: 3, claws: 1, tail: 'sting', eyes: 'many', legW: 10, spots: 1, shell: 1 },
  ghost: { plan: floater, kind: 'ghost', glow: '#9fe8ff' },
  jelly: { plan: floater, kind: 'jelly' },
  wisp: { plan: floater, kind: 'wisp' },
  eyeball: { plan: floater, kind: 'eye' },
};
for (const id in SPEC) { const s = SPEC[id]; ENEMY_ART[id] = (c, t) => s.plan(c, t, id, s); }

// ---------------------------------------------------------------- そうしょくひん（ゆびわ・ペンダント…）
function drawAcc(c, a, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round';
  c.beginPath(); c.arc(0, 8, 24, 0, TAU); c.lineWidth = 11; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#ffd84a'; c.stroke();
  c.beginPath(); c.arc(-4, 4, 20, 3.6, 4.7); c.lineWidth = 2.4; c.strokeStyle = '#fff8'; c.stroke();
  drawPart(c, a.base.foe, a.base.kind, 0, -20, 0, .62);
  a.parts.slice(1).forEach((p, i) => drawPart(c, p.foe, p.kind, -26 + i * 26, 30, 0, .34));
  c.restore();
}
