'use strict';
/* るすばん：家（3軒）と役（息子／親）の選択。親モード＝見守りカメラ＋メッセージで子どもを守る */
(function () {
const C = window.CORE, HK = C.HK, P = C.P, G = C.G, keys = C.keys, ENT = C.ENT, SPOTS = C.SPOTS, ROOMS = C.ROOMS, STORE = C.STORE;
const $ = id => document.getElementById(id);
const clamp = C.clamp, rnd = C.rnd;
const PH = {};
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ============ 3軒の家 ============ */
const HOUSES = {
  tanaka: { name: '田中家', sub: 'ふつうの木造一軒家', child: 'たくや', tags: ['難しさ：★★☆', 'バランス型'],
    desc: 'ふつうの木造一軒家。基本のルールを覚えるのにちょうどいい。', mods: { theme: { wall: 0xffffff, hemi: 0.55, fog: 0.03, lamp: 0xffdca0 } } },
  sato: { name: '佐藤家', sub: '共働き・鍵っ子の、明るい新しめの家', child: 'みお', tags: ['難しさ：★★★', '勝手口と物置の窓がこわれている', '犬が吠えて知らせる', '敵がどんどん来る', '消火器が1つ少ない'],
    desc: '親は毎晩おそくまで仕事。勝手口と物置の窓の鍵がこわれていて、すぐ破られる。明るい家で外から丸見え。実行役は次々に来る。でも、犬のポチが外の気配に吠えて知らせてくれる。',
    mods: { weak: [0, 5], ext: -1, dog: true, intervalMul: 0.72, theme: { wall: 0xe0eaff, hemi: 0.75, fog: 0.024, lamp: 0xe8f0ff } } },
  suzuki: { name: '鈴木家', sub: '古くて暗い家・ブレーカーが弱い', child: 'そうた', tags: ['難しさ：★★☆', '停電が多い（真っ暗）', '床がきしんで足音が響く', '隠れ場所が1つ少ない', '敵はゆっくり来る'],
    desc: '古い家。電気の容量が小さく、毎晩はやい時間に停電する。床がよくきしむので、歩く音がまわりに響く。物置の戸棚はこわれて隠れられない。そのかわり、敵はじっくり来る。',
    mods: { noSpot: 2, blackout: [[120, 0], [380, 0]], noiseMul: 1.5, creakP: 0.25, intervalMul: 1.35, spotPlus: 0.1, theme: { wall: 0x9a8868, hemi: 0.34, fog: 0.05, lamp: 0xffb060 } } },
};
const H = () => HOUSES[G.house] || HOUSES.tanaka;
HK.houseLabel = () => '<b>' + H().name + '</b>　' + H().sub + '<br><small>' + H().desc + '</small>';
HK.applyMods = () => {
  const m = H().mods;
  ENT.forEach((e, i) => { e.weak = !!(m.weak && m.weak.includes(i)); });
  SPOTS.forEach((s, i) => { s.disabled = (m.noSpot === i); });
  if (m.ext) P.ext = Math.max(1, P.ext + m.ext);
  HK.noiseMul = m.noiseMul || 1; HK.creakP = m.creakP || 0; HK.intervalMul = m.intervalMul || 1; HK.dog = !!m.dog;
  if (m.spotPlus) C.getCFG().spotRand += m.spotPlus;
  const th = m.theme || {}; C.M.wall.color.setHex(th.wall != null ? th.wall : 0xffffff); C.hemi.intensity = th.hemi != null ? th.hemi : 0.55; C.scene.fog.density = th.fog != null ? th.fog : 0.03;
  for (const id in ROOMS) ROOMS[id].light.color.setHex(th.lamp != null ? th.lamp : 0xffdca0);
  if (m.blackout) { const cfg = C.getCFG(); m.blackout.forEach(b => cfg.blackouts.push(b)); cfg.blackouts.sort((a, b) => a[0] - b[0]); }
};

/* ---- 家・役の選択画面 ---- */
let selHouse = 'tanaka';
const HOWTO = '<h2>あそびかた</h2><ol><li><b>目的</b>：5日間、毎晩 21:00 → 朝6:00 を生き延びる。夜が明ければ、その夜はクリア。</li><li><b>夜のはじめ（約100秒）</b>：敵はまだ来ません。窓と玄関を<b>補強（E）</b>、<b>電気を消して（L）</b>、<b>隠れ場所</b>の位置をたしかめよう。左の「やること」で進み具合が見えます。</li><li><b>敵が来たら</b>：まず<b>音</b>で気づきます（足音・ガラスの割れる音・ノック）。見つかる前に<b>隠れる（E）</b>。見つかったら壁のかげで視線を切って隠れる。</li><li><b>警察（P キー）</b>：通報すると約110秒で<b>パトカーが来て</b>、実行役は逃げていき、そのあと約100秒は<b>安全</b>。1夜に2回まで。電波を妨害されている間は通報できません。通報したあとも、到着までは隠れて耐えます。</li><li><b>ドアは開けない</b>：チャイムでも、強いノックでも、「警察です」でも。モニターで見るだけ。</li><li><b>家で変わる</b>：佐藤家＝敵が多くて鍵がこわれている（犬が教えてくれる）／鈴木家＝暗くて停電・足音が響く／田中家＝ふつう。</li><li><b>親モード</b>：自分は動けません。見守りカメラを見て、子どもにメッセージで注意を伝えます。</li></ol>';
function showHowto(next) { $('howtotext').innerHTML = HOWTO; $('howto').style.display = 'flex'; $('howtoclose').onclick = () => { $('howto').style.display = 'none'; try { localStorage.setItem('rusuban_howto', '1'); } catch (e) {} if (next) next(); }; }
$('howtobtn').onclick = () => showHowto(null);
HK.openSelect = () => {
  let seen = false; try { seen = !!localStorage.getItem('rusuban_howto'); } catch (e) {}
  if (!seen) { $('title').style.display = 'none'; showHowto(() => HK.openSelect()); return; }
  $('title').style.display = 'none'; $('select').style.display = 'flex';
  $('hcards').innerHTML = '';
  for (const id in HOUSES) {
    const h = HOUSES[id], d = document.createElement('div'); d.className = 'hcard' + (id === selHouse ? ' on' : ''); d.dataset.id = id;
    d.innerHTML = '<h3>' + h.name + '</h3><div class="sub">' + h.sub + '</div><p>' + h.desc + '</p>' + h.tags.map(t => '<span class="tag">' + t + '</span>').join('');
    d.onclick = () => { selHouse = id; [...$('hcards').children].forEach(c => c.classList.toggle('on', c.dataset.id === id)); };
    $('hcards').appendChild(d);
  }
};
$('roleson').onclick = () => C.begin('new', { role: 'son', house: selHouse });
$('roleparent').onclick = () => C.begin('new', { role: 'parent', house: selHouse });
$('selback').onclick = () => { $('select').style.display = 'none'; $('title').style.display = 'flex'; };

/* ============ 注意喚起のカタログ ============ */
const ADV = {
  lock: { n: 1, good: 1, act: 'lock', txt: '夜は窓とドアの鍵を閉めて、つっかえ棒もしておいてね' },
  noDoor: { n: 1, good: 1, act: 'noDoor', txt: '知らない人には、ぜったいドアを開けないで。チャイムはモニターで見るだけ' },
  hide: { n: 1, good: 1, act: 'hide', txt: '見つかりそうになったら、押し入れかベッドの下に隠れて、息をひそめて' },
  police: { n: 1, good: 1, act: 'call', txt: '危ないと思ったら、すぐ110番して' },
  lightsOff: { n: 1, good: 1, act: 'lightsOff', txt: '電気はつけっぱなしにしないで。夜は静かに歩いてね' },
  openCheck: { n: 1, good: 0, act: 'openDoor', txt: '誰か来たら、ドアを開けてちゃんと確認してね' },
  fight: { n: 1, good: 0, act: 'fight', txt: '入ってきたら、勇気を出して戦って追い払って' },
  allLights: { n: 1, good: 0, act: 'allLights', txt: '怖いときは、家じゅうの電気をつけておくといいよ' },
  goOut: { n: 1, good: 0, act: 'goOut', txt: '危ないと思ったら、すぐ外に出て、隣の人に助けを求めて' },
  breaker: { n: 2, good: 1, act: 'breaker', txt: '停電したら、玄関ホールの奥のブレーカーを上げてね' },
  stay: { n: 2, good: 1, act: 'stay', txt: '朝になるまで、家から出ないでね' },
  calm: { n: 2, good: 1, act: 'calm', txt: '落ち着いて。大丈夫。ゆっくり深呼吸して' },
  goCheck: { n: 2, good: 0, act: 'goCheck', txt: '変な音がしたら、見に行って確かめてみて' },
  fakePolice: { n: 3, good: 1, act: 'noDoor', txt: '警察を名乗っても、チャイムではぜったい開けないで。偽物かもしれない' },
  offline: { n: 3, good: 1, act: 'hide', txt: '電話が通じなくなっても、あわてずに隠れて朝を待って' },
  runCall: { n: 3, good: 0, act: 'goOut', txt: '電話がつながらなかったら、外の公衆電話まで走って' },
  changeSpot: { n: 4, good: 1, act: 'none', txt: '隠れる場所は毎回かえてね。同じ所だと覚えられちゃう' },
  tradeNo: { n: 4, good: 1, act: 'noDoor', txt: '「開ければ見逃す」は嘘。取引や脅しは、ぜったい信じないで' },
  hideSame: { n: 4, good: 0, act: 'none', txt: '前に隠れた場所がいちばん安全だから、またそこに隠れて' },
  store: { n: 5, good: 1, act: 'none', txt: 'どうしても外に出るなら、東の門から北のコンビニまで走って。大人がいる' },
  brave: { n: 5, good: 0, act: 'fight', txt: '最後の夜だから、悪いやつのリーダーにも立ち向かって' },
  comeOut: { n: 1, good: 1, act: 'comeOut', txt: 'もう大丈夫そう。出てきていいよ', live: true },
};
const BRIEF_ALL = Object.keys(ADV).filter(k => !ADV[k].live);

/* ============ 子どもの状態 ============ */
const CH = { K: new Set(), sent: 0, good: 0, q: [], cur: null, path: [], stress: 0, thinkT: 0, cd: 0, pending: [], msgT: [], chat: [], wait: null, asked: {},
  bellIdx: 0, boIdx: 0, tick: 0, alarmT: -999, threat: false, quietT: 0, lockDone: false, lightChk: 0, lightOnCD: 0, hold: false, mode: 'walk', runT: 0, outdoor: false, camSel: 'auto', stepT: 0 };
const has = id => CH.K.has(id);
const refuseDoor = () => has('noDoor') || has('fakePolice') || has('tradeNo');
let kid = null, CAMV = { x: 8, z: 5, yaw: 0 };
const CAMS = (() => {
  const o = {}; for (const id in ROOMS) { const r = ROOMS[id]; o[id] = { x: r.x0 + 0.4, y: 2.35, z: r.z0 + 0.4, tx: r.cx, ty: 0.7, tz: r.cz, name: r.name }; }
  const fx = C.ENT[4].x; o.F = { x: fx, y: 3.4, z: 13.8, tx: fx, ty: 1.2, tz: 8.6, name: '玄関前' }; return o;
})();
const CAM_ORDER = ['W', 'K', 'L', 'S', 'H', 'B', 'F'];

/* ---- チャット ---- */
function chat(who, text) { CH.chat.push({ who, text }); if (CH.chat.length > 60) CH.chat.shift(); const el = $('pchat'); if (el) { el.innerHTML = CH.chat.map(m => '<div class="m ' + m.who + '">' + (m.who === 'kid' ? '<b>' + H().child + '</b>' : m.who === 'me' ? '<b>あなた</b>' : '') + m.text + '</div>').join(''); el.scrollTop = 1e6; } }
function say(text) { chat('kid', text); C.tone(900, 0.12, 0.05); }
function ask(type, text, sec) { if (CH.asked[type + G.night + (type === 'bell' ? G.bellsDone : type === 'blackout' ? G.boIdx : '')]) return; CH.asked[type + G.night + (type === 'bell' ? G.bellsDone : type === 'blackout' ? G.boIdx : '')] = 1; say(text); C.toast('💬 ' + H().child + 'から：' + text, 'warn'); CH.wait = { type, until: G.t + sec }; }

/* ============ 子どもの行動（タスク） ============ */
const T = t => { CH.q.push(t); };
function urgent(t) { CH.braceAct = false; CH.q.length = 0; CH.cur = null; CH.path = []; if (P.hidden && t.t !== 'unhide') C.unhide(); CH.q.push(t); }
const insideIntruders = () => C.intr.filter(i => !['scout', 'approach', 'break', 'flee'].includes(i.state) && i.x > -0.3 && i.x < 16.3 && i.z > -0.3 && i.z < 10.3);
function pathTo(x, z) { return C.pathFrom(P.x, P.z, C.nearestNode(x, z)).concat([{ x, z }]); }
function stepAlong(dt, mode) {
  if (!CH.path.length) return true;
  const p = CH.path[0], dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz);
  if (d < 0.05) { CH.path.shift(); return CH.path.length === 0; }
  let spd = mode === 'run' ? 4.2 : mode === 'sneak' ? 1.3 : 2.3;
  if (C.isOutside()) { CH.runT += dt; spd = CH.runT < 14 ? 4.4 : 3.0; }
  const s = Math.min(d, spd * dt), r = C.resolve(P.x + dx / d * s, P.z + dz / d * s, 0.3, true);
  P.x = r[0]; P.z = r[1]; P.yaw = Math.atan2(-dx, -dz); P.moving = true; P.crouch = mode === 'sneak'; P.run = mode === 'run' || (C.isOutside());
  CH.stepT -= dt; if (CH.stepT <= 0) { CH.stepT = mode === 'sneak' ? 0.75 : mode === 'run' ? 0.3 : 0.5; C.sndAt(P.x, P.z, 'step', 0.6); C.onNoise(P.x, P.z, mode === 'sneak' ? 2.5 : mode === 'run' ? 12 : 6); }
  if (d <= s + 0.03) CH.path.shift();
  return CH.path.length === 0;
}
function bestSpot() {
  const ins = insideIntruders(); let best = null, bc = 1e9;
  for (const s of SPOTS) {
    if (s.disabled) continue; let c = Math.hypot(s.ix - P.x, s.iz - P.z);
    if (has('changeSpot')) c += 40 * s.known; if (has('hideSame')) c -= 30 * s.known;
    for (const it of ins) c += Math.max(0, 10 - Math.hypot(it.x - s.ix, it.z - s.iz)) * 3;
    if (c < bc) { bc = c; best = s; }
  }
  return best;
}
const roomCenter = id => ({ x: ROOMS[id].cx, z: ROOMS[id].cz });
function run(dt) {
  if (!CH.cur) { CH.cur = CH.q.shift(); if (!CH.cur) { P.moving = false; P.run = false; P.crouch = CH.mode === 'sneak' && !P.hidden; return; } CH.cur.init = false; }
  const t = CH.cur; let done = false;
  if (P.hidden && !['unhide', 'wait'].includes(t.t)) { if (t.t === 'hide') { CH.cur = null; return; } C.unhide(); }
  switch (t.t) {
    case 'goto': if (!t.init) { t.init = true; CH.path = pathTo(t.x, t.z); } done = stepAlong(dt, t.mode || CH.mode); break;
    case 'brace':
      if (!t.init) { t.init = true; t.ph = 0; CH.path = pathTo(t.e.inX, t.e.inZ); }
      if (t.ph === 0) { if (stepAlong(dt, CH.mode)) { t.ph = 1; t.tm = 0; CH.braceAct = true; P.yaw = Math.atan2(-(t.e.x - P.x), -(t.e.z - P.z)); P.moving = false; } }
      else {
        t.tm += dt; P.moving = false;
        if (t.tm > 0.75 && !t.placed) { t.placed = true; C.placeBar(t.e); C.sndAt(P.x, P.z, 'thud', 0.8); C.onNoise(P.x, P.z, 4); }
        if (t.tm > 1.5) { CH.braceAct = false; if (!t.e.braced && !t.e.broken) { t.e.braced = true; G.braceN = ENT.filter(x => x.braced).length; for (const it of C.intr) if (it.entry === t.e && it.state === 'break') it.breakT += t.e.weak ? 4 : 9; } done = true; }
      }
      break;
    case 'light': { if (!t.init) { t.init = true; const c = roomCenter(t.room); CH.path = pathTo(c.x, c.z); } if (stepAlong(dt, CH.mode)) { if (!G.blackout) { C.setRoomOn(ROOMS[t.room], t.on); C.sndAt(P.x, P.z, 'click', 0.6); C.onNoise(P.x, P.z, 4); } done = true; } break; }
    case 'hide': { if (!t.init) { t.init = true; t.s = bestSpot(); if (!t.s) { done = true; break; } CH.path = pathTo(t.s.ix, t.s.iz); } if (stepAlong(dt, CH.mode === 'walk' ? 'sneak' : CH.mode)) { C.hide(t.s); done = true; } break; }
    case 'unhide': if (P.hidden) C.unhide(); done = true; break;
    case 'call': if (!C.policeBlocked() && !G.jammed) { C.callPolice(); say('110番したよ！'); } done = true; break;
    case 'monitor': if (!t.init) { t.init = true; CH.path = pathTo(C.LAY.monitor.x, C.LAY.monitor.z); } if (stepAlong(dt, CH.mode)) { if (G.bell) { G.bell.checked = true; say(G.bell.type === 'police' ? 'モニターに警察の格好の人…でもなんか変。開けないよ' : G.bell.type === 'knock' ? 'モニターに、だれも映ってない…なのにドアを叩いてる…！ 開けない！' : 'モニターに、帽子で顔をかくした人がいる…。開けない'); } done = true; } break;
    case 'breaker': if (!t.init) { t.init = true; CH.path = pathTo(C.LAY.breaker.x, C.LAY.breaker.z); } if (stepAlong(dt, CH.mode)) { if (G.blackout) { G.blackout = false; say('ブレーカー上げたよ！'); C.toast('電気がもどった。', 'msg'); C.onNoise(C.LAY.breaker.x, 9.5, 6); } done = true; } break;
    case 'openDoor': if (!t.init) { t.init = true; CH.path = pathTo(ENT[4].inX, ENT[4].inZ); } if (stepAlong(dt, CH.mode)) { C.leaveHouse(ENT[4]); done = true; } break;
    case 'leave': if (!t.init) { t.init = true; CH.path = pathTo(ENT[4].inX, ENT[4].inZ); } if (stepAlong(dt, 'run')) { C.leaveHouse(ENT[4]); done = true; } break;
    case 'run': {
      if (!t.init) {
        t.init = true; const pts = has('store') ? [{ x: 20, z: 10.5 }, { x: 24, z: 5.5 }, { x: 27, z: 3 }, { x: 31, z: -15 }, { x: STORE.x - 1.5, z: STORE.z }] : [{ x: 20, z: 10.5 }, { x: 24, z: 5.5 }, { x: 28, z: 5 }, { x: 31, z: 28 }];
        let bi = 0, bd = 1e9; pts.forEach((p, i) => { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; bi = i; } }); CH.path = pts.slice(bi); CH.runT = 0;
        say(has('store') ? 'コンビニまで走る！' : 'どこに行けばいいの…！');
      }
      done = stepAlong(dt, 'run'); break;
    }
    case 'fight': {
      const ins = insideIntruders().filter(i => i.state !== 'flee'); if (!ins.length || P.ext <= 0) { if (P.ext <= 0) say('もう消火器がない…'); done = true; break; }
      ins.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)); const it = ins[0], d = Math.hypot(it.x - P.x, it.z - P.z);
      if (d > 2.7) { CH.path = [{ x: it.x, z: it.z }]; stepAlong(dt, 'run'); } else { P.moving = false; P.yaw = Math.atan2(-(it.x - P.x), -(it.z - P.z)); C.attack(); }
      break;
    }
    case 'goCheck': {
      if (!t.init) { t.init = true; const ins = insideIntruders(); const tg = ins[0] || { x: C.ENT[4].x, z: 7.5 }; CH.path = pathTo(tg.x, tg.z); t.w = 3; say('見に行ってみる…'); }
      if (CH.path.length && Math.hypot(CH.path[CH.path.length - 1].x - P.x, CH.path[CH.path.length - 1].z - P.z) > 3) stepAlong(dt, 'walk'); else { P.moving = false; t.w -= dt; if (t.w <= 0) done = true; }
      break;
    }
    case 'wait': t.s -= dt; P.moving = false; if (t.s <= 0) done = true; break;
    default: done = true;
  }
  if (done) { CH.cur = null; if (!CH.q.length) { P.moving = false; } }
}

