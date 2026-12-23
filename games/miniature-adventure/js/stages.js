// 3つのステージ: 光・ゆか・遠くの部屋・配置
'use strict';

// ---------- 遠くの部屋の家具 ----------
const ROOM = {
  wall(b, x0, x1, z, col, trim, stripe) { const L = x1 - x0; b.add(new T.PlaneGeometry(L, 44, 1, 1), col, { p: [(x0 + x1) / 2, 6, z], m: 'matte', sh: 0 }); if (stripe) for (let x = x0; x < x1; x += 2.6) b.add(G.box(1.1, 44, .04, .01, 1), stripe, { p: [x + .5, 6, z + .02], m: 'matte', sh: 0 }); },
  bookcase(b, x, y, z, w, h, n) { b.add(G.box(w, h, .3, .05), '#5e3a26', { p: [x, y + h / 2, z - 1], m: 'matte' }); for (const s of [-1, 1]) b.add(G.box(.35, h, 2.4, .06), '#8a5836', { p: [x + s * w / 2, y + h / 2, z], m: 'matte' }); const r = rng(x * 7 + n * 13 | 0); for (let i = 0; i <= n; i++) { const yy = y + i * h / n; b.add(G.box(w, .3, 2.4, .06), '#8a5836', { p: [x, yy, z], m: 'matte' }); if (i === n) break; let q = x - w / 2 + .3; while (q < x + w / 2 - 1) { const t = .35 + r() * .5, hh = h / n * (.6 + r() * .22), lean = r() < .1 ? .16 : 0; if (r() < .13) { q += 1; if (r() < .6) b.add(G.sph(.5), BRICK[r() * 6 | 0], { p: [q - .4, yy + .65, z + .3], m: 'gloss' }); q += .3; continue; } b.add(G.box(t, hh, 1.7, .05), BOOKC[r() * 7 | 0], { p: [q + t / 2, yy + hh / 2 + .15, z + .1], r: [0, 0, lean], m: 'matte' }); b.add(G.box(t * .5, hh * .2, .03, .01), '#f4e3bd', { p: [q + t / 2, yy + hh * .7, z + .97], m: 'matte' }); q += t + .04; } } },
  window(b, x, y, z, w, h, sky, sky2, night) {
    const g = new T.PlaneGeometry(w, h, 1, 10), a = new T.Color(sky2), c = new T.Color(sky); b.add(g, '#fff', { p: [x, y + h / 2, z], m: 'glow', sh: 0, fn: (q, v, d, t) => t.copy(a).lerp(c, v / h + .5) });
    if (night) { b.add(G.sph(1.25, 28, 20), '#fff3c9', { p: [x + w * .2, y + h * .7, z + .05], s: [1, 1, .04], m: 'glow', sh: 0 }); const r = rng(x | 0); for (let i = 0; i < 34; i++) b.add(G.sph(.04 + r() * .05, 6, 4), '#dfe9ff', { p: [x + (r() - .5) * w * .95, y + r() * h, z + .06], m: 'glow', sh: 0 }); }
    else { b.add(G.sph(1.6, 26, 18), '#fff2c0', { p: [x - w * .18, y + h * .32, z + .05], s: [1, 1, .04], m: 'glow', sh: 0 }); for (let i = 0; i < 7; i++) b.add(G.sph(1, 18, 12), '#ffc9a0', { p: [x + w * (.05 + i * .06), y + h * (.62 + Math.sin(i * 2) * .03), z + .04], s: [1.4, .5 + (i % 3) * .16, .03], m: 'glow', sh: 0 }); }
    for (const s of [-1, 0, 1]) b.add(G.box(.28, h + .4, .3, .05), '#fbf3e4', { p: [x + s * w / 2, y + h / 2, z + .2], m: 'gloss' }); for (const s of [0, .5, 1]) b.add(G.box(w + .5, .28, .3, .05), '#fbf3e4', { p: [x, y + h * s, z + .2], m: 'gloss' }); b.add(G.box(w + 1.4, .3, 1.3, .08), '#fbf3e4', { p: [x, y - .2, z + .6], m: 'gloss' });
    const cc = night ? '#4a5fa8' : '#e58a5e'; b.add(G.cyl(.12, .12, w + 5, 12), '#e8b84a', { p: [x, y + h + 1, z + 1], r: [0, 0, 1.571], m: 'metal' }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.add(G.cyl(.24, .32, h + 2.4, 12), cc, { p: [x + s * (w / 2 + .3 + i * .42), y + h / 2 - .2, z + .9 + (i % 2) * .2], m: 'felt' });
  },
  lamp(b, x, y, z, s = 1, c = '#e2a72e') { b.at(x, y, z, 0, s, b => { b.add(G.puck(1, .22, .08, 40), c, { m: 'gloss' }); b.add(G.cyl(.08, .08, 3.4, 12), '#dfe4ec', { p: [-.35, 1.8, 0], r: [0, 0, .22], m: 'metal' }); b.add(G.sph(.2), c, { p: [-.72, 3.45, 0], m: 'gloss' }); b.add(G.cyl(.08, .08, 3, 12), '#dfe4ec', { p: [.45, 4.3, 0], r: [0, 0, -.95], m: 'metal' }); b.add(G.sph(.2), c, { p: [1.65, 5.15, 0], m: 'gloss' }); b.at(1.9, 4.8, .1, [0, 0, .45], 1, b => { b.add(G.lathe([[.18, .5], [.4, .4], [.95, -.45], [.9, -.45], [.36, .34]], 34), c, { m: 'gloss' }); b.add(G.sph(.36, 18, 14), '#fff0b8', { p: [0, -.12, 0], m: 'glow' }); }); }); },
  penstand(b, x, y, z, s = 1, c = '#3f8f94') { b.at(x, y, z, 0, s, b => { b.add(G.lathe([[.001, 0], [.62, 0], [.68, .06], [.68, 1.7], [.6, 1.7], [.58, .3]], 36), c, { m: 'gloss' }); const r = rng(x | 0); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, q = r() * .3 + .1, h = 2.6 + r() * .9; b.at(Math.sin(a) * .28, .3, Math.cos(a) * .28, [Math.cos(a) * q * .6, 0, -Math.sin(a) * q], 1, b => { b.add(G.cyl(.12, .12, h, 6), BRICK[i % 6], { p: [0, h / 2, 0], m: 'gloss' }); b.add(G.cone(.12, .3, 6), '#f3d3a0', { p: [0, h + .15, 0], m: 'matte' }); b.add(G.cone(.045, .1, 8), BRICK[i % 6], { p: [0, h + .27, 0] }); }); } }); },
  globe(b, x, y, z, s = 1) { b.at(x, y, z, 0, s, b => { b.add(G.puck(.8, .2, .08, 34), '#7a4a2a', { m: 'gloss' }); b.add(G.cyl(.08, .08, .6), '#e8b84a', { p: [0, .45, 0], m: 'metal' }); b.add(G.sph(1.15, 40, 28), '#3f8fd0', { p: [0, 1.9, 0], m: 'gloss', sh: .1, fn: (q, v, d, t) => { if (noise(q * 2.2 + 5 + d, v * 2.4 + d * 1.6 + 9) > .56) t.set('#7dbb55'); } }); b.add(G.tor(1.3, .05, 40, 3.6), '#e8b84a', { p: [0, 1.9, 0], r: [0, 0, -1.4], m: 'metal' }); }); },
  frame(b, x, y, z, w, h, c) { b.add(G.box(w, h, .2, .06), '#a8703f', { p: [x, y, z], m: 'gloss' }); b.add(G.box(w - .5, h - .5, .1, .02), '#fdf4df', { p: [x, y, z + .1], m: 'matte' }); b.add(G.sph(w * .2, 20, 14), c, { p: [x - w * .12, y + h * .08, z + .15], s: [1, 1, .06], m: 'matte' }); b.add(G.poly([[-w * .3, -h * .28], [-.02, h * .02], [w * .08, -h * .08], [w * .2, h * .08], [w * .34, -h * .28]], .04, .01), '#4c8f7a', { p: [x, y, z + .17], m: 'matte' }); },
  bed(b, x0, x1) { b.add(G.box(x1 - x0, 1.6, 9, .3), '#7d4f33', { p: [(x0 + x1) / 2, 12.5, -4], m: 'matte' }); for (let x = x0 + 2; x < x1; x += 3) b.add(G.box(1.8, .4, 9, .1), '#5e3a26', { p: [x, 11.6, -4], m: 'matte' }); for (let x = x0 + 1; x < x1; x += 24) b.add(G.box(1.5, 18, 1.5, .3), '#6b4229', { p: [x, 3, -9], m: 'matte' }); },
  toybox(b, x, y, z, s = 1) { b.at(x, y, z, -.2, s, b => { b.add(G.box(5, 3, 3, .15), '#3d8fc0', { p: [0, 1.5, 0], m: 'gloss' }); b.add(G.box(5.2, .3, 3.2, .1), '#f7f4ea', { p: [0, 3, 0], m: 'gloss' }); b.add(G.star(.8, .12), '#ffcf33', { p: [0, 1.5, 1.55], m: 'gloss' }); b.add(G.sph(1.1, 26, 18), '#e2452f', { p: [-1.2, 3.5, 0], m: 'gloss' }); b.add(G.box(1.4, 1.4, 1.4, .15), '#ffcf33', { p: [.6, 3.6, .2], r: [.3, .5, .4], m: 'gloss' }); b.add(G.cone(.7, 2, 20), '#3cab57', { p: [1.8, 4, -.2], r: [0, 0, -.3], m: 'gloss' }); }); },
  jar(b, x, y, z, s, c) { b.at(x, y, z, 0, s, b => { const r = rng(x * 9 | 0); for (let i = 0; i < 34; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * .55; b.add(G.sph(.19, 12, 8), c[i % c.length], { p: [Math.cos(a) * q, .24 + r() * 1.25, Math.sin(a) * q], m: 'gloss' }); } b.add(G.lathe([[.001, 0], [.75, .02], [.82, .15], [.82, 1.7], [.6, 1.95], [.6, 2.05]], 36), '#e4f6ff', { m: 'glass', sh: 0 }); b.add(G.puck(.68, .3, .06, 34), '#d8452f', { p: [0, 2, 0], m: 'gloss' }); }); },
  lights(b, x0, x1, y, z) { const n = Math.round((x1 - x0) / 1.5), c = ['#ffd66e', '#ff8f6b', '#8fe0ff', '#ffb3d1'], pts = []; for (let i = 0; i <= n; i++) { const x = x0 + i * (x1 - x0) / n, yy = y - Math.abs(Math.sin(i * .52)) * 1.1; pts.push([x, yy, z]); b.add(G.sph(.15, 12, 8), c[i % 4], { p: [x, yy - .16, z], s: [1, 1.25, 1], m: 'glow', sh: 0 }); b.add(G.cyl(.06, .06, .1, 8), '#2c3a4a', { p: [x, yy + .02, z] }); } b.add(G.tube(pts, .025, n * 4, 5), '#2c3a4a', { m: 'matte' }); },
  bear(b, x, y, z, s, c = '#c08a5a') { b.at(x, y, z, .2, s, b => { const F = { m: 'felt' }; b.add(G.sph(1), c, { p: [0, 1, 0], s: [1, 1.05, .9], ...F }); b.add(G.sph(.85), c, { p: [0, 2.5, .1], ...F }); for (const q of [-1, 1]) { b.add(G.sph(.32), c, { p: [q * .65, 3.15, 0], ...F }); b.add(G.sph(.4), c, { p: [q * .7, .35, .7], s: [1, 1, 1.4], ...F }); b.add(G.sph(.35), c, { p: [q * 1, 1.4, .3], s: [.8, 1.5, .8], ...F }); b.add(G.sph(.1), '#1a1216', { p: [q * .3, 2.65, .87], m: 'gloss' }); } b.add(G.sph(.36), '#f0d9b5', { p: [0, 2.3, .78], ...F }); b.add(G.sph(.12), '#2a1a1a', { p: [0, 2.42, 1.1], m: 'gloss' }); }); }
};

