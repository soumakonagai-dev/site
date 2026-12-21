'use strict';
// しっぽクロー：絵のコード（しっぽ・てき・キツネ・アイコン）
// すべて曲線パスで描く。しっぽは1回だけ画像にして使いまわす。
const OUT = '#2a1b2f';
const TAU = Math.PI * 2;

function rng(seed) {
  let a = seed | 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function mix(c1, c2, k) {
  const p = c => { if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); };
  const a = p(c1), b = p(c2);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('');
}

// なめらかな閉曲線
function smooth(ctx, pts, closed = true) {
  const n = pts.length;
  ctx.beginPath();
  if (closed) {
    ctx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    ctx.closePath();
  } else {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) { const p = pts[i], q = pts[i + 1]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    ctx.lineTo(pts[n - 1][0], pts[n - 1][1]);
  }
}
function shape(ctx, pts, fill, lw = 4, stroke = OUT) {
  smooth(ctx, pts);
  ctx.fillStyle = fill; ctx.fill();
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function poly(ctx, pts, fill, lw = 4) {
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function ell(cx, cy, rx, ry, n = 14, wob = 0, seed = 1) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + (r() - .5) * wob; out.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  return out;
}
function vg(ctx, y0, y1, c0, c1, c2) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, c0); if (c2) { g.addColorStop(.5, c1); g.addColorStop(1, c2); } else g.addColorStop(1, c1);
  return g;
}
function rg(ctx, x, y, r0, r1, c0, c1) { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }
function eye(ctx, x, y, r, look = 0, col = '#fff', pup = OUT) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = Math.max(2, r * .22); ctx.strokeStyle = OUT; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + look * r * .25, y + r * .08, r * .58, 0, TAU); ctx.fillStyle = pup; ctx.fill();
  ctx.beginPath(); ctx.arc(x + look * r * .25 - r * .2, y - r * .22, r * .22, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
}
function curve(ctx, pts, lw, col = OUT) { smooth(ctx, pts, false); ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.stroke(); }

// ---------------------------------------------------------------- しっぽ
const TAILS = {
  kitsune: { name: 'きつねのしっぽ', rar: 0, kind: 'std', len: 78, W: 19, curl: .2, s: 0, prof: 'bush', col: ['#d9661c', '#f4973a', '#fff1dc'], pats: ['tip', 'fur'], tipFrom: .66, tipCol: 2, fx: 'ember', r: 22, wt: .02,
    hit: 6, burn: 2, desc: '6ダメージ。てきを もやす（2ターン）' },
  neko: { name: 'ねこのしっぽ', rar: 0, kind: 'std', len: 86, W: 9.5, curl: .26, s: -.12, prof: 'cat', col: ['#3d3052', '#7d6a95', '#cfc3de'], pats: ['bands', 'fur'], bands: 6, r: 19, wt: .02,
    hit: 3, times: 2, desc: '3ダメージを 2かい' },
  risu: { name: 'りすのしっぽ', rar: 1, kind: 'std', len: 74, W: 22, curl: .52, s: .1, prof: 'bush', col: ['#a2501f', '#d98a52', '#f6d3a8'], pats: ['bands', 'fur'], bands: 5, r: 22, wt: .03,
    hit: 2, claw: 1, desc: '2ダメージ＋AP+1（ぶきに すると もう1回 うごける）' },
  tanuki: { name: 'たぬきのしっぽ', rar: 0, kind: 'std', len: 70, W: 21, curl: .12, s: .05, prof: 'bush', col: ['#5e4030', '#a77b55', '#2f2220'], pats: ['tip', 'fur'], tipFrom: .7, tipCol: 2, r: 22, wt: .03,
    block: 7, desc: 'バリア7（ダメージをふせぐ）' },
  usagi: { name: 'うさぎのしっぽ', rar: 0, kind: 'pom', col: ['#e0cdd6', '#fffafc', '#ffc9d9'], r: 18, wt: .01,
    heal: 5, desc: 'HPを 5 かいふく' },
  nezumi: { name: 'ねずみのしっぽ', rar: 0, kind: 'std', len: 94, W: 5.5, curl: .3, s: .16, prof: 'thin', col: ['#b8697f', '#f2b5c3', '#ffe0e6'], pats: ['rings'], r: 18, wt: .01,
    poison: 4, desc: 'どく4（まいターン 4,3,2,1…とダメージ）' },
  tokage: { name: 'とかげのしっぽ', rar: 0, kind: 'std', len: 82, W: 11, curl: .2, s: -.1, prof: 'tap', col: ['#2f8449', '#74cf6b', '#e0f59a'], pats: ['scales', 'belly'], r: 19, wt: .04,
    hit: 5, block: 3, desc: '5ダメージ＋バリア3' },
  hitsuji: { name: 'ひつじのしっぽ', rar: 1, kind: 'std', len: 62, W: 21, curl: .1, s: .04, prof: 'wool', col: ['#c7bba2', '#fffaf0', '#efe3cf'], pats: ['curls'], r: 21, wt: .03,
    block: 4, heal: 2, desc: 'バリア4＋HP2かいふく' },
  kujaku: { name: 'くじゃくのはね', rar: 1, kind: 'fan', col: ['#12747c', '#35c5b6', '#f6c744'], r: 24, wt: .05,
    hit: 5, weak: 1, desc: '5ダメージ。てきを よわくする' },
  wani: { name: 'わにのしっぽ', rar: 2, kind: 'std', len: 94, W: 19, curl: .12, s: .05, prof: 'tap', col: ['#2a5f40', '#4e9a5e', '#d4e69a'], pats: ['scales', 'spikes', 'belly'], r: 24, wt: .17,
    hit: 14, desc: '14ダメージ！ おもくて おちやすい' },
  ookami: { name: 'おおかみのしっぽ', rar: 1, kind: 'std', len: 86, W: 22, curl: .16, s: -.05, prof: 'bush', col: ['#4f5c75', '#97a4bc', '#e9eef8'], pats: ['tip', 'fur'], tipFrom: .72, tipCol: 2, r: 23, wt: .05,
    hit: 8, low: 1, desc: '8ダメージ。てきのHPが はんぶん いかなら 2ばい' },
  ryu: { name: 'りゅうのしっぽ', rar: 2, kind: 'std', len: 98, W: 17, curl: .3, s: .12, prof: 'tap', col: ['#6a2380', '#b24fcf', '#ffd36b'], pats: ['scales', 'spikes', 'belly'], fx: 'flame', r: 24, wt: .15,
    hit: 12, burn: 3, desc: '12ダメージ＋もやす（3ターン）' },
};
const TAIL_IDS = Object.keys(TAILS);

function spine(T, t) { return [T.len * t, T.len * (T.curl * Math.sin(t * Math.PI) + (T.s || 0) * Math.sin(t * TAU))]; }
function widthAt(T, t) {
  let w;
  switch (T.prof) {
    case 'bush': w = .34 + .66 * Math.sin(Math.PI * Math.pow(t, 1.4)); break;
    case 'wool': w = (.5 + .5 * Math.sin(Math.PI * Math.pow(t, 1.1))) * (1 + .09 * Math.sin(t * 46)); break;
    case 'cat': w = .8 + .2 * Math.sin(t * 3); break;
    case 'thin': w = 1 - .72 * t; break;
    default: w = 1 - .86 * Math.pow(t, .9);
  }
  const cap = t > .86 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - .86) / .14, 2))) : 1;
  return Math.max(.4, T.W * w * cap);
}
function tailPts(T, t0 = 0, t1 = 1, n = 20, k = 1) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + (t1 - t0) * i / n, [x, y] = spine(T, t), [x2, y2] = spine(T, Math.min(1, t + .01)), [x1, y1] = spine(T, Math.max(0, t - .01));
    const dx = x2 - x1, dy = y2 - y1, m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m, w = widthAt(T, t) * k;
    L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]);
  }
  return { L, R };
}
function tailPath(ctx, T, t0 = 0, t1 = 1, k = 1) { const { L, R } = tailPts(T, t0, t1, 22, k); smooth(ctx, [...L, ...R.reverse()]); }