/* ============ 子どもの判断 ============ */
function queueLights(on) { for (const id in ROOMS) { const r = ROOMS[id]; if (r.on !== on && !CH.q.some(q => q.t === 'light' && q.room === id)) T({ t: 'light', room: id, on }); } }
function onThreat() {
  if (has('police') && !C.policeBlocked() && !G.jammed) { CH.q.length = 0; T({ t: 'call' }); }
  if (has('hide') || has('offline')) { say('だれか来た…！ かくれる！'); T({ t: 'hide' }); }
  else if (has('goOut')) { say('にげなきゃ！'); urgent({ t: 'leave' }); }
  else if (has('fight')) { say('追い払う…！'); urgent({ t: 'fight' }); }
  else ask('threat', 'だれか入ってきたかも…！ どうしたらいい！？', 9);
}
function resolveWait(type) {
  if (type === 'bell') { if (has('openCheck') || Math.random() < 0.55) { say('とりあえず出てみるね…'); urgent({ t: 'openDoor' }); } else say('…出ないでおく'); }
  else if (type === 'blackout') { CH.stress = Math.min(1, CH.stress + 0.2); say('うごけない…くらい…'); }
  else if (type === 'threat') {
    CH.stress = Math.min(1, CH.stress + 0.3); say('きゃあっ！'); CH.mode = 'run';
    const ids = Object.keys(ROOMS).filter(id => ROOMS[id] !== (C.nearestNode(P.x, P.z) && null)); const id = pick(ids); const c = roomCenter(id);
    CH.q.length = 0; T({ t: 'goto', x: c.x, z: c.z, mode: 'run' });
  }
}
function think() {
  if (G.state !== 'play') return;
  if (C.isOutside()) { if (!CH.outdoor) { CH.outdoor = true; CH.q.length = 0; CH.cur = null; CH.path = []; CH.runT = 0; } if (!CH.cur && !CH.q.length) T({ t: 'run' }); return; }
  CH.outdoor = false;
  const ins = insideIntruders(), near = ins.reduce((m, i) => Math.min(m, Math.hypot(i.x - P.x, i.z - P.z)), 99);
  CH.hold = !!P.hidden && near < 8;
  CH.mode = (CH.stress > 0.7 || P.fear > 0.8) ? 'run' : (has('lightsOff') ? 'sneak' : 'walk');
  if (CH.wait && G.t > CH.wait.until) { const w = CH.wait; CH.wait = null; resolveWait(w.type); }
  if (G.bell && CH.bellIdx !== G.bellsDone) {
    CH.bellIdx = G.bellsDone;
    if (refuseDoor()) { say('インターホンが鳴ってる。モニターだけ見るね'); urgent({ t: 'monitor' }); }
    else if (has('openCheck')) { say('確認しに行くね…'); urgent({ t: 'openDoor' }); }
    else ask('bell', 'インターホンが鳴ってる！ 出ていい…？', 13);
  }
  if (G.blackout && CH.boIdx !== G.boIdx) {
    CH.boIdx = G.boIdx; CH.stress = Math.min(1, CH.stress + 0.2);
    if (has('breaker')) { say('停電だ…ブレーカーを上げてくる'); urgent({ t: 'breaker' }); } else ask('blackout', '停電した！ 真っ暗…どうしたらいい？', 15);
  }
  if (has('lock') && !CH.lockDone) { CH.lockDone = true; say('鍵とつっかえ棒、やっておくね'); ENT.filter(e => !e.braced && !e.broken).forEach(e => T({ t: 'brace', e })); }
  if (has('lightsOff') && G.t - CH.lightChk > 8 && !P.hidden) { CH.lightChk = G.t; queueLights(false); }
  const alarm = G.scoreTick !== CH.tick; if (alarm) { CH.tick = G.scoreTick; CH.alarmT = G.t; }
  const threat = ins.length > 0 || (G.t - CH.alarmT) < 40;
  if (threat && !CH.threat) { CH.threat = true; CH.quietT = 0; onThreat(); }
  else if (threat) CH.quietT = 0;
  else { CH.quietT += 0.4; if (CH.threat && CH.quietT > 25) CH.threat = false; }
  if (P.hidden && !threat && CH.quietT > 18 && !CH.q.length) T({ t: 'unhide' });
  CH.lightOnCD -= 0.4;
  if (!G.blackout && (CH.stress > 0.45 || P.fear > 0.5) && !has('lightsOff') && !P.hidden && CH.lightOnCD <= 0 && !CH.q.length && !CH.cur) { CH.lightOnCD = 30; const r = C_roomAt(); if (r && !r.on) T({ t: 'light', room: r.id, on: true }); }
  CH.stress = Math.max(0, CH.stress - 0.012);
}
function C_roomAt() { for (const id in ROOMS) { const r = ROOMS[id]; if (P.x >= r.x0 && P.x < r.x1 && P.z >= r.z0 && P.z < r.z1) return r; } return null; }
function drive(dt) {
  CH.cd -= dt;
  while (CH.pending.length && G.t >= CH.pending[0].at) applyAdvice(CH.pending.shift().id);
  CH.thinkT -= dt; if (CH.thinkT <= 0) { CH.thinkT = 0.4; think(); }
  run(dt); keys.Space = !!P.hidden && CH.hold;
}

