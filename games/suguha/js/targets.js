// 斬る物：絵（1枚に焼く）と、輪かくの多角形、切り口の描き方。単位は設計座標（中心が原点）
const Targets = (() => {
  const { rng, mk } = Scenes, SERIF = '"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","Noto Serif CJK JP",serif';
  const arc = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const cyl = (r, h, ry) => [...arc(0, -h / 2, r, ry, Math.PI, Math.PI * 2, 14), ...arc(0, h / 2, r, ry, 0, Math.PI, 14)];
  // 角を2回けずって、なめらかな輪かくにする
  const soft = (p, n = 2) => { for (; n--;) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }); return p; };
  const path = (c, p) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
  // 丸みの影：左上から月あかり、右に影、右ふちに青い照り返し
  function round(c, p, r, k = 1) {
    c.save(); path(c, p); c.clip();
    const g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, `rgba(8,14,40,${.45 * k})`); g.addColorStop(.2, `rgba(255,246,214,${.3 * k})`); g.addColorStop(.42, 'rgba(255,240,200,0)'); g.addColorStop(.72, `rgba(10,12,40,${.42 * k})`); g.addColorStop(.93, `rgba(6,8,30,${.74 * k})`); g.addColorStop(1, `rgba(120,170,220,${.5 * k})`);
    c.fillStyle = g; c.fillRect(-400, -400, 800, 800); c.restore();
  }
  function ball(c, p, r, k = 1) {
    c.save(); path(c, p); c.clip(); const g = c.createRadialGradient(-r * .38, -r * .42, r * .05, 0, 0, r * 1.12);
    g.addColorStop(0, `rgba(255,250,226,${.62 * k})`); g.addColorStop(.3, 'rgba(255,244,210,.06)'); g.addColorStop(.62, `rgba(8,8,36,${.2 * k})`); g.addColorStop(.9, `rgba(6,6,30,${.72 * k})`); g.addColorStop(1, `rgba(120,168,220,${.55 * k})`);
    c.fillStyle = g; c.fillRect(-400, -400, 800, 800); c.restore();
  }
  const ring = (c, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); };

  const T = {
    makiwara: { name: '巻藁', mat: 'straw', stand: true, tall: true, w: 128, h: 380, poly: cyl(62, 356, 14), chips: ['#d9c27c', '#a88d4a', '#efe0a4'],
      draw(c, R) {
        const p = this.poly; c.save(); path(c, p); c.clip(); c.fillStyle = '#b99d55'; c.fillRect(-70, -200, 140, 400);
        for (let i = 0; i < 520; i++) { const x = (R() - .5) * 128, y = (R() - .5) * 390; c.strokeStyle = ['#d8c17a', '#8d7236', '#c9b069', '#efdca0', '#776030'][i % 5]; c.globalAlpha = .3 + R() * .45; c.lineWidth = .8 + R() * 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - .5) * 5, y + 18 + R() * 46); c.stroke(); }
        c.globalAlpha = .28; c.strokeStyle = '#4e3b18'; c.lineWidth = 1; for (let y = -190; y < 200; y += 9) { c.beginPath(); c.ellipse(0, y, 62, 13, 0, 0, Math.PI); c.stroke(); }
        c.globalAlpha = 1; for (const y of [-128, -14, 104]) { for (const o of [0, 8]) { c.strokeStyle = '#4b2d1b'; c.lineWidth = 7; c.beginPath(); c.ellipse(0, y + o, 63, 14, 0, 0, Math.PI); c.stroke(); c.strokeStyle = '#a5754a'; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.ellipse(0, y + o - 1, 63, 14, 0, 0, Math.PI); c.stroke(); c.setLineDash([]); } c.fillStyle = '#6b4327'; c.beginPath(); c.ellipse(-16, y + 17, 9, 7, .3, 0, 7); c.fill(); c.strokeStyle = '#6b4327'; c.lineWidth = 4; c.beginPath(); c.moveTo(-18, y + 20); c.lineTo(-27, y + 42); c.moveTo(-13, y + 20); c.lineTo(-8, y + 40); c.stroke(); }
        c.restore(); round(c, p, 62); c.save(); c.translate(0, -178); c.scale(62, 14); this.face(c); c.restore();
      },
      face(c) { ring(c, 1, '#8f7436'); ring(c, .95, '#e3cf8f'); c.strokeStyle = '#957838'; c.lineWidth = .055; c.beginPath(); for (let a = 0; a < 38; a += .25) { const r = .06 + a / 38 * .86; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); } },
    bamboo: { name: '青竹', mat: 'wood', stand: true, tall: true, w: 88, h: 420, poly: cyl(41, 398, 10), chips: ['#9cc46a', '#e9e6b4', '#5a8a48'],
      draw(c, R) {
        const p = this.poly; c.save(); path(c, p); c.clip(); const g = c.createLinearGradient(0, -210, 0, 210); g.addColorStop(0, '#7fae58'); g.addColorStop(1, '#4b8752'); c.fillStyle = g; c.fillRect(-50, -220, 100, 440);
        for (let i = 0; i < 90; i++) { c.strokeStyle = i % 2 ? '#bddc84' : '#2f6440'; c.globalAlpha = .08 + R() * .2; c.lineWidth = .7 + R() * 2; const x = (R() - .5) * 82, y = (R() - .5) * 420; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 30 + R() * 90); c.stroke(); } c.globalAlpha = 1;
        for (const y of [-96, 42, 172]) { c.strokeStyle = 'rgba(234,240,200,.75)'; c.lineWidth = 7; c.beginPath(); c.ellipse(0, y + 5, 41, 10, 0, 0, Math.PI); c.stroke(); c.strokeStyle = '#23492f'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, y, 42, 10, 0, 0, Math.PI); c.stroke(); c.strokeStyle = '#a8cf78'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, y - 4, 42, 10, 0, 0, Math.PI); c.stroke(); }
        c.restore(); round(c, p, 41); c.save(); c.translate(0, -199); c.scale(41, 10); this.face(c); c.restore();
      },
      face(c) { ring(c, 1, '#4d8148'); ring(c, .93, '#f0ebbe'); ring(c, .7, '#c9bd84'); ring(c, .64, '#1b2a20'); } },
    melon: { name: '西瓜', mat: 'juice', w: 272, h: 272, poly: arc(0, 0, 134, 128, 0, Math.PI * 2, 40).slice(0, -1), chips: ['#ff5a52', '#ff8a70', '#d92f3c'],
      draw(c, R) {
        const p = this.poly; c.save(); path(c, p); c.clip(); c.fillStyle = '#5fa04b'; c.fillRect(-140, -140, 280, 280);
        for (let i = -4; i <= 4; i++) { const k = i / 4.4; c.strokeStyle = '#173f2b'; c.lineCap = 'round'; for (let y = -128; y < 128; y += 7) { const e = Math.sqrt(Math.max(0, 1 - (y / 128) ** 2)), x = k * 140 * e + (R() - .5) * 13 * e; c.lineWidth = (7 + R() * 10) * (.4 + e * .7) * (1 - Math.abs(k) * .4); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - .5) * 11, y + 6); c.stroke(); } }
        c.restore(); ball(c, p, 134); c.strokeStyle = '#6b5a34'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -120); c.quadraticCurveTo(2, -133, 12, -133); c.stroke();
      },
      face(c) { ring(c, 1, '#1f5534'); ring(c, .96, '#dfeeb4'); ring(c, .89, '#ffb09a'); ring(c, .84, '#ef3b40'); ring(c, .4, '#ff6a5c'); c.fillStyle = '#1d0f12'; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .34 + (i % 4) * .12; c.beginPath(); c.ellipse(Math.cos(a) * r, Math.sin(a) * r, .035, .055, a, 0, 7); c.fill(); } } },
    daikon: { name: '大根', mat: 'juice', tall: true, w: 150, h: 420, chips: ['#ffffff', '#e6f0d0', '#cfe0c0'],
      poly: [[-58, -205], [-20, -214], [30, -212], [62, -200], [56, -120], [62, -60], [60, 10], [48, 90], [26, 160], [8, 202], [-4, 204], [-26, 160], [-48, 90], [-60, 10], [-62, -60], [-54, -120]],
      draw(c, R) {
        for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .13, l = 86 + R() * 12, x = (i - 4) * 5; c.strokeStyle = i % 2 ? '#3f7d3c' : '#7fb454'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, -112); c.lineTo(x + Math.cos(a) * l, -112 + Math.sin(a) * l); c.stroke(); c.strokeStyle = '#c9dd8f'; c.lineWidth = 2; c.stroke(); }
        const b = soft([[-34, -126], [0, -132], [34, -126], [58, -100], [63, -50], [59, 10], [48, 90], [25, 160], [5, 206], [-3, 206], [-25, 160], [-48, 90], [-59, 10], [-63, -50], [-58, -100]]);
        c.save(); path(c, b); c.clip(); const g = c.createLinearGradient(0, -130, 0, 200); g.addColorStop(0, '#a5c76c'); g.addColorStop(.2, '#dce9b8'); g.addColorStop(.36, '#fbfaf0'); g.addColorStop(1, '#efe9da'); c.fillStyle = g; c.fillRect(-80, -140, 160, 350);
        for (let i = 0; i < 34; i++) { const y = -60 + R() * 250, x = (R() - .5) * 104; c.strokeStyle = 'rgba(140,130,100,.45)'; c.lineWidth = 1 + R(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y + 3, x + 12 + R() * 14, y); c.stroke(); } c.restore(); round(c, b, 60, .8);
      },
      face(c) { ring(c, 1, '#dfe8c8'); ring(c, .93, '#ffffff'); ring(c, .8, '#eef3e2'); ring(c, .74, '#fbfdf6'); c.strokeStyle = 'rgba(170,190,150,.6)'; c.lineWidth = .02; for (let i = 0; i < 18; i++) { const a = i * .349; c.beginPath(); c.moveTo(Math.cos(a) * .15, Math.sin(a) * .15); c.lineTo(Math.cos(a) * .7, Math.sin(a) * .7); c.stroke(); } } },
    lantern: { name: '提灯', mat: 'paper', glow: '255,170,80', w: 230, h: 340, chips: ['#ffe2a8', '#ffb35c', '#fff4d8'],
      poly: [[-54, -166], [54, -166], ...arc(0, 0, 114, 159, -1.05, 1.05, 22), [54, 166], [-54, 166], ...arc(0, 0, 114, 159, Math.PI - 1.05, Math.PI + 1.05, 22)],
      draw(c, R) {
        const b = this.poly.filter(p => Math.abs(p[1]) < 150); c.save(); path(c, b); c.clip(); const g = c.createRadialGradient(0, 24, 10, 0, 10, 165); g.addColorStop(0, '#fffbe0'); g.addColorStop(.35, '#ffd98c'); g.addColorStop(.75, '#ef8f42'); g.addColorStop(1, '#a63e22'); c.fillStyle = g; c.fillRect(-120, -150, 240, 300);
        for (let y = -138; y <= 138; y += 13.8) { c.strokeStyle = 'rgba(120,40,14,.5)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, y, 116, 9, 0, 0, Math.PI); c.stroke(); c.strokeStyle = 'rgba(255,248,214,.4)'; c.beginPath(); c.ellipse(0, y + 3, 116, 9, 0, 0, Math.PI); c.stroke(); }
        c.fillStyle = 'rgba(32,12,14,.9)'; c.font = `900 128px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('斬', 0, 6); c.restore();
        for (const s of [-1, 1]) { const y = s * 152; const k = c.createLinearGradient(-56, 0, 56, 0); k.addColorStop(0, '#0a0a14'); k.addColorStop(.3, '#4b4754'); k.addColorStop(.55, '#17151f'); k.addColorStop(1, '#05050c'); c.fillStyle = k; c.fillRect(-54, y - 14, 108, 28); c.fillStyle = '#c8963e'; c.fillRect(-54, y - s * 11 - 1.5, 108, 3); }
      },
      face(c) { ring(c, 1, '#b85a2c'); ring(c, .95, '#ffdf9c'); ring(c, .88, '#ffb050'); ring(c, .5, '#fff3c4'); } },
    daruma: { name: '達磨', mat: 'paper', w: 270, h: 280, chips: ['#d2322c', '#f7ead0', '#e7b44a'],
      poly: soft([...arc(0, -6, 132, 131, Math.PI * .9, Math.PI * 2.1, 30), [112, 88], [76, 128], [26, 137], [-26, 137], [-76, 128], [-112, 88]], 1),
      draw(c) {
        const p = this.poly; c.save(); path(c, p); c.clip(); c.fillStyle = '#c4261f'; c.fillRect(-150, -150, 300, 300);
        c.fillStyle = '#f6e7cb'; c.beginPath(); c.moveTo(0, -70); c.bezierCurveTo(50, -104, 104, -70, 98, -18); c.bezierCurveTo(94, 34, 44, 48, 0, 42); c.bezierCurveTo(-44, 48, -94, 34, -98, -18); c.bezierCurveTo(-104, -70, -50, -104, 0, -70); c.fill();
        c.strokeStyle = '#7d1518'; c.lineWidth = 5; c.stroke();
        c.fillStyle = '#17121a'; for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.beginPath(); c.moveTo(10, -44); c.bezierCurveTo(34, -78, 76, -76, 92, -46); c.bezierCurveTo(70, -56, 40, -52, 10, -44); c.fill(); for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(18, 14 + i * 2); c.quadraticCurveTo(50, 8 + i * 9, 88 - i * 5, 2 + i * 10); c.quadraticCurveTo(52, 15 + i * 9, 18, 18 + i * 2); c.fill(); } c.restore();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 44, -22, 25, 0, 7); c.fill(); c.strokeStyle = '#17121a'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#17121a'; } c.beginPath(); c.arc(-40, -21, 13, 0, 7); c.fill();
        c.strokeStyle = '#8f2a22'; c.lineWidth = 4; c.beginPath(); c.moveTo(-9, 2); c.quadraticCurveTo(0, 10, 9, 2); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(-15, 26); c.quadraticCurveTo(0, 19, 15, 26); c.stroke();
        c.strokeStyle = '#eab94f'; c.lineWidth = 5; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(s * 104, 92, 22 + i * 16, s > 0 ? Math.PI : -Math.PI * .5, s > 0 ? Math.PI * 1.5 : 0); c.stroke(); }
        c.fillStyle = '#eab94f'; c.font = `900 62px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('福', 0, 88); c.restore(); ball(c, p, 134, .85);
      },
      face(c) { ring(c, 1, '#a51d1c'); ring(c, .95, '#f1dfbd'); ring(c, .84, '#8a6a4a'); ring(c, .8, '#3a2320'); } },
    kabuto: { name: '兜', mat: 'iron', w: 320, h: 290, chips: ['#fff2b8', '#ffc65a', '#ffffff'],
      poly: [[-74, -146], [-54, -146], [-36, -96], [36, -96], [54, -146], [74, -146], [72, -100], [58, -76], [86, -48], [100, 0], [132, 62], [150, 118], [96, 124], [70, 60], [-70, 60], [-96, 124], [-150, 118], [-132, 62], [-100, 0], [-86, -48], [-58, -76], [-72, -100]],
      draw(c) {
        for (const s of [-1, 1]) for (let i = 3; i >= 0; i--) { c.save(); c.scale(s, 1); const y = 4 + i * 28, x = 96 + i * 13; path(c, [[56, y - 8], [x - 6, y - 8], [x + 12, y + 26], [66 + i * 7, y + 30]]); const g = c.createLinearGradient(0, y - 8, 0, y + 30); g.addColorStop(0, '#56627c'); g.addColorStop(.35, '#262d44'); g.addColorStop(1, '#0c1020'); c.fillStyle = g; c.fill(); c.strokeStyle = '#c23a30'; c.lineWidth = 4; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(68 + i * 7, y + 14); c.lineTo(x + 2, y + 11); c.stroke(); c.setLineDash([]); c.restore(); }
        const d = [...arc(0, 14, 100, 104, Math.PI, Math.PI * 2, 26), [100, 24], [-100, 24]]; c.save(); path(c, d); c.clip(); c.fillStyle = '#3c465e'; c.fillRect(-110, -100, 220, 140);
        for (let i = -6; i <= 6; i++) { const k = i / 6.4; c.strokeStyle = '#0e1326'; c.lineWidth = 4; c.beginPath(); c.moveTo(k * 14, -92); c.quadraticCurveTo(k * 104, -60, k * 106, 30); c.stroke(); c.strokeStyle = 'rgba(190,208,232,.6)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(k * 14 - 3, -92); c.quadraticCurveTo(k * 104 - 3, -60, k * 106 - 3, 30); c.stroke(); } c.restore(); ball(c, d, 108, .9);
        path(c, [[-104, 18], [0, 2], [104, 18], [92, 50], [0, 32], [-92, 50]]); const v = c.createLinearGradient(0, 4, 0, 50); v.addColorStop(0, '#5b6680'); v.addColorStop(1, '#0d1122'); c.fillStyle = v; c.fill(); c.strokeStyle = '#d6a548'; c.lineWidth = 4; c.stroke();
        c.beginPath(); c.moveTo(-68, -142); c.bezierCurveTo(-74, -30, 74, -30, 68, -142); c.bezierCurveTo(52, -66, -52, -66, -68, -142); const g = c.createLinearGradient(-60, -140, 60, -40); g.addColorStop(0, '#fff2b4'); g.addColorStop(.45, '#e0a63c'); g.addColorStop(1, '#8e5718'); c.fillStyle = g; c.fill(); c.strokeStyle = '#5c3510'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#e3ae48'; c.beginPath(); c.arc(0, -28, 17, 0, 7); c.fill(); c.fillStyle = '#9b2b26'; c.beginPath(); c.arc(0, -28, 10, 0, 7); c.fill();
      },
      face(c) { ring(c, 1, '#dfe8f4'); ring(c, .94, '#7785a0'); ring(c, .86, '#20263a'); ring(c, .8, '#0b0e1a'); } },
    oni: { name: '鬼面', mat: 'iron', big: true, w: 350, h: 390, chips: ['#ff6a4a', '#ffd27a', '#ffffff'],
      poly: [[-132, -186], [-112, -190], [-62, -120], [0, -134], [62, -120], [112, -190], [132, -186], [122, -110], [146, -52], [150, 10], [128, 84], [84, 146], [34, 178], [-34, 178], [-84, 146], [-128, 84], [-150, 10], [-146, -52], [-122, -110]],
      draw(c, R) {
        for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.beginPath(); c.moveTo(52, -92); c.bezierCurveTo(78, -128, 100, -152, 124, -184); c.bezierCurveTo(124, -130, 122, -96, 106, -64); c.closePath(); const g = c.createLinearGradient(60, -80, 124, -180); g.addColorStop(0, '#6a4420'); g.addColorStop(.5, '#dcb467'); g.addColorStop(1, '#fff6d8'); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(70,36,14,.6)'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(60 + i * 10, -98 - i * 15); c.quadraticCurveTo(84 + i * 7, -92 - i * 14, 110 + i * 2, -80 - i * 18); c.stroke(); } c.restore(); }
        const f = soft([[0, -130], [60, -116], [118, -92], [143, -48], [147, 10], [125, 82], [82, 143], [32, 174], [-32, 174], [-82, 143], [-125, 82], [-147, 10], [-143, -48], [-118, -92], [-60, -116]]); path(c, f); const g = c.createRadialGradient(-40, -50, 10, 0, 0, 210); g.addColorStop(0, '#ee4a35'); g.addColorStop(.6, '#ab1f26'); g.addColorStop(1, '#4e0c1e'); c.fillStyle = g; c.fill();
        c.save(); c.clip(); for (const s of [-1, 1]) { c.save(); c.scale(s, 1);
          c.strokeStyle = 'rgba(66,6,22,.75)'; c.lineWidth = 7; c.lineCap = 'round'; for (const q of [[14, -96, 40, -70, 92, -84], [10, -76, 40, -46, 104, -66], [96, 20, 112, 50, 92, 96], [66, 24, 88, 46, 74, 74], [24, 34, 52, 30, 62, 52]]) { c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[2], q[3], q[4], q[5]); c.stroke(); }
          c.strokeStyle = 'rgba(255,150,110,.55)'; c.lineWidth = 3; for (const q of [[14, -90, 40, -63, 92, -77], [92, 24, 106, 50, 86, 92], [62, 28, 83, 48, 69, 72]]) { c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[2], q[3], q[4], q[5]); c.stroke(); }
          c.fillStyle = '#1b0710'; c.beginPath(); c.moveTo(14, -34); c.quadraticCurveTo(62, -72, 122, -66); c.quadraticCurveTo(108, -34, 62, -28); c.closePath(); c.fill(); // まゆ
          c.fillStyle = '#ffd75e'; c.beginPath(); c.moveTo(22, -20); c.quadraticCurveTo(60, -46, 104, -30); c.quadraticCurveTo(82, 10, 44, 6); c.closePath(); c.fill(); c.strokeStyle = '#2a0712'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#1b0508'; c.beginPath(); c.ellipse(62, -16, 9, 13, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(58, -21, 3.5, 0, 7); c.fill();
          c.fillStyle = '#8a1722'; c.beginPath(); c.ellipse(20, 34, 19, 14, .2, 0, 7); c.fill(); c.fillStyle = '#22040c'; c.beginPath(); c.ellipse(19, 38, 9, 6, .2, 0, 7); c.fill(); c.restore(); }
        c.fillStyle = '#d53a30'; c.beginPath(); c.ellipse(0, 18, 21, 26, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,190,150,.6)'; c.beginPath(); c.ellipse(-7, 8, 6, 10, .3, 0, 7); c.fill();
        c.fillStyle = '#1e0309'; c.beginPath(); c.moveTo(-90, 78); c.quadraticCurveTo(0, 50, 90, 78); c.quadraticCurveTo(76, 146, 0, 150); c.quadraticCurveTo(-76, 146, -90, 78); c.fill(); c.strokeStyle = '#5d0c1a'; c.lineWidth = 7; c.stroke();
        c.fillStyle = '#f4d98c'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.rect(i * 20 - 9, 68 + Math.abs(i) * 2.5, 18, 17); c.fill(); c.beginPath(); c.rect(i * 17 - 7.5, 126 - Math.abs(i) * 5, 15, 15); c.fill(); }
        c.fillStyle = '#fff6da'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 78, 74); c.quadraticCurveTo(s * 76, 104, s * 62, 122); c.quadraticCurveTo(s * 56, 96, s * 54, 72); c.fill(); c.beginPath(); c.moveTo(s * 66, 132); c.quadraticCurveTo(s * 54, 106, s * 46, 92); c.quadraticCurveTo(s * 38, 116, s * 40, 142); c.fill(); }
        for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? 'rgba(255,190,150,.12)' : 'rgba(40,0,12,.18)'; c.beginPath(); c.arc((R() - .5) * 290, (R() - .5) * 320, 1 + R() * 3, 0, 7); c.fill(); }
        c.restore(); ball(c, f, 158, .7);
      },
      face(c) { ring(c, 1, '#ffb27a'); ring(c, .93, '#7e1a22'); ring(c, .8, '#2a0a14'); } },
  };
  const cache = {}; let scale = 0;
  function sprite(id, k) {
    if (k !== scale) { for (const q in cache) delete cache[q]; scale = k; }
    if (cache[id]) return cache[id];
    const t = T[id], pad = 24, w = t.w + pad * 2, h = t.h + pad * 2, cv = mk(w * k, h * k), c = cv.getContext('2d'); c.scale(k, k); c.translate(w / 2, h / 2); t.draw(c, rng(5)); return cache[id] = { cv, w, h };
  }

  // 直線 {x,y,dx,dy} で多角形を2つに分ける。点の c は「この点から次の点までが切り口」の印
  function split(poly, L) {
    const side = p => (p.x - L.x) * -L.dy + (p.y - L.y) * L.dx, res = [];
    for (const s of [1, -1]) {
      const out = [];
      for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = side(a) * s, db = side(b) * s;
        if (da >= 0) out.push({ x: a.x, y: a.y, c: a.c });
        if ((da >= 0) !== (db >= 0)) { const t = da / (da - db), q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; if (da >= 0) q.c = 1; else q.c = a.c; out.push(q); } }
      if (out.length > 2 && Math.abs(area(out)) > 60) res.push(out);
    }
    return res;
  }
  const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y; } return s / 2; };
  const centroid = p => { let x = 0, y = 0, A = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], k = a.x * b.y - b.x * a.y; x += (a.x + b.x) * k; y += (a.y + b.y) * k; A += k; } return A ? { x: x / (3 * A), y: y / (3 * A) } : p[0]; };
  // かけら1つ：輪かくで切りぬいて絵をはり、切り口の円をのせる
  function drawPiece(c, id, poly, k) {
    const t = T[id], s = sprite(id, k), cw = area(poly) > 0 ? 1 : -1, faces = [];
    c.save(); c.beginPath();
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; if (!i) c.moveTo(p.x, p.y);
      const L = Math.hypot(q.x - p.x, q.y - p.y);
      if (p.c && L > 6) { const nx = (q.y - p.y) / L * cw, ny = -(q.x - p.x) / L * cw, m = Math.min(26, L * .13), see = nx * .35 - ny > 0;
        if (see) { faces.push([(p.x + q.x) / 2, (p.y + q.y) / 2, Math.atan2(q.y - p.y, q.x - p.x), L / 2, m]); c.lineTo(q.x, q.y); }
        else { const a = Math.atan2(q.y - p.y, q.x - p.x); for (let j = 1; j <= 10; j++) { const e = Math.PI * (1 - j / 10), u = Math.cos(e) * L / 2, v = Math.sin(e) * m; c.lineTo((p.x + q.x) / 2 + Math.cos(a) * u + nx * v, (p.y + q.y) / 2 + Math.sin(a) * u + ny * v); } } }
      else c.lineTo(q.x, q.y); });
    c.clip(); c.drawImage(s.cv, -s.w / 2, -s.h / 2, s.w, s.h); c.restore();
    for (const f of faces) { c.save(); c.translate(f[0], f[1]); c.rotate(f[2]); c.scale(f[3], f[4]); t.face(c); c.restore(); }
  }
  // 直線が輪かくと交わる範囲（直線の向きでの距離）
  function chord(poly, L) { const u = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = (a.x - L.x) * -L.dy + (a.y - L.y) * L.dx, db = (b.x - L.x) * -L.dy + (b.y - L.y) * L.dx; if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); u.push((a.x + (b.x - a.x) * t - L.x) * L.dx + (a.y + (b.y - a.y) * t - L.y) * L.dy); } } return u.length > 1 ? [Math.min(...u), Math.max(...u)] : null; }
  const inside = (poly, x, y) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) r = !r; } return r; };
  for (const id in T) T[id].P = T[id].poly.map(p => ({ x: p[0], y: p[1] }));
  return { T, sprite, split, area, centroid, drawPiece, chord, inside, SERIF };
})();