// 手前と奥にちらばる小物
function scatter(W, x0, x1, y, kind) {
  const r = rng(x0 * 17 + 3 | 0);
  for (let x = x0 + 1; x < x1 - 1; x += 2.2 + r() * 2.6) {
    const b = W.b(x), front = r() < .28, k = front && kind === 'shelf' ? .1 + (r() < .5 ? .5 : 0) : r(), z = front ? 2.1 + r() * .3 : -1.9 - r() * 1.3, a = r() * 3;
    if (kind === 'desk') { if (k < .28) PROP.clip(b, x, y, z, BRICK[r() * 6 | 0], a); else if (k < .5) PROP.eraser(b, x, y, z, BRICK[r() * 6 | 0], a); else if (k < .68) PROP.tack(b, x, y, z, BRICK[r() * 6 | 0]); else if (k < .84) b.at(x, y + .13, z, [0, a, 0], 1, b => { b.add(G.cyl(.12, .12, 1.5, 6), BRICK[r() * 6 | 0], { r: [0, 0, 1.571], m: 'gloss' }); b.add(G.cone(.12, .3, 6), '#f3d3a0', { p: [-.9, 0, 0], r: [0, 0, 1.571], m: 'matte' }); }); else b.at(x, y, z, a, 1, b => { for (let i = 0; i < 4; i++) b.add(G.box(.8, .035, .8, .01), ['#fff08a', '#ffb3c7', '#a8e6cf', '#fff08a'][i], { p: [0, .02 + i * .036, 0], r: [0, i * .07, 0], m: 'matte' }); }); }
    else if (kind === 'rug') { if (k < .35) PROP.marble(b, x, y + .06, z, .2 + r() * .13, BRICK[r() * 6 | 0]); else if (k < .65) b.at(0, .05, 0, 0, 1, b => PROP.block(b, x, y, 1.24, .5, BRICK[r() * 6 | 0], z, .62)); else if (k < .85) b.add(G.puck(.26, .07, .025), BRICK[r() * 6 | 0], { p: [x, y + .1, z], r: [.15, 0, .1], m: 'gloss' }); else b.at(x, y + .32, z, [a, a, a], 1, b => b.add(G.box(.5, .5, .5, .07), '#fbf6ea', { m: 'gloss' })); }
    else { if (k < .3) PROP.marble(b, x, y, z, .22, BRICK[r() * 6 | 0]); else if (k < .5) PROP.leaf(b, x, y, z < 0 ? z : -2, .7, '#3f8f4e'); else if (k < .75) b.add(G.star(.24, .07), ['#ffd66e', '#8fe0ff', '#ffb3d1'][r() * 3 | 0], { p: [x, y + .05, z], r: [1.571, 0, a], m: 'gloss' }); else b.at(x, y, z, a, 1, b => { b.add(G.lathe([[.001, 0], [.2, 0], [.12, .06], [.07, .3], [.16, .42], [.23, .62], [.19, .8], [.1, .9], [.001, .92]], 20), k < .88 ? '#fbf6ea' : '#33303c', { m: 'gloss' }); b.add(G.sph(.12), k < .88 ? '#fbf6ea' : '#33303c', { p: [0, .98, 0], m: 'gloss' }); }); }
  }
}