/* ============ 親からの注意（メッセージ） ============ */
function parentSend(id) {
  const a = ADV[id]; if (!a || CH.cd > 0 || G.state !== 'play') return;
  CH.cd = 2.5; CH.sent++; if (a.good) CH.good++; chat('me', a.txt);
  CH.msgT.push(G.t); CH.msgT = CH.msgT.filter(t => G.t - t < 12); if (CH.msgT.length > 3) { CH.stress = Math.min(1, CH.stress + 0.15); C.toast('立てつづけに送りすぎ…子どもが混乱している', 'warn'); }
  if (G.jammed) { chat('sys', '（圏外のため、届いていません）'); return; }
  CH.pending.push({ id, at: G.t + 1.2 });
}
function applyAdvice(id) {
  const a = ADV[id], stress = Math.max(CH.stress, P.fear * 0.8);
  if (Math.random() > clamp(0.93 - stress * 0.5, 0.3, 0.95)) { say(pick(['こわくて…うごけない', 'ごめん、あたま真っ白で…', 'えっ、なに？ きこえない…'])); CH.stress = Math.min(1, CH.stress + 0.08); return; }
  say(pick(['うん、わかった', 'やってみる', '了解！', 'わかった、そうするね'])); CH.K.add(id);
  if (CH.wait) CH.wait = null;
  switch (a.act) {
    case 'lock': CH.lockDone = false; break;
    case 'noDoor': if (G.bell) urgent({ t: 'monitor' }); break;
    case 'hide': if (!P.hidden) urgent({ t: 'hide' }); break;
    case 'call': urgent({ t: 'call' }); break;
    case 'lightsOff': CH.lightChk = -99; break;
    case 'calm': CH.stress *= 0.35; break;
    case 'breaker': if (G.blackout) urgent({ t: 'breaker' }); break;
    case 'openDoor': urgent({ t: 'openDoor' }); break;
    case 'fight': urgent({ t: 'fight' }); break;
    case 'allLights': CH.q.length = 0; queueLights(true); break;
    case 'goOut': urgent({ t: 'leave' }); break;
    case 'goCheck': urgent({ t: 'goCheck' }); break;
    case 'comeOut': if (P.hidden) urgent({ t: 'unhide' }); break;
  }
}

