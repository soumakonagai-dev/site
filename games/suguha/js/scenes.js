// 背景：新版画ふうの4つの景色。動かない物は最初に1枚へ焼きこむ（毎フレームは描かない）
const Scenes = (() => {
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // 焼いた絵はメモリ側に持つ（GPU側に置くと、ブラウザが捨てて空になることがある）
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); c.getContext('2d', { willReadFrequently: true }); return c; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const vgrad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); for (const [o, col] of stops) g.addColorStop(o, col); return g; };
  // ぼかしは別の紙にまとめて描いてから1回だけ掛ける（1筆ごとに掛けると何秒もかかる）
  const blurred = (c, px, fn) => { const l = mk(c.canvas.width, c.canvas.height); fn(l.getContext('2d')); c.save(); try { c.filter = `blur(${px}px)`; } catch (e) {} c.drawImage(l, 0, 0); c.restore(); };

  // 山の稜線：峰のならび＋細かいゆらぎ（中点変位）
  function ridge(W, base, peaks, rough, R) {
    const N = 256, n = new Float32Array(N + 1);
    for (let step = N, amp = rough; step > 1; step >>= 1, amp *= .52)
      for (let i = step / 2; i < N; i += step) n[i] = (n[i - step / 2] + n[i + step / 2]) / 2 + (R() - .5) * amp;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const x = i / N; let h = 0;
      for (const [px, ph, pw, k = 1.35] of peaks) h = Math.max(h, ph * Math.exp(-Math.pow(Math.abs(x - px) / pw, k)));
      pts.push([x * W, base - h - n[i]]);
    }
    return pts;
  }
  function mountain(c, W, pts, bottom, top, low, light, dark, lx, R, folds = 130) {
    const minY = Math.min(...pts.map(p => p[1]));
    c.save(); c.beginPath(); c.moveTo(0, bottom); for (const p of pts) c.lineTo(p[0], p[1]); c.lineTo(W, bottom); c.closePath();
    c.fillStyle = vgrad(c, minY, bottom, [[0, top], [1, low]]); c.fill(); c.clip();
    // 谷のすじ：光のある側は明るく、反対側は暗く
    for (let i = 0; i < folds; i++) {
      const k = 4 + Math.floor(R() * 248), p = pts[k], slope = (pts[k + 4][1] - pts[k - 4][1]);
      const len = (bottom - p[1]) * (.2 + R() * .55), dir = slope > 0 ? 1 : -1, lit = (lx - p[0]) * dir > 0;
      c.strokeStyle = lit ? light : dark; c.globalAlpha = .1 + R() * .22; c.lineWidth = 1 + R() * W * .0035; c.lineCap = 'round';
      let x = p[0], y = p[1] + R() * len * .2; c.beginPath(); c.moveTo(x, y);
      for (let j = 0; j < 5; j++) { x += dir * len * (.05 + R() * .16); y += len * .2; c.lineTo(x, y); } c.stroke();
    }
    c.restore();
  }
  // 横にたなびく雲：1つの形で塗る（重ね塗りの線を出さない）
  function cloudBand(c, x, y, w, h, col, R) {
    c.beginPath(); c.moveTo(x - w / 2, y);
    const n = 9; for (let i = 0; i <= n; i++) { const t = i / n, e = Math.sin(t * Math.PI); c.quadraticCurveTo(x - w / 2 + w * (t - .5 / n), y - h * e * (1 + R() * .5), x - w / 2 + w * t, y - h * e * (.6 + R() * .3)); }
    c.quadraticCurveTo(x + w * .2, y + h * .35, x - w / 2, y); c.fillStyle = col; c.fill();
  }
  function disc(c, x, y, r, col, halo, col2) {
    const g = c.createRadialGradient(x, y, r * .9, x, y, r * 4.4); g.addColorStop(0, halo); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = g; c.fillRect(x - r * 5, y - r * 5, r * 10, r * 10); c.restore();
    const m = c.createLinearGradient(x, y - r, x, y + r); m.addColorStop(0, col); m.addColorStop(1, col2 || col);
    c.fillStyle = m; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  function moonMarks(c, x, y, r, col, R) {
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
    blurred(c, r * .06, c => { c.fillStyle = col; for (let i = 0; i < 11; i++) { c.beginPath(); c.ellipse(x + (R() - .62) * r * 1.4, y + (R() - .5) * r * 1.5, r * (.08 + R() * .22), r * (.06 + R() * .15), R() * 3, 0, 7); c.fill(); } });
    c.restore();
  }
  const leaf = (c, x, y, a, l, w) => { const dx = Math.cos(a), dy = Math.sin(a); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * l * .35 - dy * w, y + dy * l * .35 + dx * w, x + dx * l, y + dy * l); c.quadraticCurveTo(x + dx * l * .35 + dy * w, y + dy * l * .35 - dx * w, x, y); c.fill(); };
  function bamboo(c, x, base, top, w, lean, cols, R) {
    const at = t => [x + lean * t * t, lerp(base, top, t)];
    let t = 0, gap = w * (2.6 + R()); const H = base - top;
    while (t < 1) {
      const t2 = Math.min(1, t + gap / H), a = at(t), b = at(t2), wa = w * (1 - t * .3) / 2, wb = w * (1 - t2 * .3) / 2;
      const g = c.createLinearGradient(a[0] - wa, 0, a[0] + wa, 0); g.addColorStop(0, cols[1]); g.addColorStop(.28, cols[2]); g.addColorStop(.6, cols[1]); g.addColorStop(1, cols[0]);
      c.fillStyle = g; c.beginPath(); c.moveTo(a[0] - wa, a[1]); c.lineTo(b[0] - wb, b[1]); c.lineTo(b[0] + wb, b[1]); c.lineTo(a[0] + wa, a[1]); c.fill();
      c.fillStyle = cols[0]; c.fillRect(b[0] - wb * 1.13, b[1] - w * .05, wb * 2.26, w * .1);
      c.fillStyle = cols[3]; c.fillRect(b[0] - wb * 1.05, b[1] + w * .05, wb * 1.7, w * .06);
      if (t2 > .4 && R() < .65) { // 枝と葉
        const s = R() < .5 ? -1 : 1; let bx = b[0], by = b[1]; c.strokeStyle = cols[1]; c.lineWidth = Math.max(1, w * .07);
        const ex = bx + s * w * (2 + R() * 3), ey = by - w * (1 + R() * 2.5); c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo((bx + ex) / 2, ey, ex, ey); c.stroke();
        for (let i = 0; i < 9; i++) { const k = .35 + R() * .65; c.fillStyle = cols[R() < .35 ? 2 : 1]; leaf(c, lerp(bx, ex, k), lerp(by, ey, Math.sqrt(k)), Math.PI / 2 + (R() - .5) * 1.9 - s * .35, w * (1.1 + R() * 1.4), w * .16); }
      }
      t = t2; gap *= .985;
    }
  }
  const mist = (c, W, y, h, col) => { const g = c.createLinearGradient(0, y - h, 0, y + h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, y - h, W, h * 2); };
  function ground(c, W, H, y, cols, R, u) {
    c.beginPath(); c.moveTo(0, H); c.lineTo(0, y); for (let i = 0; i <= 40; i++) c.lineTo(W * i / 40, y + Math.sin(i * .5) * u * 4 + (R() - .5) * u * 3); c.lineTo(W, H); c.closePath();
    c.fillStyle = vgrad(c, y, H, cols); c.fill();
  }
  function cedar(c, x, base, h, col, snow, R) {
    c.fillStyle = col; c.fillRect(x - h * .02, base - h * .3, h * .04, h * .24);
    if (snow) { c.fillStyle = snow; c.beginPath(); c.ellipse(x, base - h * .03, h * .16, h * .05, 0, 0, 7); c.fill(); }
    const n = 9; for (let i = 0; i < n; i++) {
      const t = i / n, y = base - h * (.05 + t * .87), w = h * .24 * (1 - t * .88) * (.85 + R() * .3), d = h * .15;
      c.fillStyle = col; c.beginPath(); c.moveTo(x, y - d);
      for (let k = 1; k <= 5; k++) c.lineTo(x + w * k / 5, y - d + d * Math.pow(k / 5, .7) + (k % 2 ? -h * .012 : h * .014) * (1 + R()));
      for (let k = 5; k >= 1; k--) c.lineTo(x - w * k / 5, y - d + d * Math.pow(k / 5, .7) + (k % 2 ? h * .016 : 0) * (1 + R())); c.closePath(); c.fill();
      if (snow) { c.fillStyle = snow; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, y - d); c.quadraticCurveTo(x + s * w * .6, y - d * .75, x + s * w * .97, y - d * .02); c.quadraticCurveTo(x + s * w * .5, y - d * .42, x, y - d * .55); c.fill(); } }
    }
  }
  // 反った屋根
  function roof(c, x, y, w, h, col, edge) {
    c.beginPath(); c.moveTo(x - w * .58, y - h * .1); c.quadraticCurveTo(x - w * .32, y - h * .22, x - w * .2, y - h); c.lineTo(x + w * .2, y - h); c.quadraticCurveTo(x + w * .32, y - h * .22, x + w * .58, y - h * .1);
    c.quadraticCurveTo(x + w * .4, y + h * .06, x, y + h * .06); c.quadraticCurveTo(x - w * .4, y + h * .06, x - w * .58, y - h * .1); c.fillStyle = col; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = Math.max(1, h * .07); c.beginPath(); c.moveTo(x - w * .57, y - h * .1); c.quadraticCurveTo(x - w * .32, y - h * .22, x - w * .2, y - h); c.lineTo(x + w * .2, y - h); c.stroke(); }
  }
  // 版木の木目と紙のざらつき
  function finish(c, W, H, R, vig) {
    c.save(); c.globalAlpha = .05; c.strokeStyle = '#fff'; c.lineWidth = 1;
    for (let y = 0; y < H * .66; y += 4 + R() * 7) { c.beginPath(); c.moveTo(0, y); const a = R() * 6, k = 2 + R() * 5; for (let x = 0; x <= W; x += W / 24) c.lineTo(x, y + Math.sin(x / W * k + a) * 5); c.stroke(); }
    c.restore();
    const n = mk(160, 160), nc = n.getContext('2d'), im = nc.createImageData(160, 160);
    for (let i = 0; i < im.data.length; i += 4) { const v = R() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 15; }
    nc.putImageData(im, 0, 0); c.save(); c.globalCompositeOperation = 'overlay'; c.fillStyle = c.createPattern(n, 'repeat'); c.fillRect(0, 0, W, H); c.restore();
    const g = c.createRadialGradient(W / 2, H * .48, Math.min(W, H) * .35, W / 2, H * .5, Math.hypot(W, H) * .58); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, vig); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  const L = {
    // 一：竹林の月
    bamboo(c, W, H, u, R) {
      const hz = H * .67, mx = W * .5 + Math.min(W * .22, u * 250), my = H * .27, mr = u * 92;
      c.fillStyle = vgrad(c, 0, hz, [[0, '#071630'], [.25, '#123560'], [.62, '#2f6f95'], [1, '#a3c7c4']]); c.fillRect(0, 0, W, H);
      disc(c, mx, my, mr, '#fff6d8', 'rgba(190,220,215,.5)', '#f1dfae'); moonMarks(c, mx, my, mr, 'rgba(196,180,130,.32)', R);
      blurred(c, u * 3, c => { cloudBand(c, mx - u * 120, my + u * 60, u * 520, u * 20, 'rgba(30,72,110,.85)', R); cloudBand(c, mx + u * 170, my - u * 42, u * 380, u * 13, 'rgba(24,62,100,.7)', R); cloudBand(c, W * .16, H * .2, u * 460, u * 18, 'rgba(70,120,150,.4)', R); });
      mountain(c, W, ridge(W, hz, [[.24, u * 190, .2], [.7, u * 130, .22], [.95, u * 170, .15]], u * 40, R), hz + 4, '#3d7796', '#a8c9c6', '#cfe4dc', '#1f5276', mx, R);
      mist(c, W, hz - u * 20, u * 90, 'rgba(190,216,210,.6)');
      const n1 = Math.ceil(W / (u * 34));
      blurred(c, u * 2.2, c => { for (let i = 0; i < n1; i++) bamboo(c, W * (i + R()) / n1, hz + u * 14, -20, u * (9 + R() * 7), (R() - .5) * u * 70, ['#2c6480', '#4a8797', '#7fb0ae', '#a9cdc4'], R); });
      mist(c, W, hz - u * 6, u * 80, 'rgba(176,208,200,.62)');
      ground(c, W, H, hz, [[0, '#4a7f80'], [.16, '#234c58'], [1, '#081722']], R, u);
      // 石畳の小道と落ち葉
      for (let i = 0; i < 9; i++) { const t = Math.pow(i / 9, 1.5), y = lerp(hz + u * 10, H * 1.02, t), w = u * lerp(50, 330, t); c.fillStyle = `rgba(150,190,184,${.18 - t * .08})`; c.beginPath(); c.ellipse(W / 2 + Math.sin(i * 1.7) * u * 16 * (1 + t), y, w * .5, u * lerp(4, 26, t), 0, 0, 7); c.fill(); c.fillStyle = 'rgba(4,16,26,.35)'; c.beginPath(); c.ellipse(W / 2 + Math.sin(i * 1.7) * u * 16 * (1 + t), y + u * lerp(2, 9, t), w * .5, u * lerp(3, 20, t), 0, 0, Math.PI); c.fill(); }
      for (let i = 0; i < 240; i++) { const y = hz + Math.pow(R(), .8) * (H - hz), k = (y - hz) / (H - hz); c.fillStyle = R() < .3 ? 'rgba(160,190,150,.35)' : 'rgba(6,26,34,.5)'; leaf(c, R() * W, y, R() * 6, u * (5 + 16 * k), u * (1 + 2 * k)); }
      // 手前の竹は左右だけに寄せて、まん中をあける
      const free = Math.min(W * .27, u * 300);
      for (const s of [-1, 1]) { const span = W / 2 - free, m = Math.max(2, Math.round(span / (u * 74)));
        for (let i = 0; i < m; i++) { const x = W / 2 + s * (free + span * (i + .2 + R() * .7) / m), near = R(); bamboo(c, x, hz + u * (30 + near * 90), -40, u * (22 + near * 20), s * (R() - .2) * u * 60, near > .45 ? ['#030d17', '#0b2733', '#235260', '#3f7a7e'] : ['#0b2a3a', '#19485a', '#3a7482', '#5e9a99'], R);
          const by = hz + u * (30 + near * 90); c.fillStyle = 'rgba(3,14,24,.55)'; c.beginPath(); c.ellipse(x + u * 8, by, u * 38, u * 8, 0, 0, 7); c.fill(); for (let j = 0; j < 16; j++) { c.fillStyle = j % 3 ? '#0a2a35' : '#2f6266'; leaf(c, x + (R() - .5) * u * 46, by + u * 6, -Math.PI / 2 + (R() - .5) * 1.5, u * (14 + R() * 26), u * 2.6); } } }
      finish(c, W, H, R, 'rgba(2,8,18,.72)');
    },
    // 二：茜の湖
    lake(c, W, H, u, R) {
      const hz = H * .6, sx = W * .5 - Math.min(W * .2, u * 200), sy = hz - u * 62, sr = u * 62, shore = H * .7;
      c.fillStyle = vgrad(c, 0, hz, [[0, '#1d2350'], [.3, '#5b3f74'], [.6, '#c2606a'], [.84, '#f0a068'], [1, '#fbd79a']]); c.fillRect(0, 0, W, H);
      disc(c, sx, sy, sr, '#fff1c2', 'rgba(255,170,90,.6)', '#ffb765');
      blurred(c, u * 2.5, c => { for (let i = 0; i < 13; i++) cloudBand(c, R() * W, H * (.07 + R() * .37), u * (240 + R() * 480), u * (7 + R() * 14), ['rgba(74,48,104,.5)', 'rgba(236,128,104,.5)', 'rgba(255,196,130,.45)'][i % 3], R); });
      const fx = W * .5 + Math.min(W * .16, u * 190), f = ridge(W, hz, [[fx / W, u * 300, u * 250 / W, .95]], u * 9, R);
      mountain(c, W, f, hz + 3, '#4a3a72', '#c77a7c', '#f3a47c', '#33285c', sx, R, 170);
      // 頂の雪
      c.save(); c.beginPath(); c.moveTo(0, hz); f.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(W, hz); c.clip(); const ty = Math.min(...f.map(p => p[1]));
      c.fillStyle = '#ffe3cf'; c.beginPath(); c.moveTo(fx - u * 120, ty - 20); for (let i = 0; i <= 16; i++) c.lineTo(fx - u * 110 + i * u * 14, ty + u * (30 + (i % 2 ? 44 : 0) + R() * 22) + Math.abs(i - 8) * u * 5); c.lineTo(fx + u * 120, ty - 20); c.fill();
      c.fillStyle = 'rgba(96,70,130,.42)'; c.fillRect(fx + u * 5, ty, u * 140, u * 130); c.restore();
      mountain(c, W, ridge(W, hz, [[.06, u * 92, .16], [.34, u * 34, .14], [.97, u * 100, .15]], u * 22, R), hz + 3, '#38305f', '#8d5674', '#d57f76', '#241f48', sx, R, 60);
      mist(c, W, hz - u * 4, u * 26, 'rgba(255,205,160,.6)');
      // 湖：上の景色を逆さに写し、横の波で崩す
      const src = mk(W, hz); src.getContext('2d').drawImage(c.canvas, 0, 0);
      const band = 3; for (let y = 0; y < H - hz; y += band) { const k = y / (H - hz); c.drawImage(src, 0, Math.max(0, hz - y * 1.7 - band * 1.7), W, band * 1.7, Math.sin(y * .33) * u * (1 + k * 9), hz + y, W, band + 1); }
      c.fillStyle = vgrad(c, hz, H, [[0, 'rgba(120,60,100,.12)'], [.24, 'rgba(70,40,92,.5)'], [1, 'rgba(18,16,52,.8)']]); c.fillRect(0, hz, W, H - hz);
      for (let i = 0; i < 260; i++) { const k = Math.pow(R(), 1.6), y = hz + k * (H - hz), near = Math.abs(R() + R() - 1); c.fillStyle = i % 3 ? `rgba(255,214,150,${.5 - k * .3})` : 'rgba(44,30,80,.32)'; const x = i % 3 ? sx + near * (i % 2 ? 1 : -1) * u * (70 + k * 180) : R() * W; c.beginPath(); c.ellipse(x, y, u * (5 + k * 46), u * (.6 + k * 2.4), 0, 0, 7); c.fill(); }
      // 水に立つ鳥居
      const tx = W * .5 - Math.min(W * .34, u * 430), tb = hz + u * 58, tw = u * 120, th = u * 160;
      const tor = (flip) => { c.save(); c.translate(tx, tb); c.scale(1, flip); const P = (a, col) => { c.fillStyle = col; c.beginPath(); a.forEach((p, i) => i ? c.lineTo(p[0] * tw, p[1] * th) : c.moveTo(p[0] * tw, p[1] * th)); c.fill(); };
        P([[-.4, 0], [-.35, -.95], [-.26, -.95], [-.3, 0]], '#7c1f2e'); P([[-.33, 0], [-.29, -.95], [-.26, -.95], [-.3, 0]], '#d9583c'); P([[.3, 0], [.26, -.95], [.35, -.95], [.4, 0]], '#4f1530'); P([[-.46, -.68], [.46, -.68], [.46, -.6], [-.46, -.6]], '#8c2633');
        P([[-.06, -.9], [.06, -.9], [.06, -.66], [-.06, -.66]], '#5a1830'); P([[-.55, -.93], [.55, -.93], [.57, -1], [0, -.965], [-.57, -1]], '#a83235'); P([[-.62, -1.09], [0, -1.02], [.62, -1.09], [.6, -.99], [0, -.95], [-.6, -.99]], '#231a3c'); c.restore(); };
      c.save(); c.globalAlpha = .38; tor(-.7); c.restore(); tor(1);
      // 手前の岸と葦、松の枝
      ground(c, W, H, shore + u * 14, [[0, '#4a2c4e'], [.2, '#2a1d42'], [1, '#0c0a20']], R, u * 1.6);
      for (let i = 0; i < 150; i++) { const s = i % 2 ? 1 : -1, x = W / 2 + s * (Math.min(W * .3, u * 260) + Math.pow(R(), .8) * W * .5), h = u * (40 + R() * 130), b = shore + u * (20 + R() * 60), le = (R() - .4) * u * 50; c.strokeStyle = R() < .25 ? '#6d3d58' : '#150f2a'; c.lineWidth = u * (1 + R() * 2.4); c.beginPath(); c.moveTo(x, b); c.quadraticCurveTo(x, b - h * .6, x + le, b - h); c.stroke(); if (R() < .2) { c.fillStyle = '#2c1730'; c.beginPath(); c.ellipse(x + le * .8, b - h * .9, u * 4, u * 15, le / u * .012, 0, 7); c.fill(); } }
      for (let i = 0; i < 110; i++) { const y = shore + u * 30 + R() * (H - shore), k = (y - shore) / (H - shore); c.fillStyle = R() < .4 ? 'rgba(214,120,110,.13)' : 'rgba(8,6,24,.4)'; c.beginPath(); c.ellipse(R() * W, y, u * (8 + k * 34), u * (2 + k * 6), 0, 0, 7); c.fill(); }
      pine(c, W * 1.02, H * .02, u, -1, R, '#120d28', '#2a2146', '#5b3b60');
      finish(c, W, H, R, 'rgba(12,6,28,.62)');
    },
    // 三：雪の社
    snow(c, W, H, u, R) {
      const hz = H * .66, mx = W * .5 - Math.min(W * .24, u * 260), my = H * .22;
      c.fillStyle = vgrad(c, 0, hz, [[0, '#141d3a'], [.4, '#34507a'], [.8, '#8ba7bd'], [1, '#cfd8dc']]); c.fillRect(0, 0, W, H);
      blurred(c, u * 2, c => disc(c, mx, my, u * 54, '#f4f3e6', 'rgba(180,200,230,.45)', '#d5dce2'));
      blurred(c, u * 7, c => { for (let i = 0; i < 9; i++) cloudBand(c, R() * W, H * (.08 + R() * .3), u * (340 + R() * 420), u * (18 + R() * 26), i % 2 ? 'rgba(28,42,76,.5)' : 'rgba(110,136,166,.4)', R); });
      mountain(c, W, ridge(W, hz, [[.12, u * 220, .2], [.58, u * 250, .19], [.9, u * 170, .18]], u * 56, R), hz + 4, '#dfe7ec', '#a9bccb', '#ffffff', '#42648c', mx, R, 230);
      mist(c, W, hz - u * 30, u * 80, 'rgba(198,212,222,.75)');
      blurred(c, u * 1.6, c => { for (let i = 0, n = Math.ceil(W / (u * 40)); i < n; i++) cedar(c, W * (i + R()) / n, hz + u * 8, u * (90 + R() * 90), '#5d7a93', 'rgba(226,235,240,.8)', R); });
      // 五重塔
      const px = W * .5 + Math.min(W * .3, u * 330), pb = hz + u * 16; let y = pb;
      for (let i = 0; i < 5; i++) { const w = u * (100 - i * 12), h = u * 38; c.fillStyle = '#33202c'; c.fillRect(px - w * .38, y - h, w * .76, h); c.fillStyle = '#8e3a34'; for (const k of [-.36, -.12, .1, .33]) c.fillRect(px + w * k, y - h, w * .035, h);
        c.fillStyle = '#ffc56b'; c.fillRect(px - w * .28, y - h * .72, w * .13, h * .6); c.fillRect(px - w * .06, y - h * .72, w * .13, h * .6); c.fillRect(px + w * .16, y - h * .72, w * .13, h * .6);
        roof(c, px, y - h + u * 3, w * 1.5, u * 20, '#26283f'); roof(c, px, y - h - u * 2, w * 1.46, u * 18, '#eef3f5', '#ffffff'); y -= h + u * 13; }
      c.strokeStyle = '#2b2436'; c.lineWidth = u * 3; c.beginPath(); c.moveTo(px, y); c.lineTo(px, y - u * 58); c.stroke(); for (let i = 0; i < 6; i++) { c.lineWidth = u * 1.6; c.beginPath(); c.ellipse(px, y - u * (12 + i * 7), u * (8 - i * .7), u * 2, 0, 0, 7); c.stroke(); }
      { const g = c.createRadialGradient(px, pb - u * 90, 0, px, pb - u * 90, u * 170); g.addColorStop(0, 'rgba(255,190,100,.28)'); g.addColorStop(1, 'rgba(255,180,90,0)'); c.fillStyle = g; c.fillRect(px - u * 180, pb - u * 270, u * 360, u * 360); }
      ground(c, W, H, hz, [[0, '#e4ebee'], [.3, '#b5c6d3'], [1, '#48618a']], R, u * 1.5);
      for (let i = 0; i < 70; i++) { const yy = hz + u * 14 + Math.pow(R(), 1.2) * (H - hz), k = (yy - hz) / (H - hz), w = u * (60 + k * 260), x = R() * W; const g = c.createLinearGradient(0, yy, 0, yy + u * (6 + k * 26)); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(70,100,150,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, yy + u * 6, w / 2, u * (4 + k * 15), 0, 0, 7); c.fill(); }
      const free = Math.min(W * .3, u * 330);
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) cedar(c, W / 2 + s * (free + u * 30 + i * u * 105 + R() * u * 40), hz + u * (24 + (i % 2) * 34 + R() * 20), u * (260 + R() * 190), i % 2 ? '#12223c' : '#23405e', '#e9f0f4', R);
      finish(c, W, H, R, 'rgba(8,14,34,.62)');
    },
    // 四：紅月の城
    castle(c, W, H, u, R) {
      const hz = H * .68, mx = W * .5, my = H * .33, mr = u * 215;
      c.fillStyle = vgrad(c, 0, hz, [[0, '#0b0713'], [.35, '#2c0f26'], [.75, '#7c2030'], [1, '#c9573c']]); c.fillRect(0, 0, W, H);
      disc(c, mx, my, mr, '#e8553c', 'rgba(220,50,40,.5)', '#a3202c'); moonMarks(c, mx, my, mr, 'rgba(110,14,34,.34)', R);
      blurred(c, u * 2.5, c => { for (let i = 0; i < 12; i++) cloudBand(c, R() * W, H * (.06 + R() * .46), u * (300 + R() * 520), u * (6 + R() * 14), i % 3 ? 'rgba(20,8,24,.72)' : 'rgba(190,60,56,.42)', R); });
      mountain(c, W, ridge(W, hz, [[.1, u * 130, .2], [.88, u * 150, .2]], u * 44, R), hz + 4, '#2b1026', '#6e2232', '#c2473d', '#14081a', mx, R, 90);
      // 天守
      const px = W * .5 + Math.min(W * .3, u * 350), b = hz + u * 14, wall = '#1a0c1d', rf = '#08040d', rim = '#d9553f';
      c.fillStyle = vgrad(c, b - u * 80, b, [[0, '#3d1a2c'], [1, '#170a18']]); c.beginPath(); c.moveTo(px - u * 170, b); c.quadraticCurveTo(px - u * 128, b - u * 34, px - u * 116, b - u * 80); c.lineTo(px + u * 116, b - u * 80); c.quadraticCurveTo(px + u * 128, b - u * 34, px + u * 170, b); c.fill();
      c.strokeStyle = 'rgba(6,2,10,.6)'; c.lineWidth = u * 1.3; for (let r = 0; r < 6; r++) for (let i = 0; i < 13; i++) { const yy = b - u * 13 * r, x = px - u * 134 + i * u * 21 + (r % 2) * u * 9; c.strokeRect(x, yy - u * 13, u * (17 + R() * 7), u * 13); }
      let y = b - u * 80; for (let i = 0; i < 4; i++) { const w = u * (200 - i * 42), h = u * 40; c.fillStyle = wall; c.fillRect(px - w / 2, y - h, w, h); c.fillStyle = '#ff9d4a'; for (let k = 0; k < 4 - (i >> 1); k++) if (R() < .75) c.fillRect(px - w * .36 + k * w * .22, y - h * .62, w * .06, h * .34); roof(c, px, y - h + u * 4, w * 1.3, u * 30, rf, rim); y -= h + u * 21; }
      c.strokeStyle = '#ffb35a'; c.lineWidth = u * 3; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(px + s * u * 20, y + u * 4); c.quadraticCurveTo(px + s * u * 25, y - u * 12, px + s * u * 14, y - u * 16); c.stroke(); }
      mist(c, W, hz, u * 60, 'rgba(190,70,60,.36)');
      ground(c, W, H, hz + u * 6, [[0, '#4d1a2a'], [.2, '#220e1f'], [1, '#07040c']], R, u * 1.5);
      // 彼岸花
      const free = Math.min(W * .24, u * 250);
      for (let i = 0, n = Math.min(90, W / u / 12); i < n; i++) { const s = i % 2 ? 1 : -1, k = R(), x = W / 2 + s * (free + R() * (W / 2 - free) * 1.05), base = hz + u * (24 + k * 200), h = u * (46 + k * 70), r = u * (11 + k * 15);
        c.strokeStyle = '#1c1420'; c.lineWidth = u * (1.4 + k * 1.6); c.beginPath(); c.moveTo(x, base); c.lineTo(x + s * u * 4, base - h); c.stroke();
        for (let j = 0; j < 13; j++) { const a = -Math.PI * (j + .5) / 13, q = r * (.8 + R() * .4); c.strokeStyle = j % 3 ? '#c22a35' : '#ff6a4e'; c.lineWidth = u * (1.3 + k * 1.5); c.beginPath(); c.moveTo(x + s * u * 4, base - h); c.quadraticCurveTo(x + Math.cos(a) * q * 1.15, base - h + Math.sin(a) * q * 1.2, x + Math.cos(a) * q * 1.2, base - h + Math.sin(a) * q * .45); c.stroke(); } }
      pine(c, -W * .02, H * .03, u, 1, R, '#08040e', '#1c0c1e', '#6a2433');
      finish(c, W, H, R, 'rgba(6,0,8,.68)');
    },
  };
  // 画面の角から伸びる松の枝
  function pine(c, x, y, u, dir, R, dark, mid, rim) {
    const br = (x, y, a, l, w, d) => { const ex = x + Math.cos(a) * l * dir, ey = y + Math.sin(a) * l; c.strokeStyle = dark; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a - .3) * l * .5 * dir, y + Math.sin(a - .3) * l * .5, ex, ey); c.stroke();
      if (d) for (let i = 0; i < 3; i++) br(lerp(x, ex, .4 + i * .3), lerp(y, ey, .4 + i * .3), a + (R() - .5) * 1.7, l * (.42 + R() * .2), w * .55, d - 1);
      if (d < 2) for (let i = 0; i < 2; i++) { const cx = ex + (R() - .5) * u * 28, cy = ey + (R() - .5) * u * 14, r = u * (24 + R() * 14); for (let j = 0; j < 46; j++) { const t = -Math.PI * R(), q = r * (.7 + R() * .4); c.strokeStyle = j < 26 ? dark : j < 41 ? mid : rim; c.lineWidth = u * 1.5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(t) * q * 1.25, cy + Math.sin(t) * q * .75); c.stroke(); } } };
    br(x, y, .42, u * 230, u * 17, 2);
  }
  const ORDER = ['bamboo', 'lake', 'snow', 'castle'];
  function render(i, W, H, u) { const cv = mk(W, H); L[ORDER[i]](cv.getContext('2d'), W, H, u, rng(77 + i * 13)); return cv; }
  return { render, rng, mk, leaf, blurred, NAMES: ['竹林の月', '茜の湖', '雪の社', '紅月の城'] };
})();