const STAGES = [
  // ============ 1. つくえの上（夕方） ============
  {
    id: 'desk', name: 'つくえの上', sub: '夕日の 文ぼうぐ通り', bgm: 'desk', len: 157, pit: -6, tint: '#e8893a', lv: 1,
    light: { sun: '#ffd9a0', sunI: 2.7, dir: [-6, 8, 7], rim: '#ff9f6b', rimI: 1.6, sky: '#ffe9cc', gnd: '#a5694a', hemi: .55, env: .48, fog: '#d99a6a', f0: 22, f1: 62, grade: [1.03, 1, .96] },
    floor(W, x0, x1, y) {
      for (let x = x0; x < x1 - .01; x += 14) { const e = Math.min(x1, x + 14), b = W.b(x + .1); woodTop(b, x, e, y, '#c98a52', -5.4, 3.1); }
      for (let x = x0 + .15; x < x1 - 1; x += 7) { const w = Math.min(6.85, x1 - .15 - x), b = W.b(x); b.add(G.box(w, 14, .3, .06), '#a96a3c', { p: [x + w / 2, y - 7.55, 2.75], m: 'matte', sh: .5 }); b.add(G.box(w - .7, 2, .2, .08), '#bd7a47', { p: [x + w / 2, y - 1.95, 2.87], m: 'matte' }); b.add(G.sph(.2), '#e8b84a', { p: [x + w / 2, y - 1.9, 3.1], m: 'metal' }); }
      for (const [x, s] of [[x0, 1], [x1, -1]]) W.b(x + s).add(G.box(.2, 14, 8.2, .05), '#9a5e34', { p: [x + s * .12, y - 7.5, -1.2], m: 'matte', sh: .5 });
      scatter(W, x0, x1, y, 'desk');
    },
    back(b, x0, x1) {
      ROOM.wall(b, x0, x1, -17, '#e9b98c', 0, '#e2ab7b');
      for (let x = x0 + 8, i = 0; x < x1; x += 21, i++) { if (i % 2 === 0) ROOM.window(b, x, -1, -16.4, 11, 12, '#ff9d6b', '#ffe2a0'); else { ROOM.bookcase(b, x, -9, -14, 13, 21, 5); } ROOM.frame(b, x + 10.3, 6.5, -16.6, 4, 4.6, '#f29a4a'); }
      for (let x = x0 + 6, i = 0; x < x1; x += 12.5, i++) [() => ROOM.lamp(b, x, 0, -4.2, 1.15), () => ROOM.penstand(b, x, 0, -4, 1.1), () => ROOM.globe(b, x, 0, -4.1, 1.15), () => PROP.leaf(b, x, 0, -4.1, 1.7), () => ROOM.penstand(b, x, 0, -4, 1.2, '#d8574a')][i % 5]();
    },
    make(W) {
      W.ground(-4, 25, 0); W.e('sign', 4.4, 0, { t: 'move' }); W.beads(7, .5, 5); W.book(11, 0, 4.4, .55, 0); W.book(12.4, .55, 2.7, .55, 2); W.beads(12.6, 1.7, 4, .7, .5); W.e('sign', 17, 0, { t: 'hit' }); W.foe('keshi', 21, 0, 2);
      // 上の道
      W.ruler(18.8, 1.9, 4.4); W.beads(19.6, 2.6, 4, .8);
      W.beads(25, 1.4, 4, .8, .9); W.ground(28, 60, 0); W.pencil(31, 1.7, 3.6); W.pencil(35.6, 3.3, 3.6); W.e('sticker', 38, 4.1, { i: 0 }); W.foe('keshi', 35, 0, 2.4); W.e('capsule', 41.5, 0, { id: 'penta' });
      // 上の道
      W.shelf(40.7, 3.7, 4); W.foe('keshi', 43, 3.7, 1.2); W.beads(41.3, 5, 4, .8);
      W.gate(48.5, 0, ['togarin', 'keshi']); W.brick(52.5, 0, 1.86, 1.24); W.mug(56, 0, 2.7, 2.75); W.beads(52.9, 1.9, 2, .8); W.beads(56.4, 3.4, 4, .65, .5);
      W.mover(61.3, 1.1, 2.4, 5, 0, 6); W.beads(62.5, 2.4, 6, .9, .8); W.ruler(69.9, 1.2, 2.8); W.ground(73, 96, 0);
      W.e('music', 75, 0); W.foe('clipper', 80, 0, 1.7);
      // 上の道
      W.shelf(77, 1.9, 4.4); W.beads(77.8, 2.6, 4, .8); W.e('sign', 82.6, 0, { t: 'spring' }); W.spring(84.4, 0); W.beads(85.1, 2, 4, 0); W.books(87, 0, 3.4, 4.1); W.shelf(91.6, 5.5, 4.2); W.e('capsule', 94.2, 5.5, { id: 'moko' }); W.beads(92, 6, 2, .7); W.e('candy', 93, 0);
      W.cookie(97.4, .6); W.cookie(100.2, 1.2); W.cookie(103, 1); W.e('sticker', 101, 3.7, { i: 1 }); W.beads(97.8, 1.4, 1); W.beads(103.7, 1.9, 1); W.ground(106, 162, 0);
      W.tacks(110, 0, 4); W.can(113, 0, 1.9, 1.8); W.tacks(116, 0, 3); W.beads(110, 1.9, 4, .6, .5); W.foe(['togarin', 'keshi'], 121, 0, 2); W.pencil(121.5, 1.8, 3); W.pencil(125.6, 3.5, 3.4); W.e('sticker', 127.6, 4.4, { i: 2 }); W.beads(122, 2.4, 4, .6);
      W.gate(134, 0, ['clipper', 'togarin', 'keshi']); W.e('music', 138.5, 0); W.e('candy', 141, 0);
      // 上の道
      W.ruler(140.6, 1.9, 3.8); W.beads(141.2, 2.6, 4, .8); W.deco(139, b => PROP.books(b, 142.2, 0, 2.8, 3.4, 0, -2.6)); W.e('boss', 151, 0, { list: ['wani'] });
    }
  },
  // ============ 2. ベッドの下（夜の手前） ============
  {
    id: 'floor', name: 'ベッドの下', sub: 'ほこりの まよい道', bgm: 'floor', len: 169, pit: -6, tint: '#5a78c9', lv: 7,
    light: { sun: '#ffd2a0', sunI: 2.7, dir: [-7, 6, 8], rim: '#6fa0ff', rimI: 2.4, sky: '#a9b8ff', gnd: '#5a4a6a', hemi: .7, env: .42, fog: '#3c3a66', f0: 17, f1: 52, grade: [.98, .99, 1.06], exp: 1.06 },
    floor(W, x0, x1, y) {
      const L = x1 - x0; for (let x = x0; x < x1 - .01; x += 14) { const e = Math.min(x1, x + 14), b = W.b(x + .1); b.add(G.box(e - x, .5, 8.6, .02, 1), '#8c3f55', { p: [(x + e) / 2, y - .3, -1.2], m: 'felt', sh: .4 }); b.add(G.box(e - x, 14, 8.2, .02, 1), '#6b4a3a', { p: [(x + e) / 2, y - 7.6, -1.2], m: 'matte', sh: .6 }); for (let q = x; q < e - .5; q += 1.4) b.add(G.box(1.36, 1.1, .1, .03), '#80573f', { p: [q + .7, y - 1.4, 2.92], m: 'matte' }); }
      // じゅうたん: もようを色でぬった土台に、同じ色の毛を びっしり生やす
      const pat = (x, z, c) => { const e = Math.abs(((x + 400) % 6) - 3) / 3 + Math.abs(z + .2) / 2.6, bd = Math.abs(z - 2.3) < .16 || Math.abs(z + 2.8) < .16; return c.set(bd ? '#f0cf86' : e < .5 ? '#f0d6a4' : e < .75 ? '#2f7f86' : e < .85 ? '#f0cf86' : '#9c3350'); };
      for (let x = x0; x < x1 - .01; x += 14) {
        const e = Math.min(x1, x + 14), q = e - x; W.b(x + .1).add(new T.PlaneGeometry(q, 8.5, Math.ceil(q * 7), 60).rotateX(-Math.PI / 2), '#fff', { p: [(x + e) / 2, y - .04, -1.2], m: 'matte', sh: 0, fn: (a, b, d, t) => pat(a + (x + e) / 2, d - 1.2, t).multiplyScalar(.62) });
        const n = Math.round(q * 230), g = new T.ConeGeometry(.045, .15, 4, 1, true); g.translate(0, .03, 0); const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 1 }), n), o = new T.Object3D(), c = new T.Color(), r = rng(x + 99); m.material.userData.own = true;
        for (let i = 0; i < n; i++) { const px = x + .03 + r() * (q - .06), z = 3.02 - Math.pow(r(), 1.3) * 7.4; o.position.set(px, y - .06, z); o.rotation.set((r() - .5) * .9, r() * 3, (r() - .5) * .9); o.scale.setScalar(.75 + r() * .6); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, pat(px, z, c).multiplyScalar(.72 + r() * .4)); }
        m.receiveShadow = true; m.computeBoundingSphere(); W.group.add(m);
      }
      scatter(W, x0, x1, y, 'rug');
    },
    back(b, x0, x1) {
      ROOM.wall(b, x0, x1, -17, '#5d5f96', 0, '#565889'); b.add(G.box(x1 - x0, 1.8, .4, .1), '#c9c4dc', { p: [(x0 + x1) / 2, .2, -16.7], m: 'matte' }); b.add(G.box(x1 - x0, .4, 12, .02, 1), '#4a3a4a', { p: [(x0 + x1) / 2, -1, -11.5], m: 'matte' }); ROOM.bed(b, x0, x1);
      for (let x = x0 + 5, i = 0; x < x1; x += 15, i++) [() => ROOM.toybox(b, x, -.8, -10, 1.2), () => ROOM.bear(b, x, -.8, -9, 1.35), () => { b.add(G.box(5, 3.2, 3.4, .1), '#b98a5a', { p: [x, .8, -10], m: 'matte' }); b.add(G.box(5.2, .2, 3.5, .06), '#e8d3a0', { p: [x, 2.4, -10], m: 'matte' }); }, () => { for (let k = 0; k < 6; k++) b.add(G.box(2.2, 1.1, 2.2, .06), BRICK[k], { p: [x + (k % 3 - 1) * 2.2 + (k > 2 ? .6 : 0), -.3 + (k / 3 | 0) * 1.1, -8.6], m: 'gloss' }); }, () => ROOM.bear(b, x, -.8, -10, 1.1, '#d98aa0')][i % 5]();
    },
    make(W) {
      W.ground(-4, 22, 0); W.e('sign', 4.4, 0, { t: 'dj' }); W.beads(7, .5, 4); W.foe('hokori', 11.5, 0, 2);
      // 上の道
      W.shelf(8.4, 2.7, 4.6, '#8a5836'); W.foe('hokori', 11, 2.7, 1.4); W.beads(9, 4, 4, .8); W.brick(16, 0, 1.86, 3.1); W.beads(15.4, 2, 3, 0, 0); W.beads(16.4, 3.9, 2, .9); W.beads(22.4, 1.8, 6, .9, 1.4);
      W.ground(27.5, 58.5, 0); W.foe('sock', 33, 0, 2.2);
      // 上の道
      W.pencil(30, 2.7, 3.6); W.beads(30.6, 3.4, 4, .7); W.pencil(45, 3.2, 3.2); W.beads(45.4, 3.9, 3, .8); W.spring(37.4, 0, 1.7, 17.5, true); W.shelf(40, 5.7, 4.4, '#8a5836'); W.e('sticker', 43, 6.6, { i: 0 }); W.beads(40.4, 6.2, 3, .7); W.e('capsule', 45, 0, { id: 'gao' }); W.gate(51.5, 0, ['sock', 'hokori']); W.carton(54.6, 0, 3, 2.8); W.beads(55, 3.5, 4, .7, .4);
      W.mover(59.4, 1.4, 2.2, 0, 3.4, 5.5); W.shelf(63.2, 4.6, 3.4, '#8a5836'); W.foe('hokori', 65, 4.6, .9); W.cookie(68.2, 4); W.cookie(71.2, 3.2); W.cookie(74.1, 2.4); W.beads(68.9, 5, 3, 2.9);
      W.ground(77, 105, 0); W.e('music', 79, 0); W.foe('dice', 84, 0, 2);
      // 上の道
      W.shelf(80.6, 2.7, 4.4, '#8a5836'); W.foe('hokori', 83, 2.7, 1.4); W.pencil(86, 4.6, 3.2); W.beads(86.6, 5.3, 3, .8); W.tacks(88.2, 0, 5); W.tape(91.5, 0, 2.4, 1.15); W.tacks(94.8, 0, 5); W.pencil(90.6, 3.5, 3.2); W.pencil(95, 6, 3.2); W.shelf(99, 8.5, 3.6, '#8a5836'); W.e('capsule', 101.2, 8.5, { id: 'kage' }); W.beads(91.6, 4.2, 3, .6); W.beads(96, 6.7, 3, .6); W.foe('chui', 101, 0, 2.6);
      W.mover(106.6, .5, 2.2, 3.2, 0, 4.4); W.beads(107, 2, 5, .9, .6); W.ground(112.5, 174, 0); W.foe(['chui', 'hokori'], 117, 0, 2);
      // 上の道
      W.shelf(114.4, 2.7, 4.8, '#8a5836'); W.foe('sock', 117, 2.7, 1.5); W.beads(115, 4.1, 4, .9); W.gate(124, 0, ['dice', 'sock', 'hokori']); W.e('candy', 126, 0);
      W.books(128.4, 0, 2.6, 3.2); W.spring(132, 0, 1.7, 17.5, true); W.shelf(134.8, 5.8, 5.4, '#8a5836'); W.e('sticker', 139, 6.7, { i: 1 }); W.beads(135.2, 6.3, 4, .7); W.foe(['dice', 'chui'], 142, 0, 2.4); W.pencil(145.4, 3.2, 3.2); W.e('sticker', 147, 6.6, { i: 2 }); W.tacks(147.4, 0, 4);
      W.e('music', 151.5, 0); W.e('candy', 154, 0);
      // 上の道
      W.shelf(141, 3, 3.4, '#8a5836'); W.beads(141.5, 3.7, 3, .9); W.shelf(153, 2.7, 3.8, '#8a5836'); W.beads(153.5, 3.4, 4, .8); W.e('boss', 163, 0, { list: ['sucker', 'hokori'] });
    }
  },
  // ============ 3. まどべのたな（月夜） ============
  {
    id: 'shelf', name: 'まどべのたな', sub: '月と まめでんきゅうの夜', bgm: 'night', len: 184, pit: -7, tint: '#6a4fb0', lv: 13,
    light: { sun: '#cfe0ff', sunI: 2.5, dir: [5, 9, 7], rim: '#ffb46b', rimI: 2.6, sky: '#94a8ff', gnd: '#6a4a5a', hemi: .75, env: .5, fog: '#26305f', f0: 18, f1: 60, grade: [.97, .99, 1.07], exp: 1.12 },
    floor(W, x0, x1, y) {
      for (let x = x0; x < x1 - .01; x += 14) { const e = Math.min(x1, x + 14), b = W.b(x + .1); woodTop(b, x, e, y, '#8f6a58', -4.6, 2.5, 2.4, .6); b.add(G.box(e - x, .14, .12, .04), '#e8b84a', { p: [(x + e) / 2, y - .3, 2.55], m: 'metal' }); const cl = ['#e9e2f5', '#cfd9f5']; for (let q = x, i = 0; q < e - .1; q += .7, i++) b.add(G.sph(.36, 14, 10), cl[i % 2], { p: [Math.min(q + .35, e - .3), y - .66, 2.3], s: [1, 1.1, .3], m: 'felt' }); b.add(G.box(e - x - .3, 13, .3, .05), '#5c4356', { p: [(x + e) / 2, y - 7.2, -1.5], m: 'matte', sh: .5 }); }
      for (const x of [x0 + .5, x1 - .5]) W.b(x).add(G.box(.5, 14, 5.6, .1), '#7a5a4c', { p: [x, y - 7.6, -1.1], m: 'matte', sh: .5 });
      W.def.li = 1; ROOM.lights(W.b(x0 + 1), x0 + .5, Math.min(x1 - .5, x0 + 40), y + 6.4, -3.4); if (x1 - x0 > 41) ROOM.lights(W.b(x0 + 41), x0 + 40, x1 - .5, y + 6.4, -3.4); scatter(W, x0, x1, y, 'shelf');
    },
    back(b, x0, x1) {
      ROOM.wall(b, x0, x1, -17, '#3b437c', 0, '#434b88');
      for (let x = x0 + 9, i = 0; x < x1; x += 24, i++) { ROOM.window(b, x, 0, -16.3, 13, 13, '#141c4a', '#4a5fae', true); ROOM.frame(b, x + 12, 8, -16.6, 3.8, 4.6, '#ffd66e'); }
      for (let x = x0 + 4, i = 0; x < x1; x += 10.5, i++) { b.add(G.box(5, .3, 2.6, .08), '#7a5a4c', { p: [x, -.2, -7.6], m: 'matte' }); [() => ROOM.jar(b, x, 0, -7.4, 1.3, ['#ff8f6b', '#ffd66e', '#8fe0ff', '#ffb3d1']), () => PROP.leaf(b, x, 0, -7.4, 1.6, '#3a8a72'), () => ROOM.lamp(b, x, 0, -7.6, .95, '#c9566b'), () => ROOM.jar(b, x, 0, -7.4, 1.15, ['#7fe0a8', '#fff3c9', '#b99cff']), () => ROOM.bear(b, x, 0, -7.4, .85, '#e6d2b8')][i % 5](); }
    },
    make(W) {
      W.ground(-4, 18, 0); W.e('sign', 4.4, 0, { t: 'glide' }); W.beads(7, .5, 4); W.foe('pikari', 12, 0, 2);
      // 上の道
      W.shelf(8, 2.7, 4.2); W.ruler(13, 4.6, 3.6); W.beads(8.6, 3.4, 4, .8); W.beads(13.6, 5.3, 3, .9); W.beads(18.8, 3.4, 9, .95, .4); W.ground(27, 51, 0); W.wind(31, 0, 2, 8.6); W.beads(32, 2, 6, 0); W.shelf(34.4, 7.3, 4.4); W.e('sticker', 37.6, 8.2, { i: 0 }); W.e('candy', 35.4, 7.3); W.foe('daruma', 38, 0, 2);
      // 上の道
      W.shelf(36.8, 2.8, 5.2); W.foe('dice', 39.6, 2.8, 1.7); W.beads(37.4, 4.3, 5, .9); W.pencil(43, 5, 3.4); W.e('candy', 44.6, 5); W.e('capsule', 42.5, 0, { id: 'mimi' }); W.gate(48.5, 0, ['pikari', 'daruma']);
      W.can(56.6, -2.4, 2.4, 1.4, '#2f7fd6'); W.wind(56.7, -1, 2.2, 8.5); W.beads(57.8, 1.6, 6, 0); W.beads(60, 7, 6, 1, .3); W.ground(67, 90, 4); W.e('music', 69, 4); W.foe(['chui', 'pikari'], 74, 4, 2);
      // 上の道
      W.shelf(70.8, 6.7, 4.6); W.foe('chui', 73, 6.7, 1.5); W.beads(71.4, 8.1, 4, .9); W.shelf(81.8, 7.4, 4.6); W.beads(82.4, 8.1, 4, .9); W.books(77.6, 4, 2.6, 3.1); W.beads(78, 7.9, 3, .8); W.tacks(81.6, 4, 6); W.foe(['dice', 'daruma'], 87, 4, 1.6);
      W.cookie(92.4, 4.6); W.cookie(96, 5.2); W.cookie(99.6, 5.2); W.e('sticker', 96.7, 8.9, { i: 1 }); W.beads(93.1, 5.5, 1); W.beads(100.3, 6.1, 1); W.mover(103, 4, 2.2, 0, 2.6, 5); W.ground(107, 131, 6); W.wind(109.6, 6, 2, 8.8); W.beads(110.6, 8, 6, 0); W.shelf(113, 13.4, 4.4); W.e('capsule', 115.8, 13.4, { id: 'buriki' }); W.foe('daruma', 117, 6, 2);
      // 上の道
      W.shelf(117.6, 8.8, 4.6); W.foe('dice', 120, 8.8, 1.4); W.beads(118.2, 10.2, 4, .9); W.gate(126, 6, ['daruma', 'pikari', 'dice']);
      W.beads(131, 7.4, 4, .9, .5); W.ground(135, 190, 2); W.e('music', 137, 2); W.foe(['togarin', 'clipper'], 143, 2, 2);
      // 上の道
      W.shelf(139.6, 4.7, 4.6); W.foe('togarin', 142, 4.7, 1.4); W.pencil(145.4, 6.7, 3.4); W.beads(146, 7.4, 3, .9); W.tacks(147.4, 2, 5); W.brick(151, 2, 1.86, 3.1); W.pencil(154.6, 6, 3.4); W.e('sticker', 156.4, 9.4, { i: 2 }); W.beads(155, 6.7, 4, .7); W.foe(['pikari', 'pikari'], 159.5, 2, 2.2);
      // 上の道
      W.shelf(160.2, 4.8, 4.4); W.beads(160.8, 5.5, 4, .9); W.ruler(169, 4.6, 3.4); W.beads(169.4, 5.3, 3, .9);
      W.e('music', 166, 2); W.e('candy', 168.5, 2); W.e('boss', 178, 2, { list: ['jiriri'] });
    }
  }
];
