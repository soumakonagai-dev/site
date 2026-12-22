// 画面の切り替え・操作・1コマごとの描画
(function () {
  const { Sim, Art, Rooms, Props, Sound, LEVELS } = window;
  const { W, H, PIECES } = Sim;
  const TAU = Math.PI * 2;
  const SAVE = 'hana-mizumichi-v2';
  const $ = (id) => document.getElementById(id);
  const view = $('board'), ctx = view.getContext('2d');
  view.width = W * 2; view.height = H * 2;

  let save = { stars: {} };
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (e) { /* 保存できない環境 */ }
  const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (e) { /* 保存できない環境 */ } };
  const unlocked = (i) => i === 0 || save.stars[i - 1] || save.stars[i] || /[?&]all\b/.test(location.search);

  let idx = 0, lv, sim, bg, water, pieces = [], can, sel = 'can', drag = null, pouring = false, over = false, endTimer = 0, lostTimer = 0, parts = [], time = 0, last = 0, acc = 0, hints = 0;

  function screen(name) {
    for (const id of ['title', 'select', 'play', 'book']) $(id).hidden = id !== name;
    $('result').hidden = true;
    pouring = false;
  }

  // 水と花だけやり直す（置いた道具はそのまま）
  function refill() {
    sim = Sim.create(lv); sim.setPieces(pieces);
    over = false; endTimer = 0; lostTimer = 0; parts = []; pouring = false; acc = 0;
    $('result').hidden = true;
    hud();
  }
  function start(i) {
    idx = i; lv = LEVELS[i]; par = parFor(lv);
    pieces = []; hints = 0; sel = 'can'; drag = null;
    const z = lv.zone;
    can = { x: z[0] + z[2] / 2, y: z[1] + z[3] / 2, a: z[0] < 180 ? 0.25 : Math.PI - 0.25 };
    bg = Rooms.room((i / 6) | 0, i);
    water = Props.waterLayer();
    screen('play');
    $('name').textContent = `${i + 1}. ${lv.name}`;
    $('hint').textContent = lv.hint;
    refill();
    tray();
  }

  const used = () => lv.water - sim.left;
  // 星の基準は、お手本どおりにそそいだときに使う水の量
  function parFor(level) {
    const s = Sim.create(level);
    s.setPieces(level.solution.pieces);
    level.solution.shots.forEach((shot, k) => {
      const f = s.flowers[k];
      for (let t = 0; t < 1500 && f.got < f.need && s.left > 0 && !s.failed; t++) s.step(shot);
      for (let t = 0; t < 600 && s.drops.length; t++) s.step(null);
      s.events.length = 0;
    });
    return level.water - s.left;
  }
  let par = 0;
  const starsFor = () => { const n = used() <= par * 1.2 ? 3 : used() <= par * 1.55 ? 2 : 1; return hints ? Math.min(n, 2) : n; };
  function hud() {
    const n = starsFor();
    $('stars').textContent = '★'.repeat(n) + '☆'.repeat(3 - n);
    $('gauge').style.width = (sim.left / lv.water) * 100 + '%';
  }

  // ---- 道具箱 ----
  const counts = () => { const m = {}; for (const p of lv.solution.pieces) m[p.t] = (m[p.t] || 0) + 1; for (const p of pieces) m[p.t] = (m[p.t] || 0) - 1; return m; };
  function icon(t) {
    const cv = Art.canvas(120, 80), c = cv.getContext('2d');
    c.scale(2, 2); c.translate(30, 20); const s = t === 'short' ? 0.55 : t === 'mush' ? 0.75 : 0.42; c.scale(s, s);
    Props.piece(c, { t, x: 0, y: t === 'mush' ? -8 : 0, a: t === 'bend' ? 0 : -0.25, f: 0 }, 0);
    return cv;
  }
  function tray() {
    const box = $('tray'), m = counts();
    box.textContent = '';
    for (const t of Object.keys(m)) {
      const b = document.createElement('button');
      b.className = 'item'; b.disabled = m[t] <= 0;
      b.appendChild(icon(t));
      const s = document.createElement('span'); s.textContent = `${PIECES[t].name} ×${m[t]}`; b.appendChild(s);
      b.onclick = () => {
        Sound.init(); Sound.play('tap');
        const n = pieces.length;
        pieces.push({ t, x: 180 + (n % 3 - 1) * 40, y: 250 + n * 44, a: t === 'bend' || t === 'mush' ? 0 : 0.3, f: 0 });
        sel = n; sim.setPieces(pieces); tray();
      };
      box.appendChild(b);
    }
    const p = pieces[sel];
    $('flip').disabled = !p || p.t !== 'bend';
    $('stow').disabled = !p;
    $('selname').textContent = p ? PIECES[p.t].name : 'じょうろ';
  }

  // ---- 操作 ----
  const pos = (e) => { const r = view.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  const current = () => (sel === 'can' ? can : pieces[sel]);
  // 回すつまみの位置
  function knob() {
    const o = current();
    if (sel === 'can') return { x: o.x + Math.cos(o.a) * 34, y: o.y + Math.sin(o.a) * 34 };
    const d = o.t === 'bend' ? 58 : o.t === 'mush' ? 46 : PIECES[o.t].len / 2 + 24;
    return { x: o.x + Math.cos(o.a) * d, y: o.y + Math.sin(o.a) * d };
  }
  function canBody() { return { x: can.x - Math.cos(can.a) * 40, y: can.y - Math.sin(can.a) * 40 }; }
  function pickPiece(p) {
    for (let i = pieces.length - 1; i >= 0; i--) {
      const q = pieces[i];
      const segs = q.t === 'tube' ? (() => { const e = Sim.tubeEnds(q); return [e]; })() : Sim.pieceSegs(q);
      if (segs.some((g) => Math.hypot(...Sim.segHit(p.x, p.y, g)) < 22)) return i;
    }
    return -1;
  }
  const clampCan = () => { const z = lv.zone; can.x = Math.max(z[0], Math.min(z[0] + z[2], can.x)); can.y = Math.max(z[1], Math.min(z[1] + z[3], can.y)); };
  view.addEventListener('pointerdown', (e) => {
    e.preventDefault(); Sound.init();
    if (over || drag) return;
    view.setPointerCapture(e.pointerId);
    const p = pos(e), k = knob(), b = canBody();
    if (Math.hypot(p.x - k.x, p.y - k.y) < 20) drag = { id: e.pointerId, rot: true };
    else if (Math.hypot(p.x - b.x, p.y - b.y) < 30 || Math.hypot(p.x - can.x, p.y - can.y) < 16) { sel = 'can'; drag = { id: e.pointerId, dx: can.x - p.x, dy: can.y - p.y }; }
    else {
      const i = pickPiece(p);
      if (i >= 0) { sel = i; drag = { id: e.pointerId, dx: pieces[i].x - p.x, dy: pieces[i].y - p.y }; }
    }
    tray();
  });
  view.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const p = pos(e), o = current();
    if (drag.rot) o.a = Math.atan2(p.y - o.y, p.x - o.x);
    else {
      o.x = Math.max(8, Math.min(W - 8, p.x + drag.dx)); o.y = Math.max(8, Math.min(H - 26, p.y + drag.dy));
      if (sel === 'can') clampCan();
    }
    sim.setPieces(pieces);
  });
  for (const ev of ['pointerup', 'pointercancel']) view.addEventListener(ev, (e) => { if (drag && drag.id === e.pointerId) drag = null; });

  const turn = (deg) => { if (over) return; current().a += (deg * Math.PI) / 180; sim.setPieces(pieces); };
  $('turnl').onclick = () => turn(-4);
  $('turnr').onclick = () => turn(4);
  $('flip').onclick = () => { const p = pieces[sel]; if (p) { p.f = p.f ? 0 : 1; sim.setPieces(pieces); Sound.play('tap'); } };
  $('stow').onclick = () => { if (pieces[sel]) { pieces.splice(sel, 1); sel = 'can'; sim.setPieces(pieces); Sound.play('tap'); tray(); } };
  $('help').onclick = () => {
    Sound.init(); Sound.play('gate');
    hints = Math.min(hints + 1, lv.solution.pieces.length + lv.solution.shots.length);
    $('hint').textContent = hints <= lv.solution.pieces.length ? 'うすい影の場所に道具を置いてみよう。' : 'うすい影がじょうろの向きのお手本。番号順にそそごう。';
    hud();
  };
  const pourOn = (v) => { if (v) Sound.init(); pouring = v && !over && !$('play').hidden; $('pour').classList.toggle('on', pouring); };
  $('pour').addEventListener('pointerdown', (e) => { e.preventDefault(); $('pour').setPointerCapture(e.pointerId); pourOn(true); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('pour').addEventListener(ev, () => pourOn(false));
  addEventListener('keydown', (e) => {
    if ($('play').hidden) return;
    if (e.code === 'Space') { e.preventDefault(); pourOn(true); }
    else if (e.key === 'ArrowLeft') turn(-3);
    else if (e.key === 'ArrowRight') turn(3);
    else if (e.key === 'r') refill();
  });
  addEventListener('keyup', (e) => { if (e.code === 'Space') pourOn(false); });
  addEventListener('blur', () => pourOn(false));

  // ---- 進行 ----
  function handle() {
    for (const ev of sim.events) {
      if (ev.type === 'drink') Sound.play('drink', 100);
      else if (ev.type === 'bloom') {
        Sound.play('bloom');
        const f = sim.flowers[ev.flower];
        for (let i = 0; i < 34; i++) { const a = Math.random() * TAU, s = 30 + Math.random() * 80; parts.push({ x: f.x, y: f.y - 24, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, g: 60, life: 0.9 + Math.random() * 0.6, r: 2 + Math.random() * 2.5, col: ['#fff6a8', '#ffb3d1', '#b8f0ff', '#fff'][i % 4] }); }
      } else if (ev.type === 'wrong') Sound.play('wrong', 280);
      else if (ev.type === 'gate') Sound.play('gate');
      else if (ev.type === 'steam') { Sound.play('steam', 70); parts.push({ x: ev.x, y: ev.y, vx: Math.random() * 14 - 7, vy: -30, g: -14, life: 0.8, r: 4, col: 'rgba(255,255,255,.55)', grow: 9 }); }
    }
    sim.events.length = 0;
  }
  function finish(won) {
    over = true; pourOn(false); drag = null;
    const res = $('result'); res.hidden = false; res.classList.toggle('lose', !won);
    if (won) {
      const n = starsFor();
      save.stars[idx] = Math.max(save.stars[idx] || 0, n); persist(); Sound.play('win');
      $('rtitle').textContent = idx === LEVELS.length - 1 ? '全部のお部屋が咲いた！' : 'まんかい！';
      $('rstars').textContent = '★'.repeat(n) + '☆'.repeat(3 - n);
      $('rtext').textContent = n === 3 ? '水をむだにしない、見事な水みち！' : 'こぼす水が少ないほど星がふえる。';
    } else {
      Sound.play('fail');
      const f = sim.failed;
      $('rtitle').textContent = f ? '枯れてしまった…' : 'じょうろが空っぽ…';
      $('rstars').textContent = '';
      $('rtext').textContent = !f ? '置いた道具はそのまま。向きを直してもう一度。' : f.why === 'cactus' ? 'サボテンは水が苦手。' : 'まだ順番じゃない花に水が入った。';
    }
    $('next').hidden = !won || idx === LEVELS.length - 1;
    hud();
  }

  // ---- 描画 ----
  function drawFlower(f) {
    const cactus = f.kind === 'cactus', p = cactus ? 0 : f.got / f.need, harm = Math.min(1, f.harm / 8);
    const x = f.x + (f.wrong > 0 ? Math.sin(time * 50) * 2 : 0);
    if (p >= 1) { const g = ctx.createRadialGradient(f.x, f.y - 22, 4, f.x, f.y - 22, 46); g.addColorStop(0, `rgba(255,245,170,${0.55 + 0.12 * Math.sin(time * 3)})`); g.addColorStop(1, 'rgba(255,245,170,0)'); ctx.fillStyle = g; ctx.fillRect(f.x - 46, f.y - 68, 92, 92); }
    Props.vaseBack(ctx, f, p);
    Art.flower(ctx, f.kind, x, f.y + (cactus ? 20 : 17), cactus ? 1 : p, harm, time, cactus ? 0.82 : f.kind === 'sun' ? 0.82 : 0.9);
    Props.vaseFront(ctx, f);
    const label = f.y + 34;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(30,18,35,.72)'; ctx.beginPath(); ctx.roundRect(f.x - 24, label - 4, 48, 9, 4.5); ctx.fill();
    if (cactus) { ctx.fillStyle = harm ? '#ff8a6a' : '#a8f0c8'; ctx.font = 'bold 7px sans-serif'; ctx.fillText(harm ? '水はダメ！' : '水ぎらい', f.x, label + 0.8); return; }
    if (p > 0) { ctx.fillStyle = `rgb(${Art.WATER[f.color]})`; ctx.beginPath(); ctx.roundRect(f.x - 22, label - 2, 44 * p, 5, 2.5); ctx.fill(); }
    if (p >= 1) return;
    const by = f.y - 4, bx = f.x + 34 > W ? f.x - 32 : f.x + 32, k = Art.WATER[f.color];
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(bx, by, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgb(${k})`; ctx.beginPath(); ctx.moveTo(bx, by - 7); ctx.quadraticCurveTo(bx + 6, by + 1, bx + 4.5, by + 3); ctx.arc(bx, by + 2, 4.5, 0.2, Math.PI - 0.2); ctx.quadraticCurveTo(bx - 6, by + 1, bx, by - 7); ctx.fill();
    if (f.n) {
      ctx.fillStyle = sim.locked(f) ? '#6a6478' : '#ff8a2a'; ctx.beginPath(); ctx.arc(bx, by + 19, 9, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.fillText(f.n, bx, by + 19.5);
    }
  }

  function drawZone() {
    const z = lv.zone;
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.strokeStyle = 'rgba(40,110,150,.75)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.roundRect(z[0] - 6, z[1] - 6, z[2] + 12, z[3] + 12, 10); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
  }

  function drawGuides() {
    // 狙いの点線（出だしだけ）
    const v = 250;
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = 'rgba(30,90,130,.7)'; ctx.lineWidth = 1;
    for (let i = 1; i <= 5; i++) { const t = i * 0.035; ctx.beginPath(); ctx.arc(can.x + Math.cos(can.a) * v * t, can.y + Math.sin(can.a) * v * t + 310 * t * t, 2.4 - i * 0.2, 0, TAU); ctx.fill(); ctx.stroke(); }
    // ヒントの影
    ctx.globalAlpha = 0.32;
    lv.solution.pieces.slice(0, hints).forEach((p) => Props.piece(ctx, p, time));
    if (hints > lv.solution.pieces.length) Props.can(ctx, lv.solution.shots[Math.min(hints - lv.solution.pieces.length, lv.solution.shots.length) - 1], 1, false);
    ctx.globalAlpha = 1;
    // 回すつまみ
    const o = current(), k = knob();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
    if (sel !== 'can') { ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(k.x, k.y); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffb02e'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(k.x, k.y, 9, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#5a3008'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(k.x, k.y, 4.2, -0.4, 4.4); ctx.stroke();
  }

  function render(dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(bg, 0, 0);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    drawZone();
    Props.hazards(ctx, lv, sim, time);
    pieces.forEach((p) => Props.piece(ctx, p, time));
    sim.flowers.forEach(drawFlower);
    water.update(sim.drops);
    ctx.drawImage(water.cv, 0, 0, W, H);
    for (const d of sim.drops) if (!d.tube && ((d.age * 9 + d.x * 0.3) % 5) < 0.5) { ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(d.x - 1, d.y - 1, 1.6, 1.6); }
    Props.glass(ctx, lv, time);
    drawGuides();
    Props.can(ctx, can, sim.left / lv.water, pouring && sim.left > 0);
    parts = parts.filter((p) => (p.life -= dt) > 0);
    for (const p of parts) {
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.grow) p.r += p.grow * dt;
      ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; time += dt;
    if ($('play').hidden) { if (!$('title').hidden) drawTitle(); return; }
    acc += dt * 60;
    while (acc >= 1) { acc -= 1; if (!over) { sim.step(pouring ? can : null); handle(); } }
    if (sim.won || sim.failed) pourOn(false); // 咲いたら自動で止める
    if (pouring && sim.left > 0) Sound.play('pour', 120);
    hud();
    render(dt);
    if (over) return;
    if (sim.won || sim.failed) { endTimer += dt; if (endTimer > 1.1) finish(sim.won); }
    else if (sim.lost) { lostTimer += dt; if (lostTimer > 0.8) finish(false); }
  }

  // ---- タイトル・ステージ選び・図鑑 ----
  const tc = $('titleart').getContext('2d');
  const tw = Props.waterLayer();
  function drawTitle() {
    tc.setTransform(2, 0, 0, 2, 0, 0);
    tc.clearRect(0, 0, 360, 190);
    ['daisy', 'bell', 'rose', 'sun', 'lotus', 'marigold', 'cactus'].forEach((k, i) => Art.flower(tc, k, 36 + i * 48, 178 - [4, 8, 2, 14, 0, 8, 3][i], 1, 0, time + i, [1.1, 1.3, 1.25, 1.55, 0.95, 1.2, 1][i]));
    const drops = [];
    for (let i = 0; i < 60; i++) { const t = ((i / 60 + time * 0.55) % 1) * 0.72, x = 74 + 250 * t * 0.82, y = 42 - 110 * t + 310 * t * t; drops.push({ x, y, vx: 205, vy: -110 + 620 * t, c: 1, tube: 0 }); }
    tw.update(drops); tc.drawImage(tw.cv, 0, 0, W, H);
    Props.can(tc, { x: 76, y: 42, a: -0.42 }, 0.7, true);
  }

  function openSelect() {
    const box = $('chapters');
    box.textContent = '';
    $('total').textContent = `★ ${Object.values(save.stars).reduce((a, b) => a + b, 0)} / ${LEVELS.length * 3}`;
    Rooms.ROOMS.forEach((ch, c) => {
      const sec = document.createElement('section');
      sec.className = 'ch t' + c; sec.innerHTML = `<h3>${c + 1}章　${ch.name}</h3>`;
      const grid = document.createElement('div'); grid.className = 'grid';
      for (let i = c * 6; i < c * 6 + 6 && i < LEVELS.length; i++) {
        const b = document.createElement('button'), s = save.stars[i] || 0;
        b.disabled = !unlocked(i);
        b.innerHTML = b.disabled ? '<b>🔒</b>' : `<b>${i + 1}</b><i>${'★'.repeat(s)}${'☆'.repeat(3 - s)}</i>`;
        b.setAttribute('aria-label', `ステージ${i + 1} ${LEVELS[i].name}`);
        b.onclick = () => { Sound.init(); Sound.play('tap'); start(i); };
        grid.appendChild(b);
      }
      sec.appendChild(grid); box.appendChild(sec);
    });
    screen('select');
  }

  const BOOK = [
    ['bell', 'ツリガネソウ', '青い水で咲く。'], ['daisy', 'ヒナギク', '青い水で咲く。'], ['lotus', 'ハス', '青い水で咲く。'],
    ['rose', 'バラ', '紅い水で咲く。紅いガラスをくぐらせよう。'], ['sun', 'ヒマワリ', '黄色い水で咲く。黄色いガラスをくぐらせよう。'], ['marigold', 'マリーゴールド', '橙の水で咲く。紅と黄の両方をくぐらせる。'],
    ['key', 'かぎ花', '咲くとシャッターがひらく。'], ['cactus', 'サボテン', '水をかけてはいけない。'],
  ];
  function openBook() {
    const box = $('flowers');
    box.textContent = '';
    for (const [kind, name, text] of BOOK) {
      const row = document.createElement('div'), cv = Art.canvas(150, 160), c = cv.getContext('2d');
      c.scale(2, 2); Art.flower(c, kind, 37, 68, 1, 0, 1);
      row.className = 'card'; row.appendChild(cv);
      const p = document.createElement('p'); p.innerHTML = `<b>${name}</b><br>${text}`; row.appendChild(p);
      box.appendChild(row);
    }
    screen('book');
  }

  const tap = (id, fn) => { $(id).onclick = () => { Sound.init(); Sound.play('tap'); fn(); }; };
  tap('go', openSelect); tap('openbook', openBook); tap('bookback', () => screen('title')); tap('selback', () => screen('title'));
  tap('back', openSelect); tap('list', openSelect); tap('retry', refill); tap('again', refill); tap('next', () => start(idx + 1));
  const snd = () => { for (const b of document.querySelectorAll('.snd')) b.textContent = Sound.on ? '♪ 入' : '♪ 切'; };
  for (const b of document.querySelectorAll('.snd')) b.onclick = () => { Sound.init(); Sound.toggle(); snd(); };
  snd();

  window.__hana = { start, get sim() { return sim; }, get can() { return can; }, get pieces() { return pieces; }, solve(shot) { pieces = lv.solution.pieces.map((p) => ({ ...p })); Object.assign(can, lv.solution.shots[shot || 0]); sim.setPieces(pieces); tray(); }, pour: pourOn };
  screen('title');
  requestAnimationFrame(frame);
})();
