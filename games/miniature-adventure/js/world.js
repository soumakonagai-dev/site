// ステージの部品（本・えんぴつ・ブロック…）と、足場の当たり判定・からだの動き
'use strict';
const BOOKC = ['#c8412f', '#2f6fb0', '#e0a52e', '#3d8f63', '#7b4a9c', '#d86f8c', '#33506e'];
const BRICK = ['#e0352b', '#ffc21f', '#2f7fd6', '#3cab57', '#f7f4ea', '#ff8a2a'];

// 形だけの部品: (b, 左x, 下y, 幅, 高さ, 色)。z は奥行きの中心 0
const PROP = {
  // 寝かせた本
  book(b, x, y, w, h, c, z = 0, d = 3.1) {
    const cx = x + w / 2, t = Math.min(.09, h * .2); b.add(G.box(w, t, d, .035), c, { p: [cx, y + t / 2, z], m: 'matte' }); b.add(G.box(w, t, d, .035), c, { p: [cx, y + h - t / 2, z], m: 'matte' });
    b.add(G.cyl(h / 2, h / 2, w, 18), c, { p: [cx, y + h / 2, z - d / 2 + .04], r: [0, 0, Math.PI / 2], s: [1, 1, .5], m: 'matte' });
    b.add(G.box(w - .16, h - t * 2, d - .2, .02), '#f4ead2', { p: [cx, y + h / 2, z + .02], m: 'matte', sh: .3 }); for (let i = 1; i < h / .07 - 2; i++) b.add(G.box(w - .15, .008, .01, .003), '#cdbf9f', { p: [cx, y + t + i * .07, z + d / 2 - .082], m: 'matte', sh: 0 });
    b.add(G.box(.05, h * .98, .012, .005), '#e8443a', { p: [x + w * .72, y + h * .42, z + d / 2 - .04], m: 'felt' });
  },
  // 立てた本のれつ
  books(b, x, y, w, h, c, z = 0) { const r = rng(x * 31 + 7 | 0); let q = x; let i = x * 3 | 0; while (q < x + w - .05) { const t = Math.min(x + w - q, .42 + r() * .3), hh = h - (x + w - q - t < .05 || q === x ? 0 : r() * .0), col = BOOKC[Math.abs(i++) % 7], cx = q + t / 2; b.add(G.box(t - .02, hh, 2.6, .05), col, { p: [cx, y + hh / 2, z], m: 'matte' }); b.add(G.box(t - .12, .02, 2.35, .008), '#f4ead2', { p: [cx, y + hh - .004, z], m: 'matte' }); for (const k of [.14, .2, .8]) b.add(G.box(t - .015, .035, .02, .006), '#f0cf7c', { p: [cx, y + hh * k, z + 1.3], m: 'metal' }); b.add(G.box(t * .55, hh * .3, .02, .01), '#fff6e0', { p: [cx, y + hh * .52, z + 1.3], m: 'matte' }); q += t; } },
  // おもちゃのブロック
  block(b, x, y, w, h, c, z = 0, d = 1.9) { const n = Math.max(1, Math.round(w / .62)), m = Math.max(1, Math.round(d / .62)); b.add(G.box(w - .015, h - .01, d, .035), c, { p: [x + w / 2, y + h / 2, z], m: 'gloss' }); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.add(G.puck(.17, .1, .025, 20), c, { p: [x + (i + .5) * w / n, y + h - .012, z - d / 2 + (j + .5) * d / m], m: 'gloss', sh: 0 }); },
  bricks(b, x, y, w, h) { const r = rng(x * 13 + h * 7 | 0), n = Math.max(1, Math.round(h / .62)), hh = h / n; for (let i = 0; i < n; i++) { let q = 0, off = i % 2 ? .62 : 0; if (off && w > 1.3) { PROP.block(b, x, y + i * hh, .62, hh, BRICK[r() * 6 | 0]); q = .62; } while (q < w - .01) { const l = Math.min(w - q, w - q < 1.9 ? w - q : 1.24); PROP.block(b, x + q, y + i * hh, l, hh, BRICK[r() * 6 | 0]); q += l; } } },
  // えんぴつの橋（上の面が y）
  pencil(b, x, y, w, c = '#ffbf2b', z = 0) { const r = .13, L = w - .62; b.at(x, y - r * .87, z, [0, 0, 0], 1, b => { const R = [0, 0, -Math.PI / 2]; b.add(G.cyl(r, r, L, 6), c, { p: [.3 + L / 2, 0, 0], r: [Math.PI / 6, 0, -Math.PI / 2], m: 'gloss' }); b.add(G.cone(r, .34, 6), '#f3d3a0', { p: [.3 + L + .16, 0, 0], r: [Math.PI / 6, 0, -Math.PI / 2], m: 'matte' }); b.add(G.cone(.045, .12, 10), '#2a2630', { p: [w - .05, 0, 0], r: R }); b.add(G.cyl(r + .008, r + .008, .16, 20), '#cfd4dc', { p: [.24, 0, 0], r: R, m: 'metal' }); b.add(G.cyl(r - .01, r - .01, .18, 20), '#f08a92', { p: [.09, 0, 0], r: R, m: 'matte' }); }); },
  pencils(b, x, y, w) { const c = ['#ffbf2b', '#e2492f', '#2f9e6b', '#3b7fd1']; for (let i = 0; i < 4; i++) PROP.pencil(b, x + (i % 2) * .12, y, w - .12, c[(i + (x | 0)) % 4], -.42 + i * .27); },
  // 定規（すける）
  ruler(b, x, y, w) { b.add(G.box(w, .1, 1.1, .02), '#8fd8ea', { p: [x + w / 2, y - .05, 0], m: 'glass', sh: 0 }); for (let i = 1; i < w / .12; i++) { const L = i % 10 === 0 ? .34 : i % 5 === 0 ? .25 : .15; b.add(G.box(.014, .004, L, .001), '#134a63', { p: [x + i * .12, y + .003, .54 - L / 2], sh: 0 }); b.add(G.box(.014, .045 + (i % 5 ? 0 : .025), .004, .001), '#134a63', { p: [x + i * .12, y - .03, .552], sh: 0 }); } },
  // マグカップ
  mug(b, x, y, w, h, c = '#f4efe6') { const r = w / 2, cx = x + r; b.add(G.lathe([[.001, 0], [r * .84, 0], [r * .93, .05], [r, .22], [r, h - .06], [r - .04, h], [r - .1, h - .02], [r - .12, h - .22], [.001, h - .22]], 48), c, { p: [cx, y, 0], m: 'gloss', sh: .1 }); b.add(G.tor(r + .004, .045, 48), '#d8452f', { p: [cx, y + h * .72, 0], r: [Math.PI / 2, 0, 0], m: 'gloss' }); b.add(G.tor(r + .002, .03, 48), '#2f6fb0', { p: [cx, y + h * .62, 0], r: [Math.PI / 2, 0, 0], m: 'gloss' }); b.add(G.star(h * .15, .03), '#ffc21f', { p: [cx + .1, y + h * .34, r + .0], r: [0, .1, .2], m: 'gloss' }); b.add(G.tube([[cx - r * .9, y + h * .75, .3], [cx - r - .5, y + h * .74, .5], [cx - r - .55, y + h * .3, .5], [cx - r * .92, y + h * .25, .3]], .1, 30, 12), c, { m: 'gloss' }); b.add(G.cyl(r - .12, r - .12, .02, 40), '#6b3b1e', { p: [cx, y + h - .1, 0], m: 'gloss' }); },
  // ダンボール箱
  carton(b, x, y, w, h) { b.add(G.box(w, h, 2.6, .03), '#c99a62', { p: [x + w / 2, y + h / 2, 0], m: 'matte' }); b.add(G.box(.34, .012, 2.62, .004), '#e8d3a0', { p: [x + w / 2, y + h, 0], m: 'gloss' }); b.add(G.box(.34, .5, .012, .004), '#e8d3a0', { p: [x + w / 2, y + h - .24, 1.302], m: 'gloss' }); for (let i = 0; i < 3; i++) b.add(G.box(w * .3 - i * .12, .05, .01, .004), '#8f6536', { p: [x + w * .22, y + h * .3 + i * .14, 1.302], m: 'matte' }); },
  tape(b, x, y, w, h) { b.add(G.lathe([[w * .28, 0], [w / 2, 0], [w / 2, h], [w * .28, h], [w * .28, 0]], 44), '#f2dc9a', { p: [x + w / 2, y, 0], m: 'gloss' }); b.add(G.lathe([[w * .25, .02], [w * .29, .02], [w * .29, h - .02], [w * .25, h - .02], [w * .25, .02]], 40), '#c99a62', { p: [x + w / 2, y, 0], m: 'matte' }); b.add(G.cyl(w * .3, w * .3, .02, 30), '#a88350', { p: [x + w / 2, y + h - .03, 0], m: 'matte' }); },
  can(b, x, y, w, h, c = '#d8452f') { const r = w / 2; b.add(G.lathe([[.001, 0], [r * .92, 0], [r, .06], [r, h - .08], [r * .94, h - .02], [r * .9, h], [r * .88, h - .05], [.001, h - .05]], 40), c, { p: [x + r, y, 0], m: 'gloss' }); b.add(G.tor(r * .96, .03, 40), '#dfe4ec', { p: [x + r, y + h - .02, 0], r: [Math.PI / 2, 0, 0], m: 'metal' }); b.add(G.cyl(r + .006, r + .006, h * .34, 40), '#fff3d6', { p: [x + r, y + h * .5, 0], m: 'gloss' }); b.add(G.star(h * .12, .02), '#d8452f', { p: [x + r, y + h * .5, r + .01] }); },
  sponge(b, x, y, w) { b.add(G.box(w, .34, 1.5, .08, 4), '#ffd53d', { p: [x + w / 2, y + .27, 0], m: 'matte', fn: (a, c, d, t) => t.multiplyScalar(.82 + hash2(a * 37 + d * 11, c * 41) * .24) }); b.add(G.box(w, .12, 1.5, .05), '#3aa36a', { p: [x + w / 2, y + .07, 0], m: 'felt' }); const r = rng(9); for (let i = 0; i < 26; i++) b.add(G.sph(.03 + r() * .03, 8, 6), '#c99617', { p: [x + .1 + r() * (w - .2), y + (i % 2 ? .44 : .16 + r() * .24), i % 2 ? r() * 1.3 - .65 : .745], s: i % 2 ? [1, .3, 1] : [1, 1, .3], m: 'matte' }); },
  cushion(b, x, y, w) { b.add(G.sph(.5, 34, 20), '#e86f93', { p: [x + w / 2, y + .26, 0], s: [w, .54, 1.7], m: 'felt' }); b.add(G.tor(.485, .035, 40), '#fff1da', { p: [x + w / 2, y + .26, 0], r: [Math.PI / 2, 0, 0], s: [w, 1.7, .8], m: 'felt' }); b.add(G.puck(.09, .05, .02), '#ffd53d', { p: [x + w / 2, y + .5, 0], m: 'gloss' }); },
  tack(b, x, y, z = 0, c = '#ff3f33') { b.at(x, y, z, 0, 1, b => { b.add(G.cone(.03, .32, 10), '#eef1f6', { p: [0, .29, 0], m: 'metal' }); b.add(G.puck(.17, .06, .02, 24), c, { m: 'gloss' }); b.add(G.cyl(.075, .1, .1, 20), c, { p: [0, .1, 0], m: 'gloss' }); }); },
  cookie(b, w) { b.add(G.puck(w / 2, .2, .07, 34), '#c98a45', { p: [0, -.2, 0], m: 'matte', fn: (x, y, z, t) => t.multiplyScalar(.85 + noise(x * 9, z * 9) * .3) }); const r = rng(4); for (let i = 0; i < 11; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * w * .4; b.add(G.sph(.06 + r() * .03, 10, 8), '#4a2614', { p: [Math.cos(a) * q, -.005, Math.sin(a) * q], s: [1, .6, 1], m: 'gloss' }); } for (let i = 0; i < 5; i++) b.add(G.sph(.055, 10, 8), '#4a2614', { p: [Math.sin(-1 + i * .5) * w * .49, -.1, Math.cos(-1 + i * .5) * w * .49], m: 'gloss' }); },
  tray(b, w) { b.add(G.box(w, .16, 1.5, .06), '#e0503e', { p: [0, -.08, 0], m: 'gloss' }); b.add(G.box(w - .16, .02, 1.34, .01), '#fff1da', { p: [0, 0, 0], m: 'gloss' }); for (const s of [-1, 1]) { b.add(G.puck(.15, .1, .03, 24), '#ffc21f', { p: [s * (w / 2 - .3), -.2, .72], r: [Math.PI / 2, 0, 0], m: 'gloss' }); b.add(G.cyl(.012, .012, 14, 6), '#f6ead2', { p: [s * (w / 2 - .06), 7, -.6], m: 'matte' }); } },
  // ふうせんゴム: 上むきの風を出す せんぷうき
  fan(b, x, y, w) { const cx = x + w / 2; b.add(G.puck(w / 2, .16, .05, 36), '#3aa7a0', { p: [cx, y, 0], m: 'gloss' }); b.add(G.tor(w / 2 - .06, .04, 40), '#f7f4ea', { p: [cx, y + .3, 0], r: [Math.PI / 2, 0, 0], m: 'gloss' }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; b.add(G.cap(.012, w * .4, 6), '#f7f4ea', { p: [cx + Math.sin(a) * w * .23, y + .33, Math.cos(a) * w * .23], r: [Math.PI / 2, 0, -a], m: 'gloss' }); } },
  board(b, x, y, w, h, c, d = 3.4, z = 0) { b.add(G.box(w, h, d, .06), c, { p: [x + w / 2, y + h / 2, z], m: 'matte' }); },
  marble(b, x, y, z, r, c) { b.add(G.sph(r * .62, 18, 12), c, { p: [x, y + r, z], s: [1, .4, .7], r: [.4, .3, .7], m: 'gloss' }); b.add(G.sph(r, 26, 18), '#d8f4ff', { p: [x, y + r, z], m: 'glass', sh: 0 }); },
  eraser(b, x, y, z, c = '#2f62c9', ry = 0) { b.at(x, y, z, ry, 1, b => { b.add(G.box(.9, .3, .42, .05), '#fbfaf6', { p: [0, .15, 0], m: 'matte' }); b.add(G.box(.56, .32, .44, .02), c, { p: [-.1, .16, 0], m: 'gloss' }); b.add(G.box(.1, .325, .445, .02), '#fff', { p: [-.1, .16, 0], m: 'gloss' }); }); },
  clip(b, x, y, z, c, r = 0) { b.at(x, y + .02, z, r, 1, b => b.add(G.tube([[-.3, 0, .1], [.2, 0, .1], [.27, 0, 0], [.2, 0, -.1], [-.22, 0, -.1], [-.27, 0, -.02], [-.2, 0, .05], [.12, 0, .05]], .018, 50, 8), c, { m: 'metal' })); },
  leaf(b, x, y, z, s, c = '#3f8f4e') { b.at(x, y, z, 0, s, b => { b.add(G.lathe([[.001, 0], [.42, 0], [.52, .7], [.58, .72], [.58, .85], [.5, .86], [.48, .76], [.001, .76]], 34), '#d5714a', { m: 'matte' }); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .5 + (i % 3) * .28; b.add(G.sph(.3, 16, 12), c, { p: [Math.sin(a) * .32, 1.05 + q * .75, Math.cos(a) * .32], r: [Math.cos(a) * .55, 0, -Math.sin(a) * .55], s: [.6, 1.7, .22], m: 'gloss' }); } }); },
  arrow(b, x, y, dir = 0) { b.at(x, y, -.75, [0, 0, 0], 1, b => { b.add(G.cyl(.035, .035, .9, 10), '#ecd0a0', { p: [0, .45, 0], m: 'matte' }); b.at(0, .95, .05, [0, 0, dir], 1, b => { b.add(G.poly([[-.42, -.16], [.12, -.16], [.12, -.3], [.46, 0], [.12, .3], [.12, .16], [-.42, .16]], .06), '#ffcf33', { m: 'gloss' }); }); }); }
};

