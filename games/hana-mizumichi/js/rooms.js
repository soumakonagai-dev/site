// 章ごとのお部屋。ステージ番号で窓の位置・壁の色・置き物が変わる。
(function (root) {
  const { rng, canvas, mix, fillLump, leaf, flower, W, H } = root.Art;
  const TAU = Math.PI * 2;
  const box = (c, col, x, y, w, h, r = 4) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const dot = (c, col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); };
  const glow = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col + 'aa'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

  const ROOMS = [
    { name: 'こども部屋', wall: ['#bfe3f2', '#f6d9c8', '#d8ecc4'], floor: '#c99a68', trim: '#fff6e4', sky: ['#7cc4f0', '#e2f6ff'] },
    { name: 'リビング', wall: ['#e9c9a4', '#cbd8b4', '#e4bcb4'], floor: '#9a6a48', trim: '#f4e4cc', sky: ['#f59a6e', '#ffe0a8'] },
    { name: 'アトリエ', wall: ['#b9b3c9', '#a9c4c4', '#cdb8a8'], floor: '#8a7460', trim: '#efe7da', sky: ['#8fb4e8', '#f4f0ff'] },
    { name: 'キッチン', wall: ['#f3e6c6', '#d4e8e2', '#f2d6d0'], floor: '#b4785a', trim: '#fffaf0', sky: ['#ffc98a', '#fff3cc'] },
    { name: '夜の温室', wall: ['#1f2a52', '#1d3b4a', '#2c2450'], floor: '#4a3a4c', trim: '#7f8ab8', sky: ['#0c1234', '#414a92'] },
  ];

  function windowPane(c, th, x, y, w, h, night, rnd) {
    box(c, th.trim, x - 6, y - 6, w + 12, h + 12, 10);
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    box(c, g, x, y, w, h, 6);
    c.save(); c.beginPath(); c.roundRect(x, y, w, h, 6); c.clip();
    if (night) { for (let i = 0; i < 26; i++) dot(c, '#fff', x + rnd() * w, y + rnd() * h * 0.7, rnd() * 1.1); glow(c, x + w * 0.7, y + h * 0.28, 26, '#fff6c8'); dot(c, '#fff6d0', x + w * 0.7, y + h * 0.28, 11); }
    else for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) fillLump(c, x + 10 + i * w * 0.36 + k * 8, y + 14 + i * 13, 7, rnd, 'rgba(255,255,255,.8)', 0.65);
    for (let i = -1; i < 9; i++) fillLump(c, x + i * w / 7, y + h - 4 + Math.sin(i * 2) * 4, 15, rnd, night ? '#14244a' : ['#8cc870', '#6fb35c'][i & 1]);
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(x + 6, y); c.lineTo(x + 26, y); c.lineTo(x, y + 46); c.lineTo(x, y + 14); c.fill();
    c.restore();
    line(c, th.trim, 4, [x + w / 2, y], [x + w / 2, y + h]); line(c, th.trim, 4, [x, y + h / 2], [x + w, y + h / 2]);
    box(c, mix(th.trim, '#6a5040', 0.25), x - 10, y + h + 5, w + 20, 7, 3);
  }
  // どの部屋にもある細かな小物
  function details(c, th, chapter, v, rnd, night, wx, wy) {
    // 窓のカーテンと窓辺
    const cur = ['#f0a8b8', '#d8a060', '#8aa8c8', '#e87868', '#8878b8'][chapter];
    line(c, '#8a6a4a', 3, [wx - 18, wy - 10], [wx + 122, wy - 10]);
    for (const [x, s] of [[wx - 14, 1], [wx + 118, -1]]) {
      c.fillStyle = cur; c.beginPath(); c.moveTo(x - 6 * s, wy - 9); c.lineTo(x + 24 * s, wy - 9); c.quadraticCurveTo(x + 18 * s, wy + 40, x + 2 * s, wy + 56); c.quadraticCurveTo(x + 14 * s, wy + 74, x + 10 * s, wy + 92); c.lineTo(x - 8 * s, wy + 92); c.closePath(); c.fill();
      for (let k = 0; k < 3; k++) line(c, 'rgba(60,20,40,.22)', 1.2, [x + k * 7 * s, wy - 6], [x + (k * 3 - 3) * s, wy + 52]);
      line(c, '#ffd86a', 3, [x - 7 * s, wy + 56], [x + 5 * s, wy + 56]); dot(c, '#ffd86a', x - 7 * s, wy + 62, 2.4);
      for (let k = 0; k < 4; k++) dot(c, 'rgba(255,255,255,.55)', x + (k % 2 ? 8 : 0) * s, wy + 4 + k * 12, 1.4);
    }
    for (let x = wx - 16; x < wx + 124; x += 12) dot(c, '#b08a60', x, wy - 10, 2.2);
    potted(c, wx + 24 + v * 3, wy + 97, ['daisy', 'bell', 'rose', 'marigold', 'sun', 'daisy'][v], 0.34);
    box(c, '#6a8ab0', wx + 68, wy + 90, 22, 5, 1); box(c, '#c86a5a', wx + 70, wy + 85, 20, 5, 1); line(c, '#fff6e4', 1, [wx + 72, wy + 92.5], [wx + 86, wy + 92.5]);
    // 差しこむ光
    c.fillStyle = night ? 'rgba(200,210,255,.06)' : 'rgba(255,250,210,.12)';
    c.beginPath(); c.moveTo(wx, wy + 92); c.lineTo(wx + 104, wy + 92); c.lineTo(wx + 160, 538); c.lineTo(wx + 20, 538); c.fill();
    for (let i = 0; i < 34; i++) dot(c, `rgba(255,255,240,${0.25 + rnd() * 0.45})`, wx + 20 + rnd() * 120, wy + 110 + rnd() * 270, 0.5 + rnd());
    // 壁の小さな飾り
    for (let i = 0; i < 5; i++) {
      const x = 16 + rnd() * 328, y = 236 + rnd() * 210;
      c.globalAlpha = 0.5;
      if (i % 3 === 0) { box(c, '#8a6448', x - 11, y - 13, 22, 26, 2); box(c, '#f4ecd8', x - 8, y - 10, 16, 20, 1); line(c, '#4a8a44', 1, [x, y + 8], [x, y - 2]); leaf(c, x, y + 3, -0.5, 7, '#5a9a40'); leaf(c, x, y, 3.6, 7, '#5a9a40'); dot(c, '#e87890', x, y - 4, 3); }
      else if (i % 3 === 1) { line(c, '#7a5a40', 0.8, [x, y - 14], [x - 6, y]); line(c, '#7a5a40', 0.8, [x, y - 14], [x + 6, y]); dot(c, '#7a5a40', x, y - 14, 1.8); for (let k = 0; k < 9; k++) leaf(c, x + (k % 3 - 1) * 5, y, 1.57 + (k % 3 - 1) * 0.5 + rnd() * 0.3, 9 + rnd() * 8, ['#8aa860', '#b8a050', '#a87898'][k % 3]); }
      else { for (let k = 0; k < 5; k++) dot(c, '#fff', x + Math.cos(k * 1.257) * 4, y + Math.sin(k * 1.257) * 4, 2.6); dot(c, '#f0b030', x, y, 2.4); }
      c.globalAlpha = 1;
    }
    // コンセント・巾木の鋲・床の木目と節・敷物
    box(c, '#f4efe2', 14 + v * 4, 506, 14, 17, 3); line(c, '#8a8478', 1.6, [19 + v * 4, 511], [19 + v * 4, 516]); line(c, '#8a8478', 1.6, [24 + v * 4, 511], [24 + v * 4, 516]);
    for (let x = 6; x < 360; x += 24) dot(c, mix(th.trim, '#5a4030', 0.45), x, 531.5, 0.9);
    for (let i = 0; i < 70; i++) { const x = rnd() * 360, y = 541 + rnd() * 17; line(c, 'rgba(60,30,20,.28)', 0.7, [x, y], [x + 6 + rnd() * 16, y + rnd() * 1.6 - 0.8]); }
    for (let i = 0; i < 6; i++) { const x = rnd() * 360, y = 544 + rnd() * 12; c.strokeStyle = 'rgba(60,30,20,.4)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(x, y, 3.4, 1.6, 0, 0, TAU); c.stroke(); dot(c, 'rgba(60,30,20,.45)', x, y, 0.8); }
    const rx = 120 + v * 16; box(c, cur, rx, 544, 110, 11, 5); line(c, 'rgba(255,255,255,.65)', 1.4, [rx + 8, 547], [rx + 102, 547]); line(c, 'rgba(255,255,255,.65)', 1.4, [rx + 8, 552], [rx + 102, 552]);
    for (let y = 545; y < 556; y += 2.6) { line(c, cur, 1, [rx - 6, y], [rx, y]); line(c, cur, 1, [rx + 110, y], [rx + 116, y]); }
  }
  function potted(c, x, y, kind, s) {
    flower(c, kind, x, y - 16 * s, 1, 0, x, s * 0.72);
    c.fillStyle = '#c8694a'; c.beginPath(); c.moveTo(x - 14 * s, y - 18 * s); c.lineTo(x + 14 * s, y - 18 * s); c.lineTo(x + 9 * s, y); c.lineTo(x - 9 * s, y); c.fill();
    box(c, '#dd8260', x - 16 * s, y - 21 * s, 32 * s, 6 * s, 2);
  }

  const DECOR = [
    function kids(c, v, rnd) {
      // 三角旗・ぬいぐるみ・積み木・ボール
      line(c, '#8a6a5a', 1.2, [0, 20], [90, 36], [180, 40], [270, 36], [360, 20]);
      for (let i = 0; i < 14; i++) { const x = 8 + i * 26, y = 22 + Math.sin((i / 13) * Math.PI) * 18; c.fillStyle = ['#f27a7a', '#ffd24a', '#6fc3e8', '#9ad06a'][(i + v) % 4]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 18, y + 1); c.lineTo(x + 9, y + 19); c.fill(); }
      const bx = v % 2 ? 40 : 318;
      for (const [dx, dy, col] of [[-12, -16, '#f27a7a'], [10, -16, '#6fc3e8'], [-1, -34, '#ffd24a']]) { box(c, col, bx + dx - 9, 538 + dy - 1, 19, 18, 3); dot(c, '#fff', bx + dx, 546 + dy, 4); }
      const tx = 360 - bx;
      for (const [dx, dy, r] of [[-10, -36, 7], [10, -36, 7], [0, -26, 13], [0, -6, 15], [-14, -10, 7], [14, -10, 7]]) fillLump(c, tx + dx, 538 + dy, r, rnd, '#c08a58');
      fillLump(c, tx, 517, 6, rnd, '#eccfa4'); dot(c, '#3a241c', tx - 4, 510, 1.8); dot(c, '#3a241c', tx + 4, 510, 1.8); dot(c, '#3a241c', tx, 515, 2);
      const x = 150 + v * 14; dot(c, '#e8604a', x, 530, 10); line(c, '#fff', 3, [x - 9, 527], [x, 533], [x + 9, 527]);
    },
    function living(c, v, rnd) {
      // 額縁・時計・ランプ・ソファ
      const px = v % 2 ? 46 : 270;
      box(c, '#7a5238', px, 250, 50, 40, 3); box(c, '#cfe8f4', px + 5, 255, 40, 30, 2);
      for (let k = 0; k < 4; k++) fillLump(c, px + 10 + k * 10, 281, 8, rnd, k % 2 ? '#7ab06a' : '#5e9a58');
      const cx = 360 - px - 25; dot(c, '#7a5238', cx, 262, 19); dot(c, '#fff8ea', cx, 262, 15); line(c, '#3a241c', 2, [cx, 262], [cx, 252]); line(c, '#3a241c', 2, [cx, 262], [cx + 7, 265]);
      const sofa = ['#6a93a8', '#b8685a', '#7a9a62'][v % 3];
      box(c, sofa, 70, 484, 220, 40, 16); box(c, mix(sofa, '#ffffff', 0.14), 86, 508, 90, 24, 8); box(c, mix(sofa, '#ffffff', 0.14), 184, 508, 90, 24, 8);
      box(c, mix(sofa, '#201018', 0.15), 58, 498, 30, 40, 13); box(c, mix(sofa, '#201018', 0.15), 272, 498, 30, 40, 13);
      fillLump(c, 108, 502, 16, rnd, '#f4d27a', 0.8);
      const lx = v % 2 ? 330 : 30; glow(c, lx, 428, 56, '#ffe29a'); line(c, '#5a3c2c', 3, [lx, 538], [lx, 430]); c.fillStyle = '#f2c46a'; c.beginPath(); c.moveTo(lx - 10, 414); c.lineTo(lx + 10, 414); c.lineTo(lx + 19, 438); c.lineTo(lx - 19, 438); c.fill();
    },
    function atelier(c, v, rnd) {
      // れんが・イーゼル・絵の具びん・飛び散り
      for (let y = 300; y < 500; y += 16) for (let x = ((y / 16) % 2) * -18; x < 360; x += 36) if (rnd() < 0.3) box(c, 'rgba(150,90,80,.24)', x + 1, y + 1, 33, 13, 2);
      for (let i = 0; i < 22; i++) { c.globalAlpha = 0.35; fillLump(c, rnd() * 360, 60 + rnd() * 440, 2 + rnd() * 6, rnd, ['#e0506a', '#f2c230', '#4a90d8', '#5ab87a'][i % 4]); c.globalAlpha = 1; }
      const ex = v % 2 ? 46 : 312;
      line(c, '#8a5a38', 4, [ex - 24, 538], [ex, 440]); line(c, '#8a5a38', 4, [ex + 24, 538], [ex, 440]);
      box(c, '#fffaf0', ex - 26, 458, 52, 44, 2); for (let k = 0; k < 9; k++) fillLump(c, ex - 16 + rnd() * 32, 468 + rnd() * 24, 4 + rnd() * 5, rnd, ['#ff9a5a', '#6fb0e8', '#8ac86a', '#f07aa0'][k % 4]);
      for (let i = 0; i < 4; i++) { const x = 130 + i * 30 + v * 6; box(c, 'rgba(255,255,255,.55)', x, 512, 20, 26, 5); box(c, ['#e0506a', '#f2c230', '#4a90d8', '#5ab87a'][(i + v) % 4], x + 2, 522, 16, 14, 4); line(c, '#7a5a40', 2.5, [x + 10, 514], [x + 6 + i * 3, 498]); }
    },
    function kitchen(c, v, rnd) {
      // タイル・つり道具・調理台
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2;
      for (let x = 0; x <= 360; x += 30) line(c, 'rgba(255,255,255,.65)', 2, [x, 310], [x, 480]);
      for (let y = 310; y <= 480; y += 30) line(c, 'rgba(255,255,255,.65)', 2, [0, y], [360, y]);
      for (let i = 0; i < 16; i++) box(c, ['rgba(90,160,190,.35)', 'rgba(220,120,100,.3)'][i & 1], ((rnd() * 12) | 0) * 30 + 2, 312 + ((rnd() * 5) | 0) * 30, 26, 26, 3);
      line(c, '#8a8e9a', 3, [20, 26], [340, 26]);
      for (let i = 0; i < 6; i++) { const x = 44 + i * 54 + v * 4; line(c, '#8a8e9a', 2, [x, 26], [x, 44]); if (i % 3 === 0) { dot(c, '#4a4e5c', x, 56, 12); dot(c, '#6a6e7e', x, 56, 8); } else if (i % 3 === 1) { line(c, '#a8743e', 4, [x, 44], [x, 64]); fillLump(c, x, 70, 8, rnd, '#c8924e', 1.2); } else { for (let k = 0; k < 7; k++) fillLump(c, x + rnd() * 10 - 5, 48 + k * 4, 5, rnd, ['#7aa860', '#5e8a4a'][k & 1]); } }
      box(c, '#e8dccb', -6, 500, 372, 10, 3); box(c, '#8aa8a0', 0, 510, 360, 40, 0);
      for (let x = 8; x < 360; x += 70) { box(c, '#9cbab2', x, 515, 62, 28, 4); dot(c, '#f4e4c0', x + 31, 521, 3); }
      const kx = v % 2 ? 60 : 300; fillLump(c, kx, 486, 17, rnd, '#e06a5a', 0.85); line(c, '#8a3a30', 3, [kx - 12, 474], [kx, 462], [kx + 12, 474]); line(c, '#e06a5a', 5, [kx + 14, 486], [kx + 28, 474]);
    },
    function greenhouse(c, v, rnd) {
      // ガラス屋根の枠・つる・ランタン・鉢植え
      for (let x = 0; x <= 360; x += 60) line(c, 'rgba(160,180,230,.3)', 3, [x, 60], [x, 538]);
      line(c, 'rgba(160,180,230,.35)', 3, [0, 90], [180, 8], [360, 90]);
      for (let i = 0; i < 70; i++) dot(c, `rgba(255,255,255,${0.2 + rnd() * 0.6})`, rnd() * 360, rnd() * 300, rnd() * 1.2);
      for (const x0 of [14, 120 + v * 20, 346]) { let x = x0, y = 0; for (let k = 0; k < 12; k++) { const nx = x0 + Math.sin(k + x0) * 8, ny = y + 13; line(c, '#2f6a50', 2, [x, y], [nx, ny]); leaf(c, nx, ny, k % 2 ? 0.5 : 2.6, 12, k % 3 ? '#3f8a62' : '#57a878'); x = nx; y = ny; } }
      for (const x of [62 + v * 6, 300 - v * 8]) { line(c, '#8a8ab0', 1.5, [x, 0], [x, 48]); glow(c, x, 60, 42, '#ffd87a'); box(c, '#ffe39a', x - 8, 50, 16, 21, 6); box(c, '#3a3050', x - 10, 46, 20, 6, 2); }
      for (let i = 0; i < 6; i++) potted(c, 24 + i * 62 + rnd() * 10, 540, ['daisy', 'bell', 'rose', 'sun', 'marigold', 'daisy'][(i + v) % 6], 0.62);
    },
  ];

  function room(chapter, stage) {
    const th = ROOMS[chapter], v = stage % 6, rnd = rng(stage * 97 + 11), night = chapter === 4;
    const cv = canvas(W * 2, H * 2), c = cv.getContext('2d');
    c.scale(2, 2);
    const wall = th.wall[stage % 3];
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix(wall, '#ffffff', night ? 0 : 0.18)); g.addColorStop(1, mix(wall, '#3a2030', 0.12));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 壁紙の模様
    c.globalAlpha = 0.28;
    for (let y = 20; y < 500; y += 44) for (let x = ((y / 44) | 0) % 2 * 22 + 8; x < W; x += 44) {
      if (chapter === 0) for (let k = 0; k < 5; k++) dot(c, '#fff', x + Math.sin(k * 1.257) * 4, y + Math.cos(k * 1.257) * 4, 2.2);
      else if (chapter === 1) box(c, '#fff', x - 3, y - 22, 6, 44, 0);
      else if (chapter === 2) dot(c, '#fff', x, y, 2);
      else if (chapter === 3) { leaf(c, x, y, -0.6, 9, '#fff'); leaf(c, x, y, -2.5, 9, '#fff'); }
    }
    c.globalAlpha = 1;
    const wx = [40, 210, 130, 56, 196, 118][v], wy = [120, 96, 140, 170, 130, 90][v];
    windowPane(c, th, wx, wy, 104, 92, night, rnd);
    // 腰板と床
    box(c, mix(th.floor, '#201018', 0.3), 0, 532, W, H - 532, 0);
    box(c, th.floor, 0, 538, W, H - 538, 0);
    for (let x = -20; x < W; x += 52) line(c, mix(th.floor, '#201018', 0.35), 1.5, [x + 14, 540], [x, H]);
    box(c, th.trim, 0, 529, W, 5, 0);
    details(c, th, chapter, v, rnd, night, wx, wy);
    DECOR[chapter](c, v, rnd);
    // 遊びの部分が見やすいように、うすい紗をかける
    c.fillStyle = night ? 'rgba(10,8,30,.16)' : 'rgba(255,250,240,.16)'; c.fillRect(0, 0, W, H);
    return cv;
  }

  root.Rooms = { room, ROOMS };
})(window);
