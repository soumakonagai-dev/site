// 花と共通の描画部品（すべてコードで描く）
(function (root) {
  const { W, H } = root.Sim;
  const TAU = Math.PI * 2;

  const WATER = { 1: [70, 176, 245], 2: [236, 74, 108], 3: [250, 204, 50], 4: [255, 134, 38] };

  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  function mix(a, b, t) { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

  // 角度ごとに半径をゆらした、いびつな塊
  function lump(c, x, y, r, rnd, sq = 1) {
    const n = 9, pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = r * (0.75 + rnd() * 0.5); pts.push([x + Math.cos(a) * k, y + Math.sin(a) * k * sq]); }
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const p = pts[i % n], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      if (!i) c.moveTo(mx, my); else c.quadraticCurveTo(p[0], p[1], mx, my);
    }
    c.closePath();
  }
  const fillLump = (c, x, y, r, rnd, col, sq) => { c.fillStyle = col; lump(c, x, y, r, rnd, sq); c.fill(); };

  // ---- 花 ----
  function petal(c, len, wid, col, tip = 'round') {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, 0);
    if (tip === 'point') { c.bezierCurveTo(wid, -len * 0.25, wid * 0.8, -len * 0.75, 0, -len); c.bezierCurveTo(-wid * 0.8, -len * 0.75, -wid, -len * 0.25, 0, 0); }
    else { c.bezierCurveTo(wid * 0.7, -len * 0.2, wid * 1.25, -len * 0.95, wid * 0.15, -len * 0.93); c.bezierCurveTo(-wid * 0.2, -len * 1.08, -wid * 1.25, -len * 0.9, 0, 0); }
    c.fill();
    c.strokeStyle = 'rgba(60,20,50,.28)'; c.lineWidth = 0.6; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(0, -len * 0.15); c.quadraticCurveTo(wid * 0.25, -len * 0.5, 0, -len * 0.75); c.stroke();
  }
  function ring(c, n, len, wid, col, rot = 0, sq = 0.82, tip) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rot;
      c.save(); c.scale(1, sq); c.rotate(a); petal(c, len * (1 + 0.08 * Math.sin(i * 2.7)), wid, col, tip); c.restore();
    }
  }
  function leaf(c, x, y, ang, len, col) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.fillStyle = col; c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(len * 0.25, -len * 0.42, len * 0.75, -len * 0.3, len, len * 0.04);
    c.bezierCurveTo(len * 0.65, len * 0.28, len * 0.25, len * 0.26, 0, 0); c.fill();
    c.strokeStyle = 'rgba(230,255,200,.5)'; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -len * 0.08, len * 0.92, len * 0.04);
    for (let i = 1; i < 4; i++) { c.moveTo(len * i * 0.22, -len * 0.03); c.lineTo(len * (i * 0.22 + 0.13), -len * 0.17); c.moveTo(len * i * 0.22, -len * 0.01); c.lineTo(len * (i * 0.22 + 0.12), len * 0.13); }
    c.stroke(); c.restore();
  }

  // p: 咲き具合 0..1、harm: 枯れ具合 0..1
  function flower(c, kind, x, y, p, harm, time, scale = 1) {
    c.save(); c.translate(x, y); c.scale(scale, scale);
    const dry = (col) => (harm ? mix(col, '#7a5a38', Math.min(1, harm * 1.2)) : p < 1 ? mix(col, '#8d8a6a', (1 - p) * 0.35) : col);
    const green = dry('#4f9d46'), dark = dry('#357a3c');
    if (kind === 'cactus') { cactus(c, harm, time, dry); c.restore(); return; }
    if (kind === 'lotus') { lotus(c, p, time, dry); c.restore(); return; }
    const sway = Math.sin(time * 1.6 + x) * (p >= 1 ? 2 : 0.7);
    const droop = (1 - p) * 13 + harm * 12;
    const hx = droop + sway, hy = -(kind === 'sun' ? 46 : 40) + droop * 0.9;
    c.lineCap = 'round';
    c.strokeStyle = dark; c.lineWidth = kind === 'sun' ? 5 : 3.6;
    c.beginPath(); c.moveTo(0, 2); c.bezierCurveTo(-5, -14, -2, hy - 12, hx, hy); c.stroke();
    c.strokeStyle = green; c.lineWidth = 1.4; c.stroke();
    leaf(c, -2, -8, Math.PI + 0.35 - p * 0.5, 20, green);
    leaf(c, -1, -14, -0.25 - p * 0.45, 18, dark);
    const open = 0.3 + 0.7 * p;
    c.translate(hx, hy);
    if (kind === 'bell') {
      for (const [bx, by, s] of [[-13, 8, 0.8], [12, 7, 0.85], [1, -1, 1.1]]) {
        c.strokeStyle = green; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -3); c.quadraticCurveTo(bx * 0.7, -10, bx, by - 9); c.stroke();
        c.save(); c.translate(bx, by - 9); c.rotate(Math.sin(time * 2 + bx) * 0.08); c.scale(s, s);
        const w = 4 + 7 * p;
        c.fillStyle = dry('#7f8cf0'); c.beginPath(); c.moveTo(0, 0);
        c.bezierCurveTo(8, 1, w * 0.7, 11, w, 15);
        c.quadraticCurveTo(w * 0.55, 12, w * 0.33, 17); c.quadraticCurveTo(0, 12, -w * 0.33, 17); c.quadraticCurveTo(-w * 0.55, 12, -w, 15);
        c.bezierCurveTo(-w * 0.7, 11, -8, 1, 0, 0); c.fill();
        c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-2.5, 7, 1.4, 4.5, 0.25, 0, TAU); c.fill();
        leaf(c, 0, 0.5, 1.2, 5, dark); leaf(c, 0, 0.5, 1.9, 5, dark);
        c.restore();
      }
    } else if (kind === 'daisy') {
      ring(c, 13, 16 * open, 3.6, dry('#e8e4ff'), 0.2);
      ring(c, 13, 14 * open, 3.2, dry('#ffffff'), 0.44);
      c.fillStyle = dry('#ffc83a'); lump(c, 0, 0, 5.5, rng(3), 0.85); c.fill();
      c.fillStyle = dry('#e08a1e'); for (let i = 0; i < 14; i++) c.fillRect(Math.cos(i * 2.4) * Math.sqrt(i) * 1.2, Math.sin(i * 2.4) * Math.sqrt(i), 1, 1);
    } else if (kind === 'rose') {
      for (let i = 0; i < 5; i++) leaf(c, 0, 4, Math.PI / 2 + (i - 2) * 0.55, 10, dark);
      ring(c, 5, 15 * open, 9 * open + 2, dry('#c4224e'), time * 0);
      ring(c, 5, 11.5 * open, 7 * open + 1.5, dry('#e0355f'), 0.63);
      ring(c, 4, 7.5, 5, dry('#f0547a'), 0.2);
      c.strokeStyle = dry('#8e1438'); c.lineWidth = 1.1; c.beginPath();
      for (let a = 0; a < 11; a += 0.4) c.lineTo(Math.cos(a) * a * 0.42, Math.sin(a) * a * 0.34);
      c.stroke();
    } else if (kind === 'sun') {
      ring(c, 14, 21 * open, 4.6, dry('#f0a21a'), 0, 0.9, 'point');
      ring(c, 14, 18 * open, 4.2, dry('#ffd531'), 0.22, 0.9, 'point');
      c.fillStyle = dry('#6b3a1c'); lump(c, 0, 0, 9, rng(5), 0.9); c.fill();
      c.fillStyle = dry('#c58538'); for (let i = 1; i < 34; i++) { const r = Math.sqrt(i) * 1.35; c.fillRect(Math.cos(i * 2.4) * r - 0.6, Math.sin(i * 2.4) * r * 0.9 - 0.6, 1.3, 1.3); }
    } else if (kind === 'marigold') {
      for (let l = 0; l < 4; l++) ring(c, 11 - l, (15 - l * 3) * open + 2, 5 - l * 0.6, dry(['#e2570f', '#f7741a', '#ff9822', '#ffbc3c'][l]), l * 0.5, 0.75);
    } else if (kind === 'key') {
      c.strokeStyle = green; c.lineWidth = 1.2;
      for (const s of [-1, 1]) { c.beginPath(); for (let a = 0; a < 12; a += 0.4) c.lineTo(s * (13 + Math.cos(a) * (6 - a * 0.45)), 6 + Math.sin(a) * (6 - a * 0.45)); c.stroke(); }
      const r = 6 + 11 * p;
      c.fillStyle = dry('#f4f1ff'); c.beginPath();
      for (let i = 0; i <= 5; i++) {
        const a = (i / 5) * TAU - Math.PI / 2, m = a - TAU / 10;
        if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.82);
        else c.quadraticCurveTo(Math.cos(m) * r * 1.32, Math.sin(m) * r * 1.1, Math.cos(a) * r, Math.sin(a) * r * 0.82);
      }
      c.fill(); c.strokeStyle = 'rgba(90,70,150,.5)'; c.lineWidth = 0.8; c.stroke();
      c.strokeStyle = dry('#b39af0'); c.lineWidth = 2;
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.7); c.stroke(); }
      // 金の鍵
      c.strokeStyle = '#ffcf40'; c.lineWidth = 2.2; c.beginPath(); c.arc(0, -3, 3.2, 0, TAU); c.moveTo(0, 0); c.lineTo(0, 8); c.moveTo(0, 5); c.lineTo(3, 5); c.moveTo(0, 8); c.lineTo(3, 8); c.stroke();
    }
    c.restore();
  }

  function lotus(c, p, time, dry) {
    for (const [lx, ly, r, a] of [[-18, 0, 14, 0.5], [17, 1, 12, 2.6]]) {
      c.fillStyle = dry('#3f8f55'); c.beginPath(); c.moveTo(lx, ly);
      c.ellipse(lx, ly, r, r * 0.36, 0, a, a + 5.6); c.fill();
      c.strokeStyle = 'rgba(210,255,190,.45)'; c.lineWidth = 0.6;
      for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + Math.cos(a + 0.4 + i) * r * 0.85, ly + Math.sin(a + 0.4 + i) * r * 0.3); c.stroke(); }
    }
    c.translate(0, -5 + Math.sin(time * 2) * 0.6);
    const spread = 0.25 + p * 0.75;
    for (const [n, len, col, sp] of [[7, 27, '#e76aa8', 1.35], [6, 24, '#f58fc0', 1], [5, 19, '#ffc3dd', 0.6]]) {
      for (let i = 0; i < n; i++) { c.save(); c.rotate((i / (n - 1) - 0.5) * 2 * sp * spread); petal(c, len, 6.5, dry(col), 'point'); c.restore(); }
    }
    c.fillStyle = dry('#ffd84a'); lump(c, 0, -5, 4.5, rng(9), 0.6); c.fill();
  }

  function cactus(c, harm, time, dry) {
    const body = (x, y, w, h, tilt) => {
      c.save(); c.translate(x, y); c.rotate(tilt);
      c.fillStyle = dry('#4aa070'); c.beginPath(); c.moveTo(-w * 0.55, 0);
      c.bezierCurveTo(-w * 1.2, -h * 0.35, -w * 0.85, -h * 1.05, 0, -h);
      c.bezierCurveTo(w * 0.85, -h * 1.05, w * 1.2, -h * 0.35, w * 0.55, 0); c.closePath(); c.fill();
      c.strokeStyle = dry('#2f7352'); c.lineWidth = 1.1;
      for (const k of [-0.55, 0, 0.55]) { c.beginPath(); c.moveTo(k * w * 0.5, -1); c.quadraticCurveTo(k * w * 1.7, -h * 0.55, k * w * 0.15, -h * 0.95); c.stroke(); }
      c.strokeStyle = '#fff2cc'; c.lineWidth = 0.7;
      for (let i = 0; i < 12; i++) {
        const k = [-0.85, -0.3, 0.3, 0.85][i % 4], py = -h * (0.2 + 0.28 * ((i / 4) | 0)), px = k * w * 0.8;
        c.beginPath(); c.moveTo(px - 2.5, py - 2); c.lineTo(px, py); c.lineTo(px + 2.5, py - 2.5); c.moveTo(px, py); c.lineTo(px, py - 3); c.stroke();
      }
      c.restore();
    };
    body(-12, -8, 7, 18, -0.55 - harm * 0.6);
    body(13, -15, 6, 15, 0.6 + harm * 0.7);
    body(0, 2, 13, 36 - harm * 8, harm * 0.3);
    if (harm < 0.6) { c.save(); c.translate(1, -34 + harm * 8); ring(c, 7, 8, 3.4, '#ff6f9c', time * 0.3, 0.7, 'point'); c.fillStyle = '#ffe27a'; c.fillRect(-1.5, -1.5, 3, 3); c.restore(); }
  }

  root.Art = { WATER, rng, canvas, mix, lump, fillLump, flower, leaf, W, H };
})(window);