function drawStd(ctx, T) {
  const [c0, c1, c2] = T.col, r = rng(T.len * 7 + T.W);
  // 影
  ctx.save(); ctx.translate(2, 4); tailPath(ctx, T); ctx.fillStyle = '#0003'; ctx.fill(); ctx.restore();
  // 毛なみのとげ（背中がわ）
  const spikesOut = () => {
    const { L } = tailPts(T, .12, .88, 7, 1);
    L.forEach((p, i) => { const q = L[Math.min(i + 1, L.length - 1)], dx = q[0] - p[0] || 1; poly(ctx, [[p[0] - 4, p[1] + 1], [p[0] + 2, p[1] - 12], [p[0] + 8, p[1] + 1]], c2, 2.6); });
  };
  if (T.pats.includes('spikes')) spikesOut();
  tailPath(ctx, T);
  const { W } = T;
  ctx.fillStyle = vg(ctx, -W * 1.2, W * 1.6, mix(c1, '#ffffff', .28), c1, c0); ctx.fill();
  ctx.save(); tailPath(ctx, T); ctx.clip();
  for (const p of T.pats) {
    if (p === 'bands') {
      for (let k = 0; k < T.bands; k++) { const t = (k + .8) / (T.bands + .4); const { L, R } = tailPts(T, t - .035, t + .035, 2, 1.3); poly(ctx, [...L, ...R.reverse()], c0 + 'cc', 0); }
    } else if (p === 'tip') {
      const { L, R } = tailPts(T, T.tipFrom, 1, 10, 1.3);
      poly(ctx, [...L, ...R.reverse()], c2, 0);
      const { L: bl, R: br } = tailPts(T, T.tipFrom - .05, T.tipFrom, 1, 1.3);
      const fp = [bl[1], br[1]]; // ぎざぎざの境目
      for (let j = 0; j < 9; j++) { const u = j / 8, a = [fp[0][0] + (fp[1][0] - fp[0][0]) * u, fp[0][1] + (fp[1][1] - fp[0][1]) * u]; poly(ctx, [[a[0] - 4, a[1] + 2], [a[0] - 12 - r() * 5, a[1] - 2], [a[0] + 4, a[1] - 4]], c2, 0); }
    } else if (p === 'rings') {
      for (let t = .06; t < 1; t += .045) { const { L, R } = tailPts(T, t, t + .012, 1, 1.1); ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); ctx.lineTo(R[0][0], R[0][1]); ctx.lineWidth = 1.4; ctx.strokeStyle = c0 + 'aa'; ctx.stroke(); }
    } else if (p === 'scales') {
      ctx.strokeStyle = c0 + 'aa'; ctx.lineWidth = 1.6;
      for (let t = .05, row = 0; t < .96; t += .05, row++) { const [x, y] = spine(T, t), w = widthAt(T, t); for (let o = -w + (row % 2) * 3.5; o < w; o += 7) { ctx.beginPath(); ctx.arc(x, y + o, 3.6, -.3, Math.PI * .8); ctx.stroke(); } }
    } else if (p === 'belly') {
      const { R } = tailPts(T, 0, 1, 14, .9); const { R: R2 } = tailPts(T, 0, 1, 14, .35);
      poly(ctx, [...R, ...R2.reverse()], c2 + '99', 0);
    } else if (p === 'curls') {
      ctx.strokeStyle = c0 + '88'; ctx.lineWidth = 1.8;
      for (let i = 0; i < 16; i++) { const t = .1 + r() * .8, [x, y] = spine(T, t), w = widthAt(T, t) * .7; ctx.beginPath(); ctx.arc(x + (r() - .5) * 8, y + (r() - .5) * w * 1.4, 3 + r() * 3, r() * 3, r() * 3 + 4); ctx.stroke(); }
    } else if (p === 'fur') {
      for (let i = 0; i < 70; i++) {
        const t = r(), [x, y] = spine(T, t), w = widthAt(T, t), o = (r() * 2 - 1) * w * .95, l = 4 + r() * 5, dark = r() < .5;
        ctx.beginPath(); ctx.moveTo(x - l * .5, y + o); ctx.lineTo(x + l * .7, y + o + (o > 0 ? 1.4 : -1.4)); ctx.lineWidth = 1.2; ctx.strokeStyle = dark ? c0 + '66' : '#ffffff55'; ctx.stroke();
      }
    }
  }
  // つや
  const { L } = tailPts(T, .1, .85, 10, .55); curve(ctx, L, 3, '#ffffff55');
  ctx.restore();
  tailPath(ctx, T); ctx.lineWidth = 3.4; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke();
  const [ex, ey] = spine(T, 1);
  if (T.fx === 'ember') flame(ctx, ex - 2, ey - 4, .55);
  if (T.fx === 'flame') flame(ctx, ex, ey - 6, .9);
  ribbon(ctx, ...spine(T, .02), T.W);
}
function flame(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, [[0, -34], [9, -18], [14, -4], [8, 6], [-8, 6], [-14, -4], [-9, -18]], rg(ctx, 0, 0, 2, 20, '#fff3a0', '#ff8a2b'), 3);
  shape(ctx, [[0, -16], [5, -6], [3, 3], [-3, 3], [-5, -6]], '#fff9d8', 0);
  ctx.restore();
}
function ribbon(ctx, x, y, W) {
  ctx.save(); ctx.translate(x, y);
  const s = clamp(W / 14, .8, 1.3);
  ctx.scale(s, s);
  poly(ctx, [[0, 0], [-12, -9], [-12, 9]], '#e8465a', 2.6);
  poly(ctx, [[0, 0], [12, -9], [12, 9]], '#e8465a', 2.6);
  ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, TAU); ctx.fillStyle = '#ff8a98'; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.restore();
}
function drawPom(ctx, T) {
  const [c0, c1, c2] = T.col;
  ctx.save(); ctx.translate(2, 4); ctx.beginPath(); ctx.arc(0, 0, 25, 0, TAU); ctx.fillStyle = '#0003'; ctx.fill(); ctx.restore();
  const pts = []; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, r0 = 24 + (i % 2 ? 3.5 : -1.5); pts.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
  shape(ctx, pts, rg(ctx, -8, -9, 2, 30, '#ffffff', c0), 3.4);
  const r = rng(5); ctx.strokeStyle = c0 + 'aa'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 6 + r() * 15; ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 2.5 + r() * 2, r() * 6, r() * 6 + 2.2); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(-9, -10, 6, 3, -.6, 0, TAU); ctx.fillStyle = '#ffffffcc'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(8, 9, 7, 5, 0, 0, TAU); ctx.fillStyle = c2 + '99'; ctx.fill();
  ribbon(ctx, -18, 14, 18);
}
function drawFan(ctx, T) {
  const [c0, c1, c2] = T.col;
  ctx.save(); ctx.translate(-34, 8);
  const stem = [[0, 0], [14, -3], [28, -2], [40, -8]];
  curve(ctx, stem, 7, OUT); curve(ctx, stem, 3.4, '#8b6a3c');
  ctx.translate(36, -8);
  for (let i = -3; i <= 3; i++) {
    ctx.save(); ctx.rotate(i * .27 - .1); const L = 62 - Math.abs(i) * 4;
    shape(ctx, [[2, 0], [L * .4, -11], [L * .85, -9], [L, 0], [L * .85, 9], [L * .4, 11]], vg(ctx, -11, 11, c1, c0), 2.8);
    ctx.beginPath(); ctx.ellipse(L * .72, 0, 7.5, 6.2, 0, 0, TAU); ctx.fillStyle = c2; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(L * .74, 0, 3.6, 3.2, 0, 0, TAU); ctx.fillStyle = '#1b3ea8'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(L * .66, 0); ctx.lineWidth = 1.2; ctx.strokeStyle = '#ffffff66'; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  ribbon(ctx, -36, 8, 16);
}

const _sprites = {};
function tailSprite(id) {
  if (_sprites[id]) return _sprites[id];
  const T = TAILS[id], S = 150, d = 2, c = document.createElement('canvas');
  c.width = c.height = S * d; const g = c.getContext('2d');
  g.scale(d, d); g.translate(S / 2, S / 2);
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (T.kind === 'std') { const [mx, my] = spine(T, .5); g.translate(-mx, -my); drawStd(g, T); }
  else if (T.kind === 'pom') drawPom(g, T);
  else drawFan(g, T);
  return (_sprites[id] = c);
}
function drawTail(ctx, id, x, y, rot = 0, s = 1, alpha = 1) {
  const c = tailSprite(id);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= alpha; ctx.drawImage(c, -75 * s, -75 * s, 150 * s, 150 * s); ctx.restore();
}

// ---------------------------------------------------------------- アイコン
function icon(ctx, k, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  switch (k) {
    case 'atk': ctx.rotate(-.7); poly(ctx, [[0, -17], [5, -8], [4, 7], [-4, 7], [-5, -8]], '#e8f2ff', 3); poly(ctx, [[-9, 7], [9, 7], [9, 11], [-9, 11]], '#d9a23c', 3); poly(ctx, [[-3, 11], [3, 11], [3, 18], [-3, 18]], '#8a4a2a', 3); break;
    case 'guard': shape(ctx, [[0, -16], [14, -10], [13, 4], [0, 17], [-13, 4], [-14, -10]], vg(ctx, -16, 17, '#8fd0ff', '#3a7bd0'), 3.2); curve(ctx, [[0, -9], [0, 10]], 2.4, '#ffffffaa'); break;
    case 'heal': shape(ctx, [[0, 14], [-14, 0], [-12, -10], [-5, -13], [0, -8], [5, -13], [12, -10], [14, 0]], vg(ctx, -13, 14, '#ff9fb4', '#e5405e'), 3.2); break;
    case 'claw': curve(ctx, [[0, -16], [0, -4]], 4); curve(ctx, [[-12, 14], [-10, 2], [-3, -4]], 5); curve(ctx, [[12, 14], [10, 2], [3, -4]], 5); curve(ctx, [[0, 16], [0, 0]], 5); curve(ctx, [[-12, 14], [-10, 2], [-3, -4]], 2.4, '#ffd36b'); curve(ctx, [[12, 14], [10, 2], [3, -4]], 2.4, '#ffd36b'); curve(ctx, [[0, 16], [0, 0]], 2.4, '#ffd36b'); break;
    case 'burn': flame(ctx, 0, 14, .62); break;
    case 'poison': shape(ctx, [[0, -15], [10, 2], [8, 11], [0, 14], [-8, 11], [-10, 2]], vg(ctx, -15, 14, '#cf9bff', '#7b2fcb'), 3.2); ctx.beginPath(); ctx.arc(-3, 3, 2.6, 0, TAU); ctx.fillStyle = '#ffffffaa'; ctx.fill(); break;
    case 'weak': shape(ctx, [[-4, -14], [4, -14], [4, 2], [11, 2], [0, 15], [-11, 2], [-4, 2]], '#ffb36b', 3); break;
    case 'steal': shape(ctx, [[-12, 14], [-14, 0], [-6, -8], [-3, -14], [3, -14], [6, -8], [14, 0], [12, 14]], vg(ctx, -14, 14, '#e9d3a2', '#a9824c'), 3.2); curve(ctx, [[-5, -9], [5, -9]], 3, '#e8465a'); break;
    case 'charge': poly(ctx, [[-3, -16], [4, -16], [2, 3], [-1, 3]], '#ffd84a', 3); ctx.beginPath(); ctx.arc(0, 11, 3.6, 0, TAU); ctx.fillStyle = '#ffd84a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke(); break;
    case 'block': shape(ctx, [[0, -14], [12, -9], [11, 3], [0, 15], [-11, 3], [-12, -9]], '#8fd0ff', 3); break;
  }
  ctx.restore();
}

// ---------------------------------------------------------------- キツネ（しっぽなし）
function drawFox(ctx, t, mood = 'idle', hp = 1) {
  const b = Math.sin(t * 2.4) * 2.2, bk = mood === 'happy' ? -Math.abs(Math.sin(t * 9)) * 6 : 0;
  ctx.save(); ctx.translate(0, bk);
  // 影
  ctx.beginPath(); ctx.ellipse(0, 4 - bk, 46, 8, 0, 0, TAU); ctx.fillStyle = '#0004'; ctx.fill();
  // しっぽのあと（ちょこんとした毛玉＋ほうたい）
  shape(ctx, ell(-38, -22, 11, 10, 8, .2, 4), '#fff1dc', 3.2);
  curve(ctx, [[-44, -28], [-32, -16]], 3.5, '#fff'); curve(ctx, [[-44, -28], [-32, -16]], 1.4, '#e8465a');
  // 後ろ足・体
  shape(ctx, [[-30, -4], [-22, -14], [-14, -4], [-22, 2]], '#e9822c', 3.4);
  shape(ctx, ell(0, -34 + b * .4, 36, 34, 14, .05, 3), vg(ctx, -66, -4, '#f7a449', '#e0701f'), 4);
  shape(ctx, ell(5, -30 + b * .4, 21, 24, 12, .05, 5), vg(ctx, -52, -6, '#fff8ea', '#f2dfc0'), 0);
  // 前足
  shape(ctx, [[8, -12], [20, -14], [26, -2], [10, 2]], '#2d2230', 3.4);
  shape(ctx, [[22, -14], [36, -14], [38, -4], [24, 1]], '#2d2230', 3.4);
  // スカーフ
  shape(ctx, [[-22, -52 + b], [20, -50 + b], [24, -42 + b], [0, -37 + b], [-24, -43 + b]], vg(ctx, -52, -37, '#47d6b6', '#1f9c88'), 3.4);
  poly(ctx, [[10, -42 + b], [24, -30 + b], [14, -28 + b], [4, -38 + b]], '#1f9c88', 3);
  // 頭
  ctx.save(); ctx.translate(0, -58 + b); if (mood === 'hurt') ctx.rotate(Math.sin(t * 40) * .06);
  shape(ctx, [[-32, -6], [-26, -36], [-12, -16]], '#e9822c', 3.6); shape(ctx, [[-27, -10], [-25, -27], [-17, -15]], '#ffb8a0', 0);
  shape(ctx, [[32, -6], [26, -36], [12, -16]], '#e9822c', 3.6); shape(ctx, [[27, -10], [25, -27], [17, -15]], '#ffb8a0', 0);
  shape(ctx, [[-36, 0], [-30, -16], [0, -22], [30, -16], [36, 0], [26, 14], [0, 20], [-26, 14]], vg(ctx, -22, 20, '#f7a449', '#e4772a'), 4);
  shape(ctx, [[-30, 2], [-14, 4], [0, 10], [14, 4], [30, 2], [24, 14], [0, 20], [-24, 14]], '#fff8ea', 0);
  if (mood === 'hurt') { curve(ctx, [[-20, -3], [-11, 3]], 3.4); curve(ctx, [[-20, 3], [-11, -3]], 3.4); curve(ctx, [[11, -3], [20, 3]], 3.4); curve(ctx, [[11, 3], [20, -3]], 3.4); }
  else if (mood === 'happy') { curve(ctx, [[-21, 1], [-15, -5], [-9, 1]], 3.6); curve(ctx, [[9, 1], [15, -5], [21, 1]], 3.6); }
  else { const bl = (Math.sin(t * .9) > .985) ? .2 : 1; ctx.save(); ctx.scale(1, bl); eye(ctx, -15, 1, 7.2, 0); eye(ctx, 15, 1, 7.2, 0); ctx.restore(); }
  ctx.beginPath(); ctx.ellipse(0, 9, 4.6, 3.4, 0, 0, TAU); ctx.fillStyle = OUT; ctx.fill();
  if (mood === 'happy') { shape(ctx, [[-6, 12], [6, 12], [0, 20]], '#e8465a', 2.4); } else curve(ctx, [[-5, 14], [0, hp < .35 ? 12 : 16], [5, 14]], 2.4);
  ctx.beginPath(); ctx.ellipse(-24, 9, 5, 3, 0, 0, TAU); ctx.ellipse(24, 9, 5, 3, 0, 0, TAU); ctx.fillStyle = '#ff8f9a88'; ctx.fill();
  if (hp < .35 || mood === 'hurt') { shape(ctx, [[28, -16], [33, -8], [28, -3], [23, -8]], '#bfe8ff', 2.2); }
  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------- てき（足元が 0,0）
const ENEMY_ART = {
  mushroom(c, t) {
    const b = Math.sin(t * 3) * 3;
    shape(c, ell(-20, -6, 18, 11, 8), '#f4e6c8', 3.6); shape(c, ell(20, -6, 18, 11, 8), '#f4e6c8', 3.6);
    shape(c, [[-38, -22], [-42, -64], [-30, -100], [0, -108], [30, -100], [42, -64], [38, -22], [0, -12]], vg(c, -108, -10, '#fff8e6', '#e6cfa0'), 4);
    const cap = [[-92, -102 + b], [-84, -136 + b], [-52, -172 + b], [0, -190 + b], [52, -172 + b], [84, -136 + b], [92, -102 + b], [50, -90 + b], [0, -96 + b], [-50, -90 + b]];
    shape(c, cap, vg(c, -190, -90, '#f0605e', '#b3232f'), 4.4);
    c.save(); smooth(c, cap); c.clip();
    [[-52, -150, 17], [-6, -172, 14], [44, -146, 19], [4, -120, 12], [-72, -118, 10], [74, -116, 11]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y + b, r, 0, TAU); c.fillStyle = '#fff6df'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = '#8c1d2a'; c.stroke(); });
    curve(c, [[-70, -160 + b], [-40, -178 + b], [-6, -186 + b]], 4, '#ffffff66');
    c.restore();
    shape(c, [[-52, -96 + b], [0, -86 + b], [52, -96 + b], [30, -88 + b], [0, -80 + b], [-30, -88 + b]], '#e6cfa0', 3);
    eye(c, -16, -58, 9, -1); eye(c, 18, -58, 9, -1);
    curve(c, [[-8, -40], [0, -33], [9, -40]], 3.2);
    c.beginPath(); c.ellipse(-28, -42, 6, 4, 0, 0, TAU); c.ellipse(30, -42, 6, 4, 0, 0, TAU); c.fillStyle = '#ff8f9a88'; c.fill();
    curve(c, [[-14, -78], [-6, -84]], 3.4); curve(c, [[22, -78], [12, -84]], 3.4);
  },
  frog(c, t) {
    const b = Math.sin(t * 2.2) * 4, p = (Math.sin(t * 4) + 1) / 2;
    shape(c, [[-84, -8], [-72, -34], [-52, -22], [-44, -4]], '#3a8d44', 4); shape(c, [[84, -8], [72, -34], [52, -22], [44, -4]], '#3a8d44', 4);
    shape(c, [[-98, 0], [-80, -2], [-62, 2], [-66, 8], [-96, 8]], '#4fb85a', 3.4); shape(c, [[98, 0], [80, -2], [62, 2], [66, 8], [96, 8]], '#4fb85a', 3.4);
    shape(c, [[-80, -30], [-92, -78 + b], [-60, -130 + b], [0, -146 + b], [60, -130 + b], [92, -78 + b], [80, -30], [0, -10]], vg(c, -146, -10, '#74d36d', '#2f8a46'), 4.4);
    shape(c, [[-50, -40], [-58, -78 + b], [0, -90 + b], [58, -78 + b], [50, -40], [0, -22]], vg(c, -90, -20, '#f4ffd0', '#cfe99a'), 0);
    [[-62, -112], [-20, -134], [40, -120], [70, -90]].forEach(([x, y], i) => { c.beginPath(); c.arc(x, y + b, 6 + i % 2 * 2, 0, TAU); c.fillStyle = '#2a6f3a'; c.fill(); });
    shape(c, ell(-38, -150 + b, 24, 24, 10), '#5fc765', 4); shape(c, ell(38, -150 + b, 24, 24, 10), '#5fc765', 4);
    eye(c, -38, -152 + b, 15, 1, '#fff7c0'); eye(c, 38, -152 + b, 15, 1, '#fff7c0');
    curve(c, [[-58, -86 + b], [-30, -70 + b + p * 4], [0, -64 + b + p * 5], [30, -70 + b + p * 4], [58, -86 + b]], 4);
    shape(c, ell(0, -48 + b, 18 + p * 3, 8 + p * 3, 10), '#ff8aa0', 2.4);
    [[-24, 14], [20, 20]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y - 4, 16, 5, 0, 0, TAU); c.fillStyle = '#6b4a2a88'; c.fill(); });
  },
  bat(c, t) {
    const f = Math.sin(t * 9), y = -130 + Math.sin(t * 3) * 10;
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 26, y - 6); c.scale(s, 1);
      shape(c, [[0, 0], [38, -30 - f * 24], [92, -52 - f * 40], [112, -18 - f * 40], [96, -8 - f * 30], [82, 12 - f * 22], [66, -2 - f * 18], [52, 22 - f * 12], [32, 8 - f * 8]], vg(c, -80, 30, '#8a5bd0', '#4a2a82'), 4.4);
      curve(c, [[2, 0], [60, -34 - f * 24], [108, -22 - f * 40]], 3, '#2a1b2f99'); curve(c, [[2, 2], [60, 0 - f * 12], [92, -6 - f * 30]], 3, '#2a1b2f99');
      c.restore();
    }
    shape(c, [[-26, y - 22], [-20, y - 60], [-4, y - 40]], '#6d3fb0', 3.6); shape(c, [[26, y - 22], [20, y - 60], [4, y - 40]], '#6d3fb0', 3.6);
    shape(c, ell(0, y, 40, 44, 14, .04), vg(c, y - 44, y + 44, '#9b6be0', '#55308f'), 4.4);
    shape(c, ell(0, y + 14, 24, 24, 10), '#d9c2ff', 0);
    eye(c, -15, y - 8, 11, 0, '#fff9c4'); eye(c, 15, y - 8, 11, 0, '#fff9c4');
    shape(c, [[-12, y + 8], [12, y + 8], [0, y + 22]], '#3a1c52', 2.6); poly(c, [[-9, y + 9], [-5, y + 9], [-7, y + 17]], '#fff', 2); poly(c, [[9, y + 9], [5, y + 9], [7, y + 17]], '#fff', 2);
    c.beginPath(); c.ellipse(0, 4, 36, 7, 0, 0, TAU); c.fillStyle = '#0003'; c.fill();
  },
  weasel(c, t, g) {
    const b = Math.sin(t * 3) * 3;
    // ふくろ
    c.save(); c.translate(-72, -88 + b);
    shape(c, [[-30, 40], [-38, -4], [-22, -34], [0, -42], [24, -32], [36, -2], [28, 42], [0, 50]], vg(c, -42, 50, '#e6d0a0', '#a78246'), 4.4);
    curve(c, [[-20, -30], [0, -22], [20, -30]], 4, '#e8465a');
    if (g && g.loot) g.loot.slice(0, 4).forEach((id, i) => drawTail(c, id, -14 + i * 14, -46 - (i % 2) * 10, -1.1 + i * .5, .5));
    c.restore();
    shape(c, ell(-26, -6, 22, 10, 8), '#5b3a22', 3.6); shape(c, ell(34, -6, 22, 10, 8), '#5b3a22', 3.6);
    shape(c, [[-48, -30], [-44, -100], [-24, -150], [0, -158], [26, -150], [46, -100], [50, -30], [0, -12]], vg(c, -158, -10, '#a8693a', '#6b3f21'), 4.6);
    shape(c, [[-24, -34], [-24, -110], [0, -130], [26, -110], [26, -34], [0, -22]], '#f4e3c3', 0);
    for (const s of [-1, 1]) { shape(c, [[s * 46, -130], [s * 70, -96], [s * 78, -56 + b], [s * 62, -52 + b], [s * 50, -90]], '#9c5f32', 4); }
    shape(c, ell(-12, -176 + b, 18, 18, 8), '#a8693a', 3.6); shape(c, ell(46, -170 + b, 17, 18, 8), '#a8693a', 3.6);
    shape(c, [[-48, -184 + b], [-34, -214 + b], [0, -222 + b], [36, -212 + b], [54, -182 + b], [40, -152 + b], [0, -142 + b], [-40, -156 + b]], vg(c, -222, -142, '#c4824a', '#8c552c'), 4.6);
    shape(c, [[-6, -168 + b], [30, -168 + b], [52, -176 + b], [40, -150 + b], [0, -146 + b]], '#f4e3c3', 0);
    shape(c, [[-46, -192 + b], [0, -204 + b], [52, -190 + b], [48, -172 + b], [0, -182 + b], [-44, -174 + b]], '#2a1b2f', 3);
    eye(c, -18, -190 + b, 7, 1, '#fff7c0'); eye(c, 22, -190 + b, 7, 1, '#fff7c0');
    c.beginPath(); c.arc(52, -170 + b, 5, 0, TAU); c.fillStyle = OUT; c.fill();
    shape(c, [[-18, -158 + b], [30, -158 + b], [24, -148 + b], [-10, -148 + b]], '#7a1d2a', 3); poly(c, [[-8, -157 + b], [-2, -157 + b], [-5, -150 + b]], '#fff', 1.6); poly(c, [[12, -157 + b], [18, -157 + b], [15, -150 + b]], '#fff', 1.6);
    shape(c, [[-30, -222 + b], [-24, -246 + b], [24, -246 + b], [30, -222 + b], [0, -216 + b]], '#2d6a63', 4); shape(c, [[-40, -224 + b], [0, -218 + b], [40, -224 + b], [30, -214 + b], [-30, -214 + b]], '#1c4a46', 3.4);
    curve(c, [[-24, -234 + b], [24, -234 + b]], 3, '#ffd36b');
  },
  golem(c, t) {
    const b = Math.sin(t * 1.8) * 3;
    const rock = (pts, c0, c1) => { poly(c, pts, vg(c, pts.reduce((m, p) => Math.min(m, p[1]), 0), pts.reduce((m, p) => Math.max(m, p[1]), 0), c0, c1), 4.6); };
    rock([[-80, -2], [-92, -50], [-60, -92], [0, -100], [66, -92], [92, -48], [84, -2]], '#9aa0ad', '#585c6c');
    rock([[-60, -92], [-72, -150 + b], [-36, -196 + b], [30, -200 + b], [70, -152 + b], [58, -92]], '#aab0bd', '#656a7a');
    for (const s of [-1, 1]) { rock([[s * 66, -170 + b], [s * 104, -164 + b], [s * 122, -110 + b], [s * 100, -66 + b], [s * 74, -84 + b], [s * 80, -130 + b]], '#9aa0ad', '#585c6c'); rock([[s * 96, -64 + b], [s * 128, -56 + b], [s * 132, -22 + b], [s * 100, -18 + b]], '#8a90a0', '#4f5362'); }
    rock([[-38, -196 + b], [-30, -246 + b], [4, -258 + b], [40, -244 + b], [44, -196 + b]], '#b3b9c6', '#6c7184');
    ctx2glow(c, -16, -222 + b, '#ffd84a'); ctx2glow(c, 22, -222 + b, '#ffd84a');
    curve(c, [[-14, -202 + b], [6, -198 + b], [26, -204 + b]], 4);
    curve(c, [[-40, -130], [-24, -104], [-30, -80]], 2.6, '#2a1b2fcc'); curve(c, [[30, -150], [44, -120], [30, -104]], 2.6, '#2a1b2fcc');
    [[-52, -142 + b, 17], [48, -98, 14], [-70, -52, 16], [74, -34, 13]].forEach(([x, y, r]) => { shape(c, ell(x, y, r, r * .6, 8, .3, x | 0), '#5aa84a', 2.6); });
    ctx2glow(c, 0, -118 + b * .5, '#ffd84a', 11);
  },
  wolf(c, t) {
    const b = Math.sin(t * 2) * 5, fl = Math.sin(t * 6);
    c.save(); c.globalAlpha = .88;
    const body = [[-70, 0 + fl * 4], [-64, -50], [-52, -108 + b], [-20, -150 + b], [30, -150 + b], [62, -108 + b], [72, -50], [66, 0 - fl * 4], [40, 24], [18, -2], [0, 28], [-20, -2], [-42, 24]];
    shape(c, body, vg(c, -150, 24, '#e8f6ff', '#7fb0e0', '#3d6ec0'), 4.4);
    for (let i = 0; i < 8; i++) { const x = -56 + i * 16; curve(c, [[x, -70 + b * .3], [x + 4, -40], [x - 2, -10]], 2, '#ffffff66'); }
    // 耳・頭
    shape(c, [[-52, -150 + b], [-44, -208 + b], [-14, -166 + b]], '#cfe6ff', 4.2); shape(c, [[52, -150 + b], [44, -208 + b], [14, -166 + b]], '#cfe6ff', 4.2);
    shape(c, [[-48, -162 + b], [-54, -150 + b], [-40, -142 + b], [0, -112 + b], [40, -142 + b], [54, -150 + b], [48, -162 + b], [20, -180 + b], [-20, -180 + b]], vg(c, -180, -112, '#f4fbff', '#a9cdf0'), 4.4);
    shape(c, [[-22, -140 + b], [22, -140 + b], [18, -112 + b], [0, -104 + b], [-18, -112 + b]], '#e0f0ff', 3.4);
    c.beginPath(); c.ellipse(0, -128 + b, 7, 5, 0, 0, TAU); c.fillStyle = OUT; c.fill();
    ctx2glow(c, -22, -158 + b, '#5ff0ff', 8); ctx2glow(c, 22, -158 + b, '#5ff0ff', 8);
    curve(c, [[-30, -166 + b], [-12, -158 + b]], 3.6); curve(c, [[30, -166 + b], [12, -158 + b]], 3.6);
    poly(c, [[-12, -112 + b], [-7, -112 + b], [-9.5, -100 + b]], '#fff', 2); poly(c, [[12, -112 + b], [7, -112 + b], [9.5, -100 + b]], '#fff', 2);
    // 鬼火のしっぽ
    c.restore();
    for (let i = 0; i < 3; i++) flame(c, 84 + i * 14, -30 - i * 26 + Math.sin(t * 5 + i) * 6, .55 - i * .06);
  },
  owl(c, t) {
    const b = Math.sin(t * 2.4) * 3, f = Math.sin(t * 2.4);
    curve(c, [[-110, -4], [0, 6], [110, -4]], 14, '#5b3a22'); curve(c, [[-110, -6], [0, 4], [110, -6]], 8, '#8a5a34');
    for (const s of [-1, 1]) shape(c, [[s * 56, -150 + b], [s * 110, -120 - f * 4 + b], [s * 118, -50 - f * 6 + b], [s * 90, -34 + b], [s * 56, -52 + b]], vg(c, -150, -30, '#8d5d3a', '#5b3a22'), 4.6);
    shape(c, [[-62, -18], [-70, -80], [-60, -140 + b], [0, -190 + b], [60, -140 + b], [70, -80], [62, -18], [0, -4]], vg(c, -190, -4, '#a8703f', '#6b4224'), 4.8);
    shape(c, [[-40, -24], [-44, -90], [0, -130], [44, -90], [40, -24], [0, -12]], '#f6e4c0', 0);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3 - (r % 2); k++) { const x = (k - (2 - (r % 2)) / 2) * 24 + 0, y = -34 - r * 22; curve(c, [[x - 9, y], [x, y + 7], [x + 9, y]], 2.4, '#b8905a'); }
    shape(c, [[-60, -150 + b], [-52, -200 + b], [-24, -174 + b]], '#8d5d3a', 4); shape(c, [[60, -150 + b], [52, -200 + b], [24, -174 + b]], '#8d5d3a', 4);
    shape(c, ell(-26, -150 + b, 32, 32, 12), '#f6e4c0', 3.4); shape(c, ell(26, -150 + b, 32, 32, 12), '#f6e4c0', 3.4);
    eye(c, -26, -150 + b, 21, 1, '#ffe566', '#2a1b2f'); eye(c, 26, -150 + b, 21, 1, '#ffe566', '#2a1b2f');
    for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 26, -150 + b, 29, 0, TAU); c.lineWidth = 3.4; c.strokeStyle = '#5a3a1a'; c.stroke(); }
    curve(c, [[-3, -150 + b], [3, -150 + b]], 3.4, '#5a3a1a');
    curve(c, [[-55, -152 + b], [-70, -160 + b]], 3.4, '#5a3a1a'); curve(c, [[55, -152 + b], [70, -160 + b]], 3.4, '#5a3a1a');
    shape(c, [[-9, -134 + b], [9, -134 + b], [0, -112 + b]], '#f2a03a', 3.4);
    [-22, 22].forEach(x => { shape(c, [[x - 14, -2], [x + 14, -2], [x + 10, 6], [x - 10, 6]], '#f2a03a', 3.2); });
    // 本
    c.save(); c.translate(0, -58 + b * .3); poly(c, [[-34, 0], [0, 8], [34, 0], [34, -22], [0, -14], [-34, -22]], '#4a7dd0', 3.6); curve(c, [[0, 8], [0, -14]], 3);
    c.restore();
  },
  yamata(c, t) {
    const b = Math.sin(t * 1.8) * 4;
    // 8ほんのしっぽ
    const tailT = { len: 170, W: 34, curl: .16, s: .06, prof: 'bush', col: ['#2b1a4a', '#5a3a96', '#ff5fa8'], pats: ['tip', 'fur'], tipFrom: .74, tipCol: 2 };
    for (let i = 0; i < 8; i++) {
      c.save(); c.translate(-10 + (i - 3.5) * 6, -96 + b); c.rotate(-Math.PI / 2 + (i - 3.5) * .3 + Math.sin(t * 1.6 + i) * .06); c.scale(1, i % 2 ? -1 : 1);
      tailT.fx = i === 3 || i === 4 ? 'ember' : null; drawStd(c, tailT); c.restore();
    }
    shape(c, ell(-40, -8, 34, 14, 8), '#241636', 3.6); shape(c, ell(46, -8, 34, 14, 8), '#241636', 3.6);
    shape(c, [[-90, -10], [-100, -90 + b], [-70, -170 + b], [0, -204 + b], [70, -170 + b], [100, -90 + b], [90, -10], [0, 14]], vg(c, -204, 14, '#4b2e80', '#1e1236'), 5);
    shape(c, [[-48, -20], [-52, -92], [0, -140], [52, -92], [48, -20], [0, -4]], vg(c, -140, -4, '#9a7bd8', '#5a3a96'), 0);
    for (let i = 0; i < 9; i++) curve(c, [[-70 + i * 17, -150 + b], [-66 + i * 17, -126 + b], [-72 + i * 17, -100 + b]], 2.2, '#ffffff22');
    shape(c, [[-62, -180 + b], [-92, -250 + b], [-40, -214 + b]], '#f3e6c9', 4.4); shape(c, [[62, -180 + b], [92, -250 + b], [40, -214 + b]], '#f3e6c9', 4.4);
    shape(c, [[-58, -196 + b], [-52, -246 + b], [-26, -214 + b]], '#2b1a4a', 4); shape(c, [[58, -196 + b], [52, -246 + b], [26, -214 + b]], '#2b1a4a', 4);
    shape(c, [[-62, -190 + b], [-70, -168 + b], [-60, -142 + b], [0, -118 + b], [60, -142 + b], [70, -168 + b], [62, -190 + b], [30, -214 + b], [-30, -214 + b]], vg(c, -214, -118, '#6d49b4', '#3b2468'), 4.8);
    shape(c, [[-30, -170 + b], [30, -170 + b], [26, -132 + b], [0, -120 + b], [-26, -132 + b]], '#f0e4ff', 3.4);
    ctx2glow(c, -30, -186 + b, '#ff4f6a', 10); ctx2glow(c, 30, -186 + b, '#ff4f6a', 10);
    curve(c, [[-48, -202 + b], [-18, -190 + b]], 4.6); curve(c, [[48, -202 + b], [18, -190 + b]], 4.6);
    c.beginPath(); c.ellipse(0, -156 + b, 8, 5.5, 0, 0, TAU); c.fillStyle = OUT; c.fill();
    shape(c, [[-22, -140 + b], [22, -140 + b], [18, -128 + b], [-18, -128 + b]], '#7a1d2a', 3);
    for (let i = -2; i <= 2; i++) poly(c, [[i * 8 - 3, -140 + b], [i * 8 + 3, -140 + b], [i * 8, -131 + b]], '#fff', 1.6);
    shape(c, [[-40, -96 + b], [-24, -80 + b], [0, -90 + b], [24, -80 + b], [40, -96 + b], [24, -72 + b], [-24, -72 + b]], '#ffd36b', 3.4);
  },
};
function ctx2glow(c, x, y, col, r = 9) {
  const g = c.createRadialGradient(x, y, 1, x, y, r * 2.2); g.addColorStop(0, col + 'cc'); g.addColorStop(1, col + '00');
  c.beginPath(); c.arc(x, y, r * 2.2, 0, TAU); c.fillStyle = g; c.fill();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
  c.beginPath(); c.arc(x - r * .25, y - r * .25, r * .3, 0, TAU); c.fillStyle = '#fff'; c.fill();
}

