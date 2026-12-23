'use strict';
/* はじめての潜航: 1つ教える → 実際にやってもらう → 次へ。練習中は電池が減らず、壊れない */
const K = (pc, touch) => TOUCH ? `<em>${touch}</em>` : pc.split(' ').map(k => `<kbd class="k">${k}</kbd>`).join('');
class Tutorial {
  constructor(d) {
    this.d = d; this.i = -1; this.wait = 0; this.el = $('#tut'); this.el.hidden = false; document.body.classList.add('tut');
    const I = input, near = () => this.e.p.distanceTo(d.p);
    this.steps = [
      { t: TOUCH ? 'まわりを見る' : 'マウスでまわりを見る', s: TOUCH ? '画面の右がわを指でなぞると、向きが変わる。' : `マウスを動かすと向きが変わる。${K('← → ↑ ↓')} でもできる。`, run: () => { const y = Math.abs(d.yaw - (this.y0 ?? d.yaw)) + Math.abs(d.pitch - (this.p0 ?? d.pitch)); this.y0 = d.yaw; this.p0 = d.pitch; return this.acc += y / 1.6; } },
      { t: '前へ進む', s: TOUCH ? '左の丸いスティックを、上へたおす。' : `${K('W')} を押しつづけると、向いている方へ進む。${K('S')} で下がり、${K('A D')} で横へ動く。`, hl: '#stick', run: dt => this.acc += (I.k.KeyW || I.az > .4 ? dt : 0) / 1.6 },
      { t: '上がる、下がる', s: `${K('Space', '上')} で上がり、${K('C', '下')} で下がる。両方ためそう。`, hl: '[data-t=up],[data-t=dn]', run: dt => { if (I.k.Space || I.up) this.a = Math.min(.5, this.a + dt * .8); if (I.k.KeyC || I.k.KeyZ || I.dn) this.b = Math.min(.5, this.b + dt * .8); return this.a + this.b; } },
      { t: 'ライトを消して、またつける', s: `${K('F', '灯')} で切りかえる。消すと暗いが、魚に気づかれにくい。`, hl: '[data-t=light]', run: () => { if (!d.light) this.a = .5; else if (this.a) return 1; return this.a; } },
      { t: 'ソナーで魚をさがす', s: `${K('Q', '音波')} を押すと、音の波が広がって生き物の場所が分かる。`, hl: '[data-t=sonar]', on: () => this.put('hatchet', 17, .7), run: () => this.e.ping > 0 ? 1 : 0 },
      { t: '見つけた魚に近づく', s: 'ひし形の印のほうを向いて、前へ進もう。', hl: '#stick', run: () => { this.e.ping = 5; return near() < 11 ? 1 : clamp(1 - (near() - 11) / 14, 0, .95); } },
      { t: '銛で倒す', s: `画面のまん中の照準を魚に合わせて、${K('左クリック', '撃つ')}。照準が<b>黄色</b>になったら当たる。`, hl: '[data-t=fire]', run: () => this.e.dead || this.e.gone ? 1 : 1 - this.e.hp / this.e.hpM },
      { t: '突進をよける', s: `おそう魚は、<b>体の光が点滅</b>したら突っこんでくる。横へ動きながら ${K('Shift', '加速')} でよける。`, hl: '[data-t=boost],#stick', on: () => { const e = this.put('viper', 13, 0); e.still = false; e.hp = e.hpM = 40; e.aggro = 99; e.st = 'stalk'; e.t = 3; this.miss = 0; }, run: () => { const e = this.e; if (e.dead || e.gone) return 1; e.aggro = 99; if (this.ls === 'lunge' && e.st !== 'lunge') { if (!e.bit || ++this.miss >= 3) return 1; UI.toast('かまれた！ 光ったら、すぐ横へ'); } this.ls = e.st; return 0; } },
      { t: 'その魚を倒す', s: '突進のあとは動きがにぶい。今がチャンス。', hl: '[data-t=fire]', run: () => { this.e.aggro = 99; return this.e.dead || this.e.gone ? 1 : 1 - this.e.hp / this.e.hpM; } },
      { t: '希少な生き物を気絶させる', s: 'メンダコを見つけた。希少な生き物は、撃つと気絶する。', hl: '[data-t=fire]', on: () => { this.put('mendako', 11, 0).hp = 20; }, run: () => { this.e.ping = 5; return this.e.st === 'ko' ? 1 : 0; } },
      { t: '近づいて捕獲する', s: `すぐそばまで進んで、${K('E', '捕獲')} を<b>押しつづける</b>。`, hl: '[data-t=cap],#stick', run: () => { this.e.t = 99; return d.hold.length ? 1 : clamp(d.capT / 1.1, 0, .95); } },
      { t: '浮上して持ち帰る', s: `${K('X', '浮上')} を<b>押しつづける</b>と船へ戻る。本番では、電池が切れる前に戻ろう。`, hl: '[data-t=rise]', run: () => d.end ? 1 : clamp(d.upT / 1.2, 0, .95) }
    ]; this.next();
  }
  get last() { return this.i === this.steps.length - 1; }
  next() { this.i++; this.acc = this.a = this.b = 0; this.y0 = this.p0 = undefined; this.wait = 0; const s = this.steps[this.i]; document.querySelectorAll('.hl').forEach(e => e.classList.remove('hl')); if (!s) return; s.on && s.on(); if (TOUCH && s.hl) document.querySelectorAll(s.hl).forEach(e => e.classList.add('hl')); this.el.classList.remove('ok'); this.el.innerHTML = `<small>練習 ${this.i + 1}/${this.steps.length}</small><h3>${s.t}</h3><p>${s.s}</p><i><b></b></i>`; }
  // 正面ちかくの、地形にうもれない場所へ置く
  put(k, dist, off) { const d = this.d; let best = null; for (const a of [off, off + .35, off - .35, off + .8, off - .8, off + 1.5, off - 1.5]) { const x = d.p.x + Math.sin(d.yaw + a) * dist, z = d.p.z + Math.cos(d.yaw + a) * dist; let up = 0; for (let q = .3; q <= 1; q += .175) up = Math.max(up, d.site.H(lerp(d.p.x, x, q), lerp(d.p.z, z, q)) + 2.2 - d.p.y); const c = up * 2 + Math.abs(a - off) + (Math.hypot(x, z) > MAP * .8 ? 50 : 0); if (!best || c < best.c) best = { c, x, z, y: d.p.y + Math.max(0, up) }; } const e = d.add(k, best.x, best.z, { s: 1 }); e.p.y = Math.min(best.y, TOP - 2); e.still = true; e.m.position.copy(e.p); this.e = e; return e; }
  update(dt) {
    const s = this.steps[this.i]; if (!s) return; if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.next(); return; }
    // はぐれたら、目の前に置きなおす
    if (this.e && this.i > 4 && !this.last && !this.d.hold.length && !this.e.dead && !this.e.gone && this.e.p.distanceTo(this.d.p) > 42) { const o = this.e, st = o.st, hp = o.hp; o.gone = true; this.d.drop(o); const e = this.put(o.sp.id, 13, 0); e.hp = hp; e.hpM = o.hpM; if (st === 'ko') e.st = 'ko'; else if (o.sp.id === 'viper') { e.still = false; e.st = 'stalk'; e.t = 2; } }
    const k = clamp(s.run(dt)); const b = this.el.querySelector('i b'); if (b) b.style.width = k * 100 + '%'; if (k >= 1) { this.el.classList.add('ok'); Snd.play('coin'); this.wait = this.last ? 99 : .8; }
  }
  close() { this.el.hidden = true; document.body.classList.remove('tut'); document.querySelectorAll('.hl').forEach(e => e.classList.remove('hl')); }
}
/* 帰ってからの案内: 入館料 → 強化 → 次の潜航 */
const Coach = {
  S: [
    { q: '#take', p: 'aqua', t: '捕まえたメンダコを、お客さんが見に来ている。<b>入館料を受け取ろう</b>。' },
    { q: '[data-p=fit]', p: 'aqua', t: 'お金がたまったら強化。上の<b>「整備」</b>を開こう。' },
    { q: '[data-u]:not(:disabled)', p: 'fit', t: '好きなものを1つ買おう。明かりが遠くまでとどく<b>「投光器」</b>がおすすめ。' },
    { q: '[data-p=dive]', p: 'fit', t: '準備ができた。上の<b>「潜航」</b>を開こう。' },
    { q: '#go', p: 'dive', t: 'ここからが本番。倒して、捕まえて、もっと深い海を目指そう。' }
  ],
  done(n) { if (S.coach === n + 1) { S.coach = n + 2 > this.S.length ? 0 : n + 2; save(); this.draw(); } },
  draw() { const el = $('#coach'), s = S.coach && G.mode === 'base' ? this.S[S.coach - 1] : null; document.querySelectorAll('#base .hl').forEach(e => e.classList.remove('hl')); el.hidden = !s; if (!s) return; const h = s.t + (G.page !== s.p ? `<br>（「${{ aqua: '水族館', fit: '整備', dive: '潜航' }[s.p]}」へ戻る）` : ''); if (el._h !== h) el.innerHTML = el._h = h; const q = G.page === s.p ? s.q : `[data-p=${s.p}]`, t = (s.q === '[data-u]:not(:disabled)' && document.querySelector('[data-u=lamp]:not(:disabled)')) || document.querySelector(q); if (t) t.classList.add('hl'); }
};