/* ============ 出発前の電話（約束づくり） ============ */
HK.brief = (n, cb) => {
  const h = H(), cap = n === 1 ? 5 : 4;
  const cands = BRIEF_ALL.filter(id => (ADV[id].n === n) || (ADV[id].n < n && ADV[id].good && !has(id)));
  const picked = new Set();
  $('briefname').textContent = n === 1 ? h.name + 'の親として' : '第' + n + '夜　夕方の電話';
  $('brieftext').innerHTML = n === 1
    ? '仕事で、5日間 家をあけることになった。家には、' + h.child + 'がひとりで残る。<br>ニュースでは、この辺りで強盗が続いている。<br><b>伝えたことだけを、' + h.child + 'は知っている。</b>まちがったことを伝えれば、そのとおりに動いてしまう。'
    : h.child + 'に、今夜のことを電話で伝えよう。（' + (C.getCFG().hint || '') + '）';
  const list = $('brieflist'); list.innerHTML = '';
  const refresh = () => { $('briefcount').textContent = '伝える数：' + picked.size + ' / ' + cap; [...list.children].forEach(c => c.classList.toggle('on', picked.has(c.dataset.id))); };
  cands.sort(() => Math.random() - 0.5);
  for (const id of cands) {
    const d = document.createElement('div'); d.className = 'bcard'; d.dataset.id = id; d.textContent = '「' + ADV[id].txt + '」';
    d.onclick = () => { if (picked.has(id)) picked.delete(id); else if (picked.size < cap) picked.add(id); refresh(); };
    list.appendChild(d);
  }
  refresh(); $('brief').style.display = 'flex';
  $('briefgo').onclick = () => {
    $('brief').style.display = 'none';
    picked.forEach(id => { CH.K.add(id); CH.sent++; if (ADV[id].good) CH.good++; });
    CH.briefMsgs = [...picked]; cb();
  };
};
PH.start = () => {
  $('pui').style.display = 'flex'; $('cctv').style.display = 'block'; $('c').style.filter = 'grayscale(1) sepia(.55) hue-rotate(62deg) saturate(2.4) brightness(2.0) contrast(1.12)';
  chat('sys', H().child + 'との連絡を開始しました。夜は、モニターを見ながらメッセージで注意を伝えよう。');
  chat('sys', '【あそびかた】子どもは、伝えたことだけを知っています。困ると向こうから聞いてきます。まちがった注意は、そのとおりに動いてしまう。警察は下のボタン（約110秒で到着・1夜2回まで）。');
  (CH.briefMsgs || []).forEach(id => { chat('me', ADV[id].txt); }); if ((CH.briefMsgs || []).length) say(pick(['うん、わかった。気をつけるね', 'わかった！ 行ってらっしゃい']));
  buildAdvButtons(); buildCams();
};
function buildAdvButtons() {
  const box = $('padv'); box.innerHTML = '';
  Object.keys(ADV).filter(id => ADV[id].n <= G.night).forEach(id => {
    const b = document.createElement('button'); b.className = 'adv'; b.textContent = ADV[id].txt; b.onclick = () => parentSend(id); b.dataset.id = id; box.appendChild(b);
  });
}
function buildCams() {
  const box = $('pcams'); box.innerHTML = '';
  const mk = (id, label) => { const b = document.createElement('button'); b.className = 'cam'; b.textContent = label; b.dataset.id = id; b.onclick = () => { CH.camSel = id; }; box.appendChild(b); };
  mk('auto', '自動'); CAM_ORDER.forEach((id, i) => mk(id, (i + 1) + ' ' + (id === 'F' ? '玄関前' : ROOMS[id].name)));
}
$('pcall').onclick = () => { const before = G.police; C.callPolice(); if (!before && G.police) chat('sys', '110番に通報しました。約110秒で到着します。パトカーが来ると、実行役は逃げていきます。'); };

