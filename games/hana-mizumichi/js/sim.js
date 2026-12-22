// 水粒と道具の当たり判定（画面を使わないので node でも動く）。部屋は 360×560。
(function (root) {
  const W = 360, H = 560, G = 620, R = 2.6, DT = 1 / 180, SPEED = 250, RATE = 45;
  const COLOR = { CLEAR: 1, RED: 2, YELLOW: 3, ORANGE: 4 };

  // 道具（プレイヤーが置く植物）
  const PIECES = {
    leaf: { name: 'ながい葉', len: 116 },
    short: { name: 'みじかい葉', len: 72 },
    bend: { name: 'まがり葉', radius: 46, sweep: 1.9 },
    mush: { name: 'ぽよんキノコ', len: 52, bounce: 0.86 },
    tube: { name: 'ラッパ花', len: 104 },
  };

  const seg = (ax, ay, bx, by, r, extra) => Object.assign({ ax, ay, bx, by, r }, extra);

  // 道具の当たり判定の線分。p = {t, x, y, a, f}
  function pieceSegs(p) {
    const d = PIECES[p.t], c = Math.cos(p.a), s = Math.sin(p.a);
    if (p.t === 'tube') return [];
    if (p.t === 'bend') {
      const out = [], n = 8;
      const pt = (i) => {
        // 下向きにふくらむ弧（器の形）。f で裏返すと山なり
        const q = Math.PI / 2 + (i / n - 0.5) * d.sweep, k = p.f ? -1 : 1;
        const lx = Math.cos(q) * d.radius, ly = (Math.sin(q) * d.radius - d.radius * 0.8) * k;
        return [p.x + lx * c - ly * s, p.y + lx * s + ly * c];
      };
      for (let i = 0; i < n; i++) out.push(seg(...pt(i), ...pt(i + 1), 4));
      return out;
    }
    const h = d.len / 2;
    return [seg(p.x - c * h, p.y - s * h, p.x + c * h, p.y + s * h, p.t === 'mush' ? 7 : 4, d.bounce ? { bounce: d.bounce } : null)];
  }
  const tubeEnds = (p) => {
    const c = Math.cos(p.a), s = Math.sin(p.a), h = PIECES.tube.len / 2;
    return { ax: p.x - c * h, ay: p.y - s * h, bx: p.x + c * h, by: p.y + s * h, c, s };
  };
  // 鉢：口の中心が (x,y)
  const potSegs = (f) => [
    seg(f.x - 21, f.y - 2, f.x - 15, f.y + 24, 3), seg(f.x + 21, f.y - 2, f.x + 15, f.y + 24, 3), seg(f.x - 15, f.y + 24, f.x + 15, f.y + 24, 3),
  ];

  function segHit(px, py, g) {
    const dx = g.bx - g.ax, dy = g.by - g.ay, l = dx * dx + dy * dy;
    let t = l ? ((px - g.ax) * dx + (py - g.ay) * dy) / l : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = g.ax + dx * t, qy = g.ay + dy * t;
    return [px - qx, py - qy];
  }

  function create(level) {
    let pieces = [], drops = [], seed = 12345, emit = 0, left = level.water, fail = null, time = 0;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const flowers = level.flowers.map((f) => ({ ...f, got: 0, harm: 0, wrong: 0 }));
    const events = [];
    let solids = [];
    const bloomed = (f) => f.got >= f.need;
    const locked = (f) => !!f.n && flowers.some((o) => o.n && o.n < f.n && !bloomed(o));
    const shutterOpen = () => flowers.some((f) => f.kind === 'key' && bloomed(f));

    function rebuild() {
      solids = [];
      for (const w of level.walls || []) solids.push(seg(w[0], w[1], w[2], w[3], 5));
      if (level.shutter && !shutterOpen()) { const w = level.shutter; solids.push(seg(w[0], w[1], w[2], w[3], 5)); }
      for (const f of flowers) solids.push(...potSegs(f));
      for (const p of pieces) solids.push(...pieceSegs(p));
    }
    rebuild();

    // じょうろの口の位置と水の向き
    function spawn(can) {
      const a = can.a + (rnd() - 0.5) * 0.03, v = SPEED + (rnd() - 0.5) * 8, o = (rnd() - 0.5) * 3;
      drops.push({ x: can.x - Math.sin(can.a) * o, y: can.y + Math.cos(can.a) * o, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: COLOR.CLEAR, age: 0, still: 0, tube: 0, used: -1 });
    }

    function hitFlower(d) {
      for (let i = 0; i < flowers.length; i++) {
        const f = flowers[i];
        if (Math.abs(d.x - f.x) > 17 || d.y < f.y - 1 || d.y > f.y + 20) continue;
        const cactus = f.kind === 'cactus';
        if (cactus || locked(f)) {
          f.harm++; f.wrong = 0.4; events.push({ type: 'wrong', flower: i });
          if (f.harm >= 8 && !fail) { fail = { flower: i, why: cactus ? 'cactus' : 'early' }; events.push({ type: 'fail' }); }
        } else if (d.c !== f.color) {
          f.got = Math.max(0, f.got - 1); f.wrong = 0.4; events.push({ type: 'wrong', flower: i });
        } else if (!bloomed(f)) {
          f.got++;
          events.push({ type: bloomed(f) ? 'bloom' : 'drink', flower: i });
          if (bloomed(f) && f.kind === 'key') { rebuild(); if (level.shutter) events.push({ type: 'gate' }); }
        }
        return true;
      }
      return false;
    }

    // 1回で 1/60 秒進める。can は注いでいる間だけ渡す
    function step(can) {
      time += 1 / 60;
      if (can && left > 0) {
        emit += RATE / 60;
        while (emit >= 1 && left > 0) { emit--; left--; spawn(can); }
      }
      for (const f of flowers) if (f.wrong > 0) f.wrong -= 1 / 60;
      for (let k = 0; k < 3; k++) {
        for (const d of drops) {
          if (d.dead) continue;
          d.age += DT;
          if (d.tube > 0) { // ラッパ花の中を通っている
            d.tube -= DT;
            if (d.tube <= 0) { const e = d.exit; d.x = e.bx + e.c * 4; d.y = e.by + e.s * 4; d.vx = e.c * 230; d.vy = e.s * 230; }
            continue;
          }
          d.vy += G * DT; d.x += d.vx * DT; d.y += d.vy * DT;
          let touching = false;
          for (const g of solids) {
            const min = g.r + R;
            if (d.x < Math.min(g.ax, g.bx) - min || d.x > Math.max(g.ax, g.bx) + min || d.y < Math.min(g.ay, g.by) - min || d.y > Math.max(g.ay, g.by) + min) continue;
            const [nx0, ny0] = segHit(d.x, d.y, g), dist = Math.hypot(nx0, ny0);
            if (dist >= min || !dist) continue;
            const nx = nx0 / dist, ny = ny0 / dist;
            d.x += nx * (min - dist); d.y += ny * (min - dist);
            const vn = d.vx * nx + d.vy * ny;
            if (vn < 0) {
              const e = g.bounce || 0.08;
              d.vx -= (1 + e) * vn * nx; d.vy -= (1 + e) * vn * ny;
              if (!g.bounce) { d.vx *= 0.998; d.vy *= 0.998; }
            }
            touching = true;
          }
          for (let i = 0; i < pieces.length; i++) {
            const p = pieces[i];
            if (p.t !== 'tube' || d.used === i) continue;
            const e = tubeEnds(p);
            if (Math.hypot(d.x - e.ax, d.y - e.ay) < 17) { d.used = i; d.tube = 0.3; d.exit = e; }
          }
          for (const g of level.glass || []) {
            const [nx, ny] = segHit(d.x, d.y, seg(g[0], g[1], g[2], g[3]));
            if (nx * nx + ny * ny < 30) {
              const col = g[4];
              if (d.c === COLOR.CLEAR) d.c = col;
              else if ((d.c === COLOR.RED && col === COLOR.YELLOW) || (d.c === COLOR.YELLOW && col === COLOR.RED)) d.c = COLOR.ORANGE;
            }
          }
          for (const h of level.heat || []) if (Math.hypot(d.x - h[0], d.y - h[1]) < h[2]) { d.dead = true; events.push({ type: 'steam', x: d.x, y: d.y }); }
          for (const g of level.cloth || []) { const [nx, ny] = segHit(d.x, d.y, seg(g[0], g[1], g[2], g[3])); if (nx * nx + ny * ny < 64) d.dead = true; }
          if (!d.dead && hitFlower(d)) d.dead = true;
          d.still = touching && d.vx * d.vx + d.vy * d.vy < 500 ? d.still + DT : 0;
          if (d.still > 0.7 || d.age > 9 || d.x < 4 || d.x > W - 4 || d.y > H - 8) d.dead = true;
        }
      }
      drops = drops.filter((d) => !d.dead);
    }

    return {
      step, events, flowers, locked, shutterOpen,
      setPieces(list) { pieces = list; rebuild(); },
      get pieces() { return pieces; },
      get drops() { return drops; },
      get left() { return left; },
      get failed() { return fail; },
      get won() { return !fail && flowers.every(bloomed); },
      get lost() { return !!fail || (left === 0 && drops.length === 0 && !flowers.every(bloomed)); },
    };
  }

  root.Sim = { W, H, COLOR, PIECES, create, pieceSegs, tubeEnds, potSegs, segHit, RATE };
})(typeof window !== 'undefined' ? window : globalThis);
