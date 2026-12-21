'use strict';
// ===== 入力・シーン管理・起動 =====
const KEYMAP = {
  ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  z: 'ok', Z: 'ok', Enter: 'ok', ' ': 'ok', x: 'cancel', X: 'cancel', Escape: 'cancel', Backspace: 'cancel', m: 'map', M: 'map',
};
const Input = {
  held: {}, edge: {}, rep: {}, t: {}, nr: {},
  set(n, v) {
    if (v && !this.held[n]) { this.edge[n] = true; this.rep[n] = true; this.t[n] = 0; this.nr[n] = .35; }
    this.held[n] = v;
  },
  tick(dt) {
    for (const n in this.held) if (this.held[n] && !this.edge[n]) {
      this.t[n] += dt;
      if (this.t[n] >= this.nr[n]) { this.rep[n] = true; this.nr[n] = this.t[n] + .1; }
    }
  },
  endFrame() { this.edge = {}; this.rep = {}; },
};
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  const n = KEYMAP[e.key]; if (!n) return;
  e.preventDefault(); audioInit(); Input.set(n, true);
});
addEventListener('keydown', e => { if (e.key === 'n' || e.key === 'N') { Snd.setMuted(!Snd.isMuted()); } });
addEventListener('keyup', e => { const n = KEYMAP[e.key]; if (n) Input.set(n, false); });
addEventListener('blur', () => { for (const n in Input.held) Input.held[n] = false; });
document.querySelectorAll('[data-k]').forEach(b => {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); audioInit(); Input.set(k, true); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => Input.set(k, false)));
});

// ----- シーンスタック -----
const Scenes = {
  stack: [],
  push(s) { this.stack.push(s); },
  pop() { this.stack.pop(); },
  replace(s) { this.stack = [s]; },
  top() { return this.stack[this.stack.length - 1]; },
};