// ================================================================ 新しいてき（MH風の大型・スライム・ドット絵ふう）
function boneLine(c, pts, w) { curve(c, pts, w + 5, OUT); curve(c, pts, w, '#f2ead2'); }
function furPoly(c, cx, cy, rx, ry, n, jag, fill, seed = 1) {
  const r = rng(seed), p = [];
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, k = i % 2 ? 1 + jag * (.6 + r() * .6) : 1 - jag * .15; p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  poly(c, p, fill, 3.4);
}
function thick(c, pts, w, col, hi) { curve(c, pts, w + 7, OUT); curve(c, pts, w, col); if (hi) curve(c, pts.map(p => [p[0] - w * .15, p[1] - w * .2]), w * .3, hi); }

function slimeBase(c, t, o) {
  const sq = Math.sin(t * 3) * .05;
  c.save(); c.scale(1 + sq, 1 - sq);
  const body = [[-84, -6], [-90, -44], [-68, -84], [-30, -108], [-6, -128], [10, -130], [30, -108], [66, -84], [90, -44], [84, -6], [40, 4], [0, 6], [-40, 4]];
  shape(c, body, vg(c, -130, 6, o.col[0], o.col[1], o.col[2]), 4.6);
  c.beginPath(); c.ellipse(-38, -84, 22, 11, -.6, 0, TAU); c.fillStyle = '#ffffff88'; c.fill();
  c.beginPath(); c.ellipse(-58, -58, 6, 10, -.5, 0, TAU); c.fill();
  c.strokeStyle = '#ffffff66'; c.lineWidth = 2; [[44, -40, 8], [62, -62, 5], [28, -22, 4]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); });
  if (o.sleepy) { curve(c, [[-40, -58], [-26, -52], [-12, -58]], 4); curve(c, [[12, -58], [26, -52], [40, -58]], 4); }
  else for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 26, -60, 9, 13, 0, 0, TAU); c.fillStyle = OUT; c.fill(); c.beginPath(); c.ellipse(s * 26 - 2, -65, 3.4, 4.6, 0, 0, TAU); c.fillStyle = '#fff'; c.fill(); }
  shape(c, [[-20, -36], [0, -28], [20, -36], [12, -18], [0, -13], [-12, -18]], '#7a1d2a', 3);
  shape(c, [[-8, -18], [0, -14], [8, -18], [0, -23]], '#ff8a9a', 0);
  c.beginPath(); c.ellipse(-52, -38, 8, 5, 0, 0, TAU); c.ellipse(52, -38, 8, 5, 0, 0, TAU); c.fillStyle = '#ff8f9a66'; c.fill();
  c.restore();
  if (o.crown) { poly(c, [[-22, -128], [-22, -154], [-10, -140], [0, -160], [10, -140], [22, -154], [22, -128]], '#ffd84a', 3.4); }
  if (o.knight) {
    const b = Math.sin(t * 3) * 2;
    shape(c, [[-18, -112 + b], [18, -112 + b], [16, -134 + b], [-16, -134 + b]], '#3a5fd0', 3.6);
    shape(c, ell(0, -154 + b, 25, 24, 10), vg(c, -178, -130, '#f0f4ff', '#8a96b8'), 4); curve(c, [[-18, -154 + b], [18, -154 + b]], 5);
    poly(c, [[-4, -178 + b], [4, -178 + b], [14, -200 + b], [-2, -192 + b]], '#e8465a', 3);
    shape(c, [[-60, -138 + b], [-30, -138 + b], [-32, -106 + b], [-45, -94 + b], [-58, -106 + b]], vg(c, -138, -94, '#ffe27a', '#d9a22c'), 3.6); curve(c, [[-45, -134 + b], [-45, -100 + b]], 3.4); curve(c, [[-56, -120 + b], [-34, -120 + b]], 3.4);
    poly(c, [[28, -128 + b], [36, -128 + b], [36, -190 + b], [32, -200 + b], [28, -190 + b]], '#e8f2ff', 3.4); poly(c, [[22, -128 + b], [42, -128 + b], [42, -122 + b], [22, -122 + b]], '#d9a23c', 3);
  }
  if (o.spark) for (let i = 0; i < 6; i++) { const a = t * 2 + i, x = Math.cos(a) * 80, y = -66 + Math.sin(a * 1.3) * 56; poly(c, [[x, y - 8], [x + 3, y - 3], [x + 8, y], [x + 3, y + 3], [x, y + 8], [x - 3, y + 3], [x - 8, y], [x - 3, y - 3]], '#fffbd0', 1.6); }
}
ENEMY_ART.slime = (c, t) => slimeBase(c, t, { col: ['#c8ff8a', '#62cf4a', '#2f8a38'] });
ENEMY_ART.blueslime = (c, t) => slimeBase(c, t, { col: ['#bfeaff', '#4aa8f0', '#2a5ec0'] });
ENEMY_ART.knightslime = (c, t) => slimeBase(c, t, { col: ['#c8ff8a', '#62cf4a', '#2f8a38'], knight: 1 });
ENEMY_ART.goldslime = (c, t) => slimeBase(c, t, { col: ['#fff6b0', '#ffd23a', '#c8861a'], sleepy: 1, crown: 1, spark: 1 });