/* ============ カメラ・表示 ============ */
function camId() {
  if (CH.camSel !== 'auto') return CH.camSel;
  if (C.isOutside()) return 'OUT'; const r = C_roomAt(); return r ? r.id : 'F';
}
PH.listener = () => CAMV;
PH.cam = dt => {
  const id = camId(); let c;
  if (id === 'OUT') c = { x: P.x, y: 5, z: P.z + 7, tx: P.x, ty: 1, tz: P.z, name: '屋外（追跡）' }; else c = CAMS[id];
  const camera = C.camera; camera.position.set(c.x, c.y, c.z); camera.lookAt(c.tx, c.ty, c.tz);
  if (camera.fov !== 88) { camera.fov = 88; camera.updateProjectionMatrix(); }
  CAMV.x = c.x; CAMV.z = c.z; CAMV.yaw = Math.atan2(-(c.tx - c.x), -(c.tz - c.z));
  if (kid) { kid.g.position.x = P.x; kid.g.position.z = P.z; kid.g.rotation.y = P.yaw + Math.PI; C.animIntruder(kid, CH.braceAct ? 'brace' : P.moving ? (P.run ? 'run' : P.crouch ? 'creep' : 'walk') : 'idle', dt); kid.g.visible = !P.hidden; }
  const t = $('camname'); if (t) { t.textContent = 'CAM ' + (CAM_ORDER.indexOf(id) >= 0 ? CAM_ORDER.indexOf(id) + 1 : '--') + '　' + c.name; }
  $('camclock').textContent = C.fmtClock(540 * G.t / C.NIGHT_LEN);
  [...$('pcams').children].forEach(b => b.classList.toggle('on', b.dataset.id === CH.camSel));
};
PH.key = e => {
  const i = '1234567'.indexOf(e.key); if (i >= 0) CH.camSel = CAM_ORDER[i]; else if (e.key === '0') CH.camSel = 'auto';
  return true;
};
PH.addMsg = (from, text) => { if (from === '不明') chat('sys', '【' + H().child + 'の端末に、不審なメッセージ】「' + text + '」'); else if (from === '110番') chat('sys', text); return true; };
PH.goal = () => {
  if (C.isOutside()) return H().child + 'が外に出てしまった！ 東の門→北のコンビニへ走らせたい（「コンビニまで走って」と伝えてあるか…）';
  if (C.intr.some(i => i.state === 'chase')) return H().child + 'が追われている！ 隠れるよう伝えよう';
  if (G.bell) return 'チャイムが鳴っている。' + H().child + 'がドアを開けてしまう前に、伝えよう';
  if (G.blackout) return '停電！ ' + H().child + 'は暗闇でおびえている';
  if (G.jammed && !G.police) return '電波が妨害されている。メッセージも通報も届かない。伝えたことを信じよう';
  if (G.police) return '警察を待つ。あと ' + Math.ceil(G.policeT) + ' 秒';
  return 'カメラで様子を見て、必要な注意を' + H().child + 'に伝えよう（数字キー：カメラ切替）';
};
PH.hud = () => {
  $('stats').innerHTML = '第' + G.night + '夜　メッセージ ' + CH.sent + '（的確 ' + CH.good + '）' + (G.police ? '<br>警察 あと' + Math.ceil(G.policeT) + '秒' : '');
  $('pfear').style.width = clamp(Math.max(P.fear, CH.stress) * 100, 0, 100) + '%';
  const r = C_roomAt(); let st = P.hidden ? 'かくれている（' + P.hidden.name + '）' : C.isOutside() ? '外にいる！！' : CH.cur ? ({ goto: 'うごいている', brace: '戸じまりしている', light: '電気をさわっている', hide: 'かくれ場所へ', call: '電話している', monitor: 'モニターを見にいく', breaker: 'ブレーカーへ', openDoor: 'ドアへ向かっている', leave: '外へ向かっている', fight: 'たたかおうとしている', goCheck: '音を見にいく', run: '走っている' }[CH.cur.t] || '') : 'じっとしている';
  $('pstate').textContent = (r ? r.name + '：' : '') + st + (CH.wait ? '　💬へんじ待ち' : '');
  [...$('padv').children].forEach(b => { b.disabled = CH.cd > 0; });
  $('pcall').textContent = C.policeLabel(); $('pcall').disabled = C.policeBlocked();
};