// タイトルの森：月あかり・遠い木・近い木・光の筋・草（動かない部分は、いちど絵にして使いまわす）
let _titleForest = null;
function titleForest() {
  if (_titleForest) return _titleForest;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // 空のあかり
  const sg = g.createRadialGradient(W * .5, H * .12, 10, W * .5, H * .12, H * .8); sg.addColorStop(0, 'rgba(255,245,190,.38)'); sg.addColorStop(.4, 'rgba(180,230,150,.14)'); sg.addColorStop(1, 'rgba(180,230,150,0)');
  g.fillStyle = sg; g.fillRect(0, 0, W, H);
  // 木のシルエット（うしろほど、うすく青緑）
  const tree = (x, base, h, w, col) => {
    g.fillStyle = col; g.fillRect(x - w * .07, base - h * .35, w * .14, h * .35);
    for (let k = 0; k < 4; k++) { const yy = base - h * (.2 + k * .2), ww = w * (1 - k * .2); g.beginPath(); g.moveTo(x - ww / 2, yy); g.lineTo(x, yy - h * .34); g.lineTo(x + ww / 2, yy); g.closePath(); g.fill(); }
  };
  [[.46, '#244d36', 150, 62, 22], [.6, '#1a3d2b', 190, 78, 40], [.78, '#112c20', 230, 96, 58]].forEach(([_, col, h, w, st], i) => {
    for (let x = -20 + i * 14; x < W + 40; x += st * 2.2 + rnd() * st) tree(x, H * (.7 + i * .06) + rnd() * 8, h * (.8 + rnd() * .4), w * (.8 + rnd() * .4), col);
  });
  // 光の筋
  g.save(); g.globalCompositeOperation = 'lighter';
  [[.18, .08], [.42, .06], [.66, .09], [.88, .05]].forEach(([fx, al]) => { const gr = g.createLinearGradient(0, 0, 0, H * .85); gr.addColorStop(0, `rgba(255,240,170,${al})`); gr.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(W * fx - 8, 0); g.lineTo(W * fx + 14, 0); g.lineTo(W * fx + 80, H * .85); g.lineTo(W * fx - 50, H * .85); g.closePath(); g.fill(); });
  g.restore();
  // 地面と、手前の草
  const gg = g.createLinearGradient(0, H * .86, 0, H); gg.addColorStop(0, '#2f5a33'); gg.addColorStop(1, '#16301b'); g.fillStyle = gg; g.fillRect(0, H * .86, W, H * .14);
  for (let x = 0; x < W; x += 5) { const h = 8 + rnd() * 16; g.strokeStyle = ['#3f7a42', '#2f6335', '#58953f', '#244f2c'][(rnd() * 4) | 0]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, H * .88 + 4); g.quadraticCurveTo(x + (rnd() - .5) * 8, H * .88 - h / 2, x + (rnd() - .5) * 10, H * .88 - h); g.stroke(); }
  // 花
  for (let i = 0; i < 16; i++) { const x = rnd() * W, y = H * (.9 + rnd() * .08); g.fillStyle = ['#ffd96a', '#ff9db4', '#fff3d6'][i % 3]; g.beginPath(); g.arc(x, y, 1.6, 0, 6.283); g.fill(); }
  // ふちの暗がり
  const vg = g.createRadialGradient(W / 2, H * .5, H * .4, W / 2, H * .5, W * .68); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,16,8,.5)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  return (_titleForest = c);
}
class TitleScene {
  constructor() {
    this.opaque = true; this.t = 0; this.sel = 0;
    this.items = [{ label: 'はじめから', fn: () => this.start() }];
    if (hasSave()) this.items.push({ label: 'つづきから', fn: () => { if (loadGame()) this.go(); } });
  }
  start() {
    newGame(); this.go();
    Scenes.push(new DialogScene([
      'ツギハギの森へ ようこそ！',
      'てきを たおすと「そざい」が おちる。そざいを くみあわせて、あたらしい なかまを つくろう。',
      'まずは むらの たからばこを あけて、キャンプ(テント)で ごうせい してみよう。タウンの 人と しょうぶすると Wポイントが もらえるよ。',
      '【そうさ】 いどう：矢印/WASD　Z：しらべる/けってい　X：メニュー/もどる',
    ]));
  }
  go() { Scenes.replace(new FieldScene()); }
  update(dt) {
    this.t += dt;
    if (!Snd.ready() || !this.armed) { if (Input.edge.ok || Input.edge.cancel || Input.edge.up || Input.edge.down) { this.armed = true; audioInit(); } if (!this.armed) return; if (Snd.ready()) { this.armed = true; return; } }
    this.sel = nav(this.sel, this.items.length);
    if (Input.edge.ok) { sfx('ok'); this.items[this.sel].fn(); }
  }
  draw() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#16301f'); g.addColorStop(1, '#4c7a4a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(titleForest(), 0, 0);
    for (let i = 0; i < 18; i++) { ctx.fillStyle = `rgba(255,240,150,${.3 + .3 * Math.sin(this.t * 2 + i)})`; ctx.beginPath(); ctx.arc((i * 97) % W, (i * 53 + this.t * 8) % 200, 2, 0, 7); ctx.fill(); }
    drawCreature({ species: 'beast', element: 'fire', parts: ['fang', 'ess_fire'] }, 150, 270, 110, 1, this.t);
    drawCreature({ species: 'bird', element: 'none', parts: ['wing', 'hotaru'] }, 500, 250, 110, -1, this.t);
    drawCreature({ species: 'fish', element: 'water', parts: ['mizukaki', 'ess_water'] }, 330, 300, 90, 1, this.t);
    txt('ツギハギの森', W / 2, 52, { size: 46, align: 'center', shadow: true });
    txt('〜 たおして、あつめて、つくる 〜', W / 2, 112, { size: 14, align: 'center', color: '#ffe9a8', shadow: true });
    if (!this.armed) { if (Math.sin(this.t * 4) > -.3) txt('なにかキーを おしてね', W / 2, 176, { size: 18, align: 'center', shadow: true }); txt('♪ おとが でます（N：おと ON/OFF）', W / 2, 206, { size: 11, align: 'center', color: '#ddd' }); return txt('v0.2 試作', W - 10, H - 18, { size: 10, align: 'right', color: '#ccc' }); }
    this.items.forEach((it, i) => {
      const y = 170 + i * 34, on = this.sel === i, bx = W / 2 - 100, by = y - 4, bw = 200, bh = 28;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      const pg = ctx.createLinearGradient(0, by, 0, by + bh); pg.addColorStop(0, on ? 'rgba(90,70,20,.85)' : 'rgba(30,60,40,.78)'); pg.addColorStop(1, on ? 'rgba(50,36,8,.9)' : 'rgba(12,30,20,.86)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.fill(); ctx.restore();
      ctx.strokeStyle = on ? '#ffd96a' : 'rgba(180,230,190,.35)'; ctx.lineWidth = on ? 2 : 1; ctx.beginPath(); ctx.roundRect(bx + .5, by + .5, bw - 1, bh - 1, 10); ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.roundRect(bx + 3, by + 2, bw - 6, bh * .4, 7); ctx.fill();
      if (on) txt('▶', W / 2 - 64, y, { size: 18, color: '#ffd96a' });
      txt(it.label, W / 2 - 40, y, { size: 18, shadow: true });
    });
    txt('v1.0', W - 10, H - 18, { size: 10, align: 'right', color: '#ccc' });
  }
}

let last = 0;
function frame(ts) {
  const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
  Input.tick(dt);
  const top = Scenes.top();
  if (top) top.update(dt);
  Snd.sync();
  let i = Scenes.stack.length - 1;
  while (i > 0 && !Scenes.stack[i].opaque) i--;
  ctx.clearRect(0, 0, W, H);
  for (; i < Scenes.stack.length; i++) Scenes.stack[i].draw();
  Input.endFrame();
  requestAnimationFrame(frame);
}
Scenes.push(new TitleScene());
requestAnimationFrame(frame);