ENEMY_ART.goblin = (c, t) => {
  const b = Math.sin(t * 3.2) * 3;
  shape(c, ell(-22, -8, 18, 10, 8), '#4a2f1c', 3.6); shape(c, ell(24, -8, 18, 10, 8), '#4a2f1c', 3.6);
  shape(c, [[-18, -14], [-14, -52], [14, -52], [18, -14]], '#6fae3c', 3.6);
  shape(c, [[-34, -40], [-38, -92 + b], [-20, -124 + b], [20, -124 + b], [38, -92 + b], [34, -40], [0, -30]], vg(c, -124, -30, '#a8683a', '#5f3a1c'), 4.4);
  curve(c, [[-24, -120 + b], [26, -62]], 7, '#3a2414'); shape(c, [[-36, -58], [36, -58], [34, -46], [-34, -46]], '#3a2414', 3); shape(c, ell(0, -52, 8, 7, 8), '#ffd84a', 2.4);
  shape(c, [[-30, -46], [-24, -24], [-8, -34], [0, -22], [12, -34], [26, -22], [32, -46]], '#8a3a2a', 3.2);
  // 左うで＋たて
  shape(c, [[-38, -110 + b], [-62, -90 + b], [-60, -70 + b], [-42, -84 + b]], '#6fae3c', 3.6);
  shape(c, ell(-72, -84 + b, 28, 30, 12), vg(c, -114, -54, '#c88a4a', '#7a4a22'), 4.4); c.beginPath(); c.arc(-72, -84 + b, 7, 0, TAU); c.fillStyle = '#c9ccd4'; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
  // 右うで＋ナイフ
  shape(c, [[38, -110 + b], [62, -126 + b], [72, -140 + b], [60, -148 + b], [48, -134 + b], [34, -92 + b]], '#6fae3c', 3.6);
  poly(c, [[66, -146 + b], [74, -142 + b], [84, -186 + b], [76, -190 + b]], '#e8f2ff', 3.4); poly(c, [[58, -148 + b], [82, -138 + b], [80, -132 + b], [56, -142 + b]], '#d9a23c', 3);
  // 頭
  shape(c, [[-30, -164 + b], [-84, -190 + b], [-92, -178 + b], [-34, -140 + b]], '#7cc247', 4); shape(c, [[30, -164 + b], [84, -190 + b], [92, -178 + b], [34, -140 + b]], '#7cc247', 4);
  shape(c, ell(0, -154 + b, 40, 36, 12), vg(c, -192, -118, '#b4ee66', '#4f9a32'), 4.6);
  poly(c, [[-14, -190 + b], [0, -204 + b], [14, -190 + b]], '#3a2414', 3);
  eye(c, -15, -158 + b, 9, 0, '#fff3a0'); eye(c, 15, -158 + b, 9, 0, '#fff3a0'); curve(c, [[-26, -172 + b], [-8, -166 + b]], 4); curve(c, [[26, -172 + b], [8, -166 + b]], 4);
  shape(c, ell(0, -146 + b, 8, 10, 8), '#5a9a2c', 3);
  shape(c, [[-20, -130 + b], [0, -122 + b], [20, -130 + b], [12, -118 + b], [-12, -118 + b]], '#5a1d22', 3); poly(c, [[-14, -128 + b], [-9, -128 + b], [-12, -138 + b]], '#fff', 2); poly(c, [[14, -128 + b], [9, -128 + b], [12, -138 + b]], '#fff', 2);
};
ENEMY_ART.skeleton = (c, t) => {
  const b = Math.sin(t * 3) * 2;
  boneLine(c, [[-18, -4], [-16, -34], [-14, -66]], 11); boneLine(c, [[18, -4], [16, -34], [14, -66]], 11);
  shape(c, ell(-22, -6, 18, 8, 8), '#f2ead2', 3.4); shape(c, ell(24, -6, 18, 8, 8), '#f2ead2', 3.4);
  shape(c, [[-34, -66], [-28, -84], [28, -84], [34, -66], [10, -56], [-10, -56]], '#f2ead2', 3.6);
  boneLine(c, [[0, -80], [0, -128 + b]], 10);
  shape(c, [[-38, -90 + b], [-40, -140 + b], [-20, -162 + b], [20, -162 + b], [40, -140 + b], [38, -90 + b], [0, -80 + b]], '#2a1b2f', 3.6);
  for (let i = 0; i < 4; i++) boneLine(c, [[-36 + i * 2, -148 + i * 15 + b], [0, -138 + i * 15 + b], [36 - i * 2, -148 + i * 15 + b]], 6);
  boneLine(c, [[-36, -150 + b], [-64, -120 + b], [-70, -96 + b]], 8);
  shape(c, ell(-74, -90 + b, 28, 28, 12), vg(c, -118, -62, '#c88a4a', '#7a4a22'), 4.4); c.beginPath(); c.arc(-74, -90 + b, 8, 0, TAU); c.fillStyle = '#c9ccd4'; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
  boneLine(c, [[36, -150 + b], [64, -132 + b], [72, -158 + b]], 8);
  poly(c, [[66, -156 + b], [78, -156 + b], [80, -230 + b], [72, -240 + b], [64, -230 + b]], '#dfe8f4', 3.6); poly(c, [[56, -158 + b], [88, -158 + b], [88, -150 + b], [56, -150 + b]], '#9a7a3c', 3);
  shape(c, ell(0, -190 + b, 30, 28, 12), vg(c, -218, -162, '#fffaf0', '#e4d8b8'), 4.4);
  shape(c, [[-20, -170 + b], [20, -170 + b], [16, -156 + b], [-16, -156 + b]], '#f2ead2', 3.4);
  for (let i = -2; i <= 2; i++) curve(c, [[i * 6, -170 + b], [i * 6, -158 + b]], 2.4);
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 12, -194 + b, 8, 10, 0, 0, TAU); c.fillStyle = OUT; c.fill(); ctx2glow(c, s * 12, -194 + b, '#ff4f4f', 3.6); }
  poly(c, [[-4, -180 + b], [4, -180 + b], [0, -172 + b]], '#2a1b2f', 2);
};
ENEMY_ART.minotaur = (c, t) => {
  const b = Math.sin(t * 2.4) * 3;
  shape(c, [[-64, -6], [-56, -80], [-18, -84], [-14, -6]], vg(c, -84, -6, '#8a3a1c', '#4a1e10'), 4.4); shape(c, [[14, -6], [18, -84], [56, -80], [64, -6]], vg(c, -84, -6, '#8a3a1c', '#4a1e10'), 4.4);
  shape(c, [[-70, 0], [-60, -18], [-14, -18], [-10, 0]], '#2a1b2f', 3.4); shape(c, [[10, 0], [14, -18], [60, -18], [70, 0]], '#2a1b2f', 3.4);
  shape(c, [[-80, -76], [-100, -144 + b], [-74, -206 + b], [0, -218 + b], [74, -206 + b], [100, -144 + b], [80, -76], [0, -60]], vg(c, -218, -60, '#c8603a', '#6b2a16'), 4.8);
  for (const s of [-1, 1]) curve(c, [[s * 8, -190 + b], [s * 34, -170 + b], [s * 40, -130]], 3.6, '#7a2e18');
  curve(c, [[-60, -120], [0, -100], [60, -120]], 3.4, '#7a2e18'); curve(c, [[0, -100], [0, -66]], 3.4, '#7a2e18');
  furPoly(c, 0, -170 + b, 30, 22, 6, .35, '#f0d8b0', 4);
  shape(c, [[-80, -84], [80, -84], [76, -64], [-76, -64]], '#3a2414', 3.6); shape(c, ell(0, -74, 14, 11, 8), '#ffd84a', 3);
  shape(c, [[-94, -190 + b], [-124, -150 + b], [-118, -96 + b], [-92, -100 + b], [-84, -150 + b]], vg(c, -190, -96, '#c8603a', '#8a3a1c'), 4.4); shape(c, ell(-108, -88 + b, 20, 20, 10), '#c8603a', 4);
  thick(c, [[112, -50], [118, -150 + b], [114, -260 + b]], 11, '#6a4424');
  shape(c, [[114, -300 + b], [150, -286 + b], [166, -250 + b], [146, -224 + b], [114, -236 + b]], vg(c, -300, -224, '#eef4fc', '#8a96b0'), 4.4); shape(c, [[114, -300 + b], [80, -286 + b], [64, -250 + b], [84, -224 + b], [114, -236 + b]], vg(c, -300, -224, '#eef4fc', '#8a96b0'), 4.4);
  shape(c, [[84, -190 + b], [100, -200 + b], [118, -190 + b], [114, -140 + b], [92, -140 + b]], '#c8603a', 4.4); shape(c, ell(104, -138 + b, 16, 16, 8), '#c8603a', 4);
  shape(c, [[-34, -236 + b], [-70, -250 + b], [-100, -290 + b], [-86, -330 + b], [-64, -292 + b], [-30, -266 + b]], vg(c, -330, -236, '#fff6dc', '#d9c08a'), 4.4);
  shape(c, [[34, -236 + b], [70, -250 + b], [100, -290 + b], [86, -330 + b], [64, -292 + b], [30, -266 + b]], vg(c, -330, -236, '#fff6dc', '#d9c08a'), 4.4);
  shape(c, [[-46, -240 + b], [-62, -226 + b], [-44, -216 + b]], '#c8603a', 3.4); shape(c, [[46, -240 + b], [62, -226 + b], [44, -216 + b]], '#c8603a', 3.4);
  shape(c, ell(0, -240 + b, 40, 38, 12), vg(c, -280, -200, '#c8603a', '#7a3a1c'), 4.8);
  shape(c, ell(0, -222 + b, 26, 20, 10), vg(c, -242, -202, '#f0b080', '#c07a48'), 3.6);
  c.beginPath(); c.ellipse(-8, -224 + b, 3.4, 4.6, 0, 0, TAU); c.ellipse(8, -224 + b, 3.4, 4.6, 0, 0, TAU); c.fillStyle = OUT; c.fill();
  c.beginPath(); c.arc(0, -214 + b, 9, 0, Math.PI); c.lineWidth = 4; c.strokeStyle = '#ffd84a'; c.stroke(); c.lineWidth = 1.6; c.strokeStyle = OUT; c.stroke();
  for (const s of [-1, 1]) { ctx2glow(c, s * 18, -248 + b, '#ff5f4f', 5); curve(c, [[s * 32, -264 + b], [s * 8, -250 + b]], 4.6); }
  poly(c, [[-12, -204 + b], [-6, -204 + b], [-9, -196 + b]], '#fff', 1.6); poly(c, [[12, -204 + b], [6, -204 + b], [9, -196 + b]], '#fff', 1.6);
};
ENEMY_ART.lich = (c, t) => {
  const b = Math.sin(t * 2) * 6, w = Math.sin(t * 4);
  shape(c, [[-72, -14 + w * 4], [-48, -2], [-24, -16 - w * 3], [0, -4], [24, -16 + w * 3], [48, -2], [72, -14 - w * 4], [64, -80 + b * .3], [52, -150 + b], [26, -198 + b], [-26, -198 + b], [-52, -150 + b], [-64, -80 + b * .3]], vg(c, -198, -4, '#5a3a8a', '#22143c'), 4.8);
  curve(c, [[-70, -24], [0, -10], [70, -24]], 5, '#ffd36b'); curve(c, [[-60, -70], [0, -56], [60, -70]], 4, '#ffd36b88');
  shape(c, [[-28, -150 + b], [0, -40], [28, -150 + b], [0, -170 + b]], '#14082a', 0);
  shape(c, [[-62, -150 + b], [-92, -120 + b], [-100, -84 + b], [-80, -80 + b], [-70, -110 + b], [-50, -126 + b]], '#3a2260', 4.2);
  shape(c, [[62, -150 + b], [88, -150 + b], [98, -176 + b], [80, -184 + b], [60, -176 + b]], '#3a2260', 4.2); shape(c, ell(92, -176 + b, 10, 10, 8), '#f2ead2', 3);
  thick(c, [[94, -4], [94, -120 + b], [90, -250 + b]], 9, '#6a4424');
  shape(c, [[78, -250 + b], [74, -280 + b], [90, -300 + b], [106, -280 + b], [102, -250 + b], [90, -262 + b]], '#8a7a5a', 3.4);
  ctx2glow(c, 90, -272 + b, '#5fe0ff', 15);
  shape(c, [[-46, -176 + b], [-32, -228 + b], [0, -242 + b], [32, -228 + b], [46, -176 + b], [28, -146 + b], [-28, -146 + b]], vg(c, -242, -146, '#6a42a8', '#2a1850'), 4.8);
  shape(c, ell(0, -186 + b, 28, 30, 12), '#0a0414', 0);
  shape(c, ell(0, -180 + b, 22, 24, 12), vg(c, -204, -156, '#fffaf0', '#cfc0a0'), 3.4);
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 9, -184 + b, 6, 8, 0, 0, TAU); c.fillStyle = '#0a0414'; c.fill(); ctx2glow(c, s * 9, -184 + b, '#5fe0ff', 3.4); }
  curve(c, [[-10, -166 + b], [10, -166 + b]], 3);
  for (let i = 0; i < 4; i++) { const a = t * 1.6 + i * 1.6, x = Math.cos(a) * 96, y = -120 + Math.sin(a * 1.2) * 70; ctx2glow(c, x, y + b, '#8fe8ff88'.slice(0, 7), 5); }
};
ENEMY_ART.rockwyvern = (c, t) => {
  const b = Math.sin(t * 2) * 4, f = Math.sin(t * 2.2) * 10;
  // しっぽ（左・とげのこんぼう）
  thick(c, [[-60, -70], [-120, -50], [-170, -64], [-196, -104]], 36, '#8a5a38', '#b8845a');
  for (let i = 0; i < 6; i++) { const p = [[-60, -70], [-120, -50], [-170, -64], [-196, -104]], k = i / 5, x = p[0][0] + (p[3][0] - p[0][0]) * k, y = -62 - Math.sin(k * 3) * 28 - k * 30; poly(c, [[x - 8, y], [x, y - 22 - k * 8], [x + 8, y]], '#e0c898', 3); }
  furPoly(c, -200, -114, 34, 30, 7, .5, '#a8744a', 6);
  // 左の羽
  shape(c, [[-40, -150], [-120, -230 - f], [-210, -300 - f], [-176, -214 - f], [-196, -190 - f], [-142, -152], [-150, -118], [-80, -112]], vg(c, -300, -112, '#a8744a', '#5a3820'), 4.6);
  for (const [x, y] of [[-120, -230 - f], [-176, -214 - f], [-142, -152]]) curve(c, [[-40, -150], [(x - 40) / 2 - 20, (y - 150) / 2], [x, y]], 4, '#3a2410');
  poly(c, [[-210, -300 - f], [-218, -322 - f], [-196, -296 - f]], '#e0c898', 3);
  // からだ
  shape(c, ell(0, -92, 96, 64, 16, .06, 2), vg(c, -156, -28, '#b88458', '#5f3a22'), 5);
  shape(c, ell(6, -70, 58, 34, 12), vg(c, -104, -36, '#e0b888', '#b88458'), 0);
  c.save(); c.beginPath(); c.ellipse(0, -92, 94, 62, 0, 0, TAU); c.clip(); c.strokeStyle = '#3a241055'; c.lineWidth = 2; for (let i = 0; i < 40; i++) { const x = -90 + (i % 10) * 20 + (i >> 3) % 2 * 10, y = -140 + (i >> 3) * 22; c.beginPath(); c.arc(x, y, 9, .2, 2.9); c.stroke(); } c.restore();
  for (let i = 0; i < 7; i++) { const x = -70 + i * 22; poly(c, [[x - 8, -146 + Math.abs(i - 3) * 4], [x, -168 + Math.abs(i - 3) * 6], [x + 8, -146 + Math.abs(i - 3) * 4]], '#e8d2a0', 3.2); }
  // 右の羽（大）
  shape(c, [[40, -150], [120, -250 - f], [214, -306 - f], [198, -224 - f], [216, -194 - f], [162, -160], [160, -122], [90, -112]], vg(c, -306, -112, '#b88458', '#5a3820'), 4.6);
  for (const [x, y] of [[120, -250 - f], [198, -224 - f], [162, -160]]) curve(c, [[40, -150], [(x + 40) / 2 + 20, (y - 150) / 2], [x, y]], 4, '#3a2410');
  poly(c, [[214, -306 - f], [226, -330 - f], [196, -300 - f]], '#e8d2a0', 3);
  // あし
  for (const s of [-1, 1]) { shape(c, [[s * 50 - 24, -40], [s * 50 - 20, -8], [s * 50 + 28, -8], [s * 50 + 22, -44]], '#8a5a38', 4.4); for (let k = -1; k <= 1; k++) poly(c, [[s * 50 + k * 14 - 4, -8], [s * 50 + k * 14, 8], [s * 50 + k * 14 + 4, -8]], '#f2ead2', 2.6); }
  // くび・あたま
  shape(c, [[30, -110], [60, -176 + b], [96, -190 + b], [92, -150 + b], [64, -100]], vg(c, -190, -100, '#b88458', '#7a4a2a'), 4.6);
  shape(c, [[48, -196 + b], [20, -256 + b], [18, -300 + b], [46, -256 + b], [70, -206 + b]], '#f2ead2', 4.2); shape(c, [[84, -204 + b], [66, -262 + b], [70, -296 + b], [96, -240 + b], [100, -208 + b]], '#f2ead2', 4.2);
  shape(c, [[44, -200 + b], [78, -222 + b], [126, -200 + b], [146, -168 + b], [112, -150 + b], [66, -154 + b]], vg(c, -222, -150, '#c89468', '#7a4a2a'), 4.8);
  shape(c, [[70, -156 + b], [130, -164 + b], [124, -140 + b], [86, -134 + b]], '#8a5a38', 4); for (let i = 0; i < 4; i++) poly(c, [[88 + i * 10, -158 + b], [92 + i * 10, -150 + b], [96 + i * 10, -158 + b]], '#fff', 1.6);
  ctx2glow(c, 92, -190 + b, '#ffb040', 6); curve(c, [[78, -204 + b], [104, -196 + b]], 4.4);
  c.beginPath(); c.ellipse(132, -176 + b, 3.4, 2.6, 0, 0, TAU); c.fillStyle = OUT; c.fill();
};
ENEMY_ART.tongue = (c, t) => {
  const b = Math.sin(t * 2) * 2, sw = Math.sin(t * 3) * 8;
  for (const [x, y, s] of [[-96, -8, 1], [-30, -4, .9], [60, -8, .9], [122, -10, 1]]) { shape(c, ell(x, y - 18, 24 * s, 28 * s, 10), vg(c, y - 46, y + 10, '#8aa060', '#5a7040'), 4.4); for (let k = -1; k <= 1; k++) { poly(c, [[x + k * 10 - 5, y - 22], [x + k * 10, y - 36], [x + k * 10 + 5, y - 22]], '#7ee0d0', 2.4); } shape(c, ell(x, y + 4, 26 * s, 8, 8), '#2a1b2f', 3); }
  shape(c, [[-132, -52], [-140, -120 + b], [-96, -176 + b], [0, -206 + b], [96, -184 + b], [142, -130 + b], [140, -52], [0, -36]], vg(c, -206, -36, '#5fd0c4', '#2a7a86'), 5);
  c.save(); smooth(c, [[-132, -52], [-140, -120 + b], [-96, -176 + b], [0, -206 + b], [96, -184 + b], [142, -130 + b], [140, -52], [0, -36]]); c.clip();
  const r = rng(9); for (let i = 0; i < 26; i++) { const x = -120 + r() * 250, y = -190 + r() * 140, s = 8 + r() * 8; shape(c, ell(x, y, s, s * .8, 6), vg(c, y - s, y + s, '#a8f4e0', '#3a9a9a'), 2.4); poly(c, [[x - 4, y - s * .5], [x, y - s * 1.5], [x + 4, y - s * .5]], '#e8fff4', 1.8); }
  c.restore();
  shape(c, ell(-120, -86 + b, 40, 34, 12), vg(c, -120, -52, '#a8b878', '#6a8050'), 4.6);
  eye(c, -132, -102 + b, 9, -1, '#fff3a0'); curve(c, [[-146, -116 + b], [-122, -108 + b]], 4);
  shape(c, [[-146, -72 + b], [-116, -66 + b], [-100, -78 + b], [-114, -52 + b], [-144, -54 + b]], '#7a1d2a', 3.4);
  const tg = [[-128, -64 + b], [-116, -20], [-64, 2], [-4, -10], [42, -42], [64 + sw * .3, -76]];
  thick(c, tg, 36, '#ff7a4a', '#ffb090');
  for (let i = 0; i < 16; i++) { const k = i / 15, x = -116 + k * 150, y = -20 - Math.sin(k * 3) * 22 - k * 20; c.beginPath(); c.arc(x + (i % 2) * 6 - 3, y + (i % 3) * 4 - 4, 2.4, 0, TAU); c.fillStyle = '#c8482a88'; c.fill(); }
  shape(c, ell(66 + sw * .3, -86, 22, 26, 8), '#ff7a4a', 4);
};
ENEMY_ART.fanbeast = (c, t) => {
  const b = Math.sin(t * 2.6) * 3, sw = Math.sin(t * 1.5) * .04;
  c.save(); c.translate(30, -110); c.rotate(sw);
  for (let i = -9; i <= 9; i++) {
    const a = -Math.PI / 2 + i * .13, L = 170 - Math.abs(i) * 5;
    c.save(); c.rotate(a + Math.PI / 2); c.translate(0, 0);
    const g = c.createLinearGradient(0, 0, 0, -L); g.addColorStop(0, '#34506e'); g.addColorStop(.5, '#4a86a8'); g.addColorStop(1, '#ff7a3a');
    poly(c, [[-9, 0], [-12, -L * .5], [-6, -L * .92], [0, -L], [6, -L * .92], [12, -L * .5], [9, 0]], g, 2.6);
    curve(c, [[0, -8], [0, -L * .9]], 2, '#ffffff44'); for (let k = 1; k < 5; k++) curve(c, [[-9, -k * L / 5], [0, -k * L / 5 - 8], [9, -k * L / 5]], 1.6, '#00000033');
    c.restore();
  }
  c.restore();
  shape(c, [[-40, -20], [-44, -74], [-6, -80], [-2, -20]], '#4a5a72', 4.4); shape(c, [[30, -20], [34, -80], [70, -72], [66, -20]], '#4a5a72', 4.4);
  shape(c, [[-60, -10], [-40, -14], [-34, 2], [-62, 4]], '#2a1b2f', 3); shape(c, [[30, -10], [62, -14], [66, 2], [34, 4]], '#2a1b2f', 3);
  shape(c, ell(10, -100 + b, 68, 46, 14, .05, 3), vg(c, -148, -54, '#6a7a96', '#3a4660'), 5);
  shape(c, ell(-46, -126 + b, 36, 30, 12), vg(c, -158, -96, '#6a7a96', '#3a4660'), 4.6);
  for (let i = 0; i < 6; i++) { const a = -2.2 + i * .45; poly(c, [[-46 + Math.cos(a) * 28, -130 + b + Math.sin(a) * 26], [-46 + Math.cos(a) * 50, -130 + b + Math.sin(a) * 46], [-46 + Math.cos(a + .25) * 28, -130 + b + Math.sin(a + .25) * 26]], i % 2 ? '#ff7a3a' : '#4a86a8', 2.8); }
  eye(c, -56, -128 + b, 8, -1, '#fff3a0'); shape(c, [[-76, -112 + b], [-52, -108 + b], [-56, -98 + b], [-74, -102 + b]], '#7a1d2a', 3);
};
ENEMY_ART.hydra = (c, t) => {
  const heads = [[-1, -.2], [0, 1.1], [1, 2.4]];
  shape(c, ell(0, -48, 150, 52, 16, .1, 4), vg(c, -100, 0, '#26384e', '#0a1220'), 5);
  for (let i = 0; i < 9; i++) { const x = -110 + i * 28, d = (t * 50 + i * 37) % 60; c.beginPath(); c.moveTo(x, -10); c.quadraticCurveTo(x - 3, 8 + d * .2, x, 18 + d * .4); c.quadraticCurveTo(x + 3, 8 + d * .2, x, -10); c.fillStyle = '#1f6a8a'; c.fill(); c.lineWidth = 2; c.strokeStyle = OUT; c.stroke(); }
  for (const [k, ph] of heads) {
    const sway = Math.sin(t * 2 + ph) * 16, bx = k * 70, hx = k * 100 + sway * 1.4, hy = k === 0 ? -250 : -200 + Math.sin(t * 2.4 + ph) * 8;
    const pts = [[bx, -60], [bx + k * 36 + sway * .4, -120], [hx - k * 8, hy + 40]];
    thick(c, pts, 40, '#1c2c46', '#3a5a86');
    for (let i = 0; i < 5; i++) { const q = i / 4; const x = pts[0][0] + (pts[2][0] - pts[0][0]) * q, y = pts[0][1] + (pts[2][1] - pts[0][1]) * q; poly(c, [[x - 24, y], [x - 34, y - 6], [x - 24, y - 12]], '#0a1220', 2.4); poly(c, [[x + 24, y], [x + 34, y - 6], [x + 24, y - 12]], '#0a1220', 2.4); }
    c.save(); c.translate(hx, hy); c.rotate(k * .25 + sway * .005);
    shape(c, [[-26, 40], [-30, -10], [-14, -38], [14, -38], [30, -10], [26, 40], [0, 50]], vg(c, -38, 50, '#2a3e5e', '#101a2c'), 4.8);
    shape(c, [[-24, -28], [-40, -66], [-26, -44]], '#0a1220', 3.4); shape(c, [[24, -28], [40, -66], [26, -44]], '#0a1220', 3.4);
    shape(c, ell(-14, -4, 9, 14, 8), '#5fe0ff', 2.6); shape(c, ell(14, -4, 9, 14, 8), '#5fe0ff', 2.6); ctx2glow(c, 0, -2, '#9ff4ff', 5);
    shape(c, [[-10, 24], [10, 24], [6, 40], [-6, 40]], '#5a1d22', 2.6); c.restore();
  }
};
ENEMY_ART.icewolf = (c, t) => {
  const b = Math.sin(t * 2) * 3, sw = Math.sin(t * 1.6) * 8;
  // いわのしっぽ（もちあがる）
  const tp = [[-60, -90], [-130, -110], [-170, -170 + sw], [-150, -250 + sw], [-96, -290 + sw]];
  furPoly(c, -110, -120, 70, 34, 9, .3, vg(c, -150, -90, '#eef2f8', '#8a96aa'), 7);
  for (let i = 0; i < 6; i++) { const k = i / 5; const x = -60 + (tp[4][0] + 60) * k * 1.0 + Math.sin(k * 3) * -40, y = -90 + (tp[4][1] + 90) * k; poly(c, [[x - 20, y + 10], [x - 28 - k * 6, y - 14], [x - 6, y - 30], [x + 18, y - 16], [x + 14, y + 10]], vg(c, y - 30, y + 10, '#8a92a8', '#3a4458'), 3.6); }
  poly(c, [[-120, -300 + sw], [-96, -330 + sw], [-70, -300 + sw], [-80, -270 + sw], [-114, -270 + sw]], '#5a647c', 4);
  // からだ
  shape(c, [[-70, -20], [-80, -90], [-30, -150 + b], [60, -160 + b], [110, -110], [100, -30], [30, -10]], vg(c, -160, -10, '#c8d0dc', '#6a7488'), 5);
  furPoly(c, 0, -90, 82, 48, 10, .25, '#e8eef6', 3);
  for (const x of [-50, 56, 96]) { shape(c, [[x - 20, -50], [x - 18, -6], [x + 22, -6], [x + 20, -50]], '#7a8498', 4.4); for (let k = -1; k <= 1; k++) poly(c, [[x + k * 12 - 4, -6], [x + k * 12, 8], [x + k * 12 + 4, -6]], '#f2f4f8', 2.4); }
  for (let i = 0; i < 5; i++) poly(c, [[10 + i * 20, -150 + b + i * 6], [20 + i * 20, -184 + b + i * 8], [30 + i * 20, -150 + b + i * 8]], '#4a5468', 3.4);
  // たてがみ・あたま
  furPoly(c, 40, -160 + b, 74, 62, 11, .3, vg(c, -230, -100, '#ffffff', '#9aa6ba'), 5);
  shape(c, [[0, -196 + b], [30, -230 + b], [80, -226 + b], [112, -190 + b], [104, -150 + b], [60, -128 + b], [10, -140 + b]], vg(c, -230, -128, '#8a94a8', '#4a5468'), 5);
  shape(c, [[20, -226 + b], [-4, -270 + b], [8, -222 + b]], '#d8dce8', 3.6); shape(c, [[84, -228 + b], [100, -276 + b], [106, -220 + b]], '#d8dce8', 3.6);
  shape(c, [[-6, -168 + b], [60, -158 + b], [66, -138 + b], [0, -136 + b]], '#2a1b2f', 3.6); for (let i = 0; i < 5; i++) poly(c, [[6 + i * 11, -165 + b], [10 + i * 11, -150 + b], [14 + i * 11, -164 + b]], '#fff', 1.8);
  ctx2glow(c, 56, -200 + b, '#9fe8ff', 6); curve(c, [[36, -212 + b], [74, -204 + b]], 4.6);
};