// 木目: 面を細かく割って1つずつ色を変える
function woodTop(b, x0, x1, y, col, z0, z1, plank = 1.15, th = .5) {
  const c = new T.Color(col); for (let z = z0, k = 0; z < z1 - .01; z += plank, k++) { const w = Math.min(plank, z1 - z), L = x1 - x0, g = G.box(L, th, w - .012, .025, 1), nx = Math.max(2, L * 3 | 0), top = new T.PlaneGeometry(L - .05, w - .05, nx, 9).rotateX(-Math.PI / 2), tone = .9 + hash2(k, col.length + (x0 | 0)) * .16, cz = z + w / 2; b.add(g, col, { p: [(x0 + x1) / 2, y - th / 2, cz], m: 'matte', sh: .35, fn: (a, q, d, t) => t.multiplyScalar(tone) }); b.add(top, col, { p: [(x0 + x1) / 2, y + .002, cz], m: 'matte', sh: 0, fn: (a, q, d, t) => { const wx = a + x0; const n = noise(wx * .45 + k * 9, d * 13 + noise(wx * .3, k) * 5), f = noise(wx * 2.2, d * 40); t.multiplyScalar(tone * (.8 + n * .26 + f * .09)); } }); }
}

// ---------- ステージ ----------
class World {
  constructor(def) {
    this.def = def; this.S = []; this.group = new T.Group(); this.chunks = {}; this.ents = []; this.hz = []; this.dyn = []; this.winds = []; this.t = 0; this.x0 = 0; this.x1 = def.len; def.make(this);
    for (const k in this.chunks) { const g = this.chunks[k].build(); this.group.add(g); }
  }
  b(x) { const k = Math.floor(x / 14); return this.chunks[k] || (this.chunks[k] = new Builder()); }
  solid(x, y, w, h, o) { const s = Object.assign({ x, y, w, h, x0: x, y0: y, dx: 0, dy: 0 }, o); this.S.push(s); return s; }
  // --- 足場 ---
  ground(x0, x1, y, style) { this.solid(x0, y - 6, x1 - x0, 6); this.def.floor(this, x0, x1, y); return this; }
  book(x, y, w, h = .55, c = 0) { this.solid(x, y, w, h); PROP.book(this.b(x), x, y, w, h, BOOKC[c % 7]); }
  stack(x, y, w, n, h = .5) { for (let i = 0; i < n; i++) this.book(x + (i % 2 ? .08 : 0), y + i * h, w - .08, h, (x + i * 3) | 0); }
  books(x, y, w, h) { this.solid(x, y, w, h); PROP.books(this.b(x), x, y, w, h); }
  brick(x, y, w, h) { this.solid(x, y, w, h); PROP.bricks(this.b(x), x, y, w, h); }
  mug(x, y, w, h, c) { this.solid(x, y, w, h); PROP.mug(this.b(x), x, y, w, h, c); }
  can(x, y, w, h, c) { this.solid(x, y, w, h); PROP.can(this.b(x), x, y, w, h, c); }
  tape(x, y, w, h) { this.solid(x, y, w, h); PROP.tape(this.b(x), x, y, w, h); }
  carton(x, y, w, h) { this.solid(x, y, w, h); PROP.carton(this.b(x), x, y, w, h); }
  // 両はしを支えるもの（ういて見えないように）
  legs(x, y, w, k = 'string') { const b = this.b(x); if (k === 'string') for (const q of [.35, w - .35]) { b.add(G.cyl(.014, .014, 12, 6), '#f6ead2', { p: [x + q, y + 5.9, 0], m: 'matte' }); b.add(G.tor(.16, .02, 18), '#f6ead2', { p: [x + q, y - .1, 0], r: [0, Math.PI / 2, 0], m: 'matte' }); } }
  pencil(x, y, w) { this.solid(x, y - .1, w, .1, { one: 1 }); PROP.pencils(this.b(x), x, y, w); this.legs(x, y, w); }
  ruler(x, y, w) { this.solid(x, y - .1, w, .1, { one: 1 }); PROP.ruler(this.b(x), x, y, w); this.legs(x, y, w); }
  shelf(x, y, w, c = '#b07a4a') { this.solid(x, y - .1, w, .1, { one: 1 }); const b = this.b(x); PROP.board(b, x, y - .18, w, .18, c, 2.6, -.4); for (const q of [.3, w - .3]) b.add(G.poly([[0, 0], [0, -.8], [.12, -.8], [.9, -.12], [.9, 0]], .08), '#e8b84a', { p: [x + q, y - .19, -1.5], r: [0, -Math.PI / 2, 0], m: 'metal' }); }
  spring(x, y, w = 1.5, v = 17.5, cushion) { const s = this.solid(x, y, w, .44, { bounce: v }); const g = build(b => (cushion ? PROP.cushion : PROP.sponge)(b, -w / 2, 0, w)); g.position.set(x + w / 2, y, 0); this.group.add(g); s.mesh = g; s.sq = 0; this.dyn.push(s); }
  tacks(x, y, n, gap = .5) { for (let i = 0; i < n; i++) { PROP.tack(this.b(x), x + i * gap, y, 0, ['#ff3f33', '#ffcf33', '#2f7fd6'][i % 3]); PROP.tack(this.b(x), x + i * gap + .22, y, -.45, '#ff3f33'); } this.hz.push({ x: x - .17, y, w: (n - 1) * gap + .34, h: .32 }); }
  mover(x, y, w, dx, dy, T0 = 5, ph = 0) { const s = this.solid(x, y - .16, w, .16, { one: 1, mv: [dx, dy, T0, ph] }); const g = build(b => PROP.tray(b, w)); this.group.add(g); s.mesh = g; this.dyn.push(s); }
  cookie(x, y, w = 1.5) { const s = this.solid(x, y - .2, w, .2, { one: 1, crumble: 1, ct: 0 }); const g = build(b => PROP.cookie(b, w)); this.group.add(g); s.mesh = g; this.dyn.push(s); g.position.set(x + w / 2, y, 0); this.legs(x, y, w); }
  wind(x, y, w, h) { this.winds.push({ x, y, w, h }); PROP.fan(this.b(x), x, y, w); const g = build(b => { for (let i = 0; i < 4; i++) b.add(G.sph(.5, 14, 10), '#ff8a5c', { p: [Math.sin(i * 1.571) * w * .2, 0, Math.cos(i * 1.571) * w * .2], r: [0, i * 1.571, .4], s: [w * .22, .05, w * .4], m: 'gloss' }); }); g.position.set(x + w / 2, y + .24, 0); this.group.add(g); this.dyn.push({ fan: 1, mesh: g }); }
  // --- おくもの ---
  e(k, x, y, o) { this.ents.push(Object.assign({ k, x, y }, o)); return this; }
  beads(x, y, n, dx = .7, arc = 0) { for (let i = 0; i < n; i++) this.e('bead', x + i * dx, y + (dx === 0 ? i * .8 : arc ? Math.sin(i / (n - 1) * Math.PI) * arc : 0), { c: i }); }
  foe(list, x, y, r = 2, o) { this.e('foe', x, y, { list: Array.isArray(list) ? list : [list], r, ...o }); }
  gate(x, y, list, o) { this.e('gate', x, y, { list, ...o }); this.solid(x - .5, y, 1, 14, { gate: this.ents.length - 1 }); }
  deco(x, fn) { fn(this.b(x)); }
  // 動く足場は時こくから場所がきまる
  tick(dt) {
    this.t += dt; for (const s of this.S) { if (s.mv) { const [dx, dy, P, ph] = s.mv, k = .5 - .5 * Math.cos((this.t / P + ph) * 6.2832), nx = s.x0 + dx * k, ny = s.y0 + dy * k; s.dx = nx - s.x; s.dy = ny - s.y; s.x = nx; s.y = ny; } if (s.crumble && s.ct > 0) { s.ct += dt; s.off = s.ct > .75; if (s.ct > 3.6) { s.ct = 0; s.off = false; } } }
  }
  draw(dt) {
    for (const s of this.dyn) { const m = s.mesh; if (s.fan) m.rotation.y += dt * 16; else if (s.mv) m.position.set(s.x + s.w / 2, s.y + s.h, 0); else if (s.bounce) { s.sq = damp(s.sq, 0, 7, dt); const k = 1 - s.sq * Math.cos(s.sq * 18) * .5; m.scale.set(1 + (1 - k) * .3, k, 1); } else if (s.crumble) { const c = s.ct; m.visible = c < 1.5; m.position.y = s.y + s.h - (c > .75 ? (c - .75) ** 2 * 14 : 0); m.rotation.z = c > 0 && c < .75 ? Math.sin(c * 60) * .04 : 0; if (c === 0) m.scale.setScalar(damp(m.scale.x, 1, 8, dt)); else if (c > 1.5) m.scale.setScalar(.01); } }
  }
}