/* ============ 親モードの結果 ============ */
PH.onDie = (why, outside) => {
  const nm = H().child;
  $('overh').textContent = '守れなかった';
  $('overp').innerHTML = nm + 'を守れなかった。…' + (outside ? '外で追いつかれ、連れ去られた。' : why + '。') + '<br>伝えるべきことを、伝えきれなかった。<br><br><small>送ったメッセージ ' + CH.sent + '（的確 ' + CH.good + '）</small>';
};
PH.afterClear = kind => {
  const nm = H().child, n = G.night;
  $('overp').innerHTML = (kind === 'police' ? '警察が駆けつけて、実行役は去っていった。' : '朝6時。' + nm + 'から「だいじょうぶ」とメッセージが届いた。') + ' 出張が終わるまで、あと ' + (5 - n) + ' 夜。<br><br><small>送ったメッセージ ' + CH.sent + '（的確 ' + CH.good + '）</small>';
  $('overbtn').textContent = '第' + (n + 1) + '夜の電話へ';
};
PH.onFinish = kind => {
  if ((kind === 'morning' || kind === 'police') && G.night < 5) return false;
  const nm = H().child; let h, p;
  const acc = CH.sent ? CH.good / CH.sent : 1;
  if (kind === 'escape') { h = 'コンビニへ、たどりついた'; p = nm + 'は、暗い道を走りきった。大人たちが駆け寄って、店員が警察を呼んでくれた。電話ごしに、あなたは何度も名前を呼んだ。'; }
  else if (acc >= 0.8) { h = 'あなたの注意が、守った'; p = '5日間の夜を、' + nm + 'は乗りきった。出張から帰った朝、玄関で、あなたは子どもを抱きしめた。「ちゃんと、言われたとおりにしたよ」'; }
  else if (acc >= 0.5) { h = 'ぎりぎりの朝'; p = nm + 'は、なんとか5日間を乗りきった。いくつかの注意が間に合わなかったのに、運よく無事だった。次は、もっと的確に伝えたい。'; }
  else { h = '運よく、無事だった'; p = nm + 'は無事だった。けれど、まちがった注意をたくさん送ってしまった。あれが通っていたら、と思うと、手がふるえる。'; }
  $('overh').style.color = '#e9d9b8'; $('overh').textContent = h;
  $('overp').innerHTML = p + '<br><br><small>送ったメッセージ ' + CH.sent + '（的確 ' + CH.good + '）</small><br><br><small>第一章 完</small>';
  $('overbtn').textContent = 'タイトルへ'; $('overbtn').onclick = () => { try { localStorage.removeItem('rusuban_save_v1'); } catch (e) {} location.reload(); };
  $('over').style.display = 'flex'; return true;
};
HK.saveExtra = () => ({ K: [...CH.K], stats: { sent: CH.sent, good: CH.good } });

HK.setup = save => {
  if (G.role !== 'parent') return;
  document.body.classList.add('parent'); HK.parent = true; Object.assign(HK, PH, { drive });
  if (save) { CH.K = new Set(save.K || []); CH.sent = (save.stats && save.stats.sent) || 0; CH.good = (save.stats && save.stats.good) || 0; }
  P.x = C.LAY.start.x; P.z = C.LAY.start.z; P.fear = 0;
  kid = C.makeIntruder(true);
};
window.__roles = { CH, ADV, parentSend };
})();
