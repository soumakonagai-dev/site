// 道具（植物）・仕掛け・じょうろ・透明な水の描画
(function (root) {
  const { rng, canvas, mix, fillLump, leaf, flower, WATER, W, H } = root.Art;
  const { pieceSegs, tubeEnds } = root.Sim;
  const TAU = Math.PI * 2;
  const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); };

  // ---- 小さな飾り ----
  const dot = (c, col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  function dew(c, x, y, r) {
    dot(c, 'rgba(30,70,60,.22)', x + 0.7, y + 0.9, r);
    dot(c, 'rgba(200,240,255,.6)', x, y, r);
    dot(c, '#fff', x - r * 0.35, y - r * 0.35, r * 0.38);
  }
  function ladybug(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    for (let i = -1; i <= 1; i++) line(c, '#2a1a1a', 0.7, [i * 2.2, 1], [i * 3.2, 4]);
    dot(c, '#e23a30', 0, -1, 4.2); line(c, '#2a1a1a', 0.7, [0, -5], [0, 3]); dot(c, '#2a1a1a', 4.2, -0.5, 2.1);
    for (const [dx, dy] of [[-2.2, -2], [1.8, -2.6], [-1.6, 1], [2, 0.8]]) dot(c, '#2a1a1a', dx, dy, 0.9);
    dot(c, 'rgba(255,255,255,.8)', -1.6, -3.2, 0.8);
    line(c, '#2a1a1a', 0.6, [5.4, -2], [7.4, -4.4]); line(c, '#2a1a1a', 0.6, [5.6, 0], [8, -0.6]);
    c.restore();
  }

  // ---- 道具 ----
  function longLeaf(c, len, wid, a, b) {
    const h = len / 2;
    const g = c.createLinearGradient(0, -wid, 0, wid); g.addColorStop(0, a); g.addColorStop(1, b);
    c.fillStyle = g; c.beginPath(); c.moveTo(-h - 6, -2);
    c.bezierCurveTo(-h * 0.6, -wid * 0.75, h * 0.4, -wid * 0.55, h + 8, -1);
    c.bezierCurveTo(h * 0.5, wid * 1.25, -h * 0.55, wid * 1.35, -h - 6, -2); c.fill();
    c.strokeStyle = 'rgba(30,70,25,.55)'; c.lineWidth = 1; c.stroke();
    line(c, 'rgba(235,255,200,.8)', 1.4, [-h, 0], [0, 1.5], [h + 4, -1]);
    for (let x = -h + 12; x < h - 8; x += 13) { line(c, 'rgba(235,255,200,.45)', 0.8, [x, 1], [x + 9, -wid * 0.36]); line(c, 'rgba(235,255,200,.45)', 0.8, [x, 2], [x + 9, wid * 0.7]); }
    // ふちのギザギザ・虫食い・点々・朝つゆ
    for (let x = -h + 6; x < h - 4; x += 7) { const k = 1 - (x / h) ** 2; line(c, 'rgba(30,70,25,.5)', 0.8, [x, wid * 0.92 * k], [x + 3, wid * 0.92 * k + 1.8]); }
    for (let x = -h + 18; x < h - 16; x += 13) for (let j = 1; j < 3; j++) { line(c, 'rgba(235,255,200,.28)', 0.5, [x + j * 3, 1 - j * wid * 0.12], [x + j * 3 + 5, -j * wid * 0.12 - 1]); dot(c, 'rgba(40,90,30,.35)', x + j * 4, j * wid * 0.3, 0.7); }
    c.fillStyle = '#7a5a20'; c.beginPath(); c.ellipse(h * 0.42, wid * 0.55, 3.2, 2, 0.4, 0, TAU); c.fill(); dot(c, '#3a2a10', h * 0.42, wid * 0.55, 1.2);
    dew(c, -h * 0.55, wid * 0.35, 2.6); dew(c, h * 0.12, wid * 0.62, 1.7); dew(c, -h * 0.12, -wid * 0.12, 1.3);
    if (len > 90) ladybug(c, -h * 0.82, 5, 0.85);
    c.strokeStyle = '#4a8a34'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-h - 6, -2); c.quadraticCurveTo(-h - 15, 2, -h - 11, 9); c.stroke();
  }
  function piece(c, p, time) {
    c.save();
    if (p.t === 'leaf' || p.t === 'short') {
      c.translate(p.x, p.y); c.rotate(p.a);
      if (p.t === 'leaf') longLeaf(c, 116, 11, '#9bd94f', '#3f8a38'); else longLeaf(c, 72, 11, '#c2e85a', '#5c9c32');
    } else if (p.t === 'bend') {
      const s = pieceSegs(p), pts = s.map((g) => [g.ax, g.ay]).concat([[s[s.length - 1].bx, s[s.length - 1].by]]);
      const widths = (i) => Math.sin((i / (pts.length - 1)) * Math.PI) * 12 + 2;
      const nx = -Math.sin(p.a) * (p.f ? -1 : 1), ny = Math.cos(p.a) * (p.f ? -1 : 1);
      c.fillStyle = '#f08fb4'; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0] - nx * 2, q[1] - ny * 2) : c.moveTo(...q)));
      for (let i = pts.length - 1; i >= 0; i--) c.lineTo(pts[i][0] + nx * widths(i), pts[i][1] + ny * widths(i));
      c.closePath(); c.fill(); c.strokeStyle = 'rgba(130,30,80,.55)'; c.lineWidth = 1.1; c.stroke();
      line(c, '#ffd6e6', 1.8, ...pts);
      for (let i = 1; i < pts.length - 1; i++) {
        line(c, 'rgba(255,230,240,.6)', 0.9, pts[i], [pts[i][0] + nx * widths(i) * 0.75, pts[i][1] + ny * widths(i) * 0.75]);
        for (let j = 1; j < 4; j++) dot(c, 'rgba(160,30,100,.45)', pts[i][0] + nx * widths(i) * j * 0.24 + (j - 2) * 2.5, pts[i][1] + ny * widths(i) * j * 0.24, 0.8);
      }
      dew(c, pts[2][0] + nx * 6, pts[2][1] + ny * 6, 2.2); dew(c, pts[6][0] + nx * 4, pts[6][1] + ny * 4, 1.5);
      for (const q of [pts[0], pts[pts.length - 1]]) { line(c, '#4a8a34', 1.6, q, [q[0] + nx * 7 + 3, q[1] + ny * 7]); dot(c, '#8fd05a', q[0], q[1], 2.6); }
    } else if (p.t === 'mush') {
      c.translate(p.x, p.y); c.rotate(p.a);
      c.fillStyle = '#f4e6cc'; c.beginPath(); c.moveTo(-9, 2); c.bezierCurveTo(-6, 12, -13, 20, -5, 23); c.quadraticCurveTo(1, 26, 8, 23); c.bezierCurveTo(14, 18, 6, 12, 9, 2); c.fill();
      for (let x = -24; x <= 24; x += 4) line(c, '#c8a884', 0.8, [x * 0.35, 8], [x, 6 - Math.abs(x) * 0.04]); // ひだ
      line(c, '#d8c0a0', 2, [-7, 14], [0, 16], [8, 14]);
      for (let i = -5; i <= 5; i++) line(c, i & 1 ? '#6fb048' : '#4a8a34', 1.3, [i * 2, 25], [i * 2.8, 18 + Math.abs(i)]);
      c.fillStyle = '#e8564a'; c.beginPath(); c.moveTo(-31, 5); c.bezierCurveTo(-30, -9, -10, -10, 1, -9); c.bezierCurveTo(17, -10, 31, -6, 31, 5); c.quadraticCurveTo(0, 14, -31, 5); c.fill();
      c.strokeStyle = 'rgba(110,25,20,.5)'; c.lineWidth = 1; c.stroke();
      const r = rng(4); for (const [x, y, s] of [[-19, -1, 4], [-5, -4, 3], [9, -2, 4.5], [21, 1, 3], [2, 4, 2]]) fillLump(c, x, y, s, r, '#fff6e6', 0.6);
      for (let i = 0; i < 16; i++) dot(c, 'rgba(255,230,210,.7)', -24 + r() * 48, -5 + r() * 9, 0.7);
      line(c, 'rgba(255,255,255,.55)', 2, [-22, -3], [-12, -7], [-2, -7.5]);
    } else if (p.t === 'tube') {
      c.translate(p.x, p.y); c.rotate(p.a);
      const g = c.createLinearGradient(-52, 0, 52, 0); g.addColorStop(0, '#ffb02e'); g.addColorStop(0.45, '#ffd96a'); g.addColorStop(1, '#7ab84c');
      c.fillStyle = g; c.beginPath(); c.moveTo(-52, -18); c.bezierCurveTo(-30, -10, -20, -6, 20, -6); c.lineTo(54, -5); c.lineTo(54, 5); c.lineTo(20, 6); c.bezierCurveTo(-20, 6, -30, 10, -52, 18); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(140,80,10,.6)'; c.lineWidth = 1.1; c.stroke();
      for (const k of [-1, 0, 1]) line(c, 'rgba(255,250,220,.65)', 1, [-48, k * 11], [-24, k * 3.5], [30, k * 2]);
      c.fillStyle = '#c8641a'; c.beginPath(); c.ellipse(-52, 0, 6, 18, 0, 0, TAU); c.fill(); c.strokeStyle = '#ffe08a'; c.lineWidth = 3; c.stroke();
      for (let i = 0; i < 22; i++) dot(c, 'rgba(190,80,10,.55)', -46 + (i % 8) * 6 + (i % 3), ((i * 5) % 9 - 4) * (1.6 - (i % 8) * 0.14), 0.8);
      for (const k of [-1, 0, 1]) { line(c, '#fff0b0', 1, [-50, k * 4], [-63, k * 10]); dot(c, '#d8601a', -63, k * 10, 2); }
      c.strokeStyle = '#5a9a40'; c.lineWidth = 1.1; c.beginPath(); for (let a = 0; a < 13; a += 0.35) c.lineTo(38 + Math.cos(a) * (7 - a * 0.5), -11 + Math.sin(a) * (7 - a * 0.5)); c.stroke();
      for (const k of [-1, 0, 1]) leaf(c, 50, k * 3, k * 0.9 + Math.PI, 11, '#4a8a34');
      dew(c, -18, -3, 2); dew(c, 8, 2, 1.4);
      c.fillStyle = '#3f6a2a'; c.beginPath(); c.ellipse(54, 0, 2.6, 5, 0, 0, TAU); c.fill();
      leaf(c, 28, 6, 0.9, 20, '#5a9a40');
      for (let i = 0; i < 2; i++) { const x = -68 + ((time * 14 + i * 7) % 14); line(c, 'rgba(255,255,255,.75)', 1.6, [x - 4, -5], [x, 0], [x - 4, 5]); }
    }
    c.restore();
  }

  // ---- 仕掛け ----
  function awning(c, w) {
    const [x0, y0, x1, y1] = w, len = Math.hypot(x1 - x0, y1 - y0);
    c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0));
    c.fillStyle = '#7a3428'; c.beginPath(); c.roundRect(-4, -6, len + 8, 9, 3); c.fill();
    for (let x = -4; x < len + 2; x += 9) { c.fillStyle = (x / 9) & 1 ? '#d9604a' : '#e9785a'; c.beginPath(); c.moveTo(x, -7); c.lineTo(x + 10, -7); c.quadraticCurveTo(x + 10, 6, x + 5, 6); c.quadraticCurveTo(x, 6, x, -7); c.fill(); }
    line(c, 'rgba(255,220,190,.8)', 1.4, [-2, -6], [len + 2, -6]);
    for (let x = -4; x < len + 2; x += 9) { line(c, 'rgba(255,230,210,.55)', 1, [x + 2.5, -3], [x + 2.5, 2]); line(c, 'rgba(90,30,20,.45)', 0.8, [x + 9.5, -5], [x + 9.5, 2]); }
    for (const x of [1, len / 2, len - 1]) { dot(c, '#f4d27a', x, -5, 1.6); dot(c, '#7a5a18', x, -5, 0.6); }
    for (let i = 0; i < 6; i++) leaf(c, len - 4 - i * 3.5, -7 - (i % 2) * 2, -1.6 + (i % 3) * 0.6, 7, i % 2 ? '#5a9a40' : '#76b852');
    c.restore();
  }
  function plank(c, w) {
    const [x0, y0, x1, y1] = w, len = Math.hypot(x1 - x0, y1 - y0);
    c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0));
    const vertical = Math.abs(x1 - x0) < 4;
    if (vertical) { // ならんだ本
      const cols = ['#4a78b0', '#b85a4a', '#5a9a68', '#d0a040', '#7a5a9a'];
      for (let x = -4, i = 0; x < len; x += 9, i++) { c.fillStyle = cols[(i + (x0 | 0)) % 5]; c.beginPath(); c.roundRect(x, -7 + (i % 3 === 1 ? 1.5 : 0), 8.4, 14, 1.5); c.fill(); c.fillStyle = 'rgba(255,240,200,.7)'; c.fillRect(x + 3.4, -5, 1.4, 10);
        c.fillStyle = '#ffd86a'; c.fillRect(x + 1, -3.5, 6.4, 1.4); c.fillRect(x + 1, 3, 6.4, 1.4);
        line(c, 'rgba(255,255,255,.4)', 1, [x + 1.2, -6], [x + 1.2, 6]); }
    } else {
      c.fillStyle = '#a06a40'; c.beginPath(); c.roundRect(-5, -5, len + 10, 10, 3); c.fill();
      line(c, '#d9a46c', 2, [-2, -3], [len + 2, -3]); line(c, '#7a4a28', 1, [8, 1], [len * 0.55, 2]); line(c, '#7a4a28', 1, [len * 0.65, 0], [len - 6, 1]);
      line(c, '#8a5832', 0.6, [2, 3.4], [len * 0.3, 2.8], [len * 0.45, 3.6]); c.strokeStyle = '#7a4a28'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(len * 0.6, 1, 4, 2, 0, 0, TAU); c.stroke();
      for (const x of [7, len - 7]) { // 受け金具とねじ
        line(c, '#4a4652', 2.2, [x, 5], [x, 14], [x + (x < len / 2 ? 9 : -9), 5]); dot(c, '#c8c4d0', x, 0, 1.8); line(c, '#4a4652', 0.7, [x - 1.2, 0], [x + 1.2, 0]);
      }
    }
    c.restore();
  }
  function hazards(c, lv, sim, time) {
    for (const h of lv.heat) {
      const [x, y, r] = h, g = c.createRadialGradient(x, y, 2, x, y, r + 12);
      g.addColorStop(0, 'rgba(255,190,70,.85)'); g.addColorStop(0.6, 'rgba(255,100,40,.45)'); g.addColorStop(1, 'rgba(255,80,30,0)');
      c.fillStyle = g; c.fillRect(x - r - 12, y - r - 12, (r + 12) * 2, (r + 12) * 2);
      for (let i = -1; i <= 1; i++) { // ゆれる炎
        const fx = x + i * 9, s = 1 - Math.abs(i) * 0.3, sw = Math.sin(time * 9 + i * 2) * 3;
        c.fillStyle = '#ff7a2a'; c.beginPath(); c.moveTo(fx, y + 10); c.bezierCurveTo(fx - 11 * s, y + 4, fx - 5 * s, y - 7 * s, fx + sw, y - 16 * s); c.bezierCurveTo(fx + 4 * s, y - 6 * s, fx + 11 * s, y + 4, fx, y + 10); c.fill();
        c.fillStyle = '#ffe27a'; c.beginPath(); c.moveTo(fx, y + 9); c.bezierCurveTo(fx - 5 * s, y + 5, fx - 2, y - 2, fx + sw * 0.6, y - 7 * s); c.bezierCurveTo(fx + 4 * s, y, fx + 5 * s, y + 5, fx, y + 9); c.fill();
      }
      c.fillStyle = '#4a3a44'; c.beginPath(); c.roundRect(x - 17, y + 9, 34, 7, 3); c.fill();
      for (let i = -12; i <= 12; i += 6) dot(c, '#ff9a4a', x + i, y + 12.5, 1.3);
      line(c, '#8a7a84', 1, [x - 14, y + 10.4], [x + 14, y + 10.4]); line(c, '#4a3a44', 2.4, [x - 12, y + 16], [x - 14, y + 20]); line(c, '#4a3a44', 2.4, [x + 12, y + 16], [x + 14, y + 20]);
      for (let i = 0; i < 4; i++) { const k = (time * 0.9 + i * 0.27) % 1; dot(c, `rgba(255,220,120,${1 - k})`, x + Math.sin(i * 9 + k * 5) * 11, y - 8 - k * 26, 1.3); }
    }
    for (const g of lv.cloth) {
      const [x0, y0, x1] = g, w = x1 - x0;
      c.fillStyle = '#f4efe2'; c.beginPath(); c.moveTo(x0, y0 - 5);
      c.quadraticCurveTo(x0 + w / 2, y0 - 8, x1, y0 - 5); c.lineTo(x1 - 3, y0 + 9);
      for (let i = 4; i >= 0; i--) c.quadraticCurveTo(x0 + (w * (i + 0.5)) / 5, y0 + 15, x0 + (w * i) / 5 + 2, y0 + 8);
      c.closePath(); c.fill(); c.strokeStyle = '#b8a890'; c.lineWidth = 1; c.stroke();
      for (let x = x0 + 8; x < x1 - 4; x += 11) line(c, 'rgba(90,140,200,.6)', 2.4, [x, y0 - 5], [x - 1, y0 + 8]);
      line(c, 'rgba(220,100,90,.6)', 2.4, [x0 + 2, y0 + 2], [x1 - 2, y0 + 2]);
    }
    for (const w of lv.walls) (lv.flowers.some((f) => Math.abs((w[0] + w[2]) / 2 - f.x) < 30 && f.y - w[1] > 25 && f.y - w[1] < 90) && w[1] === w[3] ? awning : plank)(c, w);
    if (lv.shutter && !sim.shutterOpen()) {
      const [x0, y0, x1, y1] = lv.shutter;
      line(c, '#4a3a5a', 11, [x0, y0], [x1, y1]); line(c, '#8a78a8', 7, [x0, y0], [x1, y1]);
      for (let i = 1; i < 6; i++) { const x = x0 + ((x1 - x0) * i) / 6, y = y0 + ((y1 - y0) * i) / 6; c.fillStyle = '#ffcf40'; c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); }
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      c.fillStyle = '#ffcf40'; c.beginPath(); c.roundRect(mx - 7, my - 4, 14, 12, 3); c.fill(); c.strokeStyle = '#8a5a10'; c.lineWidth = 1.5; c.stroke(); c.beginPath(); c.arc(mx, my - 4, 4.5, Math.PI, 0); c.stroke();
    }
  }
  // 色ガラス（水より手前）
  function glass(c, lv, time) {
    for (const g of lv.glass) {
      const [x0, y0, x1, y1, col] = g, k = WATER[col];
      line(c, `rgba(${k},.38)`, 13, [x0, y0], [x1, y1]);
      line(c, `rgba(${k},.9)`, 2, [x0, y0], [x1, y1]);
      const t = (time * 0.6) % 1;
      line(c, 'rgba(255,255,255,.85)', 2.5, [x0 + (x1 - x0) * t * 0.8, y0 + (y1 - y0) * t * 0.8 - 3], [x0 + (x1 - x0) * (t * 0.8 + 0.18), y0 + (y1 - y0) * (t * 0.8 + 0.18) - 3]);
      for (let i = 1; i < 5; i++) dot(c, `rgba(255,255,255,${0.4 + 0.5 * Math.abs(Math.sin(time * 2 + i))})`, x0 + ((x1 - x0) * i) / 5, y0 + ((y1 - y0) * i) / 5 + 3, 1);
      for (const [x, y] of [[x0, y0], [x1, y1]]) { for (let i = 0; i < 6; i++) dot(c, '#c89838', x + Math.cos(i * 1.047) * 5, y + Math.sin(i * 1.047) * 5, 1.6); c.fillStyle = '#e8c060'; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); c.strokeStyle = '#7a5a18'; c.lineWidth = 1; c.stroke(); }
    }
  }

  // ---- ガラスの花びん ----
  const vasePath = (c, x, y) => { c.beginPath(); c.moveTo(x - 21, y - 2); c.bezierCurveTo(x - 23, y + 12, x - 19, y + 27, x - 12, y + 27); c.lineTo(x + 12, y + 27); c.bezierCurveTo(x + 19, y + 27, x + 23, y + 12, x + 21, y - 2); };
  function vaseBack(c, f, p) {
    c.fillStyle = 'rgba(40,20,40,.2)'; c.beginPath(); c.ellipse(f.x, f.y + 29, 22, 3.5, 0, 0, TAU); c.fill();
    vasePath(c, f.x, f.y); c.fillStyle = 'rgba(220,245,255,.22)'; c.fill();
    const r = rng(f.x * 7 + 1); for (let i = 0; i < 11; i++) fillLump(c, f.x - 11 + i * 2.2, f.y + 24 - r() * 2.5, 2 + r() * 1.6, r, ['#b8a89a', '#e8dccb', '#8a9aaa', '#d8a878'][i % 4], 0.75);
    if (p > 0 && f.color) {
      c.save(); vasePath(c, f.x, f.y); c.clip();
      const top = f.y + 27 - 27 * p, k = WATER[f.color];
      c.fillStyle = `rgba(${k},.5)`; c.fillRect(f.x - 24, top, 48, 32);
      line(c, 'rgba(255,255,255,.85)', 1.3, [f.x - 22, top], [f.x + 22, top]);
      for (const [dx, dy, r] of [[-11, 8, 1.6], [9, 14, 1.2], [13, 5, 0.9], [-4, 18, 1]]) if (f.y + dy > top + 2) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.7; c.beginPath(); c.arc(f.x + dx, f.y + dy, r, 0, TAU); c.stroke(); }
      c.restore();
    }
  }
  function vaseFront(c, f) {
    vasePath(c, f.x, f.y); c.strokeStyle = 'rgba(70,110,140,.75)'; c.lineWidth = 2.6; c.stroke();
    vasePath(c, f.x, f.y - 0.8); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.stroke();
    line(c, 'rgba(255,255,255,.8)', 2.4, [f.x - 16, f.y + 4], [f.x - 14, f.y + 19]);
    for (const s of [-1, 1]) line(c, '#e8fbff', 3.4, [f.x + s * 21, f.y - 2], [f.x + s * 21.5, f.y - 1]);
    // リボンときらめき
    const rc = ['#e8688a', '#f0a830', '#6aa8e0', '#8a70c8', '#58b08a'][Math.abs(f.x) % 5], y = f.y + 21;
    line(c, rc, 2.6, [f.x - 17, y], [f.x, y + 1.6], [f.x + 17, y]);
    for (const s of [-1, 1]) { c.fillStyle = rc; c.beginPath(); c.moveTo(f.x + 8, y + 1); c.quadraticCurveTo(f.x + 8 + s * 10, y - 6, f.x + 8 + s * 7, y + 3); c.closePath(); c.fill(); line(c, rc, 1.4, [f.x + 8, y + 1], [f.x + 8 + s * 4, y + 8]); }
    dot(c, '#fff4c0', f.x + 8, y + 1, 1.8);
    line(c, '#fff', 0.9, [f.x + 13, f.y + 4], [f.x + 13, f.y + 10]); line(c, '#fff', 0.9, [f.x + 10, f.y + 7], [f.x + 16, f.y + 7]);
  }

  // ---- じょうろ（口の先が (x,y)） ----
  function can(c, q, level, pouring) {
    c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.scale(0.85, 0.85);
    if (Math.cos(q.a) < 0) c.scale(1, -1);
    const metal = c.createLinearGradient(0, -16, 0, 18); metal.addColorStop(0, '#c9f0e4'); metal.addColorStop(0.45, '#52b8a4'); metal.addColorStop(1, '#236a68');
    c.strokeStyle = '#1d5654'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-58, -8); c.bezierCurveTo(-78, -18, -80, 14, -56, 13); c.moveTo(-52, -13); c.bezierCurveTo(-48, -30, -28, -28, -27, -12); c.stroke();
    c.fillStyle = metal; c.strokeStyle = '#1d5654'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-27, 1); c.lineTo(-6, -4); c.lineTo(-6, 4); c.lineTo(-24, 12); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-60, -13); c.bezierCurveTo(-46, -17, -34, -16, -25, -13); c.bezierCurveTo(-21, 0, -21, 8, -26, 17); c.bezierCurveTo(-38, 21, -52, 21, -59, 17); c.bezierCurveTo(-64, 6, -64, -4, -60, -13); c.fill(); c.stroke();
    // 残りの水が見える小窓
    c.fillStyle = 'rgba(20,60,80,.55)'; c.beginPath(); c.roundRect(-52, -8, 9, 22, 4); c.fill();
    c.fillStyle = 'rgba(120,215,255,.9)'; c.beginPath(); c.roundRect(-51, 13 - 20 * level, 7, Math.max(0, 20 * level), 3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-33, -6, 4, 8, 0.3, 0, TAU); c.fill();
    // 帯・鋲・花の絵・口の輪
    line(c, '#ffd86a', 2.2, [-61, -8], [-44, -11], [-25, -10]); line(c, '#ffd86a', 2.2, [-61, 13], [-44, 16], [-25, 13]);
    for (let x = -58; x <= -28; x += 6) { dot(c, '#fff0b0', x, -10.4 + Math.abs(x + 43) * 0.1, 0.9); dot(c, '#fff0b0', x, 15.4 - Math.abs(x + 43) * 0.1, 0.9); }
    for (let i = 0; i < 5; i++) dot(c, '#fff', -33 + Math.cos(i * 1.257) * 3.6, 5 + Math.sin(i * 1.257) * 3.6, 2.3);
    dot(c, '#ff8a5a', -33, 5, 2); leaf(c, -36, 9, 2.6, 8, '#2f7a4a');
    line(c, '#1d5654', 1.6, [-17, -1.6], [-17, 7]); line(c, '#e0fff4', 0.9, [-15.6, -2], [-15.6, 6.6]);
    for (const [x, y] of [[2.5, -5], [3.5, -2], [3.5, 2], [2.5, 5], [0.5, 0]]) dot(c, '#7a5410', x - 3, y, 0.8);
    c.fillStyle = '#ffd86a'; c.strokeStyle = '#8a6418'; c.beginPath(); c.moveTo(-8, -5); c.lineTo(0, -9); c.quadraticCurveTo(3, 0, 0, 9); c.lineTo(-8, 5); c.closePath(); c.fill(); c.stroke();
    if (pouring) { c.fillStyle = 'rgba(180,230,255,.8)'; c.beginPath(); c.arc(2, 0, 3, 0, TAU); c.fill(); }
    c.restore();
  }

  // ---- 透きとおった水 ----
  function waterLayer() {
    const ow = W / 2 * 1.5, oh = H / 2 * 1.5, k = ow / W; // 270×420
    const cv = canvas(ow, oh), c = cv.getContext('2d'), img = c.createImageData(ow, oh);
    const den = new Float32Array(ow * oh), col = new Float32Array(ow * oh * 3);
    function splat(x, y, rgb, r) {
      const x0 = Math.max(0, Math.ceil(x - r)), x1 = Math.min(ow - 1, Math.floor(x + r)), y0 = Math.max(0, Math.ceil(y - r)), y1 = Math.min(oh - 1, Math.floor(y + r));
      for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
        const q = 1 - ((px - x) ** 2 + (py - y) ** 2) / (r * r);
        if (q <= 0) continue;
        const i = py * ow + px, v = q * q;
        den[i] += v; col[i * 3] += rgb[0] * v; col[i * 3 + 1] += rgb[1] * v; col[i * 3 + 2] += rgb[2] * v;
      }
    }
    function update(drops) {
      den.fill(0); col.fill(0);
      for (const d of drops) {
        if (d.tube > 0) continue;
        const rgb = WATER[d.c];
        // 次の粒まで尾を引かせて、ひとすじの流れに見せる
        for (let j = 0; j < 4; j++) splat((d.x - d.vx * 0.0056 * j) * k, (d.y - d.vy * 0.0056 * j) * k, rgb, 4.8 - j * 0.25);
      }
      const a = img.data;
      for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
        const i = y * ow + x, v = den[i], o = i * 4;
        if (v < 0.22) { a[o + 3] = 0; continue; }
        const r = col[i * 3] / v, g = col[i * 3 + 1] / v, b = col[i * 3 + 2] / v;
        const up = y > 1 && x > 1 ? den[i - ow * 2 - 1] : 0, down = y < oh - 2 ? den[i + ow * 2] : 0;
        let light = 25, alpha = 108 - Math.min(40, v * 18); // 厚いところほど奥が透ける
        if (v < 0.42) { light = -10; alpha = 150; }        // ふちの濃い線
        if (up < 0.22 && v >= 0.32) { light = 190; alpha = 225; } // 上からの光
        else if (down < 0.22) { light = 90; alpha = 165; }  // 下のてりかえし
        a[o] = r + light; a[o + 1] = g + light; a[o + 2] = b + light; a[o + 3] = alpha;
      }
      c.putImageData(img, 0, 0);
    }
    return { cv, update };
  }

  root.Props = { piece, hazards, glass, vaseBack, vaseFront, can, waterLayer };
})(window);
