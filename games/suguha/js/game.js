// 直刃：本体。まっすぐ・速く・切り筋の上を振り抜くと斬れる
(() => {
  const $ = id => document.getElementById(id), cv = $('c'), c = cv.getContext('2d');
  const { T: DEF, split, area, centroid, drawPiece, chord, inside, sprite, SERIF } = Targets;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3), TAU = Math.PI * 2, KAN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  const kan = n => n <= 10 ? KAN[n] : n < 20 ? '十' + KAN[n - 10] : n < 100 ? KAN[n / 10 | 0] + '十' + (n % 10 ? KAN[n % 10] : '') : String(n);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const buzz = p => { try { navigator.vibrate && !Snd.muted && navigator.vibrate(p); } catch (e) {} };

  const BLADES = [{ name: '白銀', col: '190,226,255', need: 0 }, { name: '若葉', col: '130,240,170', need: 15 }, { name: '紅蓮', col: '255,92,72', need: 30 }, { name: '黄金', col: '255,206,92', need: 50 }];
  const RANKS = [[0, '見習い'], [6, '門弟'], [14, '剣士'], [24, '師範'], [36, '剣豪'], [50, '剣聖'], [70, '直刃']];
  const SCENE_AT = [0, 9, 20, 32];
  let save = { best: 0, ren: 0, line: 0, tut: 0, blade: 0 };
  try { save = Object.assign(save, JSON.parse(localStorage.getItem('suguha.save') || '{}')); } catch (e) {}
  const store = () => { try { localStorage.setItem('suguha.save', JSON.stringify(save)); } catch (e) {} };

  let W = 0, H = 0, S = 1, D = 1, scenes = [], sceneK = 1, cx = 0, cy = 0, hudTop = 0;
  let sceneNow = 0, scenePrev = -1, sceneMix = 1;
  function resize() {
    W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, 2); cv.width = W * D; cv.height = H * D; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    S = Math.min(W / 540, H / 850); cx = W / 2; cy = H * .5; sceneK = Math.min(D, 1.5); scenes = []; hudTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0;
    ambient.length = 0;
  }
  const scene = i => scenes[i] || (scenes[i] = Scenes.render(i, W * sceneK, H * sceneK, S * sceneK));
  // 次の景色は、手があいているときに先に描いておく
  const warm = () => { const i = [0, 1, 2, 3].find(i => !scenes[i]); if (i !== undefined && (G.mode !== 'play' || G.phase === 'gap' || G.phase === 'enter')) scene(i); setTimeout(warm, 500); };

  // ───────── 状態
  const G = { mode: 'title', phase: '', pt: 0, t: 0, paused: false };
  let tg = null, pieces = [], parts = [], fx = [], trail = [], stroke = null, freeze = 0, shake = 0, dark = 0, slowV = 0, ambient = [];

  // 進むほど厳しくなる
  function rules(d) {
    const t = 1 - Math.exp(-d / 21);
    const touch = G.touch ? 1.15 : 1;
    return { bend: lerp(15, 4.6, t) * touch, off: lerp(38, 11, t) * touch, time: lerp(3.8, 1.2, t), dur: lerp(780, 300, t), perfect: lerp(.28, .55, t), link: lerp(1.7, .62, t) };
  }

  function start(practice) {
    Snd.init(); Snd.ui(); Snd.music(true); Snd.slow(false); Snd.pause(false);
    Object.assign(G, { mode: 'play', practice: practice || 0, depth: practice || 0, made: 0, count: 0, score: 0, shown: 0, ren: 0, maxRen: 0, blades: 3, hone: 0, issen: 0, lines: [], bestLine: null, seen: {}, sinceM: 0, last: '', paused: false });
    const dev = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && +new URLSearchParams(location.search).get('depth'); if (dev && !practice) G.depth = G.made = dev;
    tg = null; pieces = []; parts = []; fx = []; trail = []; stroke = null; dark = slowV = 0; screen(''); setScene(true); phase('gap');
  }
  const phase = p => { G.phase = p; G.pt = 0; };
  function setScene(now) { let i = 0; SCENE_AT.forEach((d, k) => { if (G.made >= d) i = k; }); if (G.practice) i = [2, 14, 30].indexOf(G.practice); if (i !== sceneNow) { scenePrev = now ? -1 : sceneNow; sceneNow = i; sceneMix = now ? 1 : 0; ambient.length = 0; if (!now) fx.push({ k: 'place', t: 0, life: 2.6, text: Scenes.NAMES[i] }); } }

  // ───────── 次の的
  function mkGuide(def, a, ox, oy) {
    const L = { x: ox, y: oy, dx: Math.cos(a), dy: Math.sin(a) }, u = chord(def.P, L) || [-60, 60], m = (u[0] + u[1]) / 2, half = (u[1] - u[0]) / 2;
    return { x: L.x + L.dx * m, y: L.y + L.dy * m, dx: L.dx, dy: L.dy, half, hl: Math.max(half + 34, 125), a, done: false };
  }
  function spawn() {
    const d = G.depth; let kind = 'single'; G.count++; G.sinceM++;
    if (d >= 13 && (!G.seen.midare || (G.sinceM >= 8 && Math.random() < .4) || G.sinceM > 12)) kind = 'midare';
    else if (d >= 19 && (!G.seen.triple || Math.random() < .22)) kind = 'triple';
    else if (d >= 7 && (!G.seen.double || Math.random() < .3)) kind = 'double';
    if (kind === 'midare') G.sinceM = 0;
    let pool = ['makiwara', 'bamboo', 'melon', 'daikon']; if (d >= 4) pool.push('lantern', 'daruma'); if (d >= 15) pool.push('kabuto', 'lantern', 'daruma');
    pool = pool.filter(q => q !== G.last); let id = G.count === 1 ? 'makiwara' : kind === 'midare' ? (G.seen.midare ? pick(['oni', 'oni', 'daruma', 'melon', 'kabuto']) : 'oni') : pick(pool); G.last = id;
    const def = DEF[id], r = rules(d), rad = Math.PI / 180, guides = [], tall = def.tall;
    if (kind !== 'midare') {
      const n = kind === 'triple' ? 3 : kind === 'double' ? 2 : 1, lim = d < 3 ? 34 : 48;
      if (tall) { let sg = Math.random() < .5 ? 1 : -1; for (let i = 0; i < n; i++) { const oy = n === 1 ? rand(-70, 60) : n === 2 ? (i ? 72 : -72) + rand(-14, 14) : (i - 1) * 108; guides.push(mkGuide(def, sg * rand(G.count === 1 ? 24 : 8, n === 3 ? 26 : lim) * rad, 0, oy)); sg *= -1; } }
      else { const base = rand(0, 180); for (let i = 0; i < n; i++) guides.push(mkGuide(def, (base + i * (180 / n) + (n > 1 ? rand(-14, 14) : 0)) * rad, rand(-22, 22), rand(-22, 22))); }
    }
    const toss = !def.stand, mv = toss && kind !== 'midare' && d >= 5 && Math.random() < .5, amp = mv ? Math.min(lerp(40, 125, clamp(d / 34, 0, 1)), W / S / 2 - def.w / 2 - 24) : 0;
    tg = { id, def, kind, guides, r, toss, amp: Math.max(0, amp), w: rand(1.3, 1.9) * (Math.random() < .5 ? -1 : 1), spin: toss && d >= 24 && kind === 'single' && Math.random() < .4 ? rand(.35, .7) * pick([-1, 1]) : 0,
      veil: d >= 26 && kind !== 'midare' && Math.random() < .35, rot0: toss && kind !== 'midare' ? rand(-.22, .22) : 0, x: 0, y: 0, rot: 0, t: 0, cuts: [], hits: 0, wob: 0, foot: def.stand ? def.h / 2 : 0, max: 1, cut: false };
    tg.need = kind === 'midare' ? Math.min(11, 5 + Math.floor((d - 13) / 6)) : guides.length;
    tg.time = kind === 'midare' ? 4.4 : r.time * (kind === 'triple' ? 1.45 : kind === 'double' ? 1.2 : 1) * (tg.veil ? 1.15 : 1); if (G.count === 1) tg.time = 6;
    tg.wait = !save.tut && kind === 'single' && G.count === 1 && !G.practice; tg.left = tg.max = tg.time; pieces = [{ p: def.P.map(q => ({ ...q })), x: 0, y: 0, r: 0, whole: true }]; stroke = stroke && { pts: [], down: true };
    const msg = kind === 'midare' ? ['乱れ斬り', `まっすぐ ${tg.need}回、切りきざめ`] : kind === 'triple' ? ['三連', 'つづけて 3本'] : kind === 'double' ? ['二連', 'つづけて 2本'] : tg.veil ? ['心眼', '線が消える。おぼえて斬れ'] : null;
    const key = tg.veil && kind === 'single' ? 'veil' : kind;
    if (msg) { tg.call = G.seen[key] ? .55 : 1.15; fx.push({ k: 'call', t: 0, life: tg.call + .15, text: msg[0], sub: msg[1] }); Snd.call(kind === 'midare' ? 4 : kind === 'triple' ? 3 : 2); }
    G.seen[key] = 1; phase('enter');
  }
  function pose(dt) {
    if (!tg) return; tg.t += dt * (G.phase === 'live' && tg.kind === 'midare' ? .3 : 1);
    const e = G.phase === 'enter' ? easeOut(G.pt / .32) : 1;
    if (tg.toss) { tg.x = Math.sin(tg.t * tg.w) * tg.amp * e; tg.y = (1 - e) * 620 - 10 + Math.sin(tg.t * 1.7) * 7; tg.rot = tg.rot0 + (1 - e) * 2.4 + (tg.spin ? tg.spin * tg.t : Math.sin(tg.t * 1.1) * .035); }
    else { tg.x = 0; tg.y = (1 - e) * 90; tg.alpha = e; tg.rot = 0; }
    tg.wob *= Math.pow(.002, dt);
  }

  // ───────── 刀の軌道
  const toLocal = (x, y) => { const dx = (x - cx) / S - tg.x, dy = (y - cy) / S - tg.y, k = Math.cos(-tg.rot), s = Math.sin(-tg.rot); return [dx * k - dy * s, dx * s + dy * k]; };
  const toWorld = (x, y) => { const k = Math.cos(tg.rot), s = Math.sin(tg.rot); return [x * k - y * s + tg.x, x * s + y * k + tg.y]; };
  let lastW = 0;
  function point(x, y, t) {
    const l = trail[trail.length - 1]; trail.push({ x, y, t: performance.now(), n: !stroke.moved });
    if (l && stroke.moved) { const v = Math.hypot(x - l.x, y - l.y) / S / Math.max(4, t - (stroke.lt || t)); if (v > 1.3 && t - lastW > 210) { lastW = t; Snd.whoosh(clamp(v / 5, 0, 1)); } }
    stroke.moved = true; stroke.lt = t;
    if (G.mode !== 'play' || G.phase !== 'live' || !tg) return;
    const [lx, ly] = toLocal(x, y), p = stroke.pts, q = p[p.length - 1];
    if (q) { const n = Math.min(80, Math.floor(Math.hypot(lx - q.x, ly - q.y) / 9)); for (let i = 1; i <= n; i++) { const k = i / (n + 1); p.push({ x: lerp(q.x, lx, k), y: lerp(q.y, ly, k), t: lerp(q.t, t, k) }); } }
    p.push({ x: lx, y: ly, t }); if (p.length > 900) p.splice(0, 300);
    tg.kind === 'midare' ? checkFree(false) : check(false);
  }
  function fit(seg) {
    // 点の間かくをそろえてから、いちばん合う直線を出す
    const P = [seg[0]]; for (const q of seg) { const l = P[P.length - 1]; if (Math.hypot(q.x - l.x, q.y - l.y) >= 5) P.push(q); } if (P.length < 3) P.push(seg[seg.length - 1]);
    let mx = 0, my = 0; for (const q of P) { mx += q.x; my += q.y; } mx /= P.length; my /= P.length;
    let xx = 0, yy = 0, xy = 0; for (const q of P) { const a = q.x - mx, b = q.y - my; xx += a * a; yy += b * b; xy += a * b; }
    const a = Math.atan2(2 * xy, xx - yy) / 2; let dx = Math.cos(a), dy = Math.sin(a); const f = seg[0], e = seg[seg.length - 1]; if ((e.x - f.x) * dx + (e.y - f.y) * dy < 0) { dx = -dx; dy = -dy; }
    let bend = 0, at = P[0]; for (const q of P) { const v = Math.abs((q.x - mx) * -dy + (q.y - my) * dx); bend = Math.max(bend, v); }
    // 印は、始めと終わりを結んだ線からいちばん離れた所に付ける
    const ea = Math.atan2(e.y - f.y, e.x - f.x); let far = -1; for (const q of P) { const v = Math.abs((q.x - f.x) * -Math.sin(ea) + (q.y - f.y) * Math.cos(ea)); if (v > far) { far = v; at = q; } }
    return { x: mx, y: my, dx, dy, bend, at, dur: e.t - f.t, len: Math.hypot(e.x - f.x, e.y - f.y) };
  }
  const straight = f => clamp(100 - f.bend / Math.max(120, f.len) * 420, 0, 100);
  function check(up) {
    const p = stroke.pts; if (p.length < 2) return;
    const e = p[p.length - 1]; let far = p[0], m = 0; for (const q of p) { const l = Math.hypot(q.x - e.x, q.y - e.y); if (l > m) { m = l; far = q; } }
    if (m < 40) { if (up) p.length = 0; return; }
    const cxm = (e.x + far.x) / 2, cym = (e.y + far.y) / 2, ang = Math.atan2(e.y - far.y, e.x - far.x);
    let g = null, bs = 1e9; for (const q of tg.guides) if (!q.done) { let da = Math.abs(ang - q.a) % Math.PI; da = Math.min(da, Math.PI - da); const s = da * 190 + Math.abs((cxm - q.x) * -q.dy + (cym - q.y) * q.dx); if (s < bs) { bs = s; g = q; } }
    const u = q => (q.x - g.x) * g.dx + (q.y - g.y) * g.dy, ue = u(e), s = Math.sign(ue);
    if (Math.abs(ue) >= g.hl) for (let i = p.length - 1; i >= 0; i--) if (u(p[i]) * s <= -g.hl) { let j = p.length - 1; while (j > i + 2 && u(p[j - 1]) * s >= g.hl) j--; return judge(p.slice(i, j + 1), g); }
    if (!up) return;
    const hit = p.some(q => inside(DEF[tg.id].P, q.x, q.y));
    if (!hit) { p.length = 0; return; } // 空振りはとがめない
    const f = p[0]; if (u(f) * s < -g.half && Math.abs(ue) > g.half) return judge(p.slice(), g);
    miss(inside(DEF[tg.id].P, f.x, f.y) || inside(DEF[tg.id].P, e.x, e.y) ? 'shallow' : 'off', p.slice(), fit(p), g);
  }
  function judge(seg, g) {
    const f = fit(seg), r = tg.r; let off = 0; for (const k of [-g.half, g.half]) { const gx = g.x + g.dx * k, gy = g.y + g.dy * k; off = Math.max(off, Math.abs((gx - f.x) * -f.dy + (gy - f.y) * f.dx)); }
    const a = f.bend / r.bend, b = off / r.off, d = f.dur / r.dur, top = Math.max(a, b, d);
    if (top > 1) return miss(top === a ? 'bent' : top === b ? 'off' : 'slow', seg, f, g);
    const q = Math.max(a, b), grade = q < r.perfect ? 2 : q < lerp(r.perfect, 1, .55) ? 1 : 0, line = straight(f);
    g.done = true; g.grade = grade; tg.cuts.push(f); tg.hits++; tg.off = off; stroke.pts = [seg[seg.length - 1]];
    record(line, seg, f); addFx(f, grade === 2, tg.hits < tg.need);
    if (tg.hits >= tg.need) finish(); else { tg.left = Math.min(tg.left, r.link); tg.max = r.link; Snd.tick(tg.hits); shake = Math.max(shake, 3); buzz(8); }
  }
  function record(line, seg, f) { G.lines.push(line); if (!G.bestLine || line > G.bestLine.v || (line === G.bestLine.v && f.len > G.bestLine.len)) { const n = Math.max(1, Math.floor(seg.length / 40)); G.bestLine = { v: line, len: f.len, f, pts: seg.filter((_, i) => i % n === 0 || i === seg.length - 1) }; } tg.line = Math.min(tg.line === undefined ? 100 : tg.line, line); }
  function checkFree(up) {
    const p = stroke.pts; if (p.length < 2) return; const rx = tg.def.w * .44, ry = tg.def.h * .44, IN = q => (q.x / rx) ** 2 + (q.y / ry) ** 2 < 1, e = p[p.length - 1];
    if (IN(e) && !up) return;
    let i = p.length - 1; while (i >= 0 && !IN(p[i])) i--; if (i < 0) { if (p.length > 60) p.splice(0, p.length - 12); return; }
    let j = i; while (j > 0 && IN(p[j])) j--; const seg = p.slice(Math.max(0, j - 2), i + 2); stroke.pts = [e]; if (seg.length < 3) return;
    const f = fit(seg); if (f.len < Math.min(rx, ry) * .8) return;
    const same = tg.cuts.some(q => { let da = Math.abs(Math.atan2(f.dy, f.dx) - Math.atan2(q.dy, q.dx)) % Math.PI; da = Math.min(da, Math.PI - da); return da < .1 && Math.abs((f.x - q.x) * -q.dy + (f.y - q.y) * q.dx) < 12; });
    const [wx, wy] = toWorld(f.x, f.y);
    if (same) { pop(wx, wy, '同じ筋', '#b9c6d4'); Snd.dull(); return; }
    if (f.bend > tg.r.bend * 1.1 || f.dur > 620) { pop(wx, wy, f.dur > 620 ? '遅い' : '曲がり', '#ff8d78'); Snd.dull(); fx.push({ k: 'bad', t: 0, life: .35, pts: seg }); return; }
    tg.cuts.push(f); tg.hits++; tg.wob = .06 * (tg.hits % 2 ? 1 : -1); record(straight(f), seg, f); addFx(f, false, true); Snd.tick(tg.hits); buzz(8); shake = Math.max(shake, 4);
    burst(wx, wy, 7, tg.def, f, 260); if (tg.hits >= tg.need * 2) tg.left = Math.min(tg.left, .12);
  }
  function addFx(f, perfect, hang) { const [x, y] = toWorld(f.x, f.y), a = Math.atan2(f.dy, f.dx) + tg.rot; if (!hang) fx.push({ k: 'line', x, y, a, t: 0, life: perfect ? .5 : .28, perfect }); }

  // ───────── 斬れた
  function shatter(cuts, power) {
    let ps = [tg.def.P.map(q => ({ ...q }))];
    for (const f of cuts) { const nx = []; for (const p of ps) { const r = ps.length + nx.length < 44 ? split(p, f) : []; r.length > 1 ? nx.push(...r) : nx.push(p); } ps = nx; }
    const last = cuts[cuts.length - 1], one = cuts.length === 1, base = !tg.toss && tg.kind !== 'midare';
    pieces = ps.map(p => { const m = centroid(p), stay = base && inside(p, 0, tg.def.h / 2 - 14), side = Math.sign((m.x - last.x) * -last.dy + (m.y - last.y) * last.dx) || 1;
      let vx, vy, vr; if (power) { const a = Math.atan2(m.y, m.x) + rand(-.4, .4), v = rand(260, 620); vx = Math.cos(a) * v; vy = Math.sin(a) * v - 180; vr = rand(-7, 7); }
      else { const dn = last.dy >= 0 ? 1 : -1, sl = one && base ? 150 : 60; vx = last.dx * dn * sl + -last.dy * side * 55; vy = last.dy * dn * sl + last.dx * side * 55 - (base ? 0 : 60); vr = rand(.3, 1.2) * side * (last.dx * dn > 0 ? 1 : -1); if (!one) { vx += m.x * .9; vr *= 1.5; } }
      return { p: p.map(q => ({ x: q.x - m.x, y: q.y - m.y, c: q.c })), ox: m.x, oy: m.y, x: m.x, y: m.y, r: 0, vx, vy, vr, stay, hold: power ? 0 : .1, y0: m.y }; }).sort((a, b) => b.y - a.y);
  }
  function burst(x, y, n, def, f, v) {
    const dx = f ? f.dx : 1, dy = f ? f.dy : 0, len = f ? f.len * .4 : 60;
    for (let i = 0; i < n; i++) { const k = rand(-1, 1), a = Math.random() * TAU, s = rand(.2, 1) * v, sp = def.mat === 'iron'; parts.push({ k: sp ? 'spark' : def.mat === 'juice' ? 'drop' : def.mat === 'paper' ? 'paper' : 'chip', x: x + dx * k * len, y: y + dy * k * len, vx: Math.cos(a) * s + dx * s * .7, vy: Math.sin(a) * s + dy * s * .7 - v * .35, r: a, vr: rand(-9, 9), s: rand(3, 9), col: pick(def.chips), t: 0, life: rand(.4, 1) }); }
  }
  function finish() {
    const midare = tg.kind === 'midare', grade = midare ? (tg.hits >= tg.need * 1.6 ? 2 : tg.hits > tg.need ? 1 : 0) : Math.min(...tg.guides.map(g => g.grade)), last = tg.cuts[tg.cuts.length - 1];
    tg.cut = true; shatter(tg.cuts, midare); const [x, y] = toWorld(last.x, last.y);
    burst(x, y, midare ? 90 : grade === 2 ? 34 : 20, tg.def, midare ? null : last, midare ? 620 : 330);
    const mult = midare ? tg.hits * .7 : tg.need * [1, 1.15, 1.35][tg.need - 1], gain = Math.round(100 * mult * [1, 1.5, 2.5][grade] * (1 + Math.min(G.ren, 60) * .05) / 10) * 10;
    G.score += gain; G.ren += midare ? 3 : tg.need; G.maxRen = Math.max(G.maxRen, G.ren); if (!G.practice) { G.depth++; G.made++; } else G.made++;
    if (grade === 2) { G.issen++; if (!G.practice && ++G.hone >= 5) { G.hone = 0; if (G.blades < 3) { G.blades++; fx.push({ k: 'place', t: 0, life: 1.8, text: '刃、研ぎなおす' }); Snd.restore(); } else { G.score += 500; fx.push({ k: 'place', t: 0, life: 1.8, text: '研ぎ澄ます  +500' }); } } }
    fx.push({ k: 'grade', t: 0, life: 1.05, text: midare ? ['乱刃', '見事', '無双'][grade] : ['斬', '見事', '一閃'][grade], grade, gain, line: tg.line, hits: midare ? tg.hits : 0 });
    freeze = midare ? .06 : grade === 2 ? .17 : .06; if (grade === 2 && !midare) dark = 1; shake = midare ? 20 : grade === 2 ? 12 : 7; buzz(midare ? [20, 30, 60] : grade === 2 ? 35 : 15);
    midare ? Snd.burst() : Snd.cut(tg.def.mat, grade === 2); if (tg.need > 1 && !midare) Snd.tick(tg.need + 2);
    if (!save.tut && !G.practice) { save.tut = 1; store(); } setScene(); Snd.heat(clamp(G.made / 34, 0, 1)); phase('done');
  }
  const WHY = { bent: ['曲がり', '手もとがぶれて、刃が曲がった'], off: ['逸れ', '切り筋から外れた'], slow: ['鈍い', 'もっと速く振り抜く'], shallow: ['浅い', '的の外まで振り抜く'], late: ['間に合わず', '線香が燃え尽きた'], few: ['届かず', '斬る数が足りない'] };
  function miss(why, seg, f, g) {
    tg.fail = { why, seg, f, g }; tg.wob = .09; if (!G.practice) { G.blades--; G.depth = Math.max(0, G.depth - 3); } G.ren = 0; shake = 9; Snd.fail(); buzz([30, 40, 30]); if (stroke) stroke.pts = [];
    let sub = WHY[why][1]; if (why === 'few') sub = `${tg.hits} / ${tg.need} 太刀`; fx.push({ k: 'fail', t: 0, life: 1.25, text: WHY[why][0], sub }); phase('fail');
  }
  function pop(x, y, text, col) { fx.push({ k: 'pop', x, y, t: 0, life: .6, text, col }); }

  // ───────── 毎フレーム
  function update(dt) {
    G.t += dt; shake *= Math.pow(.0008, dt); if (shake < .2) shake = 0; dark = Math.max(0, dark - dt * 3.4); if (sceneMix < 1) sceneMix = Math.min(1, sceneMix + dt / 1.6);
    const inM = tg && tg.kind === 'midare' && (G.phase === 'live' || G.phase === 'sheath'); slowV += ((inM ? 1 : 0) - slowV) * Math.min(1, dt * 9);
    for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.life);
    let pd = dt; if (freeze > 0) { freeze -= dt; pd = 0; } const wd = pd * (1 - slowV * .8);
    for (const p of parts) { p.t += wd; p.vy += (p.k === 'paper' ? 260 : p.k === 'smoke' ? -10 : 900) * wd; if (p.k === 'paper' || p.k === 'chip') { p.vx *= 1 - 1.8 * wd; p.vy *= 1 - 1.4 * wd; } p.x += p.vx * wd; p.y += p.vy * wd; p.r += p.vr * wd; } parts = parts.filter(p => p.t < p.life);
    stepAmbient(wd || dt * .1);
    if (G.mode !== 'play') return;
    G.pt += dt; G.shown += (G.score - G.shown) * Math.min(1, dt * 10); if (Math.abs(G.score - G.shown) < 1) G.shown = G.score;
    if (G.phase !== 'done') pose(dt);
    if (tg && tg.cut) for (const p of pieces) { if (p.stay) continue; let d = pd; if (p.hold > 0) { p.hold -= pd; d = pd * .35; } else p.vy += 1500 * d; p.x += p.vx * d; p.y += p.vy * d; p.r += p.vr * d; }
    switch (G.phase) {
      case 'gap': if (G.pt > .12) spawn(); break;
      case 'enter': if (G.pt > Math.max(.34, tg.call || 0)) { phase('live'); if (tg.kind === 'midare') Snd.slow(true); if (stroke) stroke.pts = []; } break;
      case 'live': if (!tg.wait) tg.left -= dt; if (tg.left <= 0) { if (tg.kind === 'midare') { Snd.slow(false); if (tg.hits >= tg.need) { phase('sheath'); Snd.sheath(); } else miss('few'); } else miss('late'); } break;
      case 'sheath': if (G.pt > .52) finish(); break;
      case 'done': if (G.pt > (tg.kind === 'midare' ? 1.15 : lerp(.85, .55, clamp(G.depth / 25, 0, 1)))) { tg = null; phase('gap'); } break;
      case 'fail': if (G.pt > 1.2) { tg = null; G.blades <= 0 && !G.practice ? over() : phase('gap'); } break;
    }
  }
  function stepAmbient(dt) {
    const max = [26, 30, 110, 46][sceneNow] * (calm ? .4 : 1); while (ambient.length < max) { const z = Math.random(); ambient.push({ x: Math.random() * W, y: Math.random() * H, z, a: Math.random() * TAU, s: rand(.5, 1) }); }
    for (const p of ambient) { p.a += dt * (1 + p.s); const k = S * (.4 + p.z);
      if (sceneNow === 0) { p.x += Math.sin(p.a * .7) * 26 * k * dt; p.y += Math.cos(p.a * .5 + p.s * 9) * 16 * k * dt; }
      else if (sceneNow === 1) { p.x -= 46 * k * dt; p.y += (26 + Math.sin(p.a) * 22) * k * dt; } else if (sceneNow === 2) { p.x += Math.sin(p.a * .6) * 22 * k * dt - 14 * k * dt; p.y += 74 * k * dt; } else { p.x += Math.sin(p.a) * 30 * k * dt; p.y -= 58 * k * dt; }
      if (p.y > H + 12) { p.y = -10; p.x = Math.random() * W; } if (p.y < -12) { p.y = H + 8; p.x = Math.random() * W; } if (p.x < -14) p.x = W + 10; if (p.x > W + 14) p.x = -10; }
  }

  // ───────── 描く
  const text = (s, x, y, px, col, o = {}) => { c.font = `${o.w || 800} ${px}px ${SERIF}`; c.textAlign = o.a || 'center'; c.textBaseline = 'middle'; if (o.line !== 0) { c.lineJoin = 'round'; c.lineWidth = px * (o.line || .16); c.strokeStyle = o.sc || 'rgba(4,8,22,.78)'; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); };
  const vtext = (s, x, y, px, col, o) => [...s].forEach((ch, i) => text(ch, x, y + (i - (s.length - 1) / 2) * px * 1.08, px, col, o));
  function drawAmbient() {
    for (const p of ambient) { const r = S * (1 + p.z * 2.6);
      if (sceneNow === 0) { const a = Math.pow(Math.max(0, Math.sin(p.a * .9)), 2); c.fillStyle = `rgba(214,255,140,${a * .16})`; c.beginPath(); c.arc(p.x, p.y, r * 4, 0, 7); c.fill(); c.fillStyle = `rgba(240,255,190,${a})`; c.beginPath(); c.arc(p.x, p.y, r * .8, 0, 7); c.fill(); }
      else if (sceneNow === 1) { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(1, .35 + Math.abs(Math.sin(p.a * 1.3)) * .6); c.fillStyle = p.s > .75 ? '#e8643c' : '#c23a34'; c.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, q = r * (i % 2 ? .95 : [3.4, 3, 2.3, .5, .5, 2.3, 3][i / 2]); c.lineTo(Math.cos(a) * q * 1.15, Math.sin(a) * q * 1.15); } c.fill(); c.fillRect(-r * 3.4, -r * .16, r * 3.2, r * .32); c.restore(); }
      else if (sceneNow === 2) { c.fillStyle = `rgba(255,255,255,${.35 + p.z * .55})`; c.beginPath(); c.arc(p.x, p.y, r * .85, 0, 7); c.fill(); }
      else { c.fillStyle = `rgba(255,${120 + p.s * 90 | 0},70,${.35 + .5 * Math.abs(Math.sin(p.a * 2))})`; c.fillRect(p.x, p.y, r, r); } }
  }
  function drawStand() {
    const f = tg.def.h / 2, a = tg.alpha; c.save(); c.globalAlpha = a; c.translate(0, tg.y);
    c.fillStyle = 'rgba(2,6,16,.42)'; c.beginPath(); c.ellipse(16, f + 26, 142, 19, 0, 0, 7); c.fill();
    const wood = (x, y, w, h, k) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#9b6d48'); g.addColorStop(.2, '#6d4530'); g.addColorStop(1, '#27151a'); c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,226,170,.3)'; c.fillRect(x, y, w, 2); c.strokeStyle = 'rgba(24,10,12,.4)'; c.lineWidth = 1; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(x, y + h * i / 3); c.quadraticCurveTo(x + w * .5, y + h * i / 3 + k, x + w, y + h * i / 3); c.stroke(); } };
    wood(-22, f - 10, 44, 34, 0); wood(-118, f + 10, 236, 19, 3); wood(-128, f + 16, 30, 17, 0); wood(98, f + 16, 30, 17, 0); c.restore();
  }
  function drawGuide(g, i, live) {
    let al = live ? 1 : clamp(G.pt / .3, 0, 1); if (tg.veil && live) al = clamp(1 - (tg.time - tg.left - .15) / .4, 0, 1); if (g.done || al <= 0) return;
    const w = tg.r.off, e = g.hl + 26; c.save(); c.translate(g.x, g.y); c.rotate(g.a); c.globalAlpha = al;
    const b = c.createLinearGradient(-e, 0, e, 0); b.addColorStop(0, 'rgba(255,240,196,0)'); b.addColorStop(.2, 'rgba(255,240,196,.2)'); b.addColorStop(.8, 'rgba(255,240,196,.2)'); b.addColorStop(1, 'rgba(255,240,196,0)'); c.fillStyle = b; c.fillRect(-e, -w, e * 2, w * 2);
    c.strokeStyle = 'rgba(6,10,28,.75)'; c.lineWidth = 5; c.beginPath(); c.moveTo(-e, 0); c.lineTo(e, 0); c.stroke(); c.strokeStyle = '#fff4cf'; c.lineWidth = 2.2; c.stroke();
    const s = (G.t * .8 + i * .3) % 1, gx = lerp(-e, e, s), gl = c.createLinearGradient(gx - 46, 0, gx + 46, 0); gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(.5, '#fff'); gl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(Math.max(-e, gx - 46), -2.5, Math.min(92, e - gx + 46), 5);
    for (const k of [-1, 1]) { c.save(); c.translate(k * e, 0); c.rotate(Math.PI / 4); c.fillStyle = '#fff4cf'; c.strokeStyle = 'rgba(6,10,28,.8)'; c.lineWidth = 2; c.fillRect(-6, -6, 12, 12); c.strokeRect(-6, -6, 12, 12); c.restore(); }
    c.restore();
  }
  function sliver(a, L, w, col) { c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -w, L, 0); c.quadraticCurveTo(0, w, -L, 0); c.fillStyle = col; c.globalAlpha = a; c.fill(); }
  function drawTarget() {
    if (!tg) return; if (!tg.toss) drawStand();
    if (tg.def.glow && !tg.cut) { const g = c.createRadialGradient(tg.x, tg.y, 20, tg.x, tg.y, 300); g.addColorStop(0, `rgba(${tg.def.glow},.4)`); g.addColorStop(1, `rgba(${tg.def.glow},0)`); c.fillStyle = g; c.fillRect(tg.x - 300, tg.y - 300, 600, 600); }
    c.save(); c.translate(tg.x, tg.y + tg.foot); c.rotate(tg.rot + tg.wob * Math.sin(G.t * 60)); c.translate(0, -tg.foot); if (tg.alpha !== undefined) c.globalAlpha = tg.alpha;
    const k = S * D; if (!tg.cut) { const s = sprite(tg.id, k); c.drawImage(s.cv, -s.w / 2, -s.h / 2, s.w, s.h); }
    else for (const p of pieces) { if (p.y > 1100) continue; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.translate(-p.ox, -p.oy); drawPiece(c, tg.id, p.world || (p.world = p.p.map(q => ({ x: q.x + p.ox, y: q.y + p.oy, c: q.c }))), k); c.restore(); }
    c.globalAlpha = 1;
    if (!tg.cut) { // 切ったあと、離れる前の光る筋
      const sh = G.phase === 'sheath' ? 1 + Math.sin(G.pt * 40) * .2 : 1;
      for (const f of tg.cuts) { const u = chord(tg.def.P, f); if (!u) continue; c.save(); c.translate(f.x, f.y); c.rotate(Math.atan2(f.dy, f.dx)); c.translate((u[0] + u[1]) / 2, 0); const L = (u[1] - u[0]) / 2 + 30; sliver(.45, L, 13 * sh, `rgb(${BLADES[save.blade].col})`); sliver(1, L, 4.5 * sh, '#fff'); c.restore(); } c.globalAlpha = 1;
      if (G.phase === 'live' || (G.phase === 'enter' && G.pt > .2)) tg.guides.forEach((g, i) => drawGuide(g, i, G.phase === 'live'));
      if (tg.fail && tg.fail.seg) { const { seg, g, f, why } = tg.fail, al = clamp((1.2 - G.pt) * 4, 0, 1); c.globalAlpha = al; if (g) { c.strokeStyle = 'rgba(255,244,207,.75)'; c.lineWidth = 2; c.setLineDash([7, 7]); c.beginPath(); c.moveTo(g.x - g.dx * g.hl, g.y - g.dy * g.hl); c.lineTo(g.x + g.dx * g.hl, g.y + g.dy * g.hl); c.stroke(); c.setLineDash([]); }
        c.lineJoin = c.lineCap = 'round'; for (const [w, col] of [[9, 'rgba(20,4,12,.7)'], [4.5, '#ff5a44']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); seg.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.stroke(); }
        if (why === 'bent') { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(f.at.x, f.at.y, 17 + Math.sin(G.pt * 12) * 2, 0, 7); c.stroke(); } c.globalAlpha = 1; }
      for (const f of fx) if (f.k === 'bad') { c.globalAlpha = 1 - f.t / f.life; c.strokeStyle = '#ff5a44'; c.lineWidth = 4; c.beginPath(); f.pts.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.stroke(); c.globalAlpha = 1; }
    }
    c.restore();
    if (tg.wait && G.phase === 'live') { // はじめての人へのお手本
      const g = tg.guides[0], k = clamp((G.t % 1.7) / .55, 0, 1), e = easeOut(k), al = G.t % 1.7 < 1.1 ? 1 : 0, [x, y] = toWorld(g.x + g.dx * lerp(-g.hl - 40, g.hl + 40, e), g.y + g.dy * lerp(-g.hl - 40, g.hl + 40, e)); c.globalAlpha = al * .95; c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(x, y, 27, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 17, 0, 7); c.stroke(); c.globalAlpha = 1;
      text('線の上を、まっすぐ速く振り抜く', 0, 306, Math.max(25, 17 / S), '#fff6d8'); }
  }
  function drawParts() {
    for (const p of parts) { const a = 1 - p.t / p.life; c.globalAlpha = Math.min(1, a * 1.6); c.fillStyle = p.col;
      if (p.k === 'spark') { c.strokeStyle = p.col; c.lineWidth = 2.4 * a + .5; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); }
      else if (p.k === 'drop') { c.beginPath(); c.ellipse(p.x, p.y, p.s * .55, p.s * (.6 + Math.min(1, Math.hypot(p.vx, p.vy) / 700)), Math.atan2(p.vy, p.vx) + Math.PI / 2, 0, 7); c.fill(); }
      else if (p.k === 'smoke') { c.globalAlpha = a * .14; c.beginPath(); c.arc(p.x, p.y, p.s * (1.6 - a), 0, 7); c.fill(); }
      else { c.save(); c.translate(p.x, p.y); c.rotate(p.r); const w = p.k === 'paper' ? p.s * 1.5 : p.s * 2.1, h = p.k === 'paper' ? p.s * Math.abs(Math.cos(p.r * 1.3)) + 1 : p.s * .32; c.fillRect(-w / 2, -h / 2, w, h); c.restore(); } } c.globalAlpha = 1;
  }
  function drawTrail() {
    const now = performance.now(), life = 150 + slowV * 130; trail = trail.filter(p => now - p.t < life); let seg = []; const col = BLADES[save.blade].col;
    const flush = () => { if (seg.length > 1) for (const [w, a, cl] of [[20, .28, col], [11, .7, col], [5, 1, '255,255,255']]) { const L = [], R = []; seg.forEach((p, i) => { const q = seg[Math.max(0, i - 1)], n = seg[Math.min(seg.length - 1, i + 1)], l = Math.hypot(n.x - q.x, n.y - q.y) || 1, k = i / (seg.length - 1), f = (1 - (now - p.t) / life) * (k > .8 ? (1 - k) / .2 : 1) * w * S / 2, nx = -(n.y - q.y) / l * f, ny = (n.x - q.x) / l * f; L.push([p.x + nx, p.y + ny]); R.push([p.x - nx, p.y - ny]); }); c.fillStyle = `rgba(${cl},${a})`; c.beginPath(); L.concat(R.reverse()).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.fill(); } seg = []; };
    for (const p of trail) { if (p.n) flush(); const l = seg[seg.length - 1]; if (l) { const d = Math.hypot(p.x - l.x, p.y - l.y), n = Math.min(12, d / 24 | 0); for (let i = 1; i <= n; i++) seg.push({ x: lerp(l.x, p.x, i / (n + 1)), y: lerp(l.y, p.y, i / (n + 1)), t: lerp(l.t, p.t, i / (n + 1)) }); } seg.push(p); } flush();
  }
  function katana(x, y, L, ok) {
    c.save(); c.translate(x, y); if (!ok) c.globalAlpha = .42; const e = ok ? L : L * .52; c.beginPath(); c.moveTo(L * .28, -2.6); c.quadraticCurveTo(L * .65, -3.4, e, ok ? -7 : -4.2); if (!ok) c.lineTo(e - 4, 0); c.quadraticCurveTo(L * .7, 2.4, L * .28, 2.8); c.closePath(); const g = c.createLinearGradient(0, -5, 0, 4); g.addColorStop(0, '#7f93ad'); g.addColorStop(.5, '#fff'); g.addColorStop(1, '#c3d6e6'); c.fillStyle = g; c.fill(); c.fillStyle = '#d9a944'; c.fillRect(L * .25, -5.5, 3, 11); c.fillStyle = '#20263f'; c.fillRect(0, -2.8, L * .25, 5.6); c.fillStyle = '#e8e2d0'; for (let i = 0; i < 3; i++) c.fillRect(3 + i * L * .08, -1.3, 2.4, 2.6); c.restore();
  }
  const barY = () => W > 640 ? Math.max(hudTop + 24, cy - S * 318) : Math.max(hudTop + 118, cy - S * 318);
  function drawHud() {
    const top = hudTop + 14, L = 16; c.textAlign = 'left';
    text(Math.round(G.shown).toLocaleString('en-US'), L, top + 16, 30, '#fff6dc', { a: 'left', line: .14 });
    if (G.practice) text('稽古  平均 ' + (G.lines.length ? (G.lines.reduce((a, b) => a + b, 0) / G.lines.length).toFixed(1) : '--'), L, top + 48, 15, '#cfe4ea', { a: 'left', line: .2 });
    else { for (let i = 0; i < 3; i++) katana(L + i * 50, top + 50, 44, i < G.blades); for (let i = 0; i < 5; i++) { c.save(); c.translate(L + 5 + i * 14, top + 71); c.rotate(Math.PI / 4); c.fillStyle = i < G.hone ? '#ffd66e' : 'rgba(6,12,30,.5)'; c.strokeStyle = 'rgba(255,240,200,.75)'; c.lineWidth = 1.2; c.fillRect(-3.8, -3.8, 7.6, 7.6); c.strokeRect(-3.8, -3.8, 7.6, 7.6); c.restore(); } }
    // 線香：燃え尽きるまでに斬る
    if (tg && (G.phase === 'live' || G.phase === 'enter') && !tg.wait) {
      const w = Math.min(W - 60, 330), y = barY(), x0 = W / 2 - w / 2, k = clamp(tg.left / tg.max, 0, 1), xe = x0 + w * k, hot = k < .33;
      c.fillStyle = 'rgba(4,8,22,.55)'; c.fillRect(x0 - 3, y - 4, w + 6, 8); c.fillStyle = 'rgba(200,196,190,.28)'; c.fillRect(xe, y - 1, x0 + w - xe, 2); const g = c.createLinearGradient(0, y - 3, 0, y + 3); g.addColorStop(0, '#b58a5a'); g.addColorStop(1, '#5a3524'); c.fillStyle = g; c.fillRect(x0, y - 2.5, xe - x0, 5);
      const r = (hot ? 15 : 10) + Math.sin(G.t * 22) * 2, gl = c.createRadialGradient(xe, y, 0, xe, y, r); gl.addColorStop(0, '#fff6c8'); gl.addColorStop(.25, hot ? '#ff4a2a' : '#ff9a3c'); gl.addColorStop(1, 'rgba(255,80,20,0)'); c.fillStyle = gl; c.fillRect(xe - r, y - r, r * 2, r * 2);
      if (G.phase === 'live' && Math.random() < .3 * (1 - slowV * .7)) parts.push({ k: 'smoke', x: (xe - cx) / S, y: (y - cy) / S, vx: rand(-8, 8), vy: -34, r: 0, vr: 0, s: 7, col: '#e8eef2', t: 0, life: 1.1 });
    }
    const by = H - Math.max(48, S * 74);
    if (tg && tg.kind === 'midare' && (G.phase === 'live' || G.phase === 'sheath')) { const ok = tg.hits >= tg.need; text(`${kan(tg.hits)}`, W / 2, by - 6, 78 * Math.max(.75, S), ok ? '#ffd66e' : '#fff6dc'); text(ok ? '果たした。もっと斬れ' : `あと ${tg.need - tg.hits} 太刀`, W / 2, by + 44 * Math.max(.75, S), 18, '#e4eef2', { line: .22 }); }
    else if (G.ren > 1) { const q = G.phase === 'done' ? 1 + .35 * Math.pow(1 - clamp(G.pt / .25, 0, 1), 2) : 1; c.save(); c.translate(W / 2, by); c.scale(q, q); const n = String(G.ren), f = 62 * Math.max(.75, S); text(n, -f * .2, 0, f, G.ren >= 30 ? '#ffd66e' : '#fff6dc'); c.font = `800 ${f}px ${SERIF}`; const nw = c.measureText(n).width; text('連', -f * .2 + nw / 2 + f * .34, f * .14, f * .44, '#cfe4ea'); c.restore(); }
  }
  function drawFx() {
    const E = Math.max(.72, S);
    for (const f of fx) { const k = f.t / f.life;
      if (f.k === 'grade') { const a = clamp((1 - k) * 4, 0, 1), z = 1 + .9 * Math.pow(1 - clamp(f.t / .13, 0, 1), 2), col = ['#fff6dc', '#bfe8ee', '#ffd66e'][f.grade]; c.save(); c.globalAlpha = a; const side = Math.min(W / 2 - 46 * E, 245 * S); c.translate(W / 2 + side, cy - 60 * S); c.scale(z, z); vtext(f.text, 0, 0, (f.grade === 2 ? 76 : 60) * E, col); c.restore(); c.globalAlpha = a; text(f.hits ? `${f.hits} 太刀` : `直線 ${f.line.toFixed(1)}`, W / 2, H - Math.max(48, S * 74) - 62 * E, 20 * Math.max(.85, S), '#e4eef2', { line: .2 }); text('+' + f.gain, W / 2 - side, cy - 110 * S - f.t * 40, 24 * Math.max(.85, S), col, { line: .2 }); c.globalAlpha = 1; }
      else if (f.k === 'fail') { const a = clamp((1 - k) * 5, 0, 1); c.globalAlpha = a; text(f.text, W / 2, H * .5 + 300 * S - 24 * E, 50 * E, '#ff7a62'); text(f.sub, W / 2, H * .5 + 300 * S + 20 * E, 19 * Math.max(.85, S), '#fff0dc', { line: .22 }); c.globalAlpha = 1; }
      else if (f.k === 'call') { const a = Math.min(clamp(f.t / .1, 0, 1), clamp((f.life - f.t) / .16, 0, 1)), h = 128 * E; c.save(); c.globalAlpha = a; c.translate(W / 2, cy); c.rotate(-.05); const g = c.createLinearGradient(-W / 2, 0, W / 2, 0); g.addColorStop(0, 'rgba(6,8,22,.2)'); g.addColorStop(.5, 'rgba(6,8,22,.9)'); g.addColorStop(1, 'rgba(6,8,22,.2)'); c.fillStyle = g; c.fillRect(-W, -h / 2, W * 2, h); c.fillStyle = '#ffe9b8'; c.fillRect(-W, -h / 2, W * 2 * easeOut(f.t / .3), 2); c.fillRect(W - W * 2 * easeOut(f.t / .3), h / 2, W * 2, 2); text(f.text, lerp(40, 0, easeOut(f.t / .25)), -16 * E, 62 * E, '#fff6dc', { line: 0 }); text(f.sub, 0, 38 * E, 19 * E, '#ffd66e', { line: 0 }); c.restore(); }
      else if (f.k === 'place') { const a = Math.min(clamp(f.t / .3, 0, 1), clamp((f.life - f.t) / .5, 0, 1)); c.globalAlpha = a; text(f.text, W / 2, barY() + 34, 24 * E, '#fff0c4'); c.globalAlpha = 1; }
      else if (f.k === 'pop') { c.globalAlpha = 1 - k * k; text(f.text, cx + f.x * S, cy + f.y * S - k * 30, 26 * E, f.col); c.globalAlpha = 1; } }
  }
  function draw() {
    c.setTransform(D, 0, 0, D, 0, 0); const sx = calm ? 0 : rand(-shake, shake) * S, sy = calm ? 0 : rand(-shake, shake) * S;
    c.fillStyle = '#060a18'; c.fillRect(0, 0, W, H); const sc = 1 + shake * .0012;
    c.save(); c.translate(W / 2 + sx * .4, H / 2 + sy * .4); c.scale(sc, sc); if (sceneMix < 1 && scenePrev >= 0) c.drawImage(scene(scenePrev), -W / 2, -H / 2, W, H); c.globalAlpha = sceneMix; c.drawImage(scene(sceneNow), -W / 2, -H / 2, W, H); c.restore(); c.globalAlpha = 1;
    drawAmbient();
    if (slowV > .01) { const g = c.createRadialGradient(W / 2, cy, 90 * S, W / 2, cy, Math.hypot(W, H) * .55); g.addColorStop(0, `rgba(10,14,44,${.35 * slowV})`); g.addColorStop(1, `rgba(2,3,16,${.9 * slowV})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (dark > 0) { c.fillStyle = `rgba(3,5,16,${Math.min(calm ? .4 : .86, dark)})`; c.fillRect(0, 0, W, H); }
    if (G.mode === 'play') {
      c.save(); c.translate(cx + sx, cy + sy); c.scale(S, S); drawTarget(); drawParts();
      for (const f of fx) if (f.k === 'line') { const k = f.t / f.life; c.save(); c.translate(f.x, f.y); c.rotate(f.a); const L = (f.perfect ? 1500 : 420) * easeOut(k * 3 + .4); sliver((1 - k) * .55, L, (f.perfect ? 34 : 20) * (1 - k), `rgb(${BLADES[save.blade].col})`); sliver(1 - k * k, L, (f.perfect ? 11 : 8) * (1 - k), '#fff'); c.restore(); } c.globalAlpha = 1;
      c.restore(); drawTrail(); drawHud(); drawFx();
    } else { drawTrail(); if (G.mode === 'title' && !$('title').hidden) drawLogo(); }
  }

  // ───────── 題字「直刃」：すべての画を、刀のひと振りの形で描く
  const LOGO = [[[[8, 19], [92, 15]], 11], [[[51, 1], [47, 31]], 11], [[[31, 33], [31, 78]], 9], [[[31, 33], [73, 31]], 8], [[[73, 30], [73, 80]], 10], [[[33, 48], [71, 47]], 6.5], [[[33, 62], [71, 61]], 6.5], [[[31, 77], [74, 76]], 7.5], [[[13, 35], [13, 93]], 10], [[[9, 92], [97, 89]], 12],
    [[[122, 21], [194, 15]], 12], [[[190, 13], [190, 55], [168, 96]], 13], [[[156, 19], [152, 62], [114, 97]], 12], [[[118, 45], [146, 66]], 12]];
  let logoT = 0;
  function drawLogo() {
    const low = H <= 560, sz = Math.min(W * .74, H * (low ? .46 : .54), 480), k = sz / 210, x0 = W / 2 - 104 * k, y0 = H * (low ? .2 : .27) - 50 * k; c.save(); c.translate(x0, y0); c.scale(k, k);
    for (const pass of [0, 1]) LOGO.forEach(([p, w], i) => { const t = easeOut((logoT - .25 - i * .085) / .16); if (t <= 0) return; const P = []; const n = 22; for (let j = 0; j <= n; j++) { const u = j / n * t; P.push(p.length === 2 ? [lerp(p[0][0], p[1][0], u), lerp(p[0][1], p[1][1], u)] : [(1 - u) ** 2 * p[0][0] + 2 * u * (1 - u) * p[1][0] + u * u * p[2][0], (1 - u) ** 2 * p[0][1] + 2 * u * (1 - u) * p[1][1] + u * u * p[2][1]]); }
      const A = [], B = []; P.forEach((q, j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(n, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = j / n, ww = w * .66 * Math.pow(Math.min(1, u * 5.5), .75) * Math.pow(1 - u, .5) + .15, nx = -(b[1] - a[1]) / l * ww, ny = (b[0] - a[0]) / l * ww; A.push([q[0] + nx * .62, q[1] + ny * .62]); B.push([q[0] - nx * .62, q[1] - ny * .62]); });
      c.beginPath(); A.concat(B.reverse()).forEach((q, j) => j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath();
      if (!pass) { c.strokeStyle = 'rgba(4,12,32,.82)'; c.lineWidth = 3.4; c.lineJoin = 'miter'; c.miterLimit = 5; c.shadowColor = 'rgba(3,12,34,.9)'; c.shadowBlur = 26; c.stroke(); c.shadowBlur = 0; } else { const g = c.createLinearGradient(0, 0, 0, 100); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#fdf0cb'); g.addColorStop(1, '#a9cfe0'); c.fillStyle = g; c.fill(); } });
    // 仕上げのひと太刀
    const e = logoT - 1.65; if (e > 0 && e < .5) { c.translate(104, 54); c.rotate(-.2); sliver((1 - e * 2), 330 * easeOut(e * 5), 7 * (1 - e * 2), '#fff'); c.globalAlpha = 1; } c.restore();
    const a = clamp((logoT - 1.6) / .5, 0, 1); c.globalAlpha = a; text('す　ぐ　は', W / 2, y0 + 116 * k, Math.max(17, 9 * k), '#fff0c8', { line: .24 }); c.globalAlpha = 1;
  }

  // ───────── 画面（メニュー）
  function screen(id) { for (const s of ['title', 'keiko', 'pause', 'over']) $(s).hidden = s !== id; $('bar').hidden = id !== '' && id !== 'pause'; if (id) { const b = $(id).querySelector('button'); b && b.focus({ preventScroll: true }); } }
  function title() { G.mode = 'title'; G.paused = false; tg = null; fx = []; parts = []; logoT = 0; dark = 0; if (sceneNow) { sceneNow = 0; sceneMix = 1; ambient.length = 0; } Snd.music(false); Snd.slow(false); Snd.pause(false); refresh(); screen('title'); }
  function refresh() {
    $('rec').innerHTML = save.best ? `<span>最高 <b>${save.best.toLocaleString('en-US')}</b></span><span>最長 <b>${save.ren}</b> 連</span><span>直線 <b>${save.line.toFixed(1)}</b></span>` : 'まっすぐでなければ、斬れない。';
    $('blades').innerHTML = BLADES.map((b, i) => { const ok = save.ren >= b.need; return `<button type="button" data-b="${i}" ${ok ? '' : 'disabled'} aria-pressed="${save.blade === i}" style="--b:${b.col}"><i></i>${ok ? b.name : b.need + '連で解放'}</button>`; }).join('');
    $('mute').textContent = $('mute2').textContent = Snd.muted ? '音 切' : '音 入';
  }
  function over() {
    G.mode = 'over'; Snd.music(false); Snd.over(); const nb = G.score > save.best, unlock = BLADES.filter(b => b.need > save.ren && b.need <= G.maxRen), avg = G.lines.length ? G.lines.reduce((a, b) => a + b, 0) / G.lines.length : 0, line = G.bestLine ? G.bestLine.v : 0;
    save.best = Math.max(save.best, G.score); save.ren = Math.max(save.ren, G.maxRen); save.line = Math.max(save.line, line); store();
    const ri = RANKS.reduce((a, r, i) => G.made >= r[0] ? i : a, 0); $('rank').textContent = RANKS[ri][1]; $('next').textContent = RANKS[ri + 1] ? `あと ${RANKS[ri + 1][0] - G.made} 斬りで「${RANKS[ri + 1][1]}」` : '極めた。もう斬れぬものはない';
    $('score').textContent = G.score.toLocaleString('en-US'); $('newbest').hidden = !nb || !G.score; $('stats').innerHTML = [['斬った数', G.made], ['最長', G.maxRen + ' 連'], ['一閃', G.issen + ' 回'], ['直線の平均', avg.toFixed(1)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    $('unlock').textContent = unlock.length ? `刀「${unlock.map(b => b.name).join('」「')}」を手に入れた` : ''; $('best').hidden = !G.bestLine; $('bestv').textContent = line.toFixed(1); screen('over'); drawBest();
  }
  function drawBest() { // いちばんまっすぐだった一太刀を、水平にそろえて見せる
    const b = G.bestLine; if (!b) return; const k = $('bestc'), w = k.clientWidth || 280, h = 54; k.width = w * D; k.height = h * D; const q = k.getContext('2d'); q.scale(D, D); const f = b.f, P = b.pts.map(p => [(p.x - f.x) * f.dx + (p.y - f.y) * f.dy, (p.x - f.x) * -f.dy + (p.y - f.y) * f.dx]), a = Math.min(...P.map(p => p[0])), z = Math.max(...P.map(p => p[0])), m = (w - 24) / (z - a);
    q.strokeStyle = 'rgba(255,240,200,.35)'; q.setLineDash([4, 5]); q.beginPath(); q.moveTo(6, h / 2); q.lineTo(w - 6, h / 2); q.stroke(); q.setLineDash([]); q.lineCap = q.lineJoin = 'round'; for (const [lw, col] of [[8, `rgba(${BLADES[save.blade].col},.35)`], [2.5, '#fff']]) { q.lineWidth = lw; q.strokeStyle = col; q.beginPath(); P.forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](12 + (p[0] - a) * m, h / 2 + p[1] * m)); q.stroke(); }
  }
  function pause(p) { if (G.mode !== 'play' || G.paused === p) return; G.paused = p; if (stroke) stroke = null; trail = []; screen(p ? 'pause' : ''); Snd.pause(p); refresh(); }

  // ───────── 入力
  let pid = null;
  cv.addEventListener('pointerdown', e => { if (pid !== null || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) {} G.touch = e.pointerType === 'touch'; stroke = { pts: [], down: true }; point(e.clientX, e.clientY, e.timeStamp); });
  cv.addEventListener('pointermove', e => { if (e.pointerId !== pid || !stroke || G.paused) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of l.length ? l : [e]) { if (!stroke) break; point(q.clientX, q.clientY, q.timeStamp || e.timeStamp); } });
  const up = e => { if (e.pointerId !== pid) return; pid = null; if (stroke && G.mode === 'play' && G.phase === 'live' && tg && !G.paused && e.type === 'pointerup') tg.kind === 'midare' ? checkFree(true) : check(true); stroke = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'p') { if (!$('keiko').hidden) screen('title'); else pause(!G.paused); } if (e.key === 'm') mute(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
  const mute = () => { Snd.toggle(); refresh(); };
  const on = (id, f) => $(id).addEventListener('click', f);
  on('go', () => start()); on('again', () => start()); on('retry', () => start(G.practice)); on('resume', () => pause(false)); on('home', title); on('home2', title); on('pz', () => pause(true)); on('mute', mute); on('mute2', mute); on('toKeiko', () => { Snd.init(); Snd.ui(); screen('keiko'); }); on('back', () => { Snd.ui(); screen('title'); });
  document.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => start(+b.dataset.k)));
  $('blades').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) { save.blade = +b.dataset.b; store(); Snd.init(); Snd.ui(); refresh(); $('blades').children[save.blade].focus(); } });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { resize(); if (G.mode === 'over') drawBest(); }, 120); });

  let last = 0; function frame(t) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!G.paused) { logoT += dt; update(dt); draw(); } requestAnimationFrame(frame); }
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__suguha = { G, scene, get mix() { return [sceneNow, scenePrev, sceneMix, dark, slowV, shake]; }, get tg() { return tg; }, toWorld, get view() { return { cx, cy, S }; } }; // 手もとでの確認用
  resize(); title(); requestAnimationFrame(frame); setTimeout(warm, 900);
})();
