// ターン制バトル: かざり台の上で戦う。タイミングよく押すと強くなり、弱点で「ころん」とたおれる
'use strict';
const $ = s => document.querySelector(s);
const el = (h, c) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; if (c) e.className += ' ' + c; return e; };
const chip = t => `<i class="ty ty-${t}">${TYPE[t].n}</i>`;
const _v = new T.Vector3();
const toScreen = (x, y, z) => { _v.set(x, y, z).project(cam); return [(_v.x * .5 + .5) * view.w, (-_v.y * .5 + .5) * view.h]; };

const Battle = (() => {
  let A = [], B = [], zen = 2, grp = null, arenas = {}, st = null, press = null, buff = {}, fastK = 1, camT = { x: 0, y: 1.05, z: 0, d: 1 }, camC = { x: 0, y: 1.05, z: 0, d: 1 }, shake = 0, cfg, running = false, hitStop = 0;
  const alive = l => l.filter(u => u.hp > 0), P = matchMedia('(orientation:portrait)');

  // ---------- 舞台 ----------
  function arena(def) {
    if (arenas[def.id]) return arenas[def.id];
    const g = new T.Group(), top = { desk: '#c98a52', floor: '#a8405a', shelf: '#8f6a58' }[def.id];
    g.add(build(b => {
      b.add(G.puck(6.5, .5, .14, 72), '#5b2f20', { p: [0, -.62, -.2], s: [1, 1, .6], m: 'gloss' }); b.add(G.tor(6.36, .05, 90), '#e8b84a', { p: [0, -.14, -.2], r: [Math.PI / 2, 0, 0], s: [1, .6, 1], m: 'metal' });
      b.add(G.puck(6.2, .14, .04, 72), top, { p: [0, -.139, -.2], s: [1, 1, .6], m: 'matte' });
      if (def.id !== 'floor') for (let i = -5; i <= 5; i++) { const w = Math.sqrt(1 - (i / 6.2) ** 2) * 3.7; b.add(G.box(.012, .004, w * 2, .001, 1), '#6b4028', { p: [i * 1.05, .002, -.2], sh: 0 }); } else for (const r of [5.6, 4.7, 4.55]) b.add(G.tor(r, .035, 80, 6.2832, 6), '#f0cf86', { p: [0, .003, -.2], r: [Math.PI / 2, 0, 0], s: [1, .6, .4], m: 'felt' });
      b.add(G.box(2.6, .34, .06, .02), '#8a2f22', { p: [0, -.37, 3.69], m: 'gloss' });
      if (def.id === 'desk') { PROP.books(b, -4.6, 0, 2.6, 2.1, 0, -2.9); ROOM.penstand(b, 3.9, 0, -2.8, .62); PROP.book(b, -1.5, 0, 2.6, .5, BOOKC[1], -3.1, 1.8); PROP.eraser(b, -.6, .5, -2.9, '#2f62c9', .4); PROP.clip(b, 1.4, 0, 2.4, '#e0352b', .5); PROP.tack(b, -3.9, 0, 1.7); }
      else if (def.id === 'floor') { b.at(0, 0, -2.5, .1, 1, b => PROP.bricks(b, -4.2, 0, 2.48, 1.24)); PROP.marble(b, 3.6, 0, -2.5, .5, '#3cab57'); PROP.marble(b, 4.6, 0, -1.9, .3, '#ffc21f'); PROP.block(b, 1.3, 0, 1.86, .62, '#2f7fd6', -3); b.add(G.box(.7, .7, .7, .1), '#fbf6ea', { p: [-1.2, .35, -3], r: [0, .5, 0], m: 'gloss' }); }
      else { ROOM.jar(b, -3.7, 0, -2.6, .85, ['#ff8f6b', '#ffd66e', '#8fe0ff']); PROP.leaf(b, 3.9, 0, -2.6, .95, '#3a8a72'); ROOM.lights(b, -5, 5, 4.3, -3); b.add(G.star(.4, .12), '#ffd66e', { p: [.6, .42, -3.1], r: [0, .3, 0], m: 'gloss' }); }
    }));
    const tx = cvTex(512, 60, (x, w, h) => { x.fillStyle = '#fff6d8'; x.font = '800 38px "BIZ UDPGothic","Yu Gothic UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(def.name, w / 2, h / 2); }), m = new T.Mesh(new T.PlaneGeometry(2.5, .29), new T.MeshBasicMaterial({ map: tx, transparent: true })); m.position.set(0, -.37, 3.73); g.add(m);
    const bk = build(b => def.back(b, -40, 40), false, false); bk.position.y = -1.5; g.add(bk); g.visible = false; scene.add(g); return arenas[def.id] = g;
  }
  const POS = { a: [[-1.6, .55], [-2.75, -.5], [-3.75, .75]], 1: [[2.2, 0]], 2: [[1.7, .55], [2.95, -.45]], 3: [[1.55, .6], [2.65, -.55], [3.8, .55]], boss: [[2.35, -.2], [4.1, 1], [.95, -1.45]] };
  function place(u, i, set) { const p = set[i], k = view.asp < 1 ? .62 : 1; u.slot = i; u.x0 = k < 1 ? Math.min(p[0] * k, 2.05) : p[0]; u.z0 = p[1] * (k < 1 ? 1.35 : 1); }

  // ---------- 画面の部品 ----------
  function plate(u) { u.pl = el(`<div class="plate ${u.boss ? 'boss' : ''}"><div class="pn">${u.n}<span class="wk">${known(u) ? chip(u.weak) : '<i class="ty ty-q">？</i>'}</span></div><div class="bar"><b></b><s></s></div><div class="stab"></div></div>`); u.pl.onpointerdown = e => { if (u.pick) { e.stopPropagation(); u.pick(); } }; $('#plates').append(u.pl); updPlate(u); }
  const known = u => u.boss && u.id === 'jiriri' ? u.kn : GM.save.seen[u.id];
  function updPlate(u) { u.pl.querySelector('.bar b').style.width = u.pl.querySelector('.bar s').style.width = 100 * u.hp / u.max + '%'; u.pl.querySelector('.stab').innerHTML = u.down ? '<em>ころん！</em>' : '<i></i>'.repeat(u.stab) + '<i class="off"></i>'.repeat(u.stab0 - u.stab); if (known(u)) u.pl.querySelector('.wk').innerHTML = chip(u.weak); }
  function hud() {
    A.forEach(u => { const c = u.card; c.querySelector('.hpn').textContent = Math.max(0, u.hp); c.querySelector('.bar b').style.width = c.querySelector('.bar s').style.width = 100 * u.hp / u.max + '%'; c.classList.toggle('ko', u.hp <= 0); c.classList.toggle('low', u.hp > 0 && u.hp < u.max * .3); c.querySelector('.bf').textContent = [u.stun ? 'とまる' : '', u.taunt ? 'ひきつけ' : '', u.guard ? 'まもり' : ''].filter(Boolean).join(' '); });
    $('#zen').innerHTML = '<span>ゼンマイ</span>' + Array.from({ length: 6 }, (_, i) => `<i class="${i < zen ? 'on' : ''}"></i>`).join('') + (buff.shield ? `<em>たて${buff.shield}</em>` : '') + (buff.power ? `<em class="p">ちから${buff.power}</em>` : '');
  }
  function order(cur, q) { $('#order').innerHTML = [cur, ...q].filter(u => u.hp > 0).slice(0, 7).map((u, i) => `<img src="${portrait(u.id)}" class="${u.ally ? 'al' : 'en'} ${i ? '' : 'now'}" alt="">`).join(''); }
  function msg(t, big) { const m = $('#bmsg'); m.textContent = t; m.className = t ? (big ? 'on big' : 'on') : ''; }
  function pop(u, t, c = '') { const [x, y] = toScreen(u.f.root.position.x, u.top() * .8, u.f.root.position.z), e = el(`<div class="pop ${c}">${t}</div>`); e.style.left = x + (Math.random() - .5) * 26 + 'px'; e.style.top = y + 'px'; $('#pops').append(e); setTimeout(() => e.remove(), 1100); }

  // ---------- タイミング ----------
  // d 秒後に輪が重なる。返り値 0 ふつう / 1 ナイス / 2 ぴったり
  function ring(u, d, def) {
    if (GM.save.assist) return wait(d).then(() => 1);
    const r = $('#ring'); r.className = 'on' + (def ? ' def' : ''); const t0 = Clock.t; let got = null, early = false; press = () => { if (got !== null || early) return; const k = Clock.t - t0 - d; if (Math.abs(k) <= .075) got = 2; else if (Math.abs(k) <= .17) got = 1; else if (k > -d * .75) early = true; if (got) r.classList.add('hit'); };
    return tw(d + .11, k => { const t = k * (d + .11), s = Math.max(1, 1 + (1 - t / d) * 2.3), [x, y] = toScreen(u.f.root.position.x, u.mid(), u.f.root.position.z); r.style.transform = `translate(${x}px,${y}px)`; r.style.setProperty('--s', s); r.style.setProperty('--o', Math.min(1, k * 4)); }).then(() => { press = null; r.className = ''; return got || 0; });
  }
  const WORD = ['', 'ナイス！', 'ぴったり！'];

  // ---------- うごき ----------
  const mv = (u, x, z, d, h = 0) => { const f = u.f, X = f.root.position.x, Z = f.root.position.z; setSt(f, h ? 'jump' : 'run'); return tw(d, k => { const e = ease(k); f.root.position.set(lerp(X, x, e), Math.sin(k * Math.PI) * h, lerp(Z, z, e)); }); };
  const home = async u => { await mv(u, u.x0, u.z0, .3, .5); setSt(u.f, 'idle'); u.f.ry = u.ry0; };
  const focus = (x, y, d, z = 0) => { camT = { x, y, d, z }; }, wide = () => focus(0, 1.05, 1);
  function shoot(a, u, col, n = 1) { return tw(.34, k => { const p = a.f.root.position, q = u.f.root.position; FX.burst(lerp(p.x, q.x, k), lerp(a.mid(), u.mid(), k) + Math.sin(k * Math.PI) * .5, lerp(p.z, q.z, k), 2, [col, '#fff'], { v: .5, up: 0, g: 0, l: .35, s: .07 * n }); }); }

  function damage(a, u, pow, type, grade, o = {}) {
    let k = pow * (.93 + Math.random() * .14), weak = type && u.weak === type; if (a.ally && buff.power) k *= 1.35; if (weak) k *= 1.4; if (u.down) k *= 1.5; if (a.ally) k *= [1, 1.25, 1.5][grade]; else { k *= [1, .65, .35][grade]; if (u.guard) k *= .55; if (u.taunt) k *= .5; if (buff.shield) k *= .62; }
    if (a.charged && !o.keep) k *= 1; const n = Math.max(1, Math.round(a.atk * k)); u.hp = Math.max(0, u.hp - n); hitStop = .05 + grade * .02; shake = a.ally ? .05 + grade * .05 : .1;
    FX.burst(u.f.root.position.x, u.mid(), u.f.root.position.z, 8 + grade * 6, weak ? [TYPE[type].c, '#fff', '#ffd75e'] : ['#fff', '#ffe7a0'], { v: 3 + grade, s: .055 }); u.f.stT = 0; setSt(u.f, 'hurt'); u.f.kick = .25; (grade === 2 && a.ally) || weak ? Snd.crit() : a.ally ? Snd.hit() : grade ? (grade > 1 ? Snd.perfect() : Snd.guard()) : Snd.hurt();
    pop(u, n, (a.ally ? weak ? 'weak' : '' : 'bad') + (grade === 2 ? ' g2' : '')); if (grade) pop(a.ally ? a : u, WORD[grade], 'word g' + grade);
    if (a.ally) { if (weak) { if (!known(u)) { GM.save.seen[u.id] = 1; } u.kn = 1; pop(u, '弱点！', 'wkw'); } const sd = (o.stab || 0) + (weak ? 1 : 0) + (grade === 2 && !weak ? 0 : 0); if (!u.down && sd && u.hp > 0) { u.stab = Math.max(0, u.stab - sd); if (!u.stab) { u.down = u.f.down = true; u.charged = 0; u.f.rage = u.rage; Snd.fall(); shake = .16; pop(u, 'ころん！', 'down'); } } updPlate(u); } else { if (grade === 2) zen = Math.min(6, zen + 1); hud(); }
    if (u.hp <= 0) { u.f.down = false; setSt(u.f, 'ko'); Snd.fall(); if (!u.ally) { u.pl.classList.add('gone'); } } return n;
  }
  const settle = async l => { await wait(.28); l.forEach(u => { if (u.hp > 0) setSt(u.f, u.guard ? 'guard' : 'idle'); }); for (const u of B.filter(u => u.hp <= 0 && !u.out)) { u.out = 1; const p = u.f.root.position; tw(.45, k => { u.f.root.scale.setScalar(Math.max(.001, 1 - back(k) * k)); }).then(() => { FX.burst(p.x, .4, p.z, 18, ['#ffd75e', '#fff', '#ff8f6b'], { v: 3 }); u.f.root.visible = false; }); } };

  async function melee(a, t, pow, type, o = {}) {
    const s = a.ally ? 1 : -1, gap = (t.f.w + a.f.w) * .5 * (t.f.boss || 1) + .28; focus((t.x0 + a.x0) * .25 + t.x0 * .5, 1, .74); a.f.ry = s * 1.25; await mv(a, t.x0 - s * gap, t.z0 + .12, .36, a.f.long || a.f.kind === 'sucker' ? 0 : .75); const n = o.hits || 1;
    for (let i = 0; i < n; i++) { if (t.hp <= 0) break; setSt(a.f, 'idle'); const D = i ? .42 : .62; const p = ring(t, D, !a.ally); wait(D - .13).then(() => { a.f.st = ''; setSt(a.f, 'atk'); Snd.swing(); }); if (!a.ally) wait(D - .3).then(() => setSt(t.f, 'guard')); const g = await p; damage(a, t, pow, type, g, o); await settle([t]); if (o.after && t.hp > 0) o.after(t, g); }
    wide(); await home(a);
  }
  async function wave(a, ts, pow, type, o = {}) { // ぜんたい・とびどうぐ
    setSt(a.f, 'cast'); focus(ts.length > 1 ? (a.ally ? 1 : -1) * 1.2 : ts[0].x0 * .6, 1.05, .84); (a.id === 'jiriri' ? Snd.bell : a.id === 'sucker' ? Snd.vac : Snd.magic)(); FX.burst(a.f.root.position.x, a.mid(), a.f.root.position.z, 16, [o.fx || TYPE[type || 'mag'].c, '#fff'], { v: 1.6, up: 1, g: -1, l: .7 }); const n = o.hits || 1;
    for (let i = 0; i < n; i++) { const l = ts.filter(t => t.hp > 0); if (!l.length) break; const c = l[l.length >> 1], D = i ? .45 : .75; const p = ring(c, D, !a.ally); l.forEach(t => wait(D - .34).then(() => shoot(a, t, o.fx || TYPE[type || 'mag'].c, 1.3))); if (!a.ally) wait(D - .3).then(() => l.forEach(t => setSt(t.f, 'guard'))); const g = await p; l.forEach(t => damage(a, t, pow, type, g, o)); await settle(l); if (o.after) l.forEach(t => t.hp > 0 && o.after(t, g)); } setSt(a.f, 'idle'); wide();
  }

  // ---------- 味方の番 ----------
  function menu(items, title) { // 番号を返す。-1 もどる
    return new Promise(ok => {
      const box = $('#cmd'); box.innerHTML = `<div class="ct">${title}</div>`; let k = Math.max(0, items.findIndex(i => !i.dis)); const bs = items.map((it, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cb ' + (it.cls || ''); b.innerHTML = it.h; b.setAttribute('aria-disabled', !!it.dis); b.onpointerenter = e => { if (e.pointerType === 'mouse') sel(i); }; b.onclick = () => done(i); box.append(b); return b; });
      const sel = i => { k = i; bs.forEach((b, j) => b.classList.toggle('sel', j === i)); }, done = i => { if (i >= 0 && items[i].dis) { Snd.no(); return; } Snd.ok(); Input.handler = null; box.classList.remove('on'); ok(i); };
      sel(k); box.classList.add('on'); Input.handler = q => { if (q === 'u' || q === 'l') { sel((k + items.length - 1) % items.length); Snd.move(); } else if (q === 'd' || q === 'r') { sel((k + 1) % items.length); Snd.move(); } else if (q === 'ok') done(k); else if (q === 'back' && items.back !== false) done(-1); };
    });
  }
  function pick(list, ally) {
    if (!list.length) return Promise.resolve(null); return new Promise(ok => {
      list = list.slice().sort((a, b) => a.x0 - b.x0); let i = Math.max(0, list.indexOf(B.last)); const cur = $('#cur'); $('#cmd').innerHTML = `<div class="ct">だれに？</div><button type="button" class="cb back">もどる</button>`; $('#cmd').classList.add('on'); $('#cmd .back').onclick = () => fin(null); cur.className = 'on' + (ally ? ' al' : '');
      const upd = () => { const u = list[i], [x, y] = toScreen(u.f.root.position.x, u.top(), u.f.root.position.z); cur.style.transform = `translate(${x}px,${y - (ally ? 6 : 34)}px)`; }; Battle.curUpd = upd; upd();
      const fin = u => { list.forEach(q => q.pick = null); Battle.curUpd = null; cur.className = ''; Input.handler = Input.tap = null; $('#cmd').classList.remove('on'); if (u) { Snd.ok(); if (!ally) B.last = u; } ok(u); };
      list.forEach(u => u.pick = () => fin(u)); Input.tap = (x, y) => { let b = null, bd = 90; for (const u of list) { const [a, c] = toScreen(u.f.root.position.x, u.mid(), u.f.root.position.z), d = Math.hypot(a - x, c - y); if (d < bd) { bd = d; b = u; } } if (b) fin(b); };
      Input.handler = q => { if (q === 'l' || q === 'u') { i = (i + list.length - 1) % list.length; Snd.move(); } else if (q === 'r' || q === 'd') { i = (i + 1) % list.length; Snd.move(); } else if (q === 'ok') return fin(list[i]); else if (q === 'back') return fin(null); };
    });
  }
  async function allyTurn(a) {
    a.guard = 0; if (a.taunt) a.taunt--; setSt(a.f, 'idle'); a.card.classList.add('act'); hud(); a.f.root.position.x += .25; const al = ALLY[a.id];
    for (;;) {
      focus(-.4, 1.02, .95); const it = [{ h: `こうげき ${chip(al.type)}<small>ゼンマイ +1</small>` }, ...al.sk.map(s => ({ h: `${s.n} ${s.type ? chip(s.type) : ''}<small>${s.d}</small><u>${s.cost}</u>`, dis: zen < s.cost, cls: 'sk' })), { h: 'まもる<small>ダメージ半分・ゼンマイ +1</small>' }]; if (!cfg.forced) it.push({ h: 'にげる', cls: 'sm' }); it.back = false;
      const k = await menu(it, `<b>${a.n}</b>の番`), foes = alive(B); let s = null;
      if (k === 0) { const t = foes.length > 1 ? await pick(foes) : foes[0]; if (!t) continue; a.f.root.position.x = a.x0; if (al.type === 'mag') { msg('こうげき'); await wave(a, [t], 1, 'mag'); } else await melee(a, t, 1, al.type); zen = Math.min(6, zen + 1); break; }
      if (k === 3) { a.guard = 1; setSt(a.f, 'guard'); Snd.buff(); zen = Math.min(6, zen + 1); a.f.root.position.x = a.x0; await wait(.35); break; }
      if (k === 4) { msg('にげだした！'); if (Math.random() < .75 || cfg.tries) { a.card.classList.remove('act'); return 'run'; } cfg.tries = 1; a.f.root.position.x = a.x0; await wait(.6); msg('にげられなかった！'); await wait(.7); msg(''); break; }
      s = al.sk[k - 1]; let t = null; if (s.k === 'one' || s.k === 'heal') { const l = s.k === 'heal' ? alive(A) : foes; t = l.length > 1 ? await pick(l, s.k === 'heal') : l[0]; if (!t) continue; }
      zen -= s.cost; hud(); a.f.root.position.x = a.x0; msg(s.n, 1); await wait(.35);
      const o = { fx: s.fx, stab: s.stab, after: s.stun ? u => { u.stun = 1; pop(u, 'うごけない！', 'down'); } : null };
      if (s.k === 'one') { if (s.type === 'mag' || s.fx) await wave(a, [t], s.pow, s.type, o); else await melee(a, t, s.pow, s.type, o); }
      else if (s.k === 'all') { if (s.type === 'mag' || s.fx) await wave(a, foes, s.pow, s.type, o); else { await mv(a, .3, .2, .3, .7); focus(1, 1, .85); const p = ring(foes[foes.length >> 1], .6); const g = await tw(.6, k => { a.f.ry = 1 + ease(k) * 18.85; if (k > .3 && Math.random() < .5) FX.burst(a.f.root.position.x + .4, .7, a.f.root.position.z, 1, ['#fff', '#ffe08a'], { v: 2 }); setSt(a.f, 'fall'); }).then(() => { Snd.swing(); return p; }); a.f.yaw -= 18.85; a.f.ry = 1; foes.forEach(u => damage(a, u, s.pow, s.type, g, o)); await settle(foes); wide(); await home(a); } }
      else if (s.k === 'rand') { for (let i = 0; i < s.hits; i++) { const l = alive(B); if (!l.length) break; const u = l[Math.random() * l.length | 0]; const d = i % 2 ? 1 : -1; await mv(a, u.x0 - d * .8, u.z0 + .1, .16, .4); a.f.ry = d * 1.3; const p = ring(u, .36); wait(.24).then(() => { a.f.st = ''; setSt(a.f, 'atk'); Snd.swing(); }); damage(a, u, s.pow, s.type, await p, o); await settle([u]); } await home(a); }
      else { setSt(a.f, 'cast'); await wait(.4); const heal = (u, k) => { const n = Math.round(u.max * k); if (u.hp <= 0) { setSt(u.f, 'idle'); } u.hp = Math.min(u.max, u.hp + n); pop(u, '+' + n, 'heal'); FX.burst(u.f.root.position.x, .6, u.f.root.position.z, 12, [s.fx, '#fff'], { v: 1, g: -2, up: 1 }); };
        if (s.k === 'heal') { Snd.heal(); heal(t, s.pow); } else if (s.k === 'healall') { Snd.heal(); A.forEach(u => heal(u, u.hp > 0 ? s.pow : s.pow * .7)); } else { Snd.buff(); if (s.k === 'taunt') { a.taunt = 2; pop(a, 'ひきつけ！', 'heal'); } else { buff[s.k] = 4; A.forEach(u => u.hp > 0 && pop(u, s.k === 'shield' ? 'まもり アップ' : 'ちから アップ', 'heal')); } FX.burst(a.f.root.position.x, 1, a.f.root.position.z, 24, [s.fx, '#fff'], { v: 2.4, g: 1 }); } hud(); await wait(.55); setSt(a.f, 'idle'); }
      break;
    }
    msg(''); a.card.classList.remove('act'); hud(); wide(); const l = alive(B);
    if (l.length && l.every(u => u.down) && !l.some(u => u.rushed)) await rush(l);
  }
  async function rush(l) {
    msg('みんな ころんだ！ そうこうげき！', 1); const al = alive(A); await wait(.45); focus(1.4, 1, .82); l.forEach(u => u.rushed = 1); al.forEach((a, i) => mv(a, 1 + i * .8, .9 - i * .7, .35, 1)); await wait(.4); for (let i = 0; i < 6; i++) { const u = l[i % l.length], a = al[i % al.length]; a.f.st = ''; setSt(a.f, 'atk'); a.f.ry = i % 2 ? 1.4 : .6; FX.burst(u.f.root.position.x, .7, u.f.root.position.z + .3, 12, ['#fff', '#ffd75e', '#ff6a4a'], { v: 4 }); Snd.hit(1 + i * .12); shake = .14; await wait(.12); }
    const s = al.reduce((q, a) => q + a.atk, 0); l.forEach(u => damage({ atk: s, ally: 1, f: al[0].f, mid: al[0].mid, top: al[0].top }, u, .5, null, 0)); post.flash = .25; await settle(l); msg(''); wide(); await Promise.all(al.map(home));
  }

  // ---------- 敵の番 ----------
  async function foeTurn(e) {
    if (e.down) { e.down = e.f.down = false; e.rushed = 0; e.stab = e.stab0; if (e.id === 'jiriri') { e.weak = { hit: 'cut', cut: 'mag', mag: 'hit' }[e.weak]; e.kn = 0; e.pl.querySelector('.wk').innerHTML = '<i class="ty ty-q">？</i>'; msg('ジリリ大帝の 弱点が かわった！'); } updPlate(e); setSt(e.f, 'idle'); Snd.jump(); await wait(.55); msg(''); return; }
    if (e.stun) { e.stun = 0; pop(e, 'うごけない', 'down'); await wait(.6); return; }
    const F = FOE[e.id], l = alive(A), tn = l.find(a => a.taunt), tgt = () => tn || l[Math.random() * l.length | 0]; let m;
    if (e.charged) m = { n: { wani: 'おおがま バクン！', sucker: 'ダストハリケーン！', jiriri: 'おしおきの かね！', clipper: 'バチン！とはさむ', daruma: 'だるま おとし' }[e.id], pow: e.boss ? 1.05 : 2, k: e.boss && e.id !== 'wani' ? 'all' : 0, fx: '#ff7a5a', big: 1 }; else { const c = F.mv.filter(m => !(m.k === 'summon' && (alive(B).length > 1 || e.sm > 1)) && !(m.k === 'heal' && !B.some(u => u.hp > 0 && u.hp < u.max * .65)) && m !== e.lm); m = c[Math.random() * c.length | 0] || F.mv[0]; if (m.k === 'charge' && e.turn < 1) m = F.mv[0]; }
    if (e.charged && e.id === 'wani') m.pow = 1.9; e.lm = m; e.turn++; e.charged = 0; msg(m.n, m.big); await wait(m.big ? .7 : .42); const o = { fx: m.fx, hits: m.hits, after: m.stun || m.steal ? (u, g) => { if (g === 2) return; if (m.stun && !g) { u.stun = 1; pop(u, m.n.includes('時') ? 'とまった！' : 'うごけない！', 'bad'); } if (m.steal && zen > 0) { zen--; pop(u, 'ゼンマイ -1', 'bad'); } hud(); } : null };
    if (m.k === 'charge') { setSt(e.f, 'cast'); e.charged = 1; e.f.root.traverse(() => 0); Snd.buff(); pop(e, 'つぎは 大技！ ころばせろ！', 'bad'); FX.burst(e.f.root.position.x, 1, e.f.root.position.z, 20, ['#ff7a5a', '#ffd75e'], { v: 1.6, g: -2 }); await wait(.9); msg(''); return; }
    if (m.k === 'summon') { e.sm = (e.sm || 0) + 1; setSt(e.f, 'cast'); Snd.vac(); await wait(.5); const i = B.length, u = foe(m.id, e.lv - 1); const slot = [1, 2].find(q => !B.some(x => x.hp > 0 && x.slot === q)); place(u, slot, POS.boss); u.f.root.position.set(u.x0, 0, u.z0); B.push(u); plate(u); tw(.4, k => u.f.root.scale.setScalar(Math.max(.01, back(k)))); await wait(.5); setSt(e.f, 'idle'); }
    else if (m.k === 'heal') { const u = alive(B).sort((a, b) => a.hp / a.max - b.hp / b.max)[0], n = Math.round(u.max * m.pow); setSt(e.f, 'cast'); await wait(.4); u.hp = Math.min(u.max, u.hp + n); pop(u, '+' + n, 'heal'); Snd.heal(); updPlate(u); await wait(.4); setSt(e.f, 'idle'); }
    else if (m.k === 'dice') { const n = 1 + (Math.random() * 6 | 0); msg(`サイコロの目は… ${n}！`, 1); setSt(e.f, 'atk'); await wait(.6); await melee(e, tgt(), .45 + n * .16, null, o); }
    else if (m.k === 'all') await wave(e, l, m.pow, null, o); else if (m.k === 'shoot') await wave(e, [tgt()], m.pow, null, o); else await melee(e, tgt(), m.pow, null, o);
    msg(''); if (e.id === 'jiriri' && !e.rage && e.hp < e.max * .5) { e.rage = e.f.rage = 1; e.spd += 6; msg('ジリリ大帝の 針が ぐるぐる まわりだした！', 1); Snd.bell(); shake = .2; await wait(1.1); msg(''); }
  }

  function foe(id, lv) { const s = foeStat(id, lv), F = FOE[id], f = addBase(fig(id), F.boss ? '#e0a52e' : '#40395c'); f.ry = f.yaw = -.95; grp.add(f.root); return { id, lv, n: F.n, boss: F.boss, f, hp: s.hp, max: s.hp, atk: s.atk, spd: F.spd, weak: F.weak, stab: F.stab, stab0: F.stab, turn: 0, ry0: -.95, xp: s.xp, bd: s.beads, mid: () => f.root.position.y + f.h * .55 * (f.boss || 1), top: () => f.root.position.y + (f.h * (f.boss || 1) + .28) }; }

  async function run(c) {
    cfg = c; running = true; cfg.tries = 0; st = c.def; grp = new T.Group(); scene.add(grp); const ar = arena(st); ar.visible = true; zen = 2; buff = {}; $('#plates').innerHTML = $('#pops').innerHTML = ''; $('#battle').hidden = false; $('#bparty').innerHTML = ''; msg('');
    A = c.party.map((id, i) => { const s = allyStat(id, GM.save.lv, GM.save.star[id]), f = addBase(fig(id), ALLY[id].col); f.ry = f.yaw = .95; grp.add(f.root); const u = { id, ally: 1, n: ALLY[id].n, f, max: s.hp, hp: Math.min(s.hp, Math.max(1, GM.hp[id] === undefined ? s.hp : GM.hp[id])), atk: s.atk, spd: ALLY[id].spd, ry0: .95, mid: () => f.root.position.y + f.h * .55, top: () => f.root.position.y + f.h + .2 }; place(u, i, POS.a); f.root.position.set(u.x0, 0, u.z0); u.card = el(`<div class="pc"><img src="${portrait(id)}" alt=""><div><div class="pn">${u.n}<span class="bf"></span></div><div class="bar"><b></b><s></s></div><div class="hpl"><span class="hpn"></span> / ${u.max}</div></div></div>`); $('#bparty').append(u.card); return u; });
    B = c.list.map((id, i) => { const u = foe(id, c.lv - (FOE[c.list[0]].boss && i ? 1 : 0)); place(u, i, FOE[c.list[0]].boss ? POS.boss : POS[c.list.length]); u.f.root.position.set(u.x0, 0, u.z0); plate(u); return u; }); B.last = null; hud(); order(A[0], []); camC = { x: 0, y: 1.6, z: 0, d: 1.35 }; wide();
    await wait(.55); if (B[0].boss) { focus(B[0].x0, B[0].f.h * .55, .62); $('#bossname').innerHTML = `<small>${FOE[B[0].id].title}</small>${B[0].n}`; $('#bossname').className = 'on'; Snd.encounter(); setSt(B[0].f, 'cast'); await wait(1.7); setSt(B[0].f, 'idle'); $('#bossname').className = ''; wide(); await wait(.4); }
    if (c.pre === 'first') { msg('先手をとった！', 1); B.forEach(u => { u.down = u.f.down = true; u.stab = 0; u.rushed = 1; updPlate(u); }); Snd.fall(); zen = 3; hud(); await wait(.9); } else if (c.pre === 'back') { msg('うしろを とられた！', 1); await wait(.9); } else if (c.forced && !B[0].boss) { msg('にげられない 戦いだ！', 1); await wait(.9); }
    msg(''); if (!GM.save.tut) { await GM.talk(null, ['輪が ぴったり重なる しゅんかんに <b>' + (COARSE ? '画面をタップ' : 'スペースキー') + '</b>！ 攻撃は強くなり、敵の攻撃は まもれるよ。', '敵の <b>弱点</b>（斬・打・魔）で 攻撃して ぐらぐらを なくすと <b>「ころん」</b>。たおれた敵は 1回休み！']); GM.save.tut = 1; }
    let res = null, first = true;
    while (!res) {
      let q = [...alive(A), ...alive(B)].sort((a, b) => b.spd - a.spd); if (first) { if (c.pre === 'first') q = [...q.filter(u => u.ally), ...q.filter(u => !u.ally)]; if (c.pre === 'back') q = [...q.filter(u => !u.ally), ...q.filter(u => u.ally)]; first = false; }
      while (q.length && !res) {
        const u = q.shift(); if (u.hp <= 0) continue; order(u, q);
        if (u.ally) { if (u.stun) { u.stun = 0; pop(u, 'うごけない…', 'bad'); hud(); await wait(.7); } else if (await allyTurn(u) === 'run') res = 'run'; } else { await foeTurn(u); hud(); } await wait(.12);
        if (!alive(B).length) res = 'win'; else if (!alive(A).length) res = 'lose';
      } for (const k in buff) if (--buff[k] <= 0) delete buff[k]; hud();
    }
    const out = { res, xp: Math.round(B.reduce((s, u) => s + u.xp, 0)), beads: B.reduce((s, u) => s + u.bd, 0) }; Input.handler = Input.tap = null; $('#order').innerHTML = '';
    if (res === 'win') { Snd.stop(); await wait(.35); Snd.win(); focus(-2.3, .95, .68); alive(A).forEach(u => { setSt(u.f, 'win'); u.f.ry = .3; }); for (let i = 0; i < 5; i++) wait(i * .18).then(() => FX.burst(-4 + Math.random() * 4, 3.4, .5, 14, ['#e2452f', '#ffcf33', '#3f9fe0', '#3cab57', '#fff'], { v: 2.6, g: 3.4, l: 1.8, s: .07, flat: .25 })); A.forEach(u => GM.hp[u.id] = u.hp > 0 ? u.hp : Math.round(u.max * .3)); await wait(.7); await GM.result(out); }
    else if (res === 'lose') { Snd.stop(); Snd.lose(); msg('みんな たおれてしまった…', 1); await wait(1.9); msg(''); } else { A.forEach(u => { setSt(u.f, 'run'); u.f.ry = -1.2; tw(.6, k => u.f.root.position.x = u.x0 - k * 5); GM.hp[u.id] = Math.max(1, u.hp); }); Snd.jump(); await wait(.6); msg(''); }
    return out;
  }
  function end() { running = false; $('#battle').hidden = true; if (grp) freeGroup(grp); grp = null; for (const k in arenas) arenas[k].visible = false; $('#plates').innerHTML = $('#pops').innerHTML = $('#bparty').innerHTML = ''; }
  function tick(dt) {
    const placed = [], h = hitStop > 0; hitStop -= dt; for (const u of [...A, ...B]) if (u.f && u.f.root.parent) { poseFig(u.f, h ? dt * .1 : dt); if (u.charged) { u.f.tilt.position.x = Math.sin(Clock.t * 60) * .02; if (Math.random() < .2) FX.burst(u.f.root.position.x, u.mid(), u.f.root.position.z, 1, ['#ff7a5a'], { v: 1.4, g: -3 }); } if (u.pl && u.f.root.visible) { const [x, y] = toScreen(u.f.root.position.x, u.top(), u.f.root.position.z); const hw = u.boss ? 110 : 48, lim = view.w - hw - 6; let px = clamp(x, hw + 6, lim), py = Math.max(64, y); if (u.hp > 0) { for (let n = 0; n < 3; n++) for (const o of placed) if (Math.abs(o.x - px) < o.hw + hw && Math.abs(o.y - py) < 40) { if (o.y > 98) py = o.y - 40; else { px = Math.min(lim, o.x + o.hw + hw + 4); py = o.y + 4; if (px < o.x + o.hw + hw) py = o.y + 48; } } placed.push({ x: px, y: py, hw }); } u.pl.style.transform = `translate(${px}px,${py}px)`; } }
    if (Battle.curUpd) Battle.curUpd(); for (const k of ['x', 'y', 'z', 'd']) camC[k] = damp(camC[k], camT[k], 5, dt); shake = damp(shake, 0, 9, dt);
    const port = view.asp < 1, base = Math.max(10.6, (port ? 3.05 : 5.35) / (Math.tan(cam.fov * Math.PI / 360) * view.asp)), d = base * (port ? lerp(1, camC.d, .45) : camC.d), sx = (Math.random() - .5) * shake, sy = (Math.random() - .5) * shake, oy = port ? -d * .1 : view.h < 480 ? -1.15 : view.h < 700 ? -.95 : -.35; cam.position.set(camC.x * .92 + sx, camC.y + d * .2 + sy + oy, d); cam.lookAt(camC.x + sx, camC.y + sy + oy, camC.z); post.U.focus.value = d; post.U.range.value = 2.7; aimLight(0, 1, 7.5); return d;
  }
  return { run, end, tick, press: () => press && press(), get on() { return running; }, get units() { return { A, B, zen }; }, arena, get waiting() { return !!press; } };
})();
