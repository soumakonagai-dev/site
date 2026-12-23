// フィギュア: 主人公・仲間・敵・ボスの形と動き。正面は +z、せの高さは主人公でおよそ 1
'use strict';

// ---------- 顔（印刷した目） ----------
function drawFace(x, S, o, mood) {
  x.clearRect(0, 0, S, S); x.lineCap = 'round'; x.lineJoin = 'round';
  const ey = S * (o.ey || .5), dx = S * (o.dx || .2), w = S * (o.w || .085), h = S * (o.h || .135), ink = o.ink || '#2b1a1a';
  const L = (p, lw, c) => { x.strokeStyle = c || ink; x.lineWidth = S * lw; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); };
  if (o.blush) for (const s of [-1, 1]) { const g = x.createRadialGradient(S / 2 + s * dx * 1.35, ey + h * 1.35, 0, S / 2 + s * dx * 1.35, ey + h * 1.35, S * .085); g.addColorStop(0, o.blush); g.addColorStop(1, 'rgba(255,120,110,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
  for (const s of [-1, 1]) {
    const cx = S / 2 + s * dx;
    if (mood === 'hurt') { const q = w * .95; L([[cx - s * q, ey - q * .8], [cx + s * q * .5, ey], [cx - s * q, ey + q * .8]], .022); }
    else if (mood === 'win') { x.strokeStyle = ink; x.lineWidth = S * .024; x.beginPath(); x.arc(cx, ey + h * .35, w * 1.05, Math.PI * 1.12, Math.PI * 1.88); x.stroke(); }
    else {
      x.save(); x.beginPath(); x.ellipse(cx, ey, w, h, 0, 0, 7); x.fillStyle = '#fffdf8'; x.fill(); x.clip();
      const g = x.createLinearGradient(0, ey - h, 0, ey + h); g.addColorStop(0, ink); g.addColorStop(.4, o.eye); g.addColorStop(1, o.eye2); x.fillStyle = g; x.beginPath(); x.ellipse(cx - s * w * .08, ey + h * .06, w * .84, h * .92, 0, 0, 7); x.fill();
      x.fillStyle = ink; x.beginPath(); x.ellipse(cx - s * w * .08, ey + h * .04, w * .4, h * .5, 0, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx - w * .32, ey - h * .42, w * .32, h * .26, -.3, 0, 7); x.fill(); x.beginPath(); x.arc(cx + w * .34, ey + h * .5, w * .15, 0, 7); x.fill(); x.restore();
      x.strokeStyle = ink; x.lineWidth = S * .025; x.beginPath(); x.ellipse(cx, ey + h * .1, w * 1.12, h * 1.13, 0, Math.PI * 1.12, Math.PI * 1.88); x.stroke();
      L([[cx + s * w * 1.0, ey - h * .5], [cx + s * w * 1.45, ey - h * .72]], .02);
      const by = ey - h * 1.75, t = mood === 'atk' ? .5 : -.1; L([[cx - s * w * .9, by + h * t], [cx + s * w * .9, by - h * t * .6]], .021, o.brow || ink);
    }
  }
  if (o.mouth !== false) {
    const my = ey + h * 1.75; x.fillStyle = '#a63a38';
    if (mood === 'atk') { x.beginPath(); x.moveTo(S / 2 - S * .055, my - S * .02); x.quadraticCurveTo(S / 2, my, S / 2 + S * .055, my - S * .02); x.quadraticCurveTo(S / 2 + S * .03, my + S * .075, S / 2, my + S * .07); x.quadraticCurveTo(S / 2 - S * .03, my + S * .075, S / 2 - S * .055, my - S * .02); x.fill(); }
    else if (mood === 'win') { x.beginPath(); x.arc(S / 2, my - S * .02, S * .062, 0, Math.PI); x.fill(); }
    else if (mood === 'hurt') L([[S / 2 - S * .045, my + S * .012], [S / 2 - S * .015, my - S * .012], [S / 2 + S * .015, my + S * .012], [S / 2 + S * .045, my - S * .012]], .015);
    else { x.strokeStyle = '#8c3b36'; x.lineWidth = S * .015; x.beginPath(); x.arc(S / 2, my - S * .035, S * .045, .5, Math.PI - .5); x.stroke(); }
  }
  if (o.extra) o.extra(x, S);
}
const faceCache = {};
function faceMats(key, o) {
  if (!faceCache[key]) { faceCache[key] = {}; for (const m of ['', 'atk', 'hurt', 'win']) faceCache[key][m] = new T.MeshPhysicalMaterial({ map: cvTex(256, 256, (x, S) => drawFace(x, S, o, m)), transparent: true, roughness: .4, clearcoat: .5, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }); }
  return faceCache[key];
}
function facePatch(r, s = [1, 1, 1], a = .95) { const g = new T.SphereGeometry(r * 1.004, 24, 18, Math.PI / 2 - a, a * 2, Math.PI / 2 - a * .86, a * 1.72); g.scale(...s); return g; }

// ---------- 組み立て ----------
// parts: {名前: [親, x,y,z, (b)=>形]}
function makeFig(def, o = {}) {
  const root = new T.Group(), tilt = new T.Group(); root.add(tilt);
  const f = { root, tilt, p: { tilt }, h: 1, w: .5, st: 'idle', t: Math.random() * 3, stT: 0, kind: 'biped', yaw: 0, ry: 0, base0: {}, mats: null, def };
  def(f, (name, par, x, y, z, fn) => { const g = build(fn); g.position.set(x, y, z); (f.p[par] || tilt).add(g); f.p[name] = g; f.base0[name] = { x, y, z }; return g; });
  if (o.star) f.stars = o.star;
  f.root.traverse(m => { if (m.isMesh) m.frustumCulled = false; });
  return f;
}
function addFace(f, key, o, r, s, par, x, y, z, a) { const ms = faceMats(key, o), m = new T.Mesh(facePatch(r, s, a), ms['']); m.position.set(x, y, z); m.renderOrder = 2; f.p[par].add(m); f.face = m; f.mats = ms; }
function mood(f, m) { if (f.mats) f.face.material = f.mats[m] || f.mats['']; if (f.eyes) f.eyes.scale.y = m === 'hurt' ? .25 : 1; }
// 黒ビーズの目
function beads(f, par, x, y, z, dx, r, tint = '#120d14') { const g = build(b => { for (const s of [-1, 1]) { b.add(G.sph(r, 16, 12), tint, { p: [s * dx, 0, 0], s: [.85, 1.1, .6], m: 'gloss', sh: 0 }); b.add(G.sph(r * .3, 8, 6), '#fff', { p: [s * dx - r * .28, r * .45, r * .5], m: 'glow' }); } }); g.position.set(x, y, z); f.p[par].add(g); f.eyes = g; }

const SK = '#ffd9bd';
// ちびキャラのからだ（主人公・ニンジャ・まじょで共通）
function chibi(f, P, o) {
  P('body', '', 0, .17, 0, b => {
    b.add(G.lathe([[.001, 0], [.1, 0], [.135, .03], [.14, .1], [.115, .2], [.075, .275], [.001, .29]]), o.top, { s: [1, 1, .86] });
    if (o.body) o.body(b);
  });
  P('head', 'body', 0, .27, 0, b => {
    b.add(G.sph(.27, 36, 26), o.skin || SK, { p: [0, .2, 0], s: [1, .92, .95], c2: '#f7b99b', sh: .05 });
    for (const s of [-1, 1]) if (!o.noEar) b.add(G.sph(.05), o.skin || SK, { p: [s * .262, .165, 0], s: [.55, 1, .8] });
    o.hair(b);
  });
  for (const [n, s] of [['armL', 1], ['armR', -1]]) P(n, 'body', s * .115, .215, 0, b => {
    b.add(G.cap(.042, .1), o.sleeve || o.top, { p: [s * .03, -.06, 0], r: [0, 0, s * .35] });
    b.add(G.sph(.047, 14, 10), o.hand || o.skin || SK, { p: [s * .062, -.15, .005] });
    if (o.cuff) b.add(G.tor(.04, .014, 16), o.cuff, { p: [s * .054, -.12, 0], r: [Math.PI / 2, s * .35, 0] });
    if (n === 'armR' && o.weapon) b.at(s * .062, -.15, .01, [0, 0, 0], 1, o.weapon);
    if (n === 'armL' && o.shield) b.at(s * .075, -.13, .01, [0, 0, 0], 1, o.shield);
  });
  for (const [n, s] of [['legL', 1], ['legR', -1]]) P(n, '', s * .064, .2, 0, b => {
    b.add(G.cap(.05, .07), o.leg, { p: [0, -.07, 0] });
    b.add(G.sph(.066, 16, 12), o.shoe, { p: [0, -.155, .022], s: [.95, .68, 1.3] });
    b.add(G.puck(.06, .024, .01, 18), o.sole || '#efe6d8', { p: [0, -.2, .022], s: [1, 1, 1.32] });
  });
}
function tufts(b, col, list) { for (const [x, y, z, rx, ry, rz, r, h] of list) b.add(G.drop(r, h, 10), col, { p: [x, y, z], r: [rx, ry, rz], s: [1, 1, .62], sh: .28 }); }

const FIG = {
  // ===== 主人公: 指ぬきのかぶとに、えんぴつの剣、ボタンの盾、ハンカチのマント =====
  haru(f, P) {
    chibi(f, P, {
      top: '#4f9bd8', leg: '#33507e', shoe: '#c8452f', cuff: '#fff4df',
      body: b => {
        b.add(G.tor(.128, .02, 26), '#7a4526', { p: [0, .06, 0], r: [Math.PI / 2, 0, 0], s: [1, .87, 1] }); b.add(G.box(.05, .045, .02, .01), '#e9c04e', { p: [0, .06, .118], m: 'metal' });
        for (let i = 0; i < 7; i++) { const a = -1 + i * .34, y = .1 + (i % 3) * .05; b.add(G.star(.018, .004), '#fff2ac', { p: [Math.sin(a) * .128, y, Math.cos(a) * .108], r: [0, a, 0], sh: 0 }); }
        b.add(G.tor(.085, .03, 24), '#e2452f', { p: [0, .262, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, .8] }); b.add(G.sph(.034, 14, 10), '#e2452f', { p: [.02, .245, .085] });
      },
      hair: b => {
        const h = '#8a4a26'; b.add(new T.SphereGeometry(.284, 30, 18, 0, 6.29, 0, 1.75), h, { p: [0, .205, -.012], r: [-.5, 0, 0], s: [1, .93, .97], sh: .3 });
        tufts(b, h, [[-.15, .36, .19, 2.75, .1, .35, .062, .19], [-.05, .385, .225, 2.8, 0, .14, .066, .2], [.055, .385, .225, 2.8, 0, -.18, .062, .17], [.15, .355, .19, 2.75, 0, -.38, .06, .19], [-.255, .29, .07, 3.1, 0, .06, .055, .22], [.255, .29, .07, 3.1, 0, -.06, .055, .22], [-.13, .13, -.22, 3.6, 0, .3, .07, .17], [0, .11, -.24, 3.7, 0, 0, .075, .17], [.13, .13, -.22, 3.6, 0, -.3, .07, .17]]);
        // 指ぬき
        b.at(0, .4, -.04, [-.16, 0, .07], 1, b => {
          b.add(G.lathe([[.21, 0], [.222, .012], [.218, .034], [.2, .042], [.194, .12], [.182, .2], [.168, .25], [.14, .283], [.08, .3], [.001, .305]], 40), '#d9dde6', { m: 'metal', sh: .1 });
          b.add(G.tor(.214, .014, 40), '#e8b64a', { p: [0, .02, 0], r: [Math.PI / 2, 0, 0], m: 'metal' });
          for (let j = 0; j < 6; j++) for (let i = 0; i < 22; i++) { const a = (i + j % 2 * .5) / 22 * 6.283, r = .1965 - j * .0042, y = .075 + j * .029; b.add(G.sph(.0085, 8, 6), '#6e7486', { p: [Math.sin(a) * r, y, Math.cos(a) * r], m: 'metal', sh: 0 }); }
        });
      },
      weapon: b => b.at(0, 0, 0, [1.25, 0, 0], 1, b => { // えんぴつの剣
        b.add(G.cyl(.03, .03, .42, 6), '#ffc02e', { p: [0, .27, 0], m: 'gloss', sh: 0 }); b.add(G.cone(.03, .085, 6), '#f3d3a0', { p: [0, .522, 0], m: 'matte' }); b.add(G.cone(.0115, .034, 8), '#26222c', { p: [0, .549, 0] });
        b.add(G.cyl(.032, .032, .05, 16), '#cfd4dc', { p: [0, .035, 0], m: 'metal' }); b.add(G.cyl(.03, .03, .055, 16), '#f08a92', { p: [0, -.015, 0], m: 'matte' });
        b.add(G.box(.15, .026, .045, .012), '#d8452f', { p: [0, .075, 0] });
      }),
      shield: b => b.at(.03, .0, .04, [0, .5, 0], 1, b => { b.add(G.puck(.115, .03, .012), '#2fae8f', { p: [0, 0, 0], r: [Math.PI / 2, 0, 0], m: 'gloss' }); b.add(G.tor(.095, .012, 30), '#1f8b74', { p: [0, 0, .03], m: 'gloss' }); for (const [x, y] of [[-.027, -.027], [.027, -.027], [-.027, .027], [.027, .027]]) b.add(G.cyl(.0125, .0125, .008, 12), '#0d3f3a', { p: [x, y, .031], r: [Math.PI / 2, 0, 0] }); b.add(G.box(.075, .01, .006, .003), '#fff1c9', { p: [0, 0, .037], r: [0, 0, .785] }); b.add(G.box(.075, .01, .006, .003), '#fff1c9', { p: [0, 0, .037], r: [0, 0, -.785] }); })
    });
    addFace(f, 'haru', { eye: '#3a6fb5', eye2: '#8fd4f5', brow: '#6b3517', blush: 'rgba(255,120,100,.5)' }, .27, [1, .92, .95], 'head', 0, .2, 0);
    // チェックのハンカチのマント
    P('cape', 'body', 0, .25, -.085, b => { const g = new T.PlaneGeometry(1, 1, 16, 16), p = g.attributes.position; const n = 16; for (let i = 0; i < p.count; i++) { const u = p.getX(i), t = .5 - p.getY(i), w = lerp(.17, .42, t); p.setXYZ(i, u * w, -t * .33, -.02 - t * .1 + Math.cos(u * 9) * .016 * t + Math.abs(u) * .1 * (1 - t)); } g.computeVertexNormals(); const col = (x, y, z, c) => 0; let i = 0; const tmp = new T.Color(); const paint = (x, y, z, c) => { const a = (i % (n + 1)) >> 1 & 1, d = (i / (n + 1) | 0) >> 1 & 1; i++; c.copy(tmp.set(a && d ? '#c22f22' : a || d ? '#e8695a' : '#fff0e6')); }; const g2 = g.clone(); const idx = g2.index.array; for (let k = 0; k < idx.length; k += 3) { const q = idx[k]; idx[k] = idx[k + 1]; idx[k + 1] = q; } const nn = g2.attributes.normal; for (let k = 0; k < nn.count * 3; k++) nn.array[k] *= -1; for (let k = 0; k < g2.attributes.position.count; k++) g2.attributes.position.setZ(k, g2.attributes.position.getZ(k) + .006); b.add(g, '#fff', { m: 'felt', fn: paint, sh: 0 }); i = 0; b.add(g2, '#fff', { m: 'felt', fn: paint, sh: 0 }); });
    f.h = 1.05; f.w = .5;
  },

  // ===== ペンタ: 氷のペンギン =====
  penta(f, P) {
    const n = '#27517f';
    P('body', '', 0, .05, 0, b => {
      b.add(G.lathe([[.001, 0], [.16, .01], [.235, .08], [.255, .2], [.235, .34], [.215, .46], [.19, .58], [.12, .68], [.001, .71]], 36), n, { s: [1, 1, .92], sh: .3 });
      b.add(G.sph(.2, 28, 20), '#fdfaf2', { p: [0, .2, .075], s: [.98, 1, .86], c2: '#cfe2ee' });
      for (const s of [-1, 1]) b.add(G.sph(.105, 22, 16), '#fdfaf2', { p: [s * .075, .5, .115], s: [1, 1.08, .72] });
      b.add(G.cone(.06, .11, 16), '#ffab2d', { p: [0, .455, .225], r: [Math.PI / 2, 0, 0], s: [1.25, 1, .72], m: 'gloss' });
      for (const s of [-1, 1]) b.add(G.sph(.026, 10, 8), '#ff9d92', { p: [s * .135, .435, .172], s: [1, .7, .4] });
      b.add(G.tor(.205, .045, 34), '#f2f6fb', { p: [0, .365, .005], r: [Math.PI / 2, 0, 0], s: [1, .95, .8], m: 'felt' });
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.add(G.box(.035, .062, .035, .01), '#3f9fe0', { p: [Math.sin(a) * .237, .365, Math.cos(a) * .227], r: [0, a, 0], m: 'felt' }); }
      b.add(G.box(.07, .19, .03, .014), '#3f9fe0', { p: [.13, .26, .222], r: [-.12, .4, -.12], m: 'felt' }); b.add(G.box(.072, .03, .034, .01), '#f2f6fb', { p: [.137, .19, .229], r: [-.12, .4, -.12], m: 'felt' });
      // びんの王冠
      b.at(0, .69, 0, [-.08, 0, .12], 1, b => { b.add(G.puck(.105, .06, .02), '#e9edf2', { m: 'metal' }); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; b.add(G.sph(.017, 8, 6), '#c9d0da', { p: [Math.sin(a) * .107, .012, Math.cos(a) * .107], m: 'metal' }); } b.add(G.puck(.08, .012, .005), '#3f9fe0', { p: [0, .055, 0], m: 'gloss' }); b.add(G.star(.05, .008, 6, .4), '#fff', { p: [0, .071, 0], r: [Math.PI / 2, 0, 0] }); });
      b.add(G.drop(.05, .13), n, { p: [0, .07, -.2], r: [-1.9, 0, 0] });
    });
    beads(f, 'body', 0, .52, .192, .068, .036);
    for (const [k, s] of [['armL', 1], ['armR', -1]]) P(k, 'body', s * .215, .4, 0, b => b.add(G.sph(.1, 18, 14), n, { p: [s * .03, -.11, .01], r: [0, 0, s * .3], s: [.34, 1.4, .8], c2: '#173a60' }));
    for (const [k, s] of [['legL', 1], ['legR', -1]]) P(k, '', s * .095, .06, .05, b => { b.add(G.sph(.08, 16, 10), '#ffab2d', { p: [0, -.03, .03], s: [1, .42, 1.35], m: 'gloss' }); for (const q of [-1, 0, 1]) b.add(G.sph(.03, 10, 8), '#ffab2d', { p: [q * .045, -.035, .13], s: [1, .75, 1], m: 'gloss' }); });
    f.h = .85;
  },

  // ===== もこ: ぬいぐるみのクマ =====
  moko(f, P) {
    const c = '#b97a48', d = '#8e5731', l = '#f0d3a7', F = { m: 'felt' }, fz = { m: 'felt', fn: (x, y, z, t) => t.multiplyScalar(.9 + hash2(x * 91, y * 77 + z * 53) * .2) };
    const stitch = (b, pts) => { for (const [x, y, z, r] of pts) b.add(G.cap(.005, .025, 6), '#fff3da', { p: [x, y, z], r: [0, 0, r], sh: 0 }); };
    P('body', '', 0, .13, 0, b => {
      b.add(G.sph(.2, 30, 22), c, { p: [0, .16, 0], s: [1, 1.05, .9], ...fz }); b.add(G.sph(.145, 24, 18), l, { p: [0, .155, .075], s: [1, 1.08, .85], ...fz });
      stitch(b, [0, 1, 2, 3, 4].map(i => [0, .07 + i * .045, .197 - Math.abs(i - 2) * .008, 1.57]));
      b.add(G.box(.1, .1, .02, .01), '#e2574b', { p: [-.125, .1, .137], r: [0, -.65, .2], ...F }); b.add(G.star(.03, .006), '#ffe08a', { p: [-.131, .1, .15], r: [0, -.65, .2] });
      b.add(G.sph(.045), l, { p: [0, .12, -.19], ...fz });
      for (const s of [-1, 1]) b.add(G.sph(.055, 16, 12), '#e24b5e', { p: [s * .055, .335, .15], s: [1.15, .75, .5], r: [0, 0, s * .4], ...F }); b.add(G.sph(.028), '#b9303f', { p: [0, .333, .165], ...F });
    });
    P('head', 'body', 0, .32, 0, b => {
      b.add(G.sph(.235, 34, 24), c, { p: [0, .17, 0], s: [1.06, .94, .95], ...fz });
      for (const s of [-1, 1]) { b.add(G.sph(.085, 20, 14), c, { p: [s * .185, .345, -.02], s: [1, 1, .62], ...fz }); b.add(G.sph(.055, 16, 12), l, { p: [s * .185, .343, .024], s: [1, 1, .4], ...fz }); }
      b.add(G.sph(.105, 24, 18), l, { p: [0, .105, .175], s: [1.1, .82, .75], ...fz }); b.add(G.sph(.037, 16, 12), '#3a2320', { p: [0, .145, .252], s: [1.25, .85, .7], m: 'gloss' });
      stitch(b, [[0, .1, .254, 0], [-.022, .075, .25, 1], [.022, .075, .25, -1]]);
      b.at(.105, .215, .2, [-.15, .45, 0], 1, b => { b.add(G.puck(.045, .014, .006, 24), '#3a7fc1', { r: [Math.PI / 2, 0, 0], m: 'gloss' }); b.add(G.tor(.034, .005, 24), '#2a639c', { p: [0, 0, .014], m: 'gloss' }); b.add(G.box(.04, .006, .005, .002), '#fff3da', { p: [0, 0, .017], r: [0, 0, .8] }); b.add(G.box(.04, .006, .005, .002), '#fff3da', { p: [0, 0, .017], r: [0, 0, -.8] }); });
      b.add(G.sph(.033, 14, 10), '#1a1216', { p: [-.1, .215, .2], s: [1, 1.1, .6], m: 'gloss' }); b.add(G.sph(.01, 8, 6), '#fff', { p: [-.108, .228, .219], m: 'glow' });
      stitch(b, [0, 1, 2, 3].map(i => [-.13 + i * .02, .32 + i * .012, .165 - i * .008, .5]));
    });
    for (const [k, s] of [['armL', 1], ['armR', -1]]) P(k, 'body', s * .165, .245, .01, b => { b.add(G.cap(.066, .1), c, { p: [s * .05, -.065, .01], r: [0, 0, s * .55], ...fz }); b.add(G.sph(.045), l, { p: [s * .083, -.125, .045], s: [1, 1, .6], ...fz }); if (s < 0) b.at(-.09, -.12, .02, [1.1, 0, 0], 1, b => { b.add(G.cyl(.011, .004, .55, 8), '#e4e8ee', { p: [0, .2, 0], m: 'metal' }); b.add(G.tor(.018, .006, 14), '#e4e8ee', { p: [0, -.09, 0], s: [.7, 1.6, 1], m: 'metal' }); b.add(G.tube([[0, -.09, 0], [.05, -.15, .02], [.02, -.23, 0], [.07, -.28, .03]], .006, 24, 6), '#e24b5e'); }); });
    for (const [k, s] of [['legL', 1], ['legR', -1]]) P(k, '', s * .1, .15, .02, b => { b.add(G.cap(.075, .04), c, { p: [0, -.06, 0], ...fz }); b.add(G.sph(.078, 18, 12), c, { p: [0, -.1, .035], s: [1, .62, 1.25], ...fz }); b.add(G.sph(.05, 14, 10), l, { p: [0, -.095, .115], s: [1, .8, .35], ...fz }); });
    f.h = .88;
  },

  // ===== ガオ: ソフビの恐竜 =====
  gao(f, P) {
    const c = '#5fb344', d = '#2f7a3a', l = '#f7e59a';
    P('body', '', 0, .17, 0, b => {
      b.add(G.lathe([[.001, -.04], [.14, -.02], [.19, .07], [.175, .2], [.125, .33], [.1, .42], [.001, .45]], 32), c, { s: [1, 1, .95], c2: d });
      b.add(G.sph(.14, 24, 18), l, { p: [0, .13, .08], s: [1, 1.35, .8], sh: .1 }); for (let i = 0; i < 6; i++) b.add(G.tor(.1 - Math.abs(i - 2) * .009, .006, 20, 2.2), '#d9b95d', { p: [0, .015 + i * .045, .09 + (i < 4 ? .014 : -.012 * (i - 3))], r: [Math.PI / 2, 0, .47], s: [1.05, .95, 1] });
      b.add(G.tube([[0, .06, -.1], [0, .0, -.26], [0, -.06, -.4], [0, .02, -.54]], .07, 24, 12), c, { c2: d }); b.add(G.sph(.07), c, { p: [0, .02, -.54], s: [.9, .9, 1.4] });
      for (let i = 0; i < 6; i++) { const t = i / 5; b.add(G.cone(.055 - Math.abs(t - .4) * .03, .12 - Math.abs(t - .4) * .07, 4), '#ff8a35', { p: [0, .36 - t * .34, -.14 - t * t * .33], r: [-.9 - t * .5, 0, 0], s: [.45, 1, 1] }); }
    });
    P('head', 'body', 0, .36, .03, b => {
      b.add(G.sph(.2, 30, 22), c, { p: [0, .13, 0], s: [1, .9, 1] }); b.add(G.box(.25, .13, .22, .06, 5), c, { p: [0, .1, .165] });
      for (const s of [-1, 1]) { b.add(G.sph(.016, 8, 6), d, { p: [s * .05, .15, .27] }); b.add(G.sph(.055, 16, 12), c, { p: [s * .105, .235, .08] }); b.add(G.cone(.03, .08, 10), l, { p: [s * .1, .32, -.03], r: [-.3, 0, -s * .3] }); }
      for (let i = 0; i < 6; i++) b.add(G.cone(.017, .038, 8), '#fffaf0', { p: [-.095 + i * .038, .028, .245], r: [Math.PI, 0, 0], m: 'gloss' });
      b.add(G.box(.05, .1, .1, .02), '#ff8a35', { p: [0, .31, -.06], s: [.5, 1, 1] }); b.add(G.box(.05, .1, .1, .02), '#ff8a35', { p: [0, .24, -.17], s: [.5, 1, 1] });
    });
    P('jaw', 'head', 0, .045, .02, b => { b.add(G.box(.22, .055, .24, .026, 4), c, { p: [0, -.02, .13], c2: d }); b.add(G.box(.17, .02, .19, .01), '#d9514e', { p: [0, .008, .13], sh: 0 }); for (let i = 0; i < 5; i++) b.add(G.cone(.014, .032, 8), '#fffaf0', { p: [-.075 + i * .0375, .02, .225], m: 'gloss' }); });
    beads(f, 'head', 0, .242, .125, .108, .034);
    for (const [k, s] of [['armL', 1], ['armR', -1]]) P(k, 'body', s * .12, .28, .06, b => { b.add(G.cap(.038, .07), c, { p: [s * .02, -.04, .04], r: [-.9, 0, s * .2], c2: d }); for (const q of [-1, 0, 1]) b.add(G.cone(.012, .035, 8), '#fffaf0', { p: [s * .03 + q * .02, -.075, .1], r: [1.9, 0, 0], m: 'gloss' }); });
    for (const [k, s] of [['legL', 1], ['legR', -1]]) P(k, '', s * .12, .19, 0, b => { b.add(G.sph(.105, 18, 14), c, { p: [0, -.05, 0], s: [.8, 1.05, 1], c2: d }); b.add(G.sph(.08, 16, 10), c, { p: [0, -.15, .05], s: [.95, .5, 1.35], c2: d }); for (const q of [-1, 0, 1]) b.add(G.cone(.02, .05, 8), '#fffaf0', { p: [q * .042, -.16, .155], r: [1.6, 0, 0], m: 'gloss' }); });
    f.h = .95;
  },

  // ===== カゲマル: カッターのニンジャ =====
  kage(f, P) {
    const k = '#3a3358', k2 = '#241f3d';
    chibi(f, P, {
      top: k, leg: k2, shoe: k2, hand: '#524980', cuff: '#e0a93b', sole: '#171329', noEar: true,
      body: b => {
        b.add(G.tor(.13, .023, 26), '#d9483b', { p: [0, .06, 0], r: [Math.PI / 2, 0, 0], s: [1, .87, 1] }); b.add(G.box(.024, .25, .02, .008), '#e0a93b', { p: [.045, .15, .108], r: [-.17, 0, .42] }); b.add(G.box(.024, .25, .02, .008), '#e0a93b', { p: [-.045, .15, .108], r: [-.17, 0, -.42] });
        b.add(G.tor(.09, .042, 24), '#d9483b', { p: [0, .268, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, .8], m: 'felt' });
      },
      hair: b => {
        b.add(new T.SphereGeometry(.286, 34, 22, 0, 6.29, 0, 1.17), k, { p: [0, .2, 0], s: [1, .93, .96], r: [-.18, 0, 0] });
        b.add(new T.SphereGeometry(.284, 34, 16, 0, 6.29, 1.72, 1.42), k, { p: [0, .2, 0], s: [1, .93, .96], r: [.1, 0, 0], c2: k2 }); b.add(new T.SphereGeometry(.283, 26, 20, Math.PI * .98, Math.PI * 1.04, .5, 2.1), k, { p: [0, .2, 0], s: [1, .93, .96] });
        b.at(0, .305, .243, [-.42, 0, 0], 1, b => { b.add(G.box(.2, .07, .02, .012), '#cfd5df', { m: 'metal' }); b.add(G.star(.027, .01, 4, .32), '#55506e', { p: [0, 0, .012] }); });
        b.add(G.drop(.06, .22), '#d9483b', { p: [.03, .27, -.26], r: [-1.9, .3, 0], s: [1, 1, .35], m: 'felt' }); b.add(G.drop(.05, .19), '#d9483b', { p: [-.03, .25, -.26], r: [-2.4, -.3, 0], s: [1, 1, .35], m: 'felt' }); b.add(G.sph(.04), '#d9483b', { p: [0, .27, -.265], m: 'felt' });
      },
      weapon: b => b.at(0, 0, 0, [1.2, 0, 0], 1, b => { b.add(G.box(.055, .2, .028, .012), '#ffcf33', { p: [0, .0, 0], m: 'gloss' }); b.add(G.box(.03, .06, .034, .008), '#2b2733', { p: [0, .02, 0] }); b.add(G.poly([[-.021, 0], [.021, 0], [.021, .33], [-.021, .38]], .004, .002), '#e9edf4', { p: [0, .1, 0], m: 'metal' }); for (let i = 0; i < 5; i++) b.add(G.box(.05, .003, .009, .001), '#8a90a0', { p: [0, .15 + i * .052, 0], r: [0, 0, -.3], m: 'metal' }); })
    });
    addFace(f, 'kage', { eye: '#c2403a', eye2: '#ffb257', brow: '#241f3d', mouth: false, ey: .47, h: .105 }, .27, [1, .92, .95], 'head', 0, .2, 0);
    f.h = 1;
  },

  // ===== ミミ: ウサギのまじょ =====
  mimi(f, P) {
    const v = '#7a4fb0', w = '#fff6f0';
    chibi(f, P, {
      top: v, sleeve: v, leg: w, shoe: '#e86f93', skin: w, cuff: '#ffd873', noEar: true,
      body: b => { b.add(G.lathe([[.001, .02], [.21, -.02], [.215, 0], [.16, .1], [.11, .2], [.075, .28]], 30), v, { c2: '#4b2c80' }); b.add(G.tor(.207, .013, 34), '#ffd873', { p: [0, -.008, 0], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.add(G.star(.024, .006), '#ffd873', { p: [Math.sin(a) * .185, .05, Math.cos(a) * .185], r: [-.55, a, 0], sh: 0 }); } for (const s of [-1, 1]) b.add(G.sph(.05), '#e86f93', { p: [s * .05, .262, .085], s: [1.1, .75, .5], r: [0, 0, s * .4] }); b.add(G.sph(.025), '#ffd873', { p: [0, .262, .102], m: 'metal' }); b.add(G.sph(.055), w, { p: [0, .05, -.2], m: 'felt' }); },
      hair: b => {
        for (const s of [-1, 1]) { b.add(G.sph(.06, 18, 16), w, { p: [s * .24, .19, -.03], s: [.9, 2.9, .55], r: [.1, 0, s * .32], sh: .12 }); b.add(G.sph(.038, 16, 12), '#ffb0b9', { p: [s * .252, .18, -.002], s: [.9, 2.9, .5], r: [.1, 0, s * .32] }); }
        tufts(b, '#ffe3cf', [[-.07, .4, .215, 2.75, 0, .3, .05, .12], [.0, .41, .225, 2.8, 0, 0, .055, .13], [.07, .4, .215, 2.75, 0, -.3, .05, .12]]);
        b.at(0, .37, -.03, [-.16, 0, -.08], 1, b => { b.add(G.lathe([[.001, 0], [.35, -.02], [.36, 0], [.34, .015], [.21, .03], [.17, .13], [.115, .25], [.06, .36], [.001, .4]], 40), v, { c2: '#4b2c80' }); b.add(G.tor(.195, .025, 34), '#ffd873', { p: [0, .055, 0], r: [Math.PI / 2, 0, 0] }); b.add(G.star(.055, .02), '#fff1a8', { p: [.05, .06, .2], r: [0, .25, .2], m: 'gloss' }); b.add(G.sph(.05, 16, 12), v, { p: [.03, .4, -.015], s: [1.2, .8, 1] }); b.add(G.sph(.032), '#ffd873', { p: [.095, .37, -.015], m: 'metal' }); });
        b.add(G.sph(.018, 10, 8), '#f28a9c', { p: [0, .135, .262], s: [1.3, .9, .6] });
      },
      weapon: b => b.at(0, 0, 0, [.25, 0, 0], 1, b => { b.add(G.box(.032, .52, .032, .004), '#ecd0a0', { p: [0, .1, 0], m: 'matte' }); b.add(G.sph(.05, 16, 14), '#e0402f', { p: [0, .385, 0], s: [.85, 1.25, .85], m: 'matte' }); b.add(G.star(.04, .012), '#ffe27a', { p: [0, .4, .05], m: 'gloss' }); })
    });
    addFace(f, 'mimi', { eye: '#a13d8f', eye2: '#ff9fd0', brow: '#c7a896', blush: 'rgba(255,110,130,.55)' }, .27, [1, .92, .95], 'head', 0, .2, 0);
    f.h = 1.1;
  },

  // ===== ブリキン: ブリキのロボ =====
  buriki(f, P) {
    const r = '#c9402f', t = '#4fa3a5', s1 = '#cfd4da', me = { m: 'metal' };
    P('body', '', 0, .2, 0, b => {
      b.add(G.box(.36, .32, .26, .035, 4), r, { p: [0, .16, 0], m: 'gloss' }); b.add(G.box(.27, .2, .02, .02), '#f3e3b6', { p: [0, .165, .13], m: 'gloss' });
      b.add(G.puck(.05, .02, .008, 24), s1, { p: [-.07, .2, .135], r: [Math.PI / 2, 0, 0], ...me }); b.add(G.box(.008, .04, .006, .002), '#c9402f', { p: [-.063, .21, .158], r: [0, 0, -.5] }); b.add(G.sph(.026), '#ffd23f', { p: [.05, .22, .143], m: 'gloss' }); b.add(G.sph(.026), '#58c26a', { p: [.105, .22, .143], m: 'gloss' }); for (let i = 0; i < 4; i++) b.add(G.box(.15, .009, .01, .003), '#8b6d3a', { p: [.05 - .05, .09 + i * .02, .142] });
      for (const [x, y] of [[-.155, .295], [.155, .295], [-.155, .025], [.155, .025]]) b.add(G.sph(.013, 10, 8), s1, { p: [x, y, .127], ...me });
      b.add(G.cyl(.06, .07, .05), s1, { p: [0, .345, 0], ...me });
    });
    P('key', 'body', 0, .18, -.13, b => { b.add(G.cyl(.018, .018, .12, 12), '#e8b84a', { p: [0, 0, -.05], r: [Math.PI / 2, 0, 0], ...me }); for (const s of [-1, 1]) b.add(G.tor(.055, .018, 20), '#e8b84a', { p: [s * .06, 0, -.12], ...me }); });
    P('head', 'body', 0, .36, 0, b => {
      b.add(G.box(.32, .25, .27, .05, 5), t, { p: [0, .14, 0], m: 'gloss' }); b.add(G.box(.27, .13, .03, .03, 4), '#273a45', { p: [0, .16, .125], m: 'gloss' });
      for (const s of [-1, 1]) { b.add(G.puck(.05, .03, .012, 24), s1, { p: [s * .068, .165, .135], r: [Math.PI / 2, 0, 0], ...me }); b.add(G.sph(.037, 18, 12), '#ffe58a', { p: [s * .068, .165, .16], s: [1, 1, .5], m: 'glow' }); b.add(G.sph(.017, 12, 8), '#4a2c14', { p: [s * .068, .165, .178], s: [1, 1, .4] }); b.add(G.cyl(.045, .045, .05), r, { p: [s * .175, .14, 0], r: [0, 0, Math.PI / 2], m: 'gloss' }); b.add(G.cone(.03, .06), s1, { p: [s * .22, .14, 0], r: [0, 0, -s * Math.PI / 2], ...me }); }
      for (let i = 0; i < 5; i++) b.add(G.box(.02, .035, .01, .003), s1, { p: [-.06 + i * .03, .058, .135], ...me });
      b.add(G.cyl(.01, .01, .1, 10), s1, { p: [0, .3, 0], ...me }); b.add(G.sph(.034), '#ffcf33', { p: [0, .36, 0], m: 'gloss' });
    });
    for (const [k, s] of [['armL', 1], ['armR', -1]]) P(k, 'body', s * .2, .265, 0, b => { b.add(G.sph(.05), s1, { ...me }); for (let i = 0; i < 4; i++) b.add(G.tor(.032, .013, 16), s1, { p: [s * .02, -.045 - i * .027, 0], r: [Math.PI / 2, 0, 0], ...me }); b.add(G.cyl(.05, .058, .06), r, { p: [s * .02, -.17, 0], m: 'gloss' }); for (const q of [-1, 1]) b.add(G.box(.02, .07, .05, .008), s1, { p: [s * .02 + q * .035, -.225, 0], r: [0, 0, q * .25], ...me }); });
    for (const [k, s] of [['legL', 1], ['legR', -1]]) P(k, '', s * .09, .2, 0, b => { b.add(G.cyl(.04, .04, .1), s1, { p: [0, -.06, 0], ...me }); b.add(G.box(.13, .08, .19, .03, 4), t, { p: [0, -.16, .02], m: 'gloss' }); });
    f.h = 1.02;
  },

  // ===== まねき: 金のまねきねこ =====
  maneki(f, P) {
    const g = '#f2c14a', me = { m: 'metal', sh: .15 };
    P('body', '', 0, .02, 0, b => { b.add(G.lathe([[.001, 0], [.2, 0], [.24, .05], [.235, .16], [.19, .3], [.13, .4], [.001, .42]], 36), g, { s: [1, 1, .9], ...me }); b.add(G.tor(.15, .025, 30), '#d23b2f', { p: [0, .36, .01], r: [Math.PI / 2, 0, 0], s: [1, .92, 1], m: 'gloss' }); b.add(G.sph(.045), '#ffdf7a', { p: [0, .32, .165], ...me }); b.add(G.box(.05, .008, .02, .003), '#6b4a12', { p: [0, .315, .2] }); b.at(.07, .16, .2, [-.2, .25, .15], 1, b => { b.add(G.puck(.1, .02, .008), '#fff0a8', { r: [Math.PI / 2, 0, 0], s: [.72, 1, 1.1], ...me }); for (const y of [-.05, -.02, .01, .04]) b.add(G.box(.06, .008, .008, .002), '#a9781d', { p: [0, y, .022] }); }); b.add(G.tube([[0, .06, -.18], [.1, .08, -.27], [.18, .17, -.24], [.17, .26, -.2]], .035, 24, 10), g, me); for (const s of [-1, 1]) b.add(G.sph(.075, 16, 12), g, { p: [s * .12, .04, .16], s: [1, .65, 1.3], ...me }); });
    P('head', 'body', 0, .36, .01, b => { b.add(G.sph(.225, 32, 24), g, { p: [0, .17, 0], s: [1.08, .92, .95], ...me }); for (const s of [-1, 1]) { b.add(G.cone(.085, .15, 18), g, { p: [s * .145, .37, 0], r: [0, 0, -s * .28], s: [1, 1, .6], ...me }); b.add(G.cone(.05, .09, 16), '#d23b2f', { p: [s * .143, .365, .03], r: [0, 0, -s * .28], s: [1, 1, .5] }); for (const q of [-1, 0, 1]) b.add(G.cap(.004, .1, 6), '#6b4a12', { p: [s * .19, .13 + q * .025, .13], r: [0, -s * .7, Math.PI / 2 + q * .15 * s] }); } b.add(G.sph(.022, 12, 8), '#d23b2f', { p: [0, .155, .215], s: [1.3, .8, .7] }); });
    addFace(f, 'maneki', { eye: '#241708', eye2: '#6b4a12', ink: '#241708', w: .06, h: .12, dx: .19, ey: .46, blush: 'rgba(255,90,60,.5)' }, .225, [1.08, .92, .95], 'head', 0, .17, 0);
    P('armR', 'body', -.17, .3, .04, b => { b.add(G.cap(.052, .22), g, { p: [-.04, .12, .02], r: [0, 0, .18], ...me }); b.add(G.sph(.075, 18, 14), g, { p: [-.065, .27, .03], s: [1, .9, .9], ...me }); for (const q of [-1, 0, 1]) b.add(G.sph(.018, 8, 6), '#ff9d92', { p: [-.065 + q * .03, .3, .09] }); });
    P('armL', 'body', .17, .28, .06, b => { b.add(G.cap(.05, .1), g, { p: [.01, -.05, .07], r: [-1, 0, 0], ...me }); });
    f.h = .95; f.kind = 'sit';
  },

  // ============================== 敵 ==============================
  // ケシゴン: 消しゴム
  keshi(f, P) {
    P('body', '', 0, 0, 0, b => {
      b.add(G.box(.52, .66, .38, .07, 5), '#fdfbf6', { p: [0, .34, 0], c2: '#d8d6de', m: 'matte', fn: (x, y, z, c) => { if (y > .24) c.multiplyScalar(.62 + hash2(x * 40, z * 40) * .3); } });
      b.add(G.box(.55, .38, .41, .035, 3), '#2f62c9', { p: [0, .2, 0], m: 'gloss' }); b.add(G.box(.556, .075, .416, .02), '#fff', { p: [0, .27, 0], m: 'gloss' }); b.add(G.box(.556, .05, .416, .02), '#20262f', { p: [0, .1, 0], m: 'gloss' });
      for (let i = 0; i < 6; i++) b.add(G.cap(.017, .05, 8), '#8f8c96', { p: [-.3 + i * .13, .02, .24 + (i % 2) * .06], r: [1.4, i, .4], m: 'matte' });
      for (const s of [-1, 1]) b.add(G.box(.13, .035, .03, .012), '#2b2a33', { p: [s * .11, .565, .19], r: [0, 0, s * .4] }); b.add(G.box(.12, .04, .02, .012), '#8c2f35', { p: [0, .42, .195] });
    });
    beads(f, 'body', 0, .5, .19, .105, .047); f.h = .72; f.kind = 'hop';
  },
  // トガリン: えんぴつ兵
  togarin(f, P) {
    P('body', '', 0, .14, 0, b => { b.add(G.cyl(.15, .15, .6, 6), '#e2492f', { p: [0, .33, 0], r: [0, Math.PI / 6, 0], m: 'gloss' }); b.add(G.cyl(.152, .152, .05, 6), '#f7c948', { p: [0, .13, 0], r: [0, Math.PI / 6, 0], m: 'gloss' }); b.add(G.cone(.152, .3, 6), '#f2d2a0', { p: [0, .78, 0], r: [0, Math.PI / 6, 0], m: 'matte' }); b.add(G.cone(.056, .11, 10), '#2a2630', { p: [0, .885, 0] }); b.add(G.box(.18, .07, .02, .02), '#fff6e2', { p: [0, .3, .135] }); for (let i = 0; i < 4; i++) b.add(G.box(.006, .066, .01, .002), '#6b2a22', { p: [-.054 + i * .036, .3, .145] }); for (const s of [-1, 1]) b.add(G.box(.1, .03, .03, .01), '#2a1a1a', { p: [s * .065, .53, .137], r: [0, 0, s * .42] }); });
    beads(f, 'body', 0, .45, .135, .062, .034);
    for (const [k, s] of [['armL', 1], ['armR', -1]]) P(k, 'body', s * .15, .34, 0, b => { b.add(G.cap(.025, .11, 10), '#2a2630', { p: [s * .05, -.05, .02], r: [0, 0, s * .8] }); b.add(G.sph(.045), '#fff6e2', { p: [s * .11, -.1, .03] }); if (s < 0) b.at(-.11, -.1, .04, [.9, 0, 0], 1, b => { b.add(G.cyl(.013, .013, .6, 8), '#cfd4dc', { p: [0, .1, 0], m: 'metal' }); b.add(G.cone(.035, .11, 12), '#cfd4dc', { p: [0, .45, 0], m: 'metal' }); b.add(G.sph(.05), '#f7c948', { p: [0, -.2, 0], m: 'gloss' }); }); });
    for (const [k, s] of [['legL', 1], ['legR', -1]]) P(k, '', s * .07, .16, 0, b => { b.add(G.cap(.026, .06, 10), '#2a2630', { p: [0, -.05, 0] }); b.add(G.sph(.058), '#2a2630', { p: [0, -.125, .03], s: [1, .6, 1.4], m: 'gloss' }); });
    f.h = 1.08;
  },
  // ダブルクリッパー: クリップのカニ
  clipper(f, P) {
    P('body', '', 0, .1, 0, b => { b.add(G.poly([[-.34, 0], [.34, 0], [.24, .4], [-.24, .4]], .3, .035), '#26242e', { p: [0, .02, 0], m: 'gloss' }); b.add(G.cap(.045, .5, 12), '#26242e', { p: [0, .43, 0], r: [0, 0, Math.PI / 2], m: 'gloss' }); b.add(G.box(.3, .05, .02, .012), '#d23b3b', { p: [0, .1, .185] }); for (let i = 0; i < 5; i++) b.add(G.cone(.022, .05, 6), '#fff', { p: [-.1 + i * .05, .1, .195], r: [Math.PI, 0, 0] }); for (const s of [-1, 1]) { b.add(G.cyl(.018, .018, .16, 8), '#26242e', { p: [s * .12, .5, .05] }); b.add(G.sph(.075, 18, 14), '#fff', { p: [s * .12, .6, .05], m: 'gloss' }); for (const q of [0, 1]) b.add(G.cap(.022, .13, 8), '#cfd4dc', { p: [s * (.3 + q * .04), -.02, -.08 + q * .17], r: [q ? .3 : -.3, 0, s * .7], m: 'metal' }); } });
    beads(f, 'body', 0, .6, .115, .12, .036);
    for (const [k, s] of [['armL', 1], ['armR', -1]]) P(k, 'body', s * .28, .3, .06, b => { const w = [[0, 0, 0], [s * .16, .06, .03], [s * .3, .2, .05], [s * .28, .4, .05], [s * .12, .42, .05], [s * .1, .24, .05], [s * .02, .06, .02]]; b.add(G.tube(w, .022, 50, 8, true), '#dfe4ec', { m: 'metal' }); });
    f.h = .8; f.w = .7; f.kind = 'crab';
  },
  // ほこりん: ほこりのかたまり
  hokori(f, P) {
    P('body', '', 0, .3, 0, b => {
      const r = rng(5), c = ['#8f8a9c', '#a9a3b3', '#7a7488', '#bdb6c2']; b.add(G.sph(.24, 20, 14), '#7f788c', { m: 'felt' });
      for (let i = 0; i < 300; i++) { const y = 1 - (i + .5) / 150, q = Math.sqrt(1 - y * y), a = i * 2.39996, d = new T.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); if (d.z > .72 && Math.abs(d.y) < .5) continue; const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)); b.add(G.cone(.034, .06 + r() * r() * .15, 5), c[i % 4], { p: [d.x * .26, d.y * .25, d.z * .25], r: [e.x, e.y, e.z], m: 'felt' }); }
      b.add(G.tube([[-.2, .2, .1], [-.3, .33, .12], [-.22, .4, .1], [-.3, .5, .1]], .01, 24, 6), '#e25b6c'); b.add(G.cap(.013, .09, 6), '#ecd0a0', { p: [.23, .17, .12], r: [.4, 0, .9] }); b.add(G.sph(.028, 10, 8), '#f4c13d', { p: [.12, -.2, .19], m: 'gloss' });
      for (const s of [-1, 1]) b.add(G.sph(.085, 18, 14), '#fff', { p: [s * .1, .04, .215], s: [1, 1.1, .5], m: 'gloss' });
    });
    beads(f, 'body', 0, .035, .262, .09, .042); f.h = .7; f.kind = 'hop';
  },
  // ソックン: くつしたヘビ
  sock(f, P) {
    const c = ['#e8574b', '#fff3df', '#2f7fa8', '#fff3df'];
    P('body', '', 0, 0, 0, b => { const pts = [[0, .12, -.55], [.12, .12, -.34], [-.1, .12, -.16], [0, .2, 0], [0, .48, .04], [0, .68, .06]]; const g = G.tube(pts, .13, 60, 16); const n = 17; let i = 0; b.add(g, '#fff', { m: 'felt', sh: 0, fn: (x, y, z, t) => { const s = i / n | 0; i++; t.set(c[(s >> 2) % 4]); if (y < .1) t.multiplyScalar(.75); } }); b.add(G.sph(.13, 18, 14), '#e8574b', { p: [0, .12, -.57], m: 'felt' }); });
    P('head', 'body', 0, .74, .07, b => { b.add(G.sph(.17, 26, 18), '#e8574b', { p: [0, .02, .06], s: [1, .8, 1.35], m: 'felt' }); b.add(G.sph(.1, 18, 14), '#fff3df', { p: [0, 0, .22], s: [1.2, .75, .85], m: 'felt' }); for (const s of [-1, 1]) { b.add(G.sph(.055, 16, 12), '#ffe27a', { p: [s * .095, .13, .1], m: 'gloss' }); b.add(G.cone(.016, .06, 8), '#fff', { p: [s * .05, -.075, .27], r: [Math.PI, 0, 0], m: 'gloss' }); } b.add(G.box(.025, .008, .16, .003), '#ff5f7c', { p: [0, -.04, .36] }); });
    beads(f, 'head', 0, .135, .148, .09, .03); f.h = .95; f.kind = 'snake';
  },
  // コロダイ: サイコロ
  dice(f, P) {
    P('body', '', 0, .3, 0, b => { b.add(G.box(.54, .54, .54, .09, 5), '#fbf6ea', { m: 'gloss', c2: '#e8dcc4' }); const pip = (x, y, z, ax, c) => b.add(G.sph(.05, 14, 10), c || '#2a2733', { p: [x, y, z], s: ax === 0 ? [.25, 1, 1] : ax === 1 ? [1, .25, 1] : [1, 1, .25], m: 'gloss', sh: 0 }); pip(0, .268, 0, 1, '#d8342c'); for (const a of [-.14, .14]) for (const q of [-.14, 0, .14]) { pip(.268, q, a, 0); if (q) pip(-.268, q, a, 0); } for (const s of [-1, 1]) b.add(G.box(.14, .04, .03, .012), '#2a2733', { p: [s * .12, .15, .265], r: [0, 0, s * .4] }); b.add(G.box(.2, .06, .02, .02), '#a2302c', { p: [0, -.12, .268] }); for (let i = 0; i < 4; i++) b.add(G.box(.036, .03, .01, .006), '#fff', { p: [-.063 + i * .042, -.108, .28] }); });
    beads(f, 'body', 0, .055, .268, .12, .055); f.h = .62; f.w = .56; f.kind = 'roll';
  },
  // チューイ: ゼンマイねずみ
  chui(f, P) {
    const c = '#8d97a8';
    P('body', '', 0, .1, 0, b => { b.add(G.sph(.27, 30, 20), c, { p: [0, .14, -.03], s: [.85, .85, 1.3], m: 'metal' }); b.add(G.sph(.055), '#ff8f9b', { p: [0, .12, .34], m: 'gloss' }); for (const s of [-1, 1]) { b.add(G.puck(.115, .025, .01), c, { p: [s * .15, .35, .06], r: [Math.PI / 2 - .2, 0, 0], m: 'metal' }); b.add(G.puck(.075, .012, .005), '#ff8f9b', { p: [s * .15, .352, .088], r: [Math.PI / 2 - .2, 0, 0], m: 'gloss' }); b.add(G.cyl(.075, .075, .05, 20), '#c9402f', { p: [s * .2, -.03, .1], r: [0, 0, Math.PI / 2], m: 'gloss' }); b.add(G.cyl(.075, .075, .05, 20), '#c9402f', { p: [s * .2, -.03, -.16], r: [0, 0, Math.PI / 2], m: 'gloss' }); for (const q of [-1, 1]) b.add(G.cap(.004, .14, 6), '#3b3640', { p: [s * .12, .12 + q * .015, .3], r: [0, -s * .3, 1.57 + q * .12] }); } b.add(G.tube([[0, .12, -.36], [.06, .14, -.5], [-.05, .2, -.6], [.02, .3, -.68]], .017, 30, 8), '#ff8f9b'); b.add(G.box(.09, .06, .02, .01), '#fff', { p: [0, .02, .3], r: [.5, 0, 0] }); });
    P('key', 'body', 0, .36, -.1, b => { b.add(G.cyl(.018, .018, .14, 10), '#e8b84a', { p: [0, .05, 0], m: 'metal' }); for (const s of [-1, 1]) b.add(G.tor(.05, .017, 18), '#e8b84a', { p: [s * .055, .15, 0], m: 'metal' }); });
    beads(f, 'body', 0, .22, .245, .085, .04); f.h = .62; f.kind = 'car';
  },
  // ダルマッチョ: だるま
  daruma(f, P) {
    P('body', '', 0, 0, 0, b => { b.add(G.lathe(new T.CatmullRomCurve3([[.001, 0], [.2, .01], [.34, .1], [.39, .27], [.35, .47], [.24, .64], [.12, .71], [.001, .73]].map(p => new T.Vector3(p[0], p[1], 0))).getPoints(28).map(p => [Math.max(.001, p.x), p.y]), 44), '#d2332a', { m: 'gloss', c2: '#7f1716' }); b.add(G.sph(.245, 28, 20), '#fbead0', { p: [0, .43, .15], s: [1, .8, .85] }); for (const s of [-1, 1]) { b.add(G.tube([[s * .03, .54, .355], [s * .12, .6, .33], [s * .21, .52, .27]], .026, 20, 8), '#211a1e'); b.add(G.tube([[s * .06, .33, .345], [s * .15, .3, .31], [s * .2, .36, .27]], .02, 20, 8), '#211a1e'); b.add(G.tube([[s * .26, .2, .23], [s * .16, .12, .3], [s * .05, .17, .355]], .017, 24, 8), '#f1c04a', { m: 'metal' }); b.add(G.sph(.06, 16, 12), '#fff', { p: [s * .1, .455, .33], s: [1, 1, .5], m: 'gloss' }); } b.add(G.box(.12, .025, .02, .008), '#a22', { p: [0, .32, .36] }); });
    beads(f, 'body', 0, .455, .362, .098, .031); f.h = .78; f.w = .7; f.kind = 'daruma';
    for (const [k, s] of [['armL', 1], ['armR', -1]]) P(k, 'body', s * .34, .35, .02, b => { b.add(G.sph(.085), '#fbc9a0', { p: [s * .06, 0, 0] }); b.add(G.sph(.1), '#fbc9a0', { p: [s * .15, .08, .02] }); b.add(G.sph(.075), '#fbc9a0', { p: [s * .13, .21, .06] }); });
  },
  // ピカリ: まめでんきゅうのようせい
  pikari(f, P) {
    P('body', '', 0, .42, 0, b => { b.add(G.sph(.12, 18, 14), '#ffdf7d', { p: [0, .1, 0], m: 'glow' }); b.add(G.lathe([[.1, -.13], [.13, -.08], [.22, .03], [.235, .13], [.2, .25], [.11, .32], [.001, .34]], 30), '#fff3c4', { m: 'glass', sh: 0 }); for (let i = 0; i < 4; i++) b.add(G.tor(.1 - i * .006, .018, 24), '#c9ced8', { p: [0, -.15 - i * .035, 0], r: [Math.PI / 2 + .08, 0, 0], m: 'metal' }); b.add(G.cone(.07, .05, 16), '#26242e', { p: [0, -.3, 0], r: [Math.PI, 0, 0] }); for (const s of [-1, 1]) b.add(G.cap(.012, .07, 8), '#ff9aa5', { p: [s * .13, .045, .19], r: [0, 0, 1.57], s: [1, 1, .4] }); });
    beads(f, 'body', 0, .11, .205, .08, .04);
    for (const [k, s] of [['armL', 1], ['armR', -1]]) P(k, 'body', s * .16, .02, -.12, b => { b.add(G.sph(.2, 20, 14), '#bfe6ff', { p: [s * .2, .08, 0], s: [1.1, .62, .08], r: [0, 0, s * .5], m: 'glass', sh: 0 }); b.add(G.sph(.13, 18, 12), '#bfe6ff', { p: [s * .15, -.08, 0], s: [1.1, .6, .08], r: [0, 0, -s * .4], m: 'glass', sh: 0 }); });
    f.h = .85; f.kind = 'fly';
  },

  // ============================== ボス ==============================
  // ガチャワニ: ホチキスのワニ
  wani(f, P) {
    const c = '#2f8f5b', d = '#1b5c43', me = { m: 'metal' };
    P('body', '', 0, .1, 0, b => { b.add(G.box(.62, .22, 1.9, .08, 5), c, { p: [0, .18, .05], m: 'gloss', c2: d }); b.add(G.box(.46, .06, 1.72, .02), '#d5dae2', { p: [0, .31, .1], ...me }); b.add(G.box(.52, .5, .34, .12, 5), c, { p: [0, .38, -.78], m: 'gloss' }); b.add(G.cyl(.1, .1, .62, 20), '#d5dae2', { p: [0, .5, -.72], r: [0, 0, Math.PI / 2], ...me }); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b.add(G.cone(.03, .08, 8), '#fffaf0', { p: [s * .25, .32, -.1 + i * .15], m: 'gloss' }); b.add(G.box(.26, .02, .16, .01), '#aab0bc', { p: [0, .345, .86], ...me }); b.add(G.tube([[0, .2, -.9], [0, .22, -1.2], [.12, .2, -1.45], [.05, .34, -1.7]], .12, 30, 12), c, { m: 'gloss', c2: d }); for (let i = 0; i < 4; i++) b.add(G.cone(.07, .14, 4), '#f4b93a', { p: [i * .02, .36 - i * .01, -1.02 - i * .16], s: [.5, 1, 1] }); });
    P('jaw', 'body', 0, .5, -.72, b => { b.add(G.box(.58, .26, 1.62, .1, 6), c, { p: [0, .06, .82], m: 'gloss', c2: d }); b.add(G.box(.42, .05, 1.4, .02), '#b63a3c', { p: [0, -.075, .82] }); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) b.add(G.cone(.035, .1, 8), '#fffaf0', { p: [s * .22, -.11, .28 + i * .17], r: [Math.PI, 0, 0], m: 'gloss' }); for (const s of [-1, 1]) { b.add(G.sph(.15, 22, 16), c, { p: [s * .17, .22, .42], m: 'gloss' }); b.add(G.sph(.105, 20, 14), '#ffe46b', { p: [s * .185, .255, .5], m: 'gloss' }); b.add(G.box(.2, .05, .06, .02), d, { p: [s * .17, .36, .52], r: [.2, 0, s * .4] }); b.add(G.sph(.05), c, { p: [s * .13, .2, 1.52], m: 'gloss' }); b.add(G.sph(.02), '#0d2b22', { p: [s * .135, .22, 1.565] }); } for (let i = 0; i < 6; i++) b.add(G.cone(.06, .12, 4), '#f4b93a', { p: [0, .22, .6 + i * .15], s: [.6, 1, 1] }); b.add(G.box(.2, .02, .3, .01), '#fff4d2', { p: [0, .195, .2] }); });
    { const e = build(b => { for (const s of [-1, 1]) b.add(G.sph(.05, 14, 12), '#120d14', { p: [s * .185, 0, 0], s: [.45, 1.3, .6], m: 'gloss' }); }); e.position.set(0, .262, .59); f.p.jaw.add(e); f.eyes = e; }
    for (const [k, x, z] of [['legL', 1, .5], ['legR', -1, .5], ['leg3', 1, -.5], ['leg4', -1, -.5]]) P(k, '', x * .33, .22, z, b => { b.add(G.sph(.12), c, { p: [x * .03, -.06, 0], s: [.8, 1.1, 1.1], m: 'gloss', c2: d }); b.add(G.box(.2, .09, .28, .04), d, { p: [x * .05, -.175, .05], m: 'gloss' }); });
    f.h = 1.15; f.w = 1.6; f.kind = 'wani'; f.boss = 1.12; f.long = 1;
  },
  // スイコミ大王: ロボそうじき
  sucker(f, P) {
    P('body', '', 0, .1, 0, b => { b.add(G.puck(.95, .36, .1, 56), '#343a4a', { m: 'gloss', c2: '#171b26' }); b.add(G.tor(.93, .035, 60), '#e8b84a', { p: [0, .17, 0], r: [Math.PI / 2, 0, 0], m: 'metal' }); b.add(G.puck(.8, .05, .02, 50), '#e9ecf2', { p: [0, .34, 0], m: 'gloss' }); b.add(G.box(1.1, .2, .12, .05), '#0c0a12', { p: [0, .1, .86] }); for (let i = 0; i < 9; i++) b.add(G.cone(.04, .12, 8), '#fff6e2', { p: [-.44 + i * .11, .19 - Math.abs(i - 4) * .006, .93], r: [Math.PI, 0, 0], m: 'gloss' }); for (const s of [-1, 1]) { b.add(G.puck(.22, .1, .04, 30), '#c9ced8', { p: [s * .32, .5, .52], r: [1.15, 0, 0], m: 'metal' }); b.add(G.sph(.17, 24, 16), '#ff5a3c', { p: [s * .32, .545, .61], s: [1, 1, .6], m: 'gloss' }); b.add(G.sph(.055, 14, 10), '#ffe9a0', { p: [s * .3, .6, .715], m: 'glow' }); b.add(G.box(.36, .08, .1, .03), '#171b26', { p: [s * .32, .73, .6], r: [.1, 0, s * .32], m: 'gloss' }); }
      b.at(0, .39, -.1, 0, 1, b => { b.add(G.lathe([[.3, 0], [.33, .02], [.3, .16], [.27, .16], [.26, .02]], 40), '#f2c14a', { m: 'metal' }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b.add(G.cone(.09, .2, 12), '#f2c14a', { p: [Math.sin(a) * .285, .24, Math.cos(a) * .285], m: 'metal' }); b.add(G.sph(.035), ['#e2452f', '#3f9fe0', '#58c26a'][i % 3], { p: [Math.sin(a) * .315, .1, Math.cos(a) * .315], m: 'gloss' }); } }); });
    for (const [k, s] of [['armL', 1], ['armR', -1]]) P(k, '', s * .8, .08, .6, b => { b.add(G.cyl(.05, .05, .06), '#c9ced8', { m: 'metal' }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; for (let q = -1; q <= 1; q++) b.add(G.cap(.012, .3, 6), '#f4b93a', { p: [Math.sin(a + q * .12) * .2, -.02, Math.cos(a + q * .12) * .2], r: [Math.PI / 2, 0, 0], ...{ r: [Math.PI / 2, 0, -(a + q * .12)] } }); } });
    f.h = 1.05; f.w = 1.8; f.kind = 'sucker'; f.boss = 1.05;
  },
  // ジリリ大帝: めざまし時計
  jiriri(f, P) {
    const me = { m: 'metal' }, g = '#e8b84a';
    P('body', '', 0, .3, 0, b => {
      b.add(G.puck(.62, .42, .07, 56), '#8e1f3c', { p: [0, .62, -.21], r: [Math.PI / 2, 0, 0], m: 'gloss' }); b.add(G.tor(.585, .055, 60), g, { p: [0, .62, .2], ...me }); b.add(G.puck(.55, .02, .008, 50), '#fff7e2', { p: [0, .62, .202], r: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, big = i % 3 === 0; b.add(G.box(big ? .04 : .02, big ? .1 : .06, .012, .005), '#38202c', { p: [Math.sin(a) * .47, .62 + Math.cos(a) * .47, .226], r: [0, 0, -a] }); }
      for (const s of [-1, 1]) { b.add(G.sph(.1, 20, 14), '#fff', { p: [s * .18, .72, .222], s: [1, 1.15, .3], m: 'gloss' }); b.add(G.box(.24, .055, .04, .02), '#38202c', { p: [s * .18, .87, .235], r: [0, 0, s * .4] }); b.add(new T.SphereGeometry(.25, 30, 14, 0, 6.29, 0, 1.5), g, { p: [s * .33, 1.2, 0], r: [0, 0, -s * .5], ...me }); b.add(G.cyl(.02, .02, .1, 10), g, { p: [s * .3, 1.18, 0], r: [0, 0, -s * .5], ...me }); b.add(G.sph(.04), g, { p: [s * .455, 1.42, 0], ...me }); b.add(G.tube([[s * .02, .4, .235], [s * .14, .45, .24], [s * .26, .4, .235], [s * .31, .47, .23]], .022, 24, 8), '#38202c'); }
      b.add(G.box(.2, .07, .02, .025), '#8c2430', { p: [0, .31, .22] }); b.add(G.tor(.16, .025, 24, Math.PI), g, { p: [0, 1.32, 0], ...me });
      b.at(0, 1.42, 0, 0, 1, b => { b.add(G.lathe([[.15, 0], [.17, .02], [.16, .1], [.14, .1], [.14, .01]], 30), '#ffd75e', me); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.add(G.cone(.05, .14, 10), '#ffd75e', { p: [Math.sin(a) * .15, .16, Math.cos(a) * .15], ...me }); } });
    });
    P('hammer', 'body', 0, 1.22, 0, b => { b.add(G.cyl(.018, .018, .16, 10), '#cfd4dc', { p: [0, .06, 0], ...me }); b.add(G.sph(.06), '#cfd4dc', { p: [0, .15, 0], s: [1.4, 1, 1], ...me }); });
    P('hand1', 'body', 0, .62, .235, b => { b.add(G.box(.03, .3, .012, .005), '#38202c', { p: [0, .13, 0] }); b.add(G.sph(.04), g, me); }); P('hand2', 'body', 0, .62, .25, b => b.add(G.box(.02, .42, .01, .004), '#c22f3a', { p: [0, .17, 0] }));
    P('key', 'body', 0, .62, -.25, b => { b.add(G.cyl(.04, .04, .16, 14), g, { p: [0, 0, -.06], r: [Math.PI / 2, 0, 0], ...me }); for (const s of [-1, 1]) b.add(G.tor(.12, .04, 24), g, { p: [s * .13, 0, -.16], ...me }); });
    beads(f, 'body', 0, .71, .25, .17, .05);
    for (const [k, s] of [['armL', 1], ['armR', -1]]) P(k, 'body', s * .6, .6, 0, b => { b.add(G.tube([[0, 0, 0], [s * .16, -.06, .06], [s * .25, .08, .12]], .04, 20, 8), '#38202c'); b.add(G.sph(.11), '#fff', { p: [s * .27, .13, .13], m: 'gloss' }); if (s < 0) b.at(-.27, .13, .15, [.35, 0, .2], 1, b => { b.add(G.cyl(.028, .028, .9, 12), '#ffd75e', { p: [0, .18, 0], ...me }); b.add(G.star(.16, .05), '#ff6a5a', { p: [0, .7, 0], m: 'gloss' }); }); });
    for (const [k, s] of [['legL', 1], ['legR', -1]]) P(k, '', s * .3, .36, 0, b => { b.add(G.cyl(.05, .035, .3), g, { p: [s * .03, -.12, 0], r: [0, 0, s * .2], ...me }); b.add(G.sph(.12), '#38202c', { p: [s * .06, -.29, .05], s: [1, .6, 1.4], m: 'gloss' }); });
    f.h = 1.85; f.w = 1.3; f.kind = 'clock'; f.boss = 1.1;
  }
};