// ================================================================ 部位（しっぽ・きば・かわ）の絵：てきの色でつくる
const _psp = {};
function partSprite(foe, kind) {
  const key = foe + '-' + kind; if (_psp[key]) return _psp[key];
  const F = FOE[foe], [c0, c1, c2] = F.col, S = 150, d = 2, cv2 = document.createElement('canvas');
  cv2.width = cv2.height = S * d; const g = cv2.getContext('2d'); g.scale(d, d); g.translate(S / 2, S / 2); g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'tail') {
    const T = { len: 76, W: 18, curl: .24, s: .06, prof: 'bush', col: [c0, c1, c2], pats: ['tip', 'fur'], tipFrom: .66, tipCol: 2 };
    const [mx, my] = spine(T, .5); g.translate(-mx, -my); drawStd(g, T);
  } else if (kind === 'fang') {
    g.rotate(.5);
    const tusk = [[-16, 40], [-24, 8], [-14, -24], [8, -52], [34, -62], [24, -34], [14, -4], [12, 40]];
    g.save(); g.translate(2, 4); smooth(g, tusk); g.fillStyle = '#0003'; g.fill(); g.restore();
    shape(g, tusk, (() => { const gr = g.createLinearGradient(-24, 0, 24, 0); gr.addColorStop(0, mix(c2, '#000000', .1)); gr.addColorStop(.45, mix(c2, '#ffffff', .5)); gr.addColorStop(1, mix(c1, c2, .4)); return gr; })(), 3.6);
    g.strokeStyle = c0 + '77'; g.lineWidth = 1.8; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-18 + i * 2, 34 - i * 14); g.quadraticCurveTo(-4, 28 - i * 14, 10, 34 - i * 14 - 4); g.stroke(); }
    shape(g, [[-22, 30], [14, 30], [16, 46], [-24, 46]], vg(g, 30, 46, c1, c0), 3.4);
    ribbon(g, -4, 36, 18);
  } else if (NEWPART[kind]) {
    NEWPART[kind](g, c0, c1, c2);
  } else {
    const patch = [[-44, -30], [-14, -42], [24, -40], [46, -22], [44, 18], [20, 40], [-20, 38], [-46, 14]];
    g.save(); g.translate(2, 4); smooth(g, patch); g.fillStyle = '#0003'; g.fill(); g.restore();
    shape(g, patch, vg(g, -42, 40, mix(c1, '#ffffff', .25), c1, c0), 3.8);
    g.save(); smooth(g, patch); g.clip();
    const r = rng(foe.length * 31 + 5);
    for (let row = -3; row < 4; row++) for (let col = -3; col < 4; col++) { const x = col * 15 + (row % 2) * 7, y = row * 13; g.beginPath(); g.arc(x, y, 8, .1, Math.PI - .1); g.lineWidth = 2; g.strokeStyle = c0 + '99'; g.stroke(); g.beginPath(); g.arc(x - 2, y - 3, 2.6, 0, TAU); g.fillStyle = '#ffffff44'; g.fill(); }
    for (let i = 0; i < 30; i++) { const x = (r() - .5) * 90, y = (r() - .5) * 80; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 2); g.lineWidth = 1.2; g.strokeStyle = '#ffffff44'; g.stroke(); }
    g.restore();
    g.setLineDash([4, 5]); g.lineWidth = 2; g.strokeStyle = '#ffffffaa'; g.save(); g.scale(.9, .9); smooth(g, patch); g.stroke(); g.restore(); g.setLineDash([]);
    ribbon(g, -34, -28, 18);
  }
  return (_psp[key] = cv2);
}
function drawPart(c, foe, kind, x, y, rot = 0, s = 1) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(partSprite(foe, kind), -75 * s, -75 * s, 150 * s, 150 * s); c.restore(); }