// ---------- からだの動き（主人公） ----------
const RUN = 5.3, GRAV = 32, JUMP = 11.8, HW = .23, HH = .88;
const newBody = (x, y) => ({ x, y, vx: 0, vy: 0, on: false, coy: 0, buf: 0, air: 0, ride: null, gl: false, face: 1, ev: 0 });
// inp: {l,r,jump(押した瞬間),hold}  ab: {dj 二段ジャンプ, gl かっくう}  返り値は起きたこと
function stepBody(p, inp, dt, W, ab) {
  let ev = ''; const S = W.S, dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  if (dir) p.face = dir; p.vx = p.lock > 0 ? p.vx : damp(p.vx, dir * RUN * (inp.slow || 1), p.on ? 16 : 9, dt); if (p.lock > 0) p.lock -= dt; if (!dir && Math.abs(p.vx) < .05) p.vx = 0;
  p.buf = inp.jump ? .13 : p.buf - dt; p.coy = p.on ? .1 : p.coy - dt;
  if (p.buf > 0) { if (p.coy > 0) { p.vy = JUMP; p.buf = 0; p.coy = 0; p.on = false; p.ride = null; p.air = 0; p.cut = 1; ev = 'jump'; } else if (ab.dj && !p.air) { p.vy = JUMP * .92; p.buf = 0; p.air = 1; p.cut = 1; ev = 'jump2'; } }
  if (!inp.hold && p.vy > 3 && p.cut) p.vy = damp(p.vy, 3, 22, dt); if (p.vy <= 0) p.cut = 0;
  p.vy -= GRAV * dt * (p.vy < 0 ? 1.12 : 1); let wind = false; for (const w of W.winds) if (p.x > w.x - .1 && p.x < w.x + w.w + .1 && p.y > w.y - .2 && p.y < w.y + w.h) wind = true;
  p.gl = !!(ab.gl && inp.hold && !p.on && p.vy < 0); if (p.gl) { if (wind) p.vy = Math.min(p.vy + 90 * dt, 7.5); else p.vy = Math.max(p.vy, -2.1); } else if (wind && ab.gl && inp.hold && !p.on) p.vy = Math.min(p.vy + 60 * dt, 7.5); if (p.gl || (wind && inp.hold && ab.gl)) p.cut = 0;
  p.vy = Math.max(p.vy, -17);
  if (p.ride) { p.x += p.ride.dx; p.y += p.ride.dy; }
  // よこ
  let nx = p.x + p.vx * dt; for (const s of S) { if (s.one || s.off || s.open) continue; if (p.y + HH > s.y + .01 && p.y < s.y + s.h - .03) { if (p.x + HW <= s.x + .02 && nx + HW > s.x) { nx = s.x - HW; p.vx = 0; } else if (p.x - HW >= s.x + s.w - .02 && nx - HW < s.x + s.w) { nx = s.x + s.w + HW; p.vx = 0; } } } p.x = clamp(nx, W.x0 + .4, W.x1 - .4);
  // たて
  const was = p.on; let ny = p.y + p.vy * dt; p.on = false; let ride = null;
  for (const s of S) { if (s.off || s.open || p.x + HW * .85 <= s.x || p.x - HW * .85 >= s.x + s.w) continue; const top = s.y + s.h; if (p.vy <= 0 && p.y >= top - .06 - Math.max(0, s.dy) && ny <= top) { if (s.bounce) { ny = top; p.vy = s.bounce; p.air = 0; p.cut = 0; ev = 'bounce'; s.sq = 1; continue; } if (ev !== 'bounce') { ny = top; ride = s; p.on = true; } } else if (!s.one && p.vy > 0 && p.y + HH <= s.y + .05 && ny + HH > s.y) { ny = s.y - HH; p.vy = 0; } }
  if (p.on) { if (!was && p.vy < -5) ev = ev || 'land'; p.vy = 0; p.air = 0; if (ride.crumble && !ride.ct) ride.ct = .001; } p.ride = p.on && ride.mv ? ride : null; p.y = ny;
  for (const h of W.hz) if (p.x + .16 > h.x && p.x - .16 < h.x + h.w && p.y < h.y + h.h && p.y + .3 > h.y) ev = 'tack'; if (p.y < W.def.pit) ev = 'pit'; return ev;
}