const makers = {};
function fig(id, opt) { const f = makeFig(FIG[id], opt); f.id = id; return f; }

// 台座
function addBase(f, col) {
  const r = f.long ? 1.05 : Math.max(.36, f.w * .62), b = build(b => { b.add(G.puck(r, .1, .035, 44), col, { m: 'gloss', sh: .1 }); b.add(G.tor(r - .05, .008, 50), '#fff', { p: [0, .1, 0], r: [Math.PI / 2, 0, 0] }); });
  f.root.add(b); f.tilt.position.y = .1; f.baseY = .1; f.stand = b; return f;
}

// ---------- 動き ----------
function setSt(f, st) { if (f.st !== st) { f.st = st; f.stT = 0; mood(f, st === 'atk' || st === 'cast' ? 'atk' : st === 'hurt' || st === 'ko' ? 'hurt' : st === 'win' ? 'win' : ''); } }
function poseFig(f, dt, sp = 1) {
  f.t += dt; f.stT += dt; const t = f.t, q = f.stT, p = f.p, R = (n, x, y, z) => { if (p[n]) { p[n].rotation.set(x, y, z); } }, B = f.tilt, st = f.st;
  let ty = 0, rx = 0, rz = 0, ry = 0, sx = 1, sy = 1, run = st === 'run', w = t * 13 * sp;
  const s = Math.sin, br = s(t * 2.4);
  if (f.kind === 'biped') {
    let al = .1 + br * .03, ar = -.1 - br * .03, arx = 0, alx = 0, ll = 0, lr = 0, hx = 0, hy = 0;
    sy = 1 + br * .008;
    if (run) { ll = s(w) * .95; lr = -ll; arx = -s(w) * .7 - .3; alx = s(w) * .7; ty = Math.abs(Math.cos(w)) * .05; rx = .16; rz = s(w) * .04; }
    else if (st === 'jump') { ll = -.7; lr = .5; arx = -2.3; alx = -.4; al = .9; sy = 1.05; sx = .97; }
    else if (st === 'fall') { ll = -.2; lr = .35; al = 1.5; ar = -1.5; hx = .1; }
    else if (st === 'glide') { ll = .3 + s(t * 6) * .15; lr = .5 - s(t * 6) * .15; al = 2.2; ar = -2.2; rx = .35; }
    else if (st === 'atk') { const k = clamp(q / .3, 0, 1), e = k < .3 ? -2.7 * easeOut(k / .3) : lerp(-2.7, .75, back((k - .3) / .7)); arx = e; ry = k < .3 ? -.4 * k / .3 : lerp(-.4, .5, easeOut((k - .3) / .7)); rx = k < .3 ? -.12 : .24; ll = -.5; lr = .5; }
    else if (st === 'cast') { arx = -2.8 + s(t * 14) * .08; ar = -.25; al = 1; hx = -.18; ty = .03 + br * .01; }
    else if (st === 'guard') { alx = -1.5; al = -.35; arx = -.4; rx = -.06; sy = .95; ll = -.25; lr = .25; }
    else if (st === 'hurt') { rx = -.38; al = 1; ar = -1; hx = -.25; }
    else if (st === 'win') { arx = -2.9 + s(t * 9) * .15; ar = -.2; ty = Math.abs(s(t * 6)) * .13; al = .6; hy = s(t * 3) * .12; }
    R('armL', alx, 0, al); R('armR', arx, 0, ar); R('legL', ll, 0, 0); R('legR', lr, 0, 0); R('head', hx + br * .015, hy, run ? s(w) * .03 : 0);
    if (p.cape) p.cape.rotation.x = -(run ? .75 + s(w * 2) * .12 : st === 'fall' || st === 'glide' ? 1.7 + s(t * 20) * .1 : st === 'jump' ? .1 : .08 + br * .04) * -1;
    if (p.jaw) p.jaw.rotation.x = st === 'atk' || st === 'cast' ? .55 : st === 'win' ? .3 : .06 + br * .03;
  } else {
    const hit = st === 'atk' ? s(clamp(q / .35, 0, 1) * Math.PI) : 0; sy = 1 + br * .025; sx = 1 - br * .012;
    if (st === 'hurt') { rx = -.35; sy = .85; sx = 1.1; } if (st === 'guard') { sy = .86; sx = 1.08; }
    rx += hit * .5; if (st === 'cast') { sy = 1 + s(t * 18) * .04; ty = .06; } if (st === 'win') ty = Math.abs(s(t * 6)) * .15;
    if (f.kind === 'hop' || f.kind === 'daruma') { if (run) { const h = Math.abs(s(w * .4)); ty = h * .32; sy = .82 + h * .3; sx = 1.12 - h * .2; } if (f.kind === 'daruma' && !run) rz = s(t * 2) * .1; if (p.armL && f.kind === 'daruma') { R('armL', 0, 0, s(t * 3) * .12 + hit); R('armR', 0, 0, -s(t * 3) * .12 - hit); } }
    if (f.kind === 'crab') { R('armL', -hit, 0, .1 + s(t * 4) * .1); R('armR', -hit, 0, -.1 - s(t * 4) * .1); if (run) { rz = s(w) * .09; ty = Math.abs(s(w)) * .04; } }
    if (f.kind === 'snake') { R('head', s(t * 2) * .08 - hit * .3, s(t * 1.6) * .25, 0); if (run) { ry = s(w * .5) * .22; sy = 1 + s(w) * .05; } }
    if (f.kind === 'roll') { if (run) { rx = 0; const k = (w * .22) % 1, a = ease(k); p.body.rotation.x = a * Math.PI / 2; ty = s(a * Math.PI) * .12; if (p.body.rotation.x > 1.55) p.body.rotation.x = 0; } else p.body.rotation.x = st === 'atk' ? q * 14 % 6.283 * (q < .45 ? 1 : 0) : 0; }
    if (f.kind === 'car') { p.key.rotation.y = t * (run ? 9 : 2); if (run) { rz = s(w * 1.6) * .03; ty = Math.abs(s(w * 1.6)) * .02; } }
    if (f.kind === 'fly') { ty += .22 + s(t * 3) * .1; const a = s(t * 34) * .5; R('armL', 0, -a - .2, 0); R('armR', 0, a + .2, 0); }
    if (f.kind === 'sit') { R('armR', st === 'atk' ? s(q * 16) * .8 : s(t * 3) * .28 - .1, 0, 0); if (run) { ty = Math.abs(s(w * .5)) * .22; rz = s(w * .5) * .12; } R('head', 0, s(t * 1.2) * .08, s(t * 1.5) * .05); }
    if (f.kind === 'wani') { rx = 0; p.jaw.rotation.x = -(st === 'cast' ? .75 + s(t * 20) * .03 : st === 'atk' ? .8 * (1 - clamp(q / .16, 0, 1)) : st === 'hurt' ? .35 : .1 + br * .05); if (st === 'atk') ty = 0; if (run) for (const [n, o] of [['legL', 0], ['legR', 3.14], ['leg3', 3.14], ['leg4', 0]]) p[n].rotation.x = s(w + o) * .5; }
    if (f.kind === 'sucker') { rx = st === 'cast' ? -.14 : hit * .2 - (st === 'hurt' ? .15 : 0); ry = s(t * 1.3) * .08; const a = t * (st === 'cast' || run ? 22 : 5); R('armL', 0, a, 0); R('armR', 0, -a, 0); if (st === 'cast') { sx = 1 + s(t * 30) * .015; } }
    if (f.kind === 'clock') { rx = hit * .35 - (st === 'hurt' ? .2 : 0); p.hammer.rotation.z = st === 'cast' || f.rage ? s(t * 60) * .5 : s(t * 2) * .04; p.hand2.rotation.z = -t * (f.rage ? 5 : 1); p.hand1.rotation.z = -t / 6; p.key.rotation.z = t * 1.2; if (st === 'cast') { rz = s(t * 50) * .035; } R('armR', -hit * 2.2 - (st === 'cast' ? .8 : 0), 0, -s(t * 2) * .06); R('armL', 0, 0, s(t * 2) * .06); if (run) { ty = Math.abs(s(w * .4)) * .1; } }
  }
  if (p.key && f.id === 'buriki') p.key.rotation.z = t * 1.5;
  // ころん: たおれている
  const ko = st === 'ko' || f.down; f.kd = damp(f.kd || 0, ko ? 1 : 0, ko ? 14 : 9, dt); const k = f.kd;
  B.position.y = (f.baseY || 0) + ty * (1 - k) + (f.long || f.kind === 'sucker' ? .05 : f.w * .35) * k; B.rotation.set(rx * (1 - k) - (f.long ? 0 : 1.5) * k, ry, rz + (f.long ? 2.6 * k : 0)); if (f.long) B.position.y += .55 * k; const u = f.boss || 1; B.scale.set(sx * u, sy * u, sx * u);
  f.yaw = damp(f.yaw, f.ry, 14, dt); f.root.rotation.y = f.yaw;
}

// ---------- 顔写真（画面の部品用） ----------
const portraits = {};
function portrait(id) {
  if (portraits[id]) return portraits[id];
  const S = 160, f = fig(id), sc = new T.Scene(), c = new T.PerspectiveCamera(26, 1, .1, 30); f.ry = f.yaw = .42; poseFig(f, .5); sc.add(f.root); sc.environment = scene.environment; sc.environmentIntensity = .75;
  const l = new T.DirectionalLight('#fff4e2', 2.6); l.position.set(-3, 5, 6); const h = new T.HemisphereLight('#fff', '#b9a', .9); sc.add(l, h);
  const big = !!f.boss, y = big ? f.h * .52 : f.h * .66, d = big ? f.h * 2.6 + 2.2 : 2; c.position.set(.0, y + d * .08, d); c.lookAt(0, y, 0);
  const rt = new T.WebGLRenderTarget(S, S, { samples: 4 }); const old = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, c);
  const px = new Uint8Array(S * S * 4); renderer.readRenderTargetPixels(rt, 0, 0, S, S, px); renderer.setRenderTarget(null); renderer.setClearAlpha(old);
  for (let i = 0; i < px.length; i++) if (i % 4 < 3) { const v = px[i] / 255; px[i] = 255 * (v < .0031 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055); }
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), im = x.createImageData(S, S); for (let r = 0; r < S; r++) im.data.set(px.subarray((S - 1 - r) * S * 4, (S - r) * S * 4), r * S * 4); x.putImageData(im, 0, 0);
  rt.dispose(); freeGroup(f.root); l.dispose && l.dispose(); return portraits[id] = cv.toDataURL();
}
