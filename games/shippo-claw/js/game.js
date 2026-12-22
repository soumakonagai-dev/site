'use strict';
// しっぽクロー：てきを たおして ぶいを もちかえり、かじやで ぶき・そうしょくひんを つくる ターンせいバトル
const W = 960, H = 540;
const FONT = '"Hiragino Maru Gothic ProN","Yu Gothic UI","Meiryo","Noto Sans JP",sans-serif';
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const ov = document.getElementById('ov');
const $ = (s, p = document) => p.querySelector(s);

// ---------------------------------------------------------------- 場所
const ENEMY_POS = { x: 700, y: 412 }, FOX_POS = { x: 232, y: 416 };
const EN_BODY = { x: 700, y: 300 };
const RACK = i => ({ x: 22 + i * 190, y: 440, w: 182, h: 88 });
const BTN = { aim: [596, 440, 170, 40], punch: [776, 440, 162, 40], guard: [596, 488, 170, 40], end: [776, 488, 162, 40] };

// ---------------------------------------------------------------- てきの図鑑
const atk = v => ({ t: 'atk', v }), guard = v => ({ t: 'guard', v }), heal = v => ({ t: 'heal', v }), multi = (v, n) => ({ t: 'multi', v, n }), steal = (n, v) => ({ t: 'steal', n, v }), charge = () => ({ t: 'charge' });
// F(なまえ, みじかい名, 色[暗,中,明], せいしつ[], HPばいりつ, おおきさ, こわせる部位, こうげきの動き, パターン, おまけで落とす部位, フラグ)
const F = (name, short, col, elem, hpM, sc, brk, st, pat, extra = ['fang', 'hide'], fl = {}) => ({ name, short, col, elem, hpM, sc, brk, st, pat, extra, ...fl });
const FOE = {
  slime: F('ぷるぷるスライム', 'スライム', ['#2f8a38', '#62cf4a', '#c8ff8a'], ['heal'], .85, 1.0, 'core', 'jump', [atk(.9), guard(1), atk(1), heal(1)], ['hide']),
  blueslime: F('みずスライム', 'みず', ['#2a5ec0', '#4aa8f0', '#bfeaff'], ['ice'], .8, 1.0, 'core', 'jump', [multi(.5, 2), atk(1), guard(.9)], ['hide']),
  knightslime: F('ナイトスライム', 'ナイト', ['#2f8a38', '#62cf4a', '#c8ff8a'], ['guard'], 1.1, .95, 'shell', 'lunge', [guard(1.3), atk(1.3), atk(1)], ['fang', 'core']),
  goldslime: F('キンピカスライム', 'キンピカ', ['#c8861a', '#ffd23a', '#fff6b0'], ['heavy', 'guard'], 1.5, 1.0, 'core', 'jump', [guard(2.4), guard(2.4), atk(.6)], ['hide', 'shell'], { rich: 1 }),
  mushroom: F('きのこぼうや', 'きのこ', ['#8c1d2a', '#e0504e', '#fff6df'], ['poison'], .9, .9, 'hide', 'jump', [atk(1), atk(.85), guard(1.1)], ['core']),
  frog: F('どろガエル', 'ガエル', ['#2f8a46', '#74d36d', '#f4ffd0'], ['poison'], 1, .9, 'hide', 'jump', [atk(1.1), guard(1.3), multi(.65, 2)], ['fang', 'claw']),
  goblin: F('こぞうゴブリン', 'ゴブリン', ['#4f9a32', '#7cc247', '#b4ee66'], ['swift'], 1, .95, 'shell', 'lunge', [steal(1, .8), multi(.6, 2), atk(1.2)], ['fang', 'claw']),
  bat: F('ヤミコウモリ', 'コウモリ', ['#4a2a82', '#8a5bd0', '#d9c2ff'], ['swift'], 1, .95, 'wing', 'swoop', [multi(.6, 3), atk(1.2), heal(1.2)], ['fang', 'claw']),
  skeleton: F('ガイコツけんし', 'ガイコツ', ['#b8aa88', '#f2ead2', '#fffaf0'], ['heavy'], 1.15, .85, 'fang', 'lunge', [atk(1.3), multi(.7, 2), heal(1.4), guard(1.3)], ['claw', 'core']),
  fanbeast: F('ハネオウギ', 'オウギ', ['#34506e', '#4a86a8', '#ff7a3a'], ['swift', 'fire'], 1.1, .8, 'wing', 'swoop', [multi(.55, 4), guard(1), atk(1.4)], ['fang', 'hide']),
  tongue: F('ベロアーマー', 'ベロ', ['#2a7a86', '#5fd0c4', '#ff7a4a'], ['guard'], 1.5, .88, 'shell', 'spit', [guard(2), atk(1.6), multi(.8, 2)], ['hide', 'tail']),
  golem: F('いわゴーレム', 'いわ', ['#585c6c', '#9aa0ad', '#b3b9c6'], ['heavy', 'guard'], 1.45, .74, 'core', 'slam', [guard(1.8), atk(1.7), charge(), atk(3.2)], ['shell', 'fang']),
  wolf: F('ゆうれいオオカミ', 'ゆうれい', ['#3d6ec0', '#7fb0e0', '#e8f6ff'], ['ice'], 1.3, .9, 'tail', 'lunge', [multi(.85, 3), atk(1.5), guard(1.2)], ['fang', 'claw']),
  owl: F('ふくろうせんせい', 'フクロウ', ['#5b3a22', '#a8703f', '#f6e4c0'], ['heal'], 1.4, .88, 'wing', 'swoop', [atk(1.3), steal(2, .7), multi(.8, 2), heal(1.4)], ['claw', 'hide']),
  minotaur: F('ミノタウロス', 'ミノ', ['#6b2a16', '#c8603a', '#fff6dc'], ['heavy'], 1.6, .6, 'horn', 'rush', [charge(), atk(3.4), atk(1.4), guard(1.4)], ['hide', 'fang']),
  lich: F('やみのまどうし', 'まどうし', ['#22143c', '#5a3a8a', '#8fe8ff'], ['poison', 'ice'], 1.4, .72, 'core', 'cast', [steal(2, .5), guard(1.6), atk(2), heal(1.6)], ['hide', 'fang']),
  hydra: F('ヌマヒドラ', 'ヒドラ', ['#0a1220', '#26384e', '#5fe0ff'], ['poison', 'heavy'], 1.8, .7, 'fang', 'spit', [multi(.8, 3), guard(1.5), multi(1, 3)], ['hide', 'core']),
  icewolf: F('こおりオオカミ', 'ヒョウガ', ['#4a5468', '#aab4c6', '#ffffff'], ['ice', 'heavy'], 1.9, .62, 'tail', 'rush', [atk(2), multi(.9, 3), guard(2), atk(2.6)], ['fang', 'hide']),
  boar: F('ツノイノシシ', 'イノシシ', ['#4a2a18', '#9a5a30', '#f0d8b0'], ['heavy'], 1.2, .8, 'horn', 'rush', [charge(), atk(2.6), multi(.7, 2)], ['fang', 'hide']),
  bear: F('いわベア', 'ベア', ['#4a3e48', '#8a7a86', '#d8cfd6'], ['heavy', 'guard'], 1.6, .78, 'hide', 'slam', [guard(1.5), atk(1.9), atk(1.4), multi(.8, 2)], ['claw', 'fang']),
  lightcat: F('ライジンキャット', 'ライジン', ['#6a5a14', '#e8c43a', '#fff6a0'], ['shock', 'swift'], 1.2, .8, 'tail', 'bolt', [multi(.6, 3), atk(1.5), guard(1)], ['claw', 'fang']),
  firedrake: F('ひふきドレイク', 'ドレイク', ['#7a1c14', '#e0502c', '#ffd070'], ['fire'], 1.7, .62, 'tail', 'breath', [atk(1.5), multi(.8, 2), charge(), atk(3)], ['horn', 'wing']),
  frostdrake: F('こおりドレイク', 'フロスト', ['#2a5a8a', '#78b8e8', '#effaff'], ['ice', 'guard'], 1.7, .62, 'wing', 'breath', [guard(1.8), atk(1.7), multi(.9, 2), charge(), atk(3)], ['horn', 'fang']),
  dragonking: F('ほのおのりゅうおう', 'りゅうおう', ['#5a0e14', '#c8301c', '#ffd84a'], ['fire', 'heavy'], 3, .5, 'horn', 'breath', [atk(1.8), multi(.9, 3), guard(2), charge(), atk(3.6)], ['tail', 'wing'], { boss: 1 }),
  thunderbird: F('サンダーバード', 'サンダー', ['#6a5a14', '#ffd23a', '#fffbd0'], ['shock'], 1.5, .85, 'wing', 'bolt', [multi(.7, 3), guard(1.2), atk(2), charge(), atk(3)], ['claw', 'tail']),
  phoenix: F('ホウオウ', 'ホウオウ', ['#a8281c', '#ff7a2a', '#ffe27a'], ['fire', 'heal'], 2.4, .8, 'tail', 'breath', [atk(1.4), heal(1.6), multi(.8, 3), guard(1.6)], ['wing', 'core'], { boss: 1 }),
  crab: F('イワガニ', 'ガニ', ['#8a2a1c', '#e0603a', '#ffd8b0'], ['guard', 'heavy'], 1.4, .9, 'claw', 'lunge', [guard(1.8), multi(.9, 2), atk(1.5)], ['shell', 'hide']),
  spider: F('ドクグモ', 'クモ', ['#2a1a3a', '#6a3a8a', '#ff4f6a'], ['poison'], 1.1, .9, 'fang', 'spit', [multi(.6, 3), steal(1, .6), atk(1.4)], ['claw', 'core']),
  beetle: F('ツノカブト', 'カブト', ['#2a3a1a', '#5a8a2a', '#e0f08a'], ['heavy'], 1.3, .82, 'horn', 'rush', [guard(1.4), atk(2), atk(1.4)], ['shell', 'claw']),
  scorpion: F('どくバサミサソリ', 'サソリ', ['#6a3a14', '#c8782a', '#ffe0a0'], ['poison', 'swift'], 1.4, .74, 'tail', 'lunge', [multi(.7, 2), atk(1.6), steal(1, .8), atk(2.2)], ['claw', 'shell']),
  ghost: F('さまようオバケ', 'オバケ', ['#6a7aa0', '#c8d4f0', '#ffffff'], ['ice', 'swift'], .9, .85, 'core', 'cast', [multi(.5, 2), steal(1, .5), atk(1.1), guard(.9)], ['hide']),
  jelly: F('ドククラゲ', 'クラゲ', ['#7a2a8a', '#d86ae0', '#ffd0ff'], ['poison', 'heal'], 1.2, .78, 'tail', 'cast', [multi(.6, 3), guard(1.1), atk(1.3)], ['core', 'hide']),
  wisp: F('ひとだま', 'ひだま', ['#c8481c', '#ff9a2a', '#fff0a0'], ['fire'], .9, .95, 'core', 'spit', [atk(1.1), multi(.6, 2), heal(.9)], ['hide']),
  eyeball: F('メダマデーモン', 'メダマ', ['#5a1a3a', '#a83a6a', '#9fe8ff'], ['shock', 'poison'], 1.3, .8, 'core', 'beam', [charge(), atk(2.6), multi(.7, 3), guard(1.2)], ['wing', 'tail']),
  mimic: F('ミミック', 'ミミック', ['#5a3418', '#a8693a', '#ffe27a'], ['guard', 'heavy'], 1.7, .85, 'shell', 'jump', [multi(.8, 2), atk(1.8), guard(1.6), atk(2.2)], ['fang', 'hide'], { rich: 1 }),
  treant: F('ウッドマン', 'ウッド', ['#2a160a', '#8a5a30', '#8ae05a'], ['heal', 'guard'], 1.7, .65, 'hide', 'slam', [guard(1.6), atk(1.8), heal(1.6), multi(.9, 2)], ['core', 'horn']),
  weasel: F('しっぽどろぼうイタチ', 'イタチ', ['#6b3f21', '#a8693a', '#f4e3c3'], ['swift'], 2.3, .8, 'tail', 'lunge', [steal(1, 1), atk(1.3), guard(1.6), multi(.8, 2)], ['fang', 'claw'], { boss: 1 }),
  rockwyvern: F('がんりゅうガルド', 'ガルド', ['#5f3a22', '#b88458', '#e8d2a0'], ['heavy', 'fire'], 2.3, .6, 'tail', 'breath', [atk(1.6), guard(1.8), steal(1, 1.1), charge(), atk(3.2)], ['horn', 'wing'], { boss: 1 }),
  yamata: F('ヤマタのぬし', 'ヤマタ', ['#2b1a4a', '#5a3a96', '#ff5fa8'], ['fire', 'heavy', 'swift'], 2.7, .66, 'horn', 'cast', [multi(.8, 4), steal(2, 1.1), atk(2.5), guard(2), multi(1, 3)], ['wing', 'fang'], { boss: 1 }),
  wood: F('き', '', ['#6a4424', '#b8793c', '#e8c890'], [], 1, 1, 'fang', 'lunge', [], []),
};
const POOLS = [
  ['mushroom', 'slime', 'blueslime', 'ghost'],
  ['frog', 'goblin', 'wisp', 'slime'],
  ['knightslime', 'beetle', 'boar', 'bat'],
  ['skeleton', 'crab', 'spider', 'fanbeast'],
  ['weasel'],
  ['tongue', 'wolf', 'jelly', 'lightcat'],
  ['owl', 'scorpion', 'goblin', 'bear'],
  ['golem', 'minotaur', 'thunderbird', 'crab'],
  ['lich', 'treant', 'eyeball', 'spider'],
  ['rockwyvern'],
  ['hydra', 'firedrake', 'skeleton', 'lightcat'],
  ['frostdrake', 'bear', 'wolf', 'scorpion'],
  ['minotaur', 'golem', 'eyeball', 'tongue'],
  ['icewolf', 'lich', 'treant', 'thunderbird'],
  ['phoenix'],
  ['firedrake', 'hydra', 'icewolf', 'bear'],
  ['frostdrake', 'golem', 'lich', 'eyeball'],
  ['icewolf', 'firedrake', 'frostdrake', 'treant'],
  ['hydra', 'icewolf', 'minotaur', 'thunderbird'],
  ['yamata', 'dragonking']];
const TOTAL = POOLS.length;
const pick = a => a[Math.floor(Math.random() * a.length)];
// せいしつごとの バフ・デバフ行動（2かいそうめから まざる）
const TRICK = { poison: ['debuff', 'weak'], ice: ['debuff', 'weak'], fire: ['debuff', 'vul'], shock: ['debuff', 'vul'], heavy: ['buff', 'str'], swift: ['buff', 'str'], guard: ['buff', 'def'], heal: ['buff', 'def'] };
const ST_NAME = { str: 'ちから↑', def: 'まもり↑', weak: 'よわき', vul: 'もろい' };
const ST_COL = { str: '#ff9a5a', def: '#8fd0ff', weak: '#c9a8ff', vul: '#ff7a9a' };
function foeDef(id, fl) {
  const Fo = FOE[id], baseHp = 34 * (1 + .3 * fl) * Math.pow(1.055, fl), baseAtk = 6 * (1 + .16 * fl) * Math.pow(1.035, fl);
  const pat = Fo.pat.map(p => { const q = { ...p }; if (q.v != null) q.v = Math.max(1, Math.round(q.v * baseAtk)); return q; });
  if (fl >= 1) Fo.elem.slice(0, Fo.boss || fl >= 10 ? 2 : 1).forEach((el, i) => { const [t, k] = TRICK[el]; pat.splice(1 + i * 2, 0, { t, k, n: 3 }); });
  return { id, name: Fo.name, boss: Fo.boss, rich: Fo.rich, sc: Fo.sc, hp: Math.round(baseHp * Fo.hpM), pat };
}
const noSt = () => ({ str: 0, def: 0, weak: 0, vul: 0 });
// てきの こうげきりょく（バフ・デバフ込み。画面の予告にも使う）
const enemyDmg = v => Math.max(1, Math.round(v * (B.atkMul || 1) * (B.eb.weak ? .7 : 1) * (B.eb.str ? 1.3 : 1) * (B.tailCut ? .8 : 1) * (B.pb.vul ? 1.3 : 1) * (B.pb.def ? .7 : 1)));
function addSt(side, k, n) {
  const tgt = side === 'p' ? B.pb : B.eb; tgt[k] = Math.max(tgt[k], n);
  const P = side === 'p' ? { x: FOX_POS.x, y: FOX_POS.y - 170 } : { x: EN_BODY.x, y: EN_BODY.y - 150 };
  floatText(P.x, P.y, ST_NAME[k] + '！', ST_COL[k], 26); fx('ring', { x: P.x, y: P.y + 100, r0: 130, r1: 20, col: ST_COL[k], dur: .5 });
  (k === 'str' || k === 'def' ? SFX.magic : SFX.slip)();
}

// ---------------------------------------------------------------- ぶひん・ぶき・そうしょくひん
const KIND = {
  tail: { name: 'しっぽ', form: 'ムチ', noun: 'マフラー', base: { hit: 4, times: 2 }, acc: { aim: .4 } },
  fang: { name: 'きば', form: 'つるぎ', noun: 'ペンダント', base: { hit: 9 }, acc: { atk: 2 } },
  hide: { name: 'かわ', form: 'たて', noun: 'ブレスレット', base: { block: 7, hit: 2 }, acc: { block: 3 } },
  horn: { name: 'つの', form: 'ヤリ', noun: 'かんむり', base: { hit: 8, pierce: 1 }, acc: { thorns: 3 } },
  claw: { name: 'つめ', form: 'ツメ', noun: 'ゆびわ', base: { hit: 3, times: 3 }, acc: { ap: .6 } },
  wing: { name: 'はね', form: 'おうぎ', noun: 'マント', base: { hit: 4, block: 3 }, acc: { regen: 2 } },
  shell: { name: 'こうら', form: 'おおだて', noun: 'ベルト', base: { block: 11 }, acc: { maxhp: 8 } },
  core: { name: 'かくせき', form: 'つえ', noun: 'ブローチ', base: { hit: 5, heal: 3 }, acc: { uses: .7 } },
};
const ELEM = {
  fire: { burn: 2, adj: 'ひの', col: '#ff8a3a', acc: { burn: 1 } }, poison: { poison: 3, adj: 'どくの', col: '#b070ff', acc: { poison: 1 } },
  ice: { weak: 1, adj: 'こおりの', col: '#8fe0ff', acc: { block: 2 } }, heavy: { hitMul: 1.3, str: 1, adj: 'おもい', col: '#ffd070', acc: { atk: 2 } },
  guard: { block: 5, def: 1, adj: 'かたい', col: '#bfe6ff', acc: { block: 2 } }, heal: { heal: 4, adj: 'いやしの', col: '#8dff9e', acc: { regen: 1 } },
  swift: { swift: 1, adj: 'はやい', col: '#7dffc8', acc: { ap: .4 } }, shock: { pierce: 1, hit: 2, vul: 1, adj: 'いなずまの', col: '#fff060', acc: { thorns: 2 } },
};
const NUM = ['hit', 'burn', 'poison', 'block', 'heal'];
const ELEM_NAME = { fire: 'ひ', ice: 'こおり', poison: 'どく', shock: 'かみなり', swift: 'かぜ', heavy: 'つち', guard: 'まもり', heal: 'いやし' };
const WEAKTO = { fire: 'ice', ice: 'fire', poison: 'fire', shock: 'heavy', heavy: 'swift', guard: 'shock', heal: 'poison', swift: 'shock' };
const weakOf = id => WEAKTO[FOE[id].elem[0]] || null;
const affinity = (el, id) => !el ? 1 : el === weakOf(id) ? 1.5 : FOE[id].elem.includes(el) ? .6 : 1;
const partName = p => FOE[p.foe].short + 'の' + KIND[p.kind].name;
const elemCol = foe => { const k = FOE[foe].elem[0]; return k ? ELEM[k].col : '#fff6c0'; };
function partEff(p) {
  const K = KIND[p.kind], Fo = FOE[p.foe];
  const e = { hit: K.base.hit || 0, times: K.base.times || 1, burn: 0, poison: 0, weak: 0, block: K.base.block || 0, heal: K.base.heal || 0, pierce: K.base.pierce || 0, str: 0, def: 0, vul: 0 };
  for (const k of Fo.elem) {
    const E = ELEM[k];
    if (E.burn) e.burn += E.burn; if (E.poison) e.poison += E.poison; if (E.weak) e.weak = 1; if (E.str) e.str = 1; if (E.def) e.def = 1; if (E.vul) e.vul = 1; if (E.block) e.block += E.block; if (E.heal) e.heal += E.heal;
    if (E.hitMul) e.hit *= E.hitMul; if (E.pierce) { e.pierce = 1; e.hit += E.hit || 0; }
    if (E.swift) { if (e.hit) { if (p.kind === 'tail' || p.kind === 'claw') e.times += 1; else e.hit += 2; } else e.block += 2; }
  }
  for (const f of NUM) e[f] = Math.round(e[f] * p.pw);
  return e;
}
function effText(e) {
  const p = [];
  if (e.hit) p.push(`${e.hit}ダメージ${e.times > 1 ? '×' + e.times : ''}`);
  if (e.pierce) p.push('つらぬく');
  if (e.burn) p.push(`もえる${e.burn}`); if (e.poison) p.push(`どく${e.poison}`); if (e.weak) p.push('よわらせる'); if (e.vul) p.push('もろくする'); if (e.str) p.push('ちから↑'); if (e.def) p.push('まもり↑');
  if (e.block) p.push(`バリア${e.block}`); if (e.heal) p.push(`HP+${e.heal}`);
  return p.join(' ') || '…';
}
const sameBonus = parts => { const cnt = {}; parts.forEach(p => cnt[p.foe] = (cnt[p.foe] || 0) + 1); const mx = Math.max(...Object.values(cnt)); return mx >= 4 ? 1.3 : mx >= 3 ? 1.2 : mx === 2 ? 1.1 : 1; };
// 2つめ以降の部品は、足すほど 効き目が小さくなる
const MIX = [1, .3, .2, .15];
const firstElem = parts => { for (const p of parts) { const k = p.el || FOE[p.foe].elem[0]; if (k) return k; } return null; };
function makeWeapon(parts) {
  const m = sameBonus(parts), e = { hit: 0, times: 1, burn: 0, poison: 0, weak: 0, block: 0, heal: 0, pierce: 0, str: 0, def: 0, vul: 0 };
  parts.forEach((p, i) => { const pe = partEff(p), k = MIX[i]; if (pe.str) e.str = 1; if (pe.def) e.def = 1; if (pe.vul) e.vul = 1; for (const f of NUM) e[f] += pe[f] * k * m; if (pe.weak) e.weak = 1; if (pe.pierce) e.pierce = 1; if (i === 0) e.times = pe.times; });
  for (const f of NUM) e[f] = Math.round(e[f]);
  const b = parts[0], adj = parts[1] && FOE[parts[1].foe].elem[0] ? ELEM[FOE[parts[1].foe].elem[0]].adj : '';
  const uses = 3 + Math.min(parts.length, 3), el = firstElem(parts);
  return { type: 'weapon', parts, base: b, name: adj + (FOE[b.foe].short ? FOE[b.foe].short + 'の' : '') + KIND[b.kind].form, eff: e, max: uses, uses, m, elem: el, col: el ? ELEM[el].col : '#fff3a0' };
}
function makeAcc(parts) {
  const m = sameBonus(parts), a = {};
  const add = (o, k, pw) => { for (const f in o) a[f] = (a[f] || 0) + o[f] * pw * k * m; };
  parts.forEach((p, i) => { const k = MIX[i]; add(KIND[p.kind].acc, k, p.pw); for (const el of FOE[p.foe].elem) add(ELEM[el].acc, k * .8, p.pw); });
  for (const f in a) a[f] = (f === 'aim') ? Math.round(a[f] * 100) / 100 : Math.round(a[f]);
  const b = parts[0], adj = parts[1] && FOE[parts[1].foe].elem[0] ? ELEM[FOE[parts[1].foe].elem[0]].adj : '';
  return { type: 'acc', parts, base: b, name: adj + (FOE[b.foe].short ? FOE[b.foe].short + 'の' : '') + KIND[b.kind].noun, pas: a, m };
}
const PAS_NAME = { atk: 'こうげき', block: 'まいターン バリア', regen: 'まいターン HPかいふく', maxhp: 'さいだいHP', thorns: 'うけると はんげき', aim: 'ぶいこわし', ap: 'さいしょのAP', uses: 'ぶきの かいすう', burn: 'こうげきで もえる', poison: 'こうげきで どく' };
function accText(a) { const p = []; for (const f in a.pas) { const v = a.pas[f]; if (!v) continue; p.push(`${PAS_NAME[f]}${f === 'aim' ? '+' + Math.round(v * 100) + '%' : '+' + v}`); } return p.join(' ／ ') || '…'; }
const itemText = it => it.type === 'acc' ? accText(it) : effText(it.eff);
const wood = (kind, el) => ({ foe: 'wood', kind, pw: 1, id: 0, el });
function starterRack() { return [makeWeapon([wood('fang', 'fire')]), makeWeapon([wood('tail', 'ice')]), makeWeapon([wood('hide', 'heavy')])]; }
function accSum() { const s = { atk: 0, block: 0, regen: 0, maxhp: 0, thorns: 0, aim: 0, ap: 0, uses: 0, burn: 0, poison: 0 }; if (G) G.accs.forEach(a => { if (a) for (const f in a.pas) s[f] += a.pas[f]; }); s.ap = Math.round(s.ap); s.uses = Math.round(s.uses); return s; }
function recalc() { const n = G.baseMax + accSum().maxhp, d = n - G.maxHp; G.maxHp = n; if (d > 0) G.hp += d; G.hp = clamp(G.hp, 1, G.maxHp); }

// ---------------------------------------------------------------- 音（ぜんぶブラウザの中で合成）
let AC = null, muted = false, MG = null;
try { muted = localStorage.getItem('shippoClaw.mute') === '1'; } catch (e) { }
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); MG = AC.createGain(); MG.gain.value = .55; MG.connect(AC.destination); } catch (e) { } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d = .12, type = 'square', v = .05, slide = 0, delay = 0, dest) {
  if (muted) return; const a = ac(); if (!a) return; const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(dest || a.destination); o.start(t); o.stop(t + d + .03);
}
function noise(d = .1, v = .06, f = 1200, delay = 0, type = 'lowpass') {
  if (muted) return; const a = ac(); if (!a) return; const t = a.currentTime + delay, n = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = buf; fl.type = type; fl.frequency.value = f; g.gain.value = v;
  s.connect(fl); fl.connect(g); g.connect(a.destination); s.start(t);
}
const SFX = {
  tick: () => tone(660, .04, 'square', .02),
  swing: () => { noise(.12, .05, 2400, 0, 'bandpass'); tone(300, .12, 'sawtooth', .03, 500); },
  whip: () => { noise(.1, .07, 5000, 0, 'highpass'); tone(1400, .1, 'sawtooth', .03, -1000); },
  slip: () => tone(520, .22, 'triangle', .05, -380),
  hit: () => { noise(.14, .09, 1800); tone(150, .14, 'square', .06, -90); },
  big: () => { noise(.3, .13, 1200); tone(90, .3, 'sawtooth', .09, -50); tone(60, .4, 'sine', .12, -20); },
  slash: () => { noise(.18, .1, 6000, 0, 'highpass'); tone(1800, .14, 'sawtooth', .04, -1400); },
  cut: () => { noise(.25, .12, 4000); tone(880, .2, 'sawtooth', .06, -600); tone(1200, .15, 'square', .05, -800, .08); },
  block: () => { tone(880, .08, 'triangle', .05); tone(1320, .1, 'triangle', .04, 0, .06); },
  heal: () => { [660, 880, 1180].forEach((f, i) => tone(f, .16, 'sine', .05, 0, i * .07)); },
  burn: () => { noise(.3, .07, 3200); tone(200, .3, 'sawtooth', .03, 300); },
  poison: () => { tone(220, .25, 'sawtooth', .04, 140); tone(330, .2, 'sine', .03, -100, .08); },
  ice: () => { [1800, 2400, 3000, 3600].forEach((f, i) => tone(f, .22, 'triangle', .035, -500, i * .04)); noise(.3, .05, 5000, .05, 'highpass'); },
  wind: () => { noise(.6, .08, 900, 0, 'bandpass'); tone(300, .6, 'sine', .03, 500); },
  zap: () => { noise(.22, .12, 7000, 0, 'highpass'); tone(90, .25, 'sawtooth', .07, 900); },
  fire: () => { noise(.5, .12, 1800); tone(110, .5, 'sawtooth', .05, 160); },
  magic: () => { [500, 700, 990, 1400].forEach((f, i) => tone(f, .2, 'sine', .04, 200, i * .05)); },
  roar: () => { noise(.7, .14, 500); tone(80, .7, 'sawtooth', .1, 60); tone(120, .6, 'square', .05, -60, .05); },
  warn: () => { tone(440, .12, 'square', .05); tone(440, .12, 'square', .05, 0, .2); },
  hurt: () => { noise(.2, .12, 700); tone(110, .22, 'square', .08, -60); },
  coin: () => { tone(988, .08, 'square', .04); tone(1318, .18, 'square', .04, 0, .07); },
  anvil: () => { noise(.08, .1, 6000, 0, 'highpass'); tone(1760, .25, 'triangle', .07, -200); tone(2640, .18, 'sine', .04, 0, .01); tone(110, .12, 'square', .06, -50); },
  win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .22, 'triangle', .06, 0, i * .1)); },
  lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, .3, 'triangle', .06, 0, i * .17)); },
  set: () => { [784, 988, 1318, 1568].forEach((f, i) => tone(f, .14, 'square', .045, 0, i * .06)); },
  boss: () => { tone(55, 1.2, 'sawtooth', .1, 20); tone(82, 1.2, 'square', .05, 10); noise(.8, .08, 400); },
};
const ELEM_SFX = { fire: 'fire', poison: 'poison', ice: 'ice', shock: 'zap', swift: 'wind', heal: 'heal', guard: 'block', heavy: 'big' };
// BGM：コード進行に、ベース・アルペジオ・メロディ・ドラムを重ねてループ（ぜんぶ合成）
const mid = n => 440 * Math.pow(2, (n - 69) / 12);
const SC = { min: [0, 2, 3, 5, 7, 8, 10], maj: [0, 2, 4, 5, 7, 9, 11] };
const TRACKS = {
  title: { bpm: 96, root: 57, sc: 'min', lead: 'tri', prog: [0, 5, 2, 6], mel: [[4, -1, 2, -1, 3, 2, 1, -1], [3, -1, 5, -1, 4, 3, 2, -1], [2, 4, 7, -1, 6, 4, 2, -1], [1, -1, 3, 2, 1, -1, 0, -1]], drum: 0 },
  battle: { bpm: 138, root: 50, sc: 'min', lead: 'sq', prog: [0, 5, 2, 6], mel: [[7, 7, 6, 4, 7, 6, 4, 3], [5, 5, 4, 2, 5, 4, 2, 1], [4, 4, 5, 7, 9, 7, 5, 4], [6, 4, 3, 4, 6, 7, 6, -1]], drum: 1 },
  boss: { bpm: 156, root: 52, sc: 'min', lead: 'saw', prog: [0, 0, 5, 6], mel: [[7, -1, 7, 8, 7, -1, 4, 5], [7, -1, 7, 9, 8, -1, 5, 4], [8, 8, 7, 5, 7, 8, 9, 7], [10, 9, 8, 7, 8, 7, 5, 4]], drum: 2 },
  shop: { bpm: 84, root: 60, sc: 'maj', lead: 'tri', prog: [0, 5, 3, 4], mel: [[4, -1, 2, 4, 5, -1, 4, 2], [5, -1, 3, 5, 7, -1, 5, 3], [3, -1, 5, 3, 2, -1, 1, 2], [4, 2, 0, 2, 4, -1, -1, -1]], drum: 3 },
};
const Music = {
  name: '', step: 0, next: 0, timer: 0,
  play(n) { if (this.name === n && this.timer) return; this.stop(); this.name = n; const a = ac(); if (!a || !TRACKS[n]) return; this.step = 0; this.next = a.currentTime + .08; this.timer = setInterval(() => this.tick(), 40); },
  stop() { clearInterval(this.timer); this.timer = 0; this.name = ''; },
  note(f, t, d, type, v) { const a = AC; if (!a || muted) return; const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(MG); o.start(t); o.stop(t + d + .03); },
  hit(t, kind) { const a = AC; if (!a || muted) return; if (kind === 'k') { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .12); g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(g); g.connect(MG); o.start(t); o.stop(t + .2); return; }
    const n = Math.floor(a.sampleRate * (kind === 's' ? .12 : .04)), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = buf; fl.type = 'highpass'; fl.frequency.value = kind === 's' ? 1800 : 7000; g.gain.value = kind === 's' ? .09 : .035; s.connect(fl); fl.connect(g); g.connect(MG); s.start(t); },
  tick() {
    const a = AC; if (!a) return; const T = TRACKS[this.name]; if (!T) return;
    const dur = 60 / T.bpm / 2;
    while (this.next < a.currentTime + .25) {
      const s = this.step, bar = Math.floor(s / 8) % 4, k = s % 8, t = this.next, sc = SC[T.sc];
      const deg = d => { const o = Math.floor(d / 7), i = ((d % 7) + 7) % 7; return T.root + sc[i] + o * 12; };
      const r = T.prog[bar], chord = [r, r + 2, r + 4];
      if (k % 4 === 0 || (T.drum >= 1 && k % 2 === 0)) this.note(mid(deg(r) - 12), t, dur * (T.drum >= 2 ? 1.6 : 3.2), 'triangle', T.drum >= 1 ? .13 : .1);
      const ar = chord[[0, 1, 2, 1, 0, 1, 2, 1][k] % 3]; this.note(mid(deg(ar) + 12), t, dur * 1.1, T.lead === 'saw' ? 'square' : 'sine', T.drum ? .028 : .035);
      const m = T.mel[bar][k]; if (m >= 0) this.note(mid(deg(m) + 12), t, dur * 1.7, T.lead === 'saw' ? 'sawtooth' : T.lead === 'sq' ? 'square' : 'triangle', T.lead === 'saw' ? .045 : T.lead === 'sq' ? .04 : .06);
      if (T.drum === 1 || T.drum === 2) { if (k === 0 || k === 4 || (T.drum === 2 && k === 6)) this.hit(t, 'k'); if (k === 2 || k === 6) this.hit(t, 's'); this.hit(t, 'h'); }
      else if (T.drum === 3 && k % 4 === 2) this.hit(t, 'h');
      this.next += dur; this.step++;
    }
  },
};

// ---------------------------------------------------------------- 状態
let mode = 'title', time = 0, shake = 0, G = null, B = null, uid = 0;
let projs = [], parts = [], floats = [], timers = [], buttons = [], banner = null, fxs = [], shots = [];
let best = 0;
try { best = +localStorage.getItem('shippoClaw.best') || 0; } catch (e) { }
const ptr = { x: 0, y: 0, type: 'mouse', down: false, inside: false };
const later = (s, fn) => timers.push({ t: s, fn });
const rand = (a, b) => a + Math.random() * (b - a);
const ease = t => t * t * (3 - 2 * t);

function newRun() {
  G = { floor: 0, hp: 60, maxHp: 60, baseMax: 60, block: 0, apPer: 3, kills: 0, gold: 14, rack: starterRack(), accs: [null, null], parts: [],
    foes: POOLS.map((p, i) => { if (p.length > 2) { if (i >= 1 && i <= 8 && Math.random() < .12) return 'goldslime'; if (i >= 10 && Math.random() < .12) return 'mimic'; } return pick(p); }) };
}

// ---------------------------------------------------------------- 場のようす（まわりの背景も変わる）
// ひえる・あつくなる・どくのきり…。いきおいは時間でうすれ、てきのせいしつで ゆるくのこる。
const ENV = { ice: { tint: '#3a8cff', frost: 1 }, fire: { tint: '#ff6a1a', heat: 1 }, poison: { tint: '#8a2ab0', spore: 1 }, shock: { tint: '#fff27a', bright: 1 }, heal: { tint: '#5aff9a', spore: 1 }, swift: { tint: '#7dffc8', wind: 1 }, heavy: { tint: '#6a4a2a', dust: 1 }, guard: { tint: '#9fd8ff' } };
const env = { kind: null, a: 0, kind2: null, a2: 0 };
function setEnv(k, amt) { if (!ENV[k]) return; if (env.kind === k) env.a = Math.max(env.a, amt); else { env.kind2 = env.kind; env.a2 = env.a; env.kind = k; env.a = amt; } }
function baseEnv() { if (!B || mode !== 'play') return [null, 0]; const el = FOE[B.def.id].elem[0]; return [ENV[el] ? el : null, B.def.boss ? .14 : .08]; }

// ---------------------------------------------------------------- 演出(エフェクト)
function fx(k, o) { fxs.push({ k, t: 0, dur: .4, col: '#ffe27a', seed: Math.random() * 100, ...o }); }
function flash(col, a = .4, dur = .3) { fx('flash', { col, a, dur }); }
function impactFx(x, y, col, big = 1) { fx('burst', { x, y, col, s: big, dur: .5 }); fx('ring', { x, y, r0: 10, r1: 120 * big, col, dur: .4 }); }
// せいしつごとの まほうエフェクト：こおりのトゲ／うずまく風／まわる光の輪／もえる炎／どくの炎／いなずま
function elemFx(el, x, gy, big = 1, tag = 'e') {
  const col = ELEM[el] ? ELEM[el].col : '#fff';
  switch (el) {
    case 'ice': fx('icespike', { x, y: gy, s: big, dur: 1.0, col }); setEnv('ice', .9 * big); SFX.ice(); break;
    case 'fire': fx('flames', { x, y: gy, s: big, dur: .8, col: '#ff8a3a', col2: '#ffe27a' }); setEnv('fire', .9 * big); SFX.burn(); break;
    case 'poison': fx('flames', { x, y: gy, s: big, dur: .9, col: '#7a3ae0', col2: '#e0b8ff', purple: 1 }); setEnv('poison', .9 * big); SFX.poison(); break;
    case 'shock': fx('bolt', { x, y: gy - 60, col: '#fff7a0', dur: .4 }); fx('bolt', { x: x + 50, y: gy - 20, col: '#fff7a0', dur: .35 }); setEnv('shock', .9); SFX.zap(); break;
    case 'swift': fx('tornado', { x, y: gy, s: big, dur: .9, col }); setEnv('swift', .8); SFX.wind(); break;
    case 'heal': fx('orbit', { x, y: gy - 70, s: big * .8, dur: .8, col }); setEnv('heal', .6); break;
    case 'guard': fx('orbit', { x, y: gy - 70, s: big * .8, dur: .7, col }); setEnv('guard', .4); break;
    case 'heavy': fx('ring', { x, y: gy, r0: 10, r1: 240, col, dur: .6, flat: 1 }); setEnv('heavy', .8); shake = Math.max(shake, 8); break;
    default: break;
  }
}
const FORM_OF = { fang: 'sword', tail: 'whip', hide: 'bash', shell: 'bash', horn: 'spear', claw: 'claw', wing: 'fan', core: 'magic' };
function weaponFx(form, col, i = 0, elem = null) {
  const x = EN_BODY.x + rand(-30, 30), y = EN_BODY.y + rand(-30, 30);
  switch (form) {
    case 'sword': fx('slash', { x, y, ang: rand(-.9, -.5) + i * .9, L: 150, col, dur: .35 }); SFX.slash(); break;
    case 'whip': fx('slash', { x, y, ang: -.2 + (i % 2 ? .5 : -.5), L: 190, col, dur: .3, thin: 1 }); SFX.whip(); break;
    case 'claw': for (let k = -1; k <= 1; k++) fx('slash', { x: x + k * 26, y: y + k * 8, ang: -.8, L: 120, col, dur: .35, thin: 1 }); SFX.slash(); break;
    case 'spear': fx('beam', { x: x - 260, y, x1: x + 80, y1: y, w: 26, col, dur: .3 }); SFX.hit(); break;
    case 'fan': fx('slash', { x, y, ang: -1.1, L: 190, col, dur: .4 }); fx('wide', { y: y, h: 40, col, dur: .35, dir: 1 }); SFX.whip(); break;
    case 'magic': fx('orbit', { x, y, s: 1, dur: .6, col }); fx('bolt', { x, y, col, dur: .3 }); SFX.magic(); break;
    default: break;
  }
  impactFx(x, y, col, form === 'bash' ? 1.2 : 1);
  if (elem && i === 0) elemFx(elem, EN_BODY.x, ENEMY_POS.y, 1);
}
function enemyFx(st, col, elem) {
  const fx0 = FOX_POS.x, fy = FOX_POS.y - 70;
  switch (st) {
    case 'lunge': fx('jaws', { x: fx0 + 10, y: fy, col, dur: .55 }); for (let k = -1; k <= 1; k++) fx('slash', { x: fx0 + k * 24, y: fy + k * 10, ang: .8, L: 130, col, dur: .35, thin: 1 }); fx('wide', { y: fy, h: 30, col: '#ffffff', dur: .3, dir: -1 }); SFX.slash(); break;
    case 'swoop': fx('wide', { y: fy - 20, h: 70, col, dur: .45, dir: -1 }); fx('slash', { x: fx0, y: fy, ang: .3, L: 220, col, dur: .4 }); SFX.slash(); break;
    case 'rush': case 'slam': fx('wide', { y: FOX_POS.y, h: 36, col: '#ffe9a0', dur: .5, dir: -1 }); fx('ring', { x: fx0, y: FOX_POS.y, r0: 10, r1: 260, col, dur: .5, flat: 1 }); flash('#ffffff', .3, .25); shake = Math.max(shake, 16); SFX.big(); break;
    case 'jump': fx('ring', { x: fx0, y: FOX_POS.y, r0: 10, r1: 160, col, dur: .4, flat: 1 }); SFX.hit(); break;
    case 'bolt': fx('bolt', { x: fx0, y: fy, col: '#fff7a0', dur: .45 }); fx('bolt', { x: fx0 + 60, y: fy + 30, col: '#fff7a0', dur: .4 }); flash('#fffbd0', .55, .3); SFX.zap(); break;
    case 'cast': fx('orbit', { x: fx0, y: fy, s: 1.3, dur: .7, col }); fx('burst', { x: fx0, y: fy, col, s: 1.2, dur: .5 }); flash(col, .22, .3); SFX.magic(); break;
    case 'spit': fx('burst', { x: fx0, y: fy, col, s: 1, dur: .4 }); for (let i = 0; i < 12; i++) parts.push({ x: fx0, y: fy, vx: rand(-200, 200), vy: rand(-240, 40), life: .6, max: .6, col, r: rand(3, 7) }); SFX.poison(); break;
    case 'breath': fx('wide', { y: fy, h: 110, col, dur: .6, dir: -1 }); flash(col, .3, .4); for (let i = 0; i < 24; i++) parts.push({ x: fx0 + rand(-30, 30), y: fy + rand(-40, 40), vx: rand(-120, 200), vy: rand(-200, 60), life: .7, max: .7, col, r: rand(4, 10) }); shake = Math.max(shake, 10); SFX.fire(); break;
    case 'beam': fx('flash', { col, a: .35, dur: .35 }); fx('burst', { x: fx0, y: fy, col, s: 1.4, dur: .5 }); SFX.zap(); break;
    default: break;
  }
  if (elem) elemFx(elem, fx0, FOX_POS.y, 1);
}

// ---------------------------------------------------------------- 戦闘
// 何体かと戦う かいそう（値は てきの数）
const COUNTS = { 1: 2, 3: 2, 6: 2, 8: 3, 11: 2, 13: 3, 16: 3, 18: 3 };
const SPOTS = [[700], [598, 816], [530, 686, 838]];
// B には「ねらっている てき」の値を入れておく。えらびなおすときに入れかえる
const FIELDS = ['def', 'hp', 'maxhp', 'shown', 'block', 'burn', 'poison', 'eb', 'idx', 'intent', 'hitT', 'mot', 'dead', 'deadT', 'intro', 'brk', 'tail', 'tailMax', 'tailCut', 'tailShown', 'aim', 'x', 'mul', 'slot', 'ab', 'form', 'stacks', 'atkMul', 'risen', 'safe', 'shove', 'horns', 'lightAt'];
const saveFoe = () => { for (const k of FIELDS) B.foes[B.cur][k] = B[k]; };
function placeFoe() { ENEMY_POS.x = EN_BODY.x = B.x; EN_BODY.y = 412 - 112 * (.4 + .6 * B.mul); }
function select(i) { if (i === B.cur) return; saveFoe(); for (const k of FIELDS) B[k] = B.foes[i][k]; B.cur = i; placeFoe(); }
const foeView = i => i === B.cur ? B : B.foes[i];
const living = () => B.foes.map((f, i) => foeView(i).dead ? -1 : i).filter(i => i >= 0);
function cycleTarget() { if (!B || B.phase !== 'idle') return; const L = living(); if (L.length < 2) return; select(L[(L.indexOf(B.cur) + 1) % L.length]); SFX.tick(); }
function startBattle() {
  const A = accSum(), main = G.foes[G.floor], boss = !!FOE[main].boss, n = boss ? 1 : (COUNTS[G.floor] || 1), pool = POOLS[G.floor];
  const foes = [];
  for (let i = 0; i < n; i++) {
    const id = i === 0 ? main : pick(pool), def = foeDef(id, G.floor);
    if (n > 1) { const k = n === 2 ? .62 : .48; def.hp = Math.round(def.hp * k); def.pat.forEach(q => { if (q.v != null && q.t !== 'heal') q.v = Math.max(1, Math.round(q.v * (n === 2 ? .6 : .46))); }); }
    const tm = Math.round(def.hp * .3);
    foes.push({ ...abInit(id), def, hp: def.hp, maxhp: def.hp, shown: def.hp, block: 0, burn: 0, poison: 0, eb: noSt(), idx: i, intent: def.pat[i % def.pat.length], hitT: 0, mot: null, dead: false, deadT: 0, intro: 1 + i * .25, brk: FOE[id].brk, tail: tm, tailMax: tm, tailCut: false, tailShown: tm, aim: 'body', x: SPOTS[n - 1][i], mul: [1, .8, .64][n - 1], slot: i });
  }
  B = { ...foes[0], foes, cur: 0, won: [], gold: 0, cut: false, pb: noSt(), locked: [], ap: G.apPer + A.ap, phase: 'intro', turn: 1, foxMood: 'idle', foxT: 0, act: null };
  placeFoe();
  G.block = A.block; projs = []; timers = []; shots = []; fxs = []; env.a = 0; env.a2 = 0; G.rack.forEach(w => { if (w) { w.cap = w.max + A.uses; w.uses = w.cap; } });
  mode = 'play'; hideOverlay();
  const def = B.def;
  if (def.boss) { setBanner('ボス とうじょう！', def.name, 2.2); SFX.boss(); flash('#000000', .6, .8); shake = 14; Music.play('boss'); } else { setBanner(`${G.floor + 1}かいそう`, n > 1 ? `てきが ${n}たい！` : def.name, 1.8); SFX.roar(); Music.play('battle'); }
  later(1.5, () => { if (B && B.phase === 'intro') B.phase = 'idle'; });
}
const canAct = () => B && B.phase === 'idle' && B.ap > 0;

function useWeapon(i) {
  const w = G && G.rack[i]; if (!canAct() || !w || w.uses <= 0 || B.locked.includes(i)) return;
  B.ap--; B.phase = 'resolve'; w.uses--;
  const e = w.eff, toEnemy = e.hit || e.burn || e.poison || e.weak || e.vul;
  startAct(w, { T: e, aim: B.aim, form: FORM_OF[w.base.kind], col: w.col, elem: w.elem, el: w.elem }, toEnemy, e.times);
}
function startAct(w, p, toEnemy, times) {
  const S = actSpec(w, toEnemy, times), dx = toEnemy && S.type !== 'magic' ? Math.max(0, B.x - FOX_POS.x - 84 - 130 * B.mul) : 0;
  B.act = { t: 0, ...S, w, dx, col: p.col }; B.brace = null;
  if (S.type === 'brace' || S.type === 'shield') { B.braceW = w; later(.2, () => SFX.block()); }
  if (S.type !== 'brace') later(S.hit - .3, () => SFX.swing());
  later(S.hit, () => { landEff(p); if (S.type === 'shield' && B) { B.shove = 1; fx('wide', { y: FOX_POS.y - 70, h: 50, col: '#bfefff', dur: .5, dir: 1 }); shake = Math.max(shake, 12); SFX.big(); } });
  if (S.type === 'brace' || S.type === 'shield') later(S.dur, () => { if (B && G.block > 0) B.brace = w; });
  settle(S.dur + .05);
}
// いまの キツネの ようす（よこ位置・高さ・立ち具合・うでの角度）
function foxPose() {
  if (B.act) return actPose(B.act);
  if (B.brace && G.block > 0 && B.foxMood !== 'happy') return bracePose(B.brace, time);
  return { x: 0, y: 0 };
}
let guardW = null;
const GUARD_W = () => guardW || (guardW = makeWeapon([wood('hide', 'heavy')]));
function basic(kind) {
  if (!canAct()) return; B.ap--; B.phase = 'resolve';
  const fl = G.floor;
  if (kind === 'punch') { startAct(null, { T: { hit: 3 + fl, times: 1, burn: 0, poison: 0, weak: 0, block: 0, heal: 0, pierce: 0, str: 0, def: 0, vul: 0 }, aim: B.aim, form: 'claw', col: '#d8fff0', elem: null, el: 'swift' }, true, 1); }
  else { const v = 5 + fl; startAct(G.rack.find(isShield) || GUARD_W(), { T: { hit: 0, times: 1, burn: 0, poison: 0, weak: 0, block: 0, heal: 0, pierce: 0, str: 0, def: 0, vul: 0 }, form: 'bash', col: '#8fd0ff' }, false, 1); G.block += v; floatText(FOX_POS.x, FOX_POS.y - 130, `バリア +${v}`, '#9fd8ff'); SFX.block(); burst(FOX_POS.x, FOX_POS.y - 60, '#8fd0ff', 10); fx('shield', { x: FOX_POS.x + 70, y: FOX_POS.y - 80, dur: 1 }); }
}
function settle(sec) {
  later(sec, () => { if (!B || B.phase !== 'resolve') return; const L = living(); if (!L.length) return; if (B.dead) select(L[0]); B.phase = 'idle'; if (B.ap <= 0) later(.35, endTurn); });
}
function landEff(p) {
  if (!B || B.dead) return;
  const e = p.T, A = accSum();
  if (e.hit) { for (let i = 0; i < e.times; i++) later(i * .3, () => { if (!B.dead) { weaponFx(p.form, p.col, i, p.elem); hitEnemy(e.hit + A.atk, { big: e.hit + A.atk >= 14, aim: p.aim, pierce: e.pierce, col: p.col, el: p.el }); } }); }
  const d = .3 * (e.times - 1) + .05;
  const bn = e.burn + (e.hit ? A.burn : 0), po = e.poison + (e.hit ? A.poison : 0);
  if (bn) later(d, () => { if (B.dead) return; B.burn += bn; floatText(EN_BODY.x + 40, EN_BODY.y - 130, `もえる ${B.burn}`, '#ffb040'); SFX.burn(); burst(EN_BODY.x, EN_BODY.y, '#ff9a3a', 14); if (!e.hit) elemFx('fire', EN_BODY.x, ENEMY_POS.y); });
  if (po) { B.poison += po; floatText(EN_BODY.x + 40, EN_BODY.y - 100, `どく ${B.poison}`, '#c98bff'); SFX.poison(); burst(EN_BODY.x, EN_BODY.y, '#a05ae0', 12); if (!e.hit) elemFx('poison', EN_BODY.x, ENEMY_POS.y); }
  if (e.weak) { addSt('e', 'weak', 1); if (!e.hit) elemFx('ice', EN_BODY.x, ENEMY_POS.y); }
  if (e.vul) addSt('e', 'vul', 2);
  if (e.str) addSt('p', 'str', 2);
  if (e.def) addSt('p', 'def', 2);
  if (e.block) { G.block += e.block; floatText(FOX_POS.x, FOX_POS.y - 140, `バリア +${e.block}`, '#9fd8ff'); SFX.block(); burst(FOX_POS.x, FOX_POS.y - 60, '#8fd0ff', 10); fx('shield', { x: FOX_POS.x + 70, y: FOX_POS.y - 80, dur: 1 }); }
  if (e.heal) { G.hp = Math.min(G.maxHp, G.hp + e.heal); floatText(FOX_POS.x + 20, FOX_POS.y - 160, `+${e.heal}`, '#8dff9e'); SFX.heal(); burst(FOX_POS.x, FOX_POS.y - 60, '#8dff9e', 12); B.foxMood = 'happy'; B.foxT = .6; fx('orbit', { x: FOX_POS.x, y: FOX_POS.y - 70, s: .8, dur: .7, col: '#8dff9e' }); }
}
function hitEnemy(n, o = {}) {
  if (!B || B.dead || time < B.safe) return;
  const aim = o.aim || 'body'; let body = n, tl = 0;
  if (!o.fixed && !B.tailCut) { if (aim === 'tail') { tl = n; body = Math.round(n * .4); } else tl = Math.round(n * .25); }
  if (tl) tl = Math.round(tl * (1 + accSum().aim));
  if (o.noPart) tl = 0;
  const af = o.fixed ? 1 : affinity(o.el, B.def.id);
  if (af !== 1) floatText(EN_BODY.x, EN_BODY.y - 150, af > 1 ? 'こうか ばつぐん！' : 'いまひとつ…', af > 1 ? '#ffe27a' : '#b8c0d0', af > 1 ? 26 : 20);
  if (!o.fixed) body = Math.max(1, Math.round(body * af * (B.pb.str ? 1.3 : 1) * (B.pb.weak ? .75 : 1) * (B.eb.vul ? 1.3 : 1) * (B.eb.def ? .75 : 1)));
  body = abHit(body, o); if (body <= 0) return;
  let ab = 0; if (!o.pierce && B.block > 0) { ab = Math.min(B.block, body); B.block -= ab; body -= ab; }
  if (ab) { floatText(EN_BODY.x - 50, EN_BODY.y - 100, `ガード -${ab}`, '#9fd8ff'); SFX.block(); }
  if (body > 0) {
    B.hp = Math.max(0, B.hp - body); B.hitT = .28;
    floatText(EN_BODY.x + rand(-30, 30), EN_BODY.y - 110 + rand(-14, 14), `${body}`, o.fixed ? o.col : '#fff', o.big ? 44 : 30);
    burst(EN_BODY.x, EN_BODY.y, o.col || '#fff3a0', o.big ? 18 : 9);
    (o.big ? SFX.big : SFX.hit)(); shake = Math.max(shake, o.big ? 11 : 5);
    if (o.big) { flash('#ffffff', .25, .2); fx('wide', { y: EN_BODY.y, h: 60, col: o.col || '#ffe27a', dur: .35, dir: 1 }); }
  }
  if (tl > 0 && !B.tailCut) {
    B.tail = Math.max(0, B.tail - tl);
    if (aim === 'tail') floatText(EN_BODY.x + 70, EN_BODY.y + 20, `${KIND[B.brk].name} -${tl}`, '#ffd36b', 18);
    if (B.tail <= 0) {
      B.tailCut = true; shake = 16; SFX.cut(); flash('#ffffff', .5, .3);
      floatText(EN_BODY.x, EN_BODY.y - 170, `${KIND[B.brk].name}を こわした！`, '#ffe27a', 34); setBanner(`${KIND[B.brk].name} はかい！`, 'こうげきが よわくなる ／ ぶいが てにはいる', 1.6);
      parts.push({ x: EN_BODY.x + 90, y: EN_BODY.y + 20, vx: 220, vy: -300, life: 1, max: 1, tail: B.def.id, kind: B.brk, r: 0 });
      impactFx(EN_BODY.x + 60, EN_BODY.y, '#ffe27a', 1.6);
      for (let i = 0; i < 20; i++) parts.push({ x: EN_BODY.x + 90, y: EN_BODY.y + 20, vx: rand(-200, 260), vy: rand(-300, 0), life: .8, max: .8, col: '#ffe27a', r: rand(2, 5), star: 1 });
    }
  }
  if (B.hp <= 0) killEnemy(); else abAfterHit();
}
function killEnemy() {
  if (B.dead || tryRise()) return;
  B.dead = true; B.deadT = 0; G.kills++; SFX.win(); shake = 16;
  B.won.push(...rollDrops()); B.cut = B.cut || B.tailCut; B.gold += Math.round((6 + 3 * G.floor) * (B.def.boss ? 3 : B.def.rich ? 4 : 1) / (B.foes.length > 1 ? 1.7 : 1));
  flash('#ffffff', .6, .5); fx('ring', { x: EN_BODY.x, y: EN_BODY.y, r0: 20, r1: 340, col: '#fff6c0', dur: .8 }); fx('burst', { x: EN_BODY.x, y: EN_BODY.y, col: '#ffe27a', s: 2.2, dur: .8 });
  for (let i = 0; i < 50; i++) parts.push({ x: EN_BODY.x + rand(-60, 60), y: EN_BODY.y + rand(-90, 90), vx: rand(-260, 260), vy: rand(-380, -60), life: 1.4, max: 1.4, col: pick(['#ffe27a', '#fff', '#ff9ac0', '#8fe8ff']), r: rand(3, 6), star: 1 });
  floatText(EN_BODY.x, EN_BODY.y - 160, 'たおした！', '#ffe27a', 38);
  if (living().length) return;
  B.phase = 'dead'; timers = []; shots = []; B.locked = [];
  later(1.9, afterWin);
}
function rollDrops() {
  const d = B.def, Fo = FOE[d.id], pw = 1 + .14 * G.floor + (d.rich ? .5 : 0), out = [];
  const mkp = k => ({ foe: d.id, kind: k, pw, id: ++uid, fresh: 1 });
  if (B.tailCut || d.boss || d.rich || Math.random() < .3) out.push(mkp(Fo.brk));
  for (const k of Fo.extra) if (d.boss || d.rich || Math.random() < .6) out.push(mkp(k));
  if (!out.length) out.push(mkp(pick(Fo.extra)));
  if (d.boss || d.rich) out.push(mkp(pick([Fo.brk, ...Fo.extra])));
  return out;
}
function afterWin() {
  const boss = B.foes.some((f, i) => foeView(i).def.boss), drops = B.won, cut = B.cut, gold = B.gold; G.gold += gold;
  G.baseMax += 2; recalc(); G.hp = Math.min(G.maxHp, G.hp + (boss ? 30 : 10 + G.floor)); if (boss) { G.baseMax += 10; recalc(); G.hp = Math.min(G.maxHp, G.hp + 10); }
  G.floor++; best = Math.max(best, G.floor); saveBest();
  if (G.floor >= TOTAL) { mode = 'win'; showWin(); } else showCamp(drops, boss, cut, gold);
}
function saveBest() { try { localStorage.setItem('shippoClaw.best', best); } catch (e) { } }

function endTurn() {
  if (!B || B.dead || B.phase !== 'idle') return;
  B.phase = 'enemy'; B.ap = 0;
  const order = living(), target = B.cur;
  const run = k => {
    if (!B || G.hp <= 0) return;
    if (k >= order.length) { const L = living(); if (!L.length) return; select(L.includes(target) ? target : L[0]); startPlayerTurn(); return; }
    if (foeView(order[k]).dead) return run(k + 1);
    select(order[k]);
    let wait = k ? .15 : .4;
    if (B.burn > 0) { B.burn--; later(wait, () => { if (!B.dead) { hitEnemy(3, { fixed: 1, pierce: 1, noPart: 1, col: '#ffb040' }); SFX.burn(); fx('flames', { x: EN_BODY.x, y: ENEMY_POS.y, s: .8, dur: .6, col: '#ff8a3a', col2: '#ffe27a' }); } }); wait += .6; }
    if (B.poison > 0) { const p = B.poison; B.poison--; later(wait, () => { if (!B.dead) { hitEnemy(p, { fixed: 1, pierce: 1, noPart: 1, col: '#c98bff' }); SFX.poison(); fx('flames', { x: EN_BODY.x, y: ENEMY_POS.y, s: .8, dur: .6, col: '#7a3ae0', col2: '#e0b8ff', purple: 1 }); } }); wait += .6; }
    later(wait, () => { if (!B.dead) abTurn(); });
    wait += .2;
    later(wait, () => { if (B.dead) later(.5, () => run(k + 1)); else enemyAct(() => run(k + 1)); });
  };
  run(0);
}
const motDur = st => ({ jump: .9, rush: 1, swoop: .9, slam: 1, lunge: .75 }[st] || .95);
function startMot(st) { B.mot = { s: st, t: 0, dur: motDur(st) }; }
function foeCol() { const Fo = FOE[B.def.id]; const k = Fo.elem[0]; return k ? ELEM[k].col : Fo.col[2]; }
function enemyAct(done) {
  if (!B || B.dead) return;
  const it = B.intent, Fo = FOE[B.def.id]; B.block = 0; let t = .2;
  const hurtN = enemyDmg;
  const st = Fo.st, col = foeCol(), el = Fo.elem[0], ranged = ['spit', 'breath', 'cast', 'bolt', 'beam'].includes(st);
  const strike = (v, delay) => later(delay, () => {
    if (B.dead) return; startMot(st);
    const hit = () => { if (B.dead) return; enemyFx(st, col, el); hurtPlayer(hurtN(v), st); };
    if (!ranged) { later(motDur(st) * .5, hit); return; }
    if (st === 'bolt') { later(.25, () => { fx('ring', { x: FOX_POS.x, y: FOX_POS.y - 70, r0: 80, r1: 10, col, dur: .3 }); SFX.warn(); }); later(.6, hit); return; }
    if (st === 'beam') { later(.2, () => { fx('beam', { x: ENEMY_POS.x - 60, y: ENEMY_POS.y - 150, x1: FOX_POS.x, y1: FOX_POS.y - 70, w: 8, col, dur: .35 }); SFX.warn(); }); later(.55, hit); return; }
    if (st === 'breath') { later(.25, () => SFX.roar()); later(.45, hit); return; }
    later(.3, () => { shots.push({ x0: ENEMY_POS.x - 80, y0: ENEMY_POS.y - 160, x1: FOX_POS.x, y1: FOX_POS.y - 70, t: 0, dur: .3, col, cast: st === 'cast' }); SFX.swing(); });
    later(.62, hit);
  });
  switch (it.t) {
    case 'atk': strike(it.v, t); t += 1.1; break;
    case 'multi': for (let i = 0; i < it.n; i++) strike(it.v, t + i * .7); t += it.n * .7 + .5; break;
    case 'guard': later(t, () => { startMot('brace'); B.block += it.v; floatText(EN_BODY.x, EN_BODY.y - 150, `ガード +${it.v}`, '#9fd8ff'); SFX.block(); fx('ring', { x: EN_BODY.x, y: EN_BODY.y - 40, r0: 30, r1: 150, col: '#9fd8ff', dur: .5 }); }); t += .9; break;
    case 'heal': later(t, () => { startMot('brace'); B.hp = Math.min(B.maxhp, B.hp + it.v); floatText(EN_BODY.x, EN_BODY.y - 150, `+${it.v}`, '#8dff9e'); SFX.heal(); burst(EN_BODY.x, EN_BODY.y, '#8dff9e', 14); fx('orbit', { x: EN_BODY.x, y: EN_BODY.y - 40, s: 1, dur: .7, col: '#8dff9e' }); }); t += .9; break;
    case 'buff': later(t, () => { startMot('cast'); addSt('e', it.k, it.n); }); t += 1; break;
    case 'debuff': later(t, () => { startMot('cast'); fx('orbit', { x: FOX_POS.x, y: FOX_POS.y - 70, s: .9, dur: .7, col: ST_COL[it.k] }); addSt('p', it.k, it.n); }); t += 1; break;
    case 'charge': later(t, () => { startMot('brace'); floatText(EN_BODY.x, EN_BODY.y - 150, 'ちからを ためている…', '#ffd84a'); SFX.warn(); fx('ring', { x: EN_BODY.x, y: EN_BODY.y - 60, r0: 200, r1: 20, col: '#ff6a4a', dur: .7 }); shake = Math.max(shake, 6); }); t += 1; break;
    case 'steal': later(t, () => { startMot('cast'); lockWeapons(it.n); }); t += 1.3; if (it.v) { strike(it.v, t); t += 1.1; } break;
  }
  later(t, () => {
    if (!B.dead) { B.idx++; B.intent = B.def.pat[B.idx % B.def.pat.length]; }
    if (G.hp <= 0) return;
    done();
  });
}
function hurtPlayer(v, st) {
  if (G.hp <= 0) return;
  let ab = 0; if (G.block > 0) { ab = Math.min(G.block, v); G.block -= ab; v -= ab; }
  if (ab) { floatText(FOX_POS.x - 30, FOX_POS.y - 130, `ガード -${ab}`, '#9fd8ff'); SFX.block(); fx('shieldhit', { x: FOX_POS.x + 70, y: FOX_POS.y - 80, dur: .45 }); for (let i = 0; i < 10; i++) parts.push({ x: FOX_POS.x + 100, y: FOX_POS.y - 80 + rand(-90, 90), vx: rand(-60, 200), vy: rand(-200, 60), life: .7, max: .7, col: '#bfefff', r: rand(5, 11), hex: 1 }); }
  if (v > 0) {
    abDrain(v); G.hp = Math.max(0, G.hp - v); floatText(FOX_POS.x + rand(-20, 20), FOX_POS.y - 140, `-${v}`, '#ff8a8a', 32);
    B.foxMood = 'hurt'; B.foxT = .5; shake = Math.max(shake, 8); SFX.hurt(); burst(FOX_POS.x, FOX_POS.y - 60, '#ff8a8a', 10); flash('#ff2a3a', .3, .35);
    const th = accSum().thorns; if (th && !B.dead) { later(.2, () => { if (!B.dead) hitEnemy(th, { fixed: 1, pierce: 1, noPart: 1, col: '#ffd070' }); }); }
  }
  if (G.hp <= 0) { B.phase = 'lost'; timers = []; SFX.lose(); Music.stop(); flash('#000000', .6, 1); later(1.3, () => { mode = 'over'; showOver(); }); }
}
function lockWeapons(n) {
  const free = G.rack.map((w, i) => (w && !B.locked.includes(i)) ? i : -1).filter(i => i >= 0);
  if (!free.length) { floatText(EN_BODY.x, EN_BODY.y - 150, 'ぬすめなかった', '#fff'); return; }
  for (let k = 0; k < n && free.length; k++) { const i = free.splice(Math.floor(Math.random() * free.length), 1)[0]; B.locked.push(i); const r = RACK(i); burst(r.x + 90, r.y + 40, '#ff9a9a', 10); fx('ring', { x: r.x + 90, y: r.y + 44, r0: 10, r1: 90, col: '#ff9a9a', dur: .4 }); }
  floatText(EN_BODY.x, EN_BODY.y - 170, 'ぶきを ぬすまれた！', '#ff9a9a', 26); SFX.slip();
}
function startPlayerTurn() {
  const A = accSum(); G.block = A.block; B.ap = G.apPer; for (const S of [B.pb, ...B.foes.map((f, i) => foeView(i).eb)]) for (const k in S) if (S[k] > 0) S[k]--; B.turn++; B.phase = 'idle';
  if (A.regen) { G.hp = Math.min(G.maxHp, G.hp + A.regen); floatText(FOX_POS.x + 20, FOX_POS.y - 160, `+${A.regen}`, '#8dff9e'); }
  setBanner(`ターン ${B.turn}`, `AP ${B.ap}`, 1.0);
}

// ---------------------------------------------------------------- キャンプ・かじや
function partCard(p) {
  const d = document.createElement('div'); d.className = 'card'; d.style.width = '140px';
  const e = partEff(p);
  d.innerHTML = `${p.fresh ? '<span class="star" style="color:#e8465a">NEW</span>' : ''}<canvas width="160" height="160" style="width:80px;height:80px"></canvas><b style="font-size:12.5px">${partName(p)}</b><p style="font-size:11px;min-height:2.6em">${effText(e)}</p><span class="badge"></span>`;
  const c = $('canvas', d).getContext('2d'); c.scale(160 / 150, 160 / 150); drawPart(c, p.foe, p.kind, 75, 75, 0, 1.15);
  return d;
}
function itemCanvas(it, size = 70) {
  const cn = document.createElement('canvas'); cn.width = cn.height = size * 2; cn.style.width = cn.style.height = size + 'px';
  const c = cn.getContext('2d'); c.scale(2, 2); if (it.type === 'acc') drawAcc(c, it, size / 2, size / 2 - 2, size / 70); else drawWeapon(c, it, size / 2 - 3, size / 2 + 3, size / 78); return cn;
}
function showCamp(drops, boss, cut, gold) {
  mode = 'camp'; Music.play('shop');
  const box = mk(`<span class="tag">${boss ? 'ボスを たおした！' : 'しょうり！'}${cut ? '　ぶいを こわした！' : ''}</span><h2>たたかいのあと</h2>
    <p>HP ${G.hp}/${G.maxHp}　　💰 ${G.gold}G（+${gold}G）</p><p><small>もちかえれる ぶひんは <b>2つまで</b>。えらんでね（<b id="cnt">0</b>/2）</small></p><div class="row" id="dr"></div>
    <p style="margin:4px 0"><small>ぶひんは そのままでは つかえない。<b>かじや</b>で かこうして ぶき・そうしょくひんに しよう！</small></p>
    <div class="row"><button class="btn big" id="sm">🔨 かじやへ いく</button><button class="btn sub2" id="go">しゅっぱつ！</button></div>`);
  box.style.maxWidth = 'min(900px,100%)';
  const chosen = [];
  drops.forEach(p => {
    const d = partCard(p); d.style.cursor = 'pointer';
    d.onclick = () => { const k = chosen.indexOf(p); if (k >= 0) chosen.splice(k, 1); else if (chosen.length < 2) chosen.push(p); else return; d.style.outline = chosen.includes(p) ? '4px solid #e8465a' : ''; d.style.background = chosen.includes(p) ? '#fff3d8' : ''; $('#cnt', box).textContent = chosen.length; SFX.tick(); };
    $('#dr', box).appendChild(d);
  });
  let kept = false; const keep = () => { if (kept) return; kept = true; G.parts.push(...chosen); while (G.parts.length > 20) G.parts.shift(); };
  showOverlay(box); SFX.win();
  $('#sm', box).onclick = () => { ac(); keep(); showSmith(); };
  $('#go', box).onclick = () => { ac(); keep(); G.parts.forEach(x => x.fresh = 0); startBattle(); };
}
function drawSmith(c, t, swing) {
  c.clearRect(0, 0, 260, 190);
  const g = rg(c, 200, 150, 4, 90, '#ff9a3acc', '#ff9a3a00'); c.fillStyle = g; c.fillRect(100, 60, 160, 130);
  c.save(); c.translate(120, 176); c.lineJoin = 'round';
  shape(c, [[-58, 0], [-52, -26], [-30, -34], [50, -34], [66, -22], [60, 0]], vg(c, -34, 0, '#6a7080', '#2a2e3a'), 4);
  shape(c, [[-76, -26], [-52, -34], [-52, -22], [-76, -18]], '#4a5060', 3);
  c.restore();
  c.save(); c.translate(70, 176); c.lineJoin = 'round';
  shape(c, [[-30, 0], [-34, -50], [-18, -92], [18, -92], [34, -50], [30, 0]], vg(c, -92, 0, '#a8703f', '#6a4424'), 4.4);
  shape(c, [[-22, -10], [-24, -56], [24, -56], [22, -10]], vg(c, -56, -10, '#e8d8b8', '#b89a6a'), 3);
  shape(c, ell(0, -112, 32, 28, 12), vg(c, -140, -84, '#c88a50', '#8a5a2c'), 4.6);
  for (const s of [-1, 1]) shape(c, ell(s * 26, -134, 11, 11, 8), '#a8703f', 3.6);
  shape(c, ell(0, -102, 16, 12, 8), '#f0d0a0', 3);
  for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 12, -118, 4.4, 0, TAU); c.fillStyle = OUT; c.fill(); }
  shape(c, [[-30, -134], [-22, -150], [22, -150], [30, -134], [0, -138]], '#c8482a', 3.4);
  shape(c, [[-26, -128], [-4, -122], [-6, -114], [-28, -118]], '#e8e8f0', 2.4); shape(c, [[26, -128], [4, -122], [6, -114], [28, -118]], '#e8e8f0', 2.4);
  c.beginPath(); c.arc(0, -108, 4, 0, TAU); c.fillStyle = OUT; c.fill();
  c.save(); c.translate(24, -70); c.rotate(-1.2 + swing * 1.6);
  curve(c, [[0, 0], [30, 0]], 14, OUT); curve(c, [[0, 0], [30, 0]], 8, '#c88a50');
  curve(c, [[30, 0], [30, -50]], 9, OUT); curve(c, [[30, 0], [30, -50]], 5, '#8a5a2c');
  shape(c, [[14, -50], [14, -76], [56, -76], [56, -50]], vg(c, -76, -50, '#b8bece', '#6a7080'), 4);
  c.restore();
  c.restore();
}
function showSmith() {
  mode = 'smith'; Music.play('shop');
  let sel = [], type = 'weapon', msg = 'いらっしゃい！ ぶひんを もってきな。なんでも ぶきか かざりに してやるぜ。';
  const box = document.createElement('div'); box.className = 'box'; box.style.maxWidth = 'min(960px,100%)';
  const cost = n => 4 * n + 2;
  const render = () => {
    const n = sel.length, w = n ? (type === 'weapon' ? makeWeapon(sel) : makeAcc(sel)) : null, price = cost(n);
    box.innerHTML = `<div style="display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap"><canvas id="sm" width="260" height="190" style="width:170px;height:124px"></canvas>
      <div style="text-align:left;max-width:520px"><h2 style="margin:0">かじや ガンテツ</h2><p style="margin:2px 0;background:#fff;border:3px solid #2a1b2f;border-radius:12px;padding:6px 10px;font-size:14px" id="sp">${msg}</p><p style="margin:2px 0"><b>💰 ${G.gold}G</b>　<small>ぶひんを 1〜4つ えらぶ（さいしょの1つが ぶきの かたち）。おなじ てきの ぶひんを あわせると つよい！</small></p></div></div>
      <div class="row"><button class="btn ${type === 'weapon' ? '' : 'sub2'}" id="tw">⚔ ぶき</button><button class="btn ${type === 'acc' ? '' : 'sub2'}" id="ta">💍 そうしょくひん</button></div>
      <div class="row" id="inv" style="max-height:200px;overflow:auto"></div><div id="pv" style="min-height:84px"></div><div class="row" id="slots"></div><div class="row"><button class="btn big" id="go">しゅっぱつ！</button></div>`;
    drawSmith($('#sm', box).getContext('2d'), 0, 0);
    $('#tw', box).onclick = () => { type = 'weapon'; render(); }; $('#ta', box).onclick = () => { type = 'acc'; render(); };
    const inv = $('#inv', box);
    if (!G.parts.length) inv.innerHTML = '<p>ぶひんが ない。てきを たおして あつめよう！</p>';
    G.parts.forEach(p => {
      const d = partCard(p), k = sel.indexOf(p);
      if (k >= 0) { d.style.outline = '4px solid #e8465a'; d.style.background = '#fff3d8'; $('.badge', d).outerHTML = `<span class="star" style="left:auto;right:8px;color:#fff;background:${k ? '#2a1b2f' : '#e8465a'};border-radius:10px;padding:0 8px;font-size:13px">${k ? k + 1 : '本'}</span>`; }
      d.onclick = () => { if (k >= 0) sel.splice(k, 1); else if (sel.length < 4) sel.push(p); SFX.tick(); G.parts.forEach(x => x.fresh = 0); render(); };
      inv.appendChild(d);
    });
    const pv = $('#pv', box);
    if (w) { pv.innerHTML = `<div style="display:flex;gap:12px;justify-content:center;align-items:center;background:#fff;border:3px solid #2a1b2f;border-radius:14px;padding:8px 16px"><span id="pw"></span><span style="text-align:left"><b style="font-size:19px">${w.name}</b>${w.m > 1 ? ` <span class="tag">おそろい ×${w.m}</span>` : ''}<br>${itemText(w)}<br><small>${type === 'weapon' ? `1たたかいで ${w.max}かい つかえる ／ ` : ''}かこうひ ${price}G</small></span></div>`; $('#pw', pv).appendChild(itemCanvas(w, 78)); }
    else pv.innerHTML = '<p style="color:#8a7a63;margin-top:26px">↑ ぶひんを えらんでね</p>';
    const sl = $('#slots', box), list = type === 'weapon' ? G.rack : G.accs;
    list.forEach((x, i) => {
      const b = document.createElement('button'); b.className = 'btn sub2'; b.style.cssText = 'width:290px;display:flex;align-items:center;gap:8px;text-align:left;padding:8px 12px;font-size:14px';
      const ok = w && G.gold >= price;
      b.innerHTML = `<span class="wc"></span><span>${i + 1}. <b>${x ? x.name : 'あきスロット'}</b><br><small>${x ? itemText(x) : ''}</small>${w ? `<br><small style="color:${ok ? '#c0392b' : '#888'}">${ok ? '→ ここに つくる' : 'おかねが たりない'}</small>` : ''}</span>`;
      if (x) $('.wc', b).appendChild(itemCanvas(x, 48));
      b.onclick = () => { if (!w || !ok) return; craft(w, type, i, price, sel); };
      sl.appendChild(b);
    });
    $('#go', box).onclick = () => { G.parts.forEach(x => x.fresh = 0); hideOverlay(); startBattle(); };
  };
  const craft = (item, ty, slot, price, used) => {
    G.gold -= price; G.parts = G.parts.filter(p => !used.includes(p)); sel = [];
    const cvs = document.createElement('canvas'); cvs.width = 260; cvs.height = 190; cvs.style.cssText = 'width:min(420px,80vw);display:block;margin:0 auto';
    box.innerHTML = '<h2>カン！ カン！ カン！</h2>'; box.appendChild(cvs); const c = cvs.getContext('2d'); const t0 = performance.now(); let last = -1;
    const done = () => {
      if (ty === 'weapon') G.rack[slot] = item; else { G.accs[slot] = item; recalc(); }
      SFX.set(); msg = `できたぜ！「${item.name}」だ。たいせつに つかいな！`; render();
    };
    (function f(now) {
      if (!document.body.contains(cvs)) return; const t = (now - t0) / 1000; const sw = Math.max(0, Math.sin(t * 11)); drawSmith(c, t, sw);
      const k = Math.floor(t * 11 / Math.PI); if (k !== last && sw < .2) { last = k; SFX.anvil(); }
      for (let i = 0; i < 6; i++) { const a = (t * 7 + i * 1.1) % 1; c.beginPath(); c.arc(170 + Math.cos(i * 2.1) * a * 60, 130 - Math.sin(i * 1.7 + 1) * a * 70 + a * a * 50, 3 * (1 - a), 0, TAU); c.fillStyle = '#ffd36b'; c.fill(); }
      if (t < 1.3) requestAnimationFrame(f); else done();
    })(performance.now());
  };
  showOverlay(box); render();
}

// ---------------------------------------------------------------- オーバーレイ
function showOverlay(el, clear) { ov.innerHTML = ''; ov.appendChild(el); ov.className = clear ? 'clear' : ''; ov.style.display = 'flex'; }
function hideOverlay() { ov.style.display = 'none'; ov.innerHTML = ''; }
function mk(html, cls = 'box') { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; }
const titleIds = Object.keys(FOE).filter(k => k !== 'wood');
function showTitle() {
  mode = 'title'; B = null; projs = []; timers = []; shots = []; fxs = []; env.a = 0;
  const d = mk(`<div class="sub" style="margin:0 0 6px">たおして ぶいを もちかえり、かじやで ぶきに しよう！</div><h1>しっぽ<br>クロー</h1>
    <div style="margin-top:26px"><button class="btn big" id="go">あそぶ</button></div>
    <div><button class="btn sub2" id="how">あそびかた</button><button class="btn sub2" id="snd">${muted ? '🔇 おと：なし' : '🔊 おと：あり'}</button></div>
    <div class="sub" style="font-size:14px;margin:8px 0 0">${best ? `さいこうきろく：${Math.min(best, TOTAL)}かいそう クリア` : 'はじめての ぼうけん'}</div>`, 'title');
  d.style.cssText = 'text-align:center;animation:pop .4s ease-out';
  showOverlay(d, true); if (AC) Music.play('title');
  $('#go', d).onclick = () => { ac(); newRun(); startBattle(); };
  $('#how', d).onclick = showHelp;
  $('#snd', d).onclick = e => { toggleMute(); e.target.textContent = muted ? '🔇 おと：なし' : '🔊 おと：あり'; if (muted) Music.stop(); else { ac(); Music.play('title'); } };
}
function toggleFull() { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) { } }
function toggleMute() { muted = !muted; try { localStorage.setItem('shippoClaw.mute', muted ? '1' : '0'); } catch (e) { } if (!muted) { SFX.coin(); } }
function showHelp() {
  const back = mode === 'title' ? showTitle : hideOverlay;
  const d = mk(`<h2>あそびかた</h2>
    <p style="text-align:left">🦊 しっぽを ぬすまれた キツネ。てきを たおして <b>ぶい</b>を もちかえり、<b>かじや</b>で ぶきや そうしょくひんを つくって 20かいそうを すすもう！（5かいごとに ボス）</p>
    <p style="text-align:left">✨ <b>敵の能力</b>：敵は1体ずつ 固有の能力を持つ（ふっかつ・いかり・せいちょう・ぶんれつ・さいせい・とげ・きゅうけつ・みかわし・よろい）。強くなると 見た目も変わる。</p>
    <p style="text-align:left">🔥 <b>属性</b>：ぶきと こうげきには 属性がある。弱点を つくと 1.5ばい、おなじ属性には 0.6ばい。<br>👥 何体も でる かいそうでは、てきを クリック（<kbd>Q</kbd>）して ねらいを えらぼう。<br>🎒 たたかいの あと もちかえれる ぶひんは <b>2つまで</b>。</p>
    <p style="text-align:left">🔺 <b>バフ・デバフ</b>：ちから↑（あたえるダメージ1.3ばい）／まもり↑（うけるダメージをへらす）／よわき（こうげきが よわくなる）／もろい（うけるダメージ1.3ばい）。数字は のこりターン。いなずまの ぶきは てきを もろく、おもい ぶきは ちから↑、かたい ぶきは まもり↑。</p>
    <p style="text-align:left">⚡ 1ターンに <b>AP</b>が 3。ぶきを つかう・なぐる・まもる は AP を 1つ つかう。ぶきは 1たたかいで きまった 回数 つかえる。</p>
    <p style="text-align:left">✂️ <b>ねらい</b>を「てきの ぶい」にして こうげきすると、しっぽ・つの・つばさ・こうら など てきの<b>ぶい</b>を こわせる！ こわすと てきの <b>こうげきが よわく</b>なり、その<b>ぶいが かならず</b> てにはいる。</p>
    <p style="text-align:left">🔨 たおした あとは <b>かじや</b>へ。ぶひんは なんでも かこうして <b>ぶき</b>か <b>そうしょくひん</b>に できる（おかねが ひつよう）。ぶひんは 1〜4つ くみあわせられて、さいしょの1つが かたち、てきの せいしつ（ひ・どく・こおり・いなずま…）が ちからに なる。</p>
    <p style="text-align:left">👀 てきの <b>つぎの こうげき</b>は 右上に でているよ。バリアで ふせごう。<small>（ぶきを ぬすむ てきも いるよ）</small></p>
    <p style="text-align:left"><small>パソコン：ぶきは <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd>、なぐる <kbd>4</kbd>、まもる <kbd>5</kbd>、ねらい <kbd>T</kbd>、ターンおわり <kbd>E</kbd>、そうび <kbd>G</kbd></small></p>
    <button class="btn" id="ok">わかった！</button>`);
  showOverlay(d, mode !== 'title'); $('#ok', d).onclick = back;
}
function showGuide() {
  const d = mk(`<h2>いまの そうび</h2><div class="guide" id="gw"></div><p>ぶひん ${G.parts.length}こ ／ 💰 ${G.gold}G</p><button class="btn" id="ok">とじる</button>`);
  [...G.rack, ...G.accs].forEach(w => { if (!w) return; const g = document.createElement('div'); g.className = 'gi'; g.style.width = '210px'; g.innerHTML = `<b>${w.name}</b><br>${itemText(w)}`; g.prepend(itemCanvas(w, 60)); $('#gw', d).appendChild(g); });
  showOverlay(d, true); $('#ok', d).onclick = hideOverlay;
}
function showOver() {
  const d = mk(`<span class="tag">ざんねん…</span><h2>キツネは たおれてしまった</h2><div class="stat"><span>とうたつ：${G.floor + 1}かいそう</span><span>たおした てき：${G.kills}</span></div>
    <p>しっぽは まだ とりかえせていない。もういちど ちょうせんしよう！</p><button class="btn big" id="re">もういちど</button><button class="btn sub2" id="tt">タイトルへ</button>`);
  showOverlay(d); $('#re', d).onclick = () => { newRun(); startBattle(); }; $('#tt', d).onclick = showTitle;
}
function showWin() {
  best = TOTAL; saveBest(); Music.play('title');
  const d = mk(`<span class="tag">クリア！</span><h2>しっぽを ぜんぶ とりもどした！</h2><canvas id="fin" width="480" height="260" style="width:min(480px,86vw)"></canvas>
    <div class="stat"><span>たおした てき：${G.kills}</span></div><p>${G.rack.map(w => w.name).join('・')}</p><button class="btn big" id="re">もういちど あそぶ</button><button class="btn sub2" id="tt">タイトルへ</button>`);
  showOverlay(d); SFX.win();
  const c = $('#fin', d).getContext('2d'); const ws = G.rack.slice();
  (function f(ts) { if (!document.body.contains(c.canvas)) return; const t0 = ts / 1000; c.clearRect(0, 0, 480, 260);
    c.fillStyle = vg(c, 0, 260, '#3a2f6a', '#e88f5a'); c.fillRect(0, 0, 480, 260); c.fillStyle = '#2d4a3c'; c.fillRect(0, 210, 480, 50);
    ws.forEach((w, i) => { c.save(); c.translate(240 + (i - 1) * 130, 110 + Math.sin(t0 * 2 + i) * 6); c.scale(1.5, 1.5); drawWeapon(c, w, 0, 0, 1); c.restore(); });
    c.save(); c.translate(240, 232); c.scale(1.4, 1.4); drawFox(c, t0, 'happy', 1); c.restore(); requestAnimationFrame(f); })(0);
  $('#re', d).onclick = () => { newRun(); startBattle(); }; $('#tt', d).onclick = showTitle;
}

// ---------------------------------------------------------------- 更新
function floatText(x, y, text, col = '#fff', size = 22) { floats.push({ x, y, text, col, size, life: 1.4, max: 1.4 }); }
function burst(x, y, col, n = 10) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: rand(-220, 220), vy: rand(-280, 40), life: rand(.35, .7), max: .7, col, r: rand(2, 5) }); }
function setBanner(a, b, t = 1.4) { banner = { a, b, t, max: t }; }
function motOff(m) {
  const p = clamp(m.t / m.dur, 0, 1), S = Math.sin, PI = Math.PI;
  switch (m.s) {
    case 'jump': return [-190 * S(PI * p), p < .5 ? -230 * S(p * TAU) : 0, 1 + (p > .5 && p < .65 ? .12 : 0), 1];
    case 'rush': { let dx; if (p < .3) dx = 70 * ease(p / .3); else if (p < .5) dx = 70 - 290 * ease((p - .3) / .2); else dx = -220 * (1 - ease((p - .5) / .5)); return [dx, 0, 1, 1]; }
    case 'swoop': return [-310 * S(PI * p), -120 * S(PI * p) * Math.max(0, 1 - 2 * p) - 30 * S(PI * p), 1, 1];
    case 'slam': { const dy = p < .45 ? -110 * ease(p / .45) : p < .55 ? -110 + 110 * ((p - .45) / .1) : 0; return [0, dy, 1, 1]; }
    case 'lunge': return [-200 * S(PI * p), 0, 1, 1];
    default: { const q = S(PI * Math.min(1, p * 1.5)); return [36 * q, -14 * q, 1 + .1 * q, 1 - .06 * q]; }
  }
}
function update(dt) {
  time += dt;
  for (const t of timers) t.t -= dt;
  const due = timers.filter(t => t.t <= 0); if (due.length) { timers = timers.filter(t => t.t > 0); for (const t of due) { try { t.fn(); } catch (err) { console.error(err); } } }
  for (let i = projs.length - 1; i >= 0; i--) {
    const p = projs[i]; p.t += dt / p.dur; const e = ease(Math.min(1, p.t)); p.rot += p.spin * dt;
    if (Math.random() < .8) parts.push({ x: p.x0 + (p.x1 - p.x0) * e, y: p.y0 + (p.y1 - p.y0) * e - Math.sin(Math.PI * e) * p.arc, vx: rand(-30, 30), vy: rand(-30, 30), life: .35, max: .35, col: p.col || '#ffe9a0', r: 4 });
    if (p.t >= 1) { projs.splice(i, 1); landEff(p); }
  }
  for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t += dt / s.dur; parts.push({ x: s.x0 + (s.x1 - s.x0) * s.t, y: s.y0 + (s.y1 - s.y0) * s.t - Math.sin(Math.PI * s.t) * 40, vx: rand(-40, 40), vy: rand(-40, 40), life: .4, max: .4, col: s.col, r: rand(3, 6) }); if (s.t >= 1) shots.splice(i, 1); }
  for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i]; f.t += dt / f.dur; if (f.t >= 1) fxs.splice(i, 1); }
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt; if (p.tail) p.r += 9 * dt; if (p.life <= 0) parts.splice(i, 1); }
  for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.life -= dt; f.y -= 34 * dt; if (f.life <= 0) floats.splice(i, 1); }
  shake *= Math.pow(.001, dt);
  env.a = Math.max(0, env.a - dt * .3); env.a2 = Math.max(0, env.a2 - dt * .3);
  if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
  if (B) {
    for (let i = 0; i < B.foes.length; i++) { const f = foeView(i); f.hitT = Math.max(0, f.hitT - dt); if (f.shove > 0) f.shove = Math.max(0, f.shove - dt * 1.6); else if (f.shove < 0) f.shove = Math.min(0, f.shove + dt * 1.4); f.intro = Math.max(0, f.intro - dt * 1.6); if (f.mot) { f.mot.t += dt; if (f.mot.t >= f.mot.dur) f.mot = null; } if (f.dead) f.deadT += dt; f.shown += (f.hp - f.shown) * Math.min(1, dt * 8); f.tailShown += (f.tail - f.tailShown) * Math.min(1, dt * 8); }
    if (B.act) { B.act.t += dt; if (B.act.t >= B.act.dur) B.act = null; }
    B.foxT -= dt; if (B.foxT <= 0) B.foxMood = 'idle';
  }
}

// ---------------------------------------------------------------- 描画
let enemyCv = null, rebuilt = false, lastBuild = 0;
const ECACHE = [];
function layer(scale = 2) { const c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale; const g = c.getContext('2d'); g.scale(scale, scale); g.lineJoin = 'round'; g.lineCap = 'round'; return [c, g]; }
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(s, x, y, size = 16, col = '#fff', align = 'left', ol = OUT, olw = 4) {
  ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  if (ol) { ctx.lineWidth = olw; ctx.strokeStyle = ol; ctx.strokeText(s, x, y); } ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function hit(id, x, y, w, h, act, en = true) { buttons.push({ id, x, y, w, h, act, en }); }
function button(id, x, y, w, h, label, act, o = {}) {
  const en = o.enabled !== false, down = ptr.btn && ptr.btn.id === id && ptr.down;
  buttons.push({ id, x, y, w, h, act, en });
  const hov = en && ptr.x >= x && ptr.x <= x + w && ptr.y >= y && ptr.y <= y + h && ptr.type === 'mouse';
  ctx.save(); ctx.translate(0, down ? 3 : 0);
  rrect(ctx, x, y + 4, w, h, 14); ctx.fillStyle = en ? (o.dark || '#8a4a14') : '#2a2a2a'; ctx.fill();
  rrect(ctx, x, y, w, h, 14); ctx.fillStyle = en ? vg(ctx, y, y + h, hov ? '#fff0a0' : (o.c1 || '#ffe27a'), o.c2 || '#f4a82c') : vg(ctx, y, y + h, '#8a8a8a', '#666'); ctx.fill(); ctx.lineWidth = 3.4; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.fillStyle = '#ffffff55'; rrect(ctx, x + 6, y + 4, w - 12, h * .28, 8); ctx.fill();
  txt(label, x + w / 2, y + h / 2 + (o.size || 18) * .36, o.size || 18, en ? OUT : '#bbb', 'center', null);
  ctx.restore();
}
function bar(x, y, w, h, ratio, c1, c2, label) {
  rrect(ctx, x, y, w, h, h / 2); ctx.fillStyle = '#1a1220'; ctx.fill();
  if (ratio > 0) { ctx.save(); rrect(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * ratio), h - 4, (h - 4) / 2); ctx.fillStyle = vg(ctx, y, y + h, c1, c2); ctx.fill(); ctx.fillStyle = '#ffffff44'; rrect(ctx, x + 5, y + 3, Math.max(0, (w - 10) * ratio), (h - 4) * .35, 4); ctx.fill(); ctx.restore(); }
  rrect(ctx, x, y, w, h, h / 2); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
  if (label) txt(label, x + w / 2, y + h / 2 + 5, Math.min(14, h - 4), '#fff', 'center', OUT, 3.4);
}
// ---- オーラ：せいしつごとのうずまきや粒
function drawAura(id, cx, cy, sc, boss, danger) {
  const Fo = FOE[id], R = 130 * sc * 1.3; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const c0 = Fo.col[2], pul = .5 + .5 * Math.sin(time * 3);
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, R * (boss ? 1.5 : 1.15)); g.addColorStop(0, c0 + (boss ? '33' : '1c')); g.addColorStop(1, c0 + '00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * (boss ? 1.5 : 1.15), 0, TAU); ctx.fill();
  if (danger) { const g2 = ctx.createRadialGradient(cx, cy, 10, cx, cy, R * 1.6); g2.addColorStop(0, `rgba(255,60,40,${.25 + .3 * pul})`); g2.addColorStop(1, 'rgba(255,60,40,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(cx, cy, R * 1.6, 0, TAU); ctx.fill(); }
  const N = boss ? 10 : 6;
  for (const el of Fo.elem.slice(0, 2)) {
    const col = ELEM[el].col;
    for (let i = 0; i < N; i++) {
      const ph = (time * (el === 'swift' ? .9 : .4) + i / N + i * .137) % 1, a = Math.sin(ph * Math.PI), sd = i * 7.13, bx = cx + Math.sin(sd) * R * .9, by = cy + R * .6;
      ctx.globalAlpha = a * .55; ctx.fillStyle = col; ctx.strokeStyle = col;
      switch (el) {
        case 'fire': ctx.beginPath(); ctx.arc(bx + Math.sin(ph * 9 + i) * 8, by - ph * R * 1.6, (1 - ph) * 6 + 1.5, 0, TAU); ctx.fill(); break;
        case 'poison': ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx + Math.sin(ph * 5 + i) * 10, by - ph * R * 1.3, 4 + (i % 3) * 3, 0, TAU); ctx.stroke(); break;
        case 'ice': { const y = cy - R * .9 + ph * R * 1.9; ctx.save(); ctx.translate(bx + Math.sin(ph * 4 + i) * 10, y); ctx.rotate(ph * 4 + i); ctx.fillRect(-1.5, -6, 3, 12); ctx.fillRect(-6, -1.5, 12, 3); ctx.restore(); break; }
        case 'heavy': { ctx.globalAlpha = a * .5; const x = cx + Math.cos(sd + time * .7) * R * (.8 + .3 * Math.sin(sd)), y = ENEMY_POS.y - 6 + Math.sin(sd) * 6; ctx.beginPath(); ctx.ellipse(x, y, 14 + (i % 3) * 5, 5, 0, 0, TAU); ctx.fillStyle = '#e8c890'; ctx.fill(); break; }
        case 'guard': { const ang = time * .8 + i * TAU / N; ctx.globalAlpha = .35 + .3 * pul; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R * 1.05, ang, ang + .22); ctx.stroke(); break; }
        case 'heal': { const x = bx + Math.sin(ph * 4 + i) * 12, y = by - ph * R * 1.4; ctx.fillRect(x - 1.5, y - 6, 3, 12); ctx.fillRect(x - 6, y - 1.5, 12, 3); break; }
        case 'swift': { const y = cy - R + (i / N) * R * 1.9, x = cx + R * 1.1 - ph * R * 2.4; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 60, y); ctx.stroke(); break; }
        case 'shock': { if (Math.floor(time * 12 + i) % 5 === 0) { const a2 = sd * 3 + Math.floor(time * 12) * .9; ctx.lineWidth = 2.4; ctx.beginPath(); let x = cx + Math.cos(a2) * R * .5, y = cy + Math.sin(a2) * R * .5; ctx.moveTo(x, y); for (let k = 0; k < 4; k++) { x += Math.cos(a2) * 20 + rand(-10, 10); y += Math.sin(a2) * 20 + rand(-10, 10); ctx.lineTo(x, y); } ctx.stroke(); } break; }
      }
    }
  }
  if (boss) { ctx.globalAlpha = .3; ctx.lineWidth = 3; ctx.strokeStyle = c0; ctx.fillStyle = c0; ctx.save(); ctx.translate(ENEMY_POS.x, ENEMY_POS.y + 6); ctx.scale(1, .2); for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.arc(0, 0, 150 + k * 50, time * (k ? -.6 : .8), time * (k ? -.6 : .8) + TAU * .85); ctx.stroke(); } for (let i = 0; i < 6; i++) { const a = time * .8 + i * TAU / 6; ctx.fillRect(Math.cos(a) * 150 - 3, Math.sin(a) * 150 - 3, 7, 7); } ctx.restore(); }
  ctx.restore();
}
function drawEnemy(b, ox = 0, boss = false) {
  const d = b.def, S = 880, slot = b.slot || 0, mul = b.mul || 1, ex = b.x || ENEMY_POS.x;
  let C = ECACHE[slot]; if (!C) C = ECACHE[slot] = { key: '' };
  if (!enemyCv) { enemyCv = document.createElement('canvas'); enemyCv.width = S; enemyCv.height = S; }
  if (!C.cv) { C.cv = document.createElement('canvas'); C.cv.width = S; C.cv.height = S; }
  const baseCv = C.cv;
  // 重い絵は 1秒に10回だけ描きなおして使いまわす（カクつき対策）
  const key = [d.id, lookOf(b), b.form, b.stacks, b.tailCut, !!b.mot].join(':');
  const due = time - (C.at || 0) >= (b.mot ? .06 : C.iv || .12) && !rebuilt && (b.mot || time - lastBuild >= .09); // 待機中の描き直しは 全体で毎秒10回まで
  if (key !== C.key || due) {
    C.key = key; C.at = time; rebuilt = true; lastBuild = time; const t0 = performance.now(); const e = baseCv.getContext('2d'); e.setTransform(1, 0, 0, 1, 0, 0); e.clearRect(0, 0, S, S);
    const br = 0, at = b.mot ? time + b.mot.t * 2.4 : time;
    e.translate(S / 2, S * 400 / 440); e.scale(1.6 * (1 - br * .5), 1.6 * (1 + br)); e.lineJoin = 'round'; e.lineCap = 'round';
    CUR_MAT = MATERIAL[d.id] || null; try { ENEMY_ART[d.id](e, at, b); } catch (err) { console.error(err); } CUR_MAT = null;
    e.setTransform(1, 0, 0, 1, 0, 0); try { finishEnemy(e, d.id, S); drawForm(e, b, S); } catch (err) { console.error(err); }
    C.iv = clamp((performance.now() - t0) * .02, .12, .2);
  }
  let src = baseCv;
  if (b.hitT > 0) { const e = enemyCv.getContext('2d'); e.setTransform(1, 0, 0, 1, 0, 0); e.clearRect(0, 0, S, S); e.drawImage(baseCv, 0, 0); e.globalCompositeOperation = 'source-atop'; e.fillStyle = `rgba(255,255,255,${b.hitT / .28 * .75})`; e.fillRect(0, 0, S, S); e.globalCompositeOperation = 'source-over'; src = enemyCv; }
  const dead = b.dead ? clamp(b.deadT / .9, 0, 1) : 0;
  const m = b.mot ? motOff(b.mot) : [0, 0, 1, 1], sc = d.sc * 1.32 * mul * (1 - dead * .25) * (b.form ? 1.14 + .03 * b.stacks : 1);
  const off = b.intro * 260 + m[0] * Math.max(.5, (ex - FOX_POS.x) / 468) + (b.hitT > 0 ? Math.sin(time * 80) * 4 : 0) + ox + (b.shove > 0 ? Math.sin(Math.PI * Math.min(1, (1 - b.shove) * 1.5)) * 70 : b.shove < 0 ? -b.shove * 140 : 0), dy = m[1];
  const danger = !!(b.intent && b.intent.t === 'charge' && b.phase === 'idle');
  const cx = ex + off, cy = ENEMY_POS.y - 120 * sc + dy;
  drawPillar(ctx, b, ex + ox, ENEMY_POS.y);
  if (!dead) drawAura(d.id, ex + ox, ENEMY_POS.y - 120 * sc, sc, boss || d.boss, danger);
  ctx.save(); ctx.globalAlpha = 1 - dead;
  const Dw = 550 * sc, jx = danger ? Math.sin(time * 60) * 3 : 0, X = ex + off + jx, Y = ENEMY_POS.y + dead * 24 + dy;
  const breath = Math.sin(time * 2.2 + slot * 2 + d.id.length) * .018;
  drawFormAura(ctx, b, X, Y, sc);
  ctx.translate(X, Y); ctx.scale(m[2] * (1 - breath * .5), m[3] * (1 + breath)); ctx.translate(-X, -Y);
  if (b.mot && !b.dead) drawAttack(ctx, src, X, Y, Dw, sc, b.mot, FOE[d.id].elem[0] ? ELEM[FOE[d.id].elem[0]].col : FOE[d.id].col[2], ['spit', 'breath', 'cast', 'bolt', 'beam'].includes(b.mot.s));
  else ctx.drawImage(src, X - Dw / 2, Y - Dw * 400 / 440, Dw, Dw);
  ctx.restore();
  if (danger) { const k = .5 + .5 * Math.sin(time * 10); txt('!!', cx, cy - 150 * sc - 20 - k * 6, 46, '#ff5a4a', 'center', OUT, 7); }
}
// ---- 場のようす：背景まで色が変わる（こおり＝つめたい青と霜、ほのお＝あつい橙…）
function drawEnvLayer(kind, a) {
  if (!kind || a < .02) return; const E = ENV[kind], t = time;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a) * (E.bright ? .18 : .3); ctx.fillStyle = E.tint; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.globalAlpha = Math.min(1, a);
  if (E.frost) { // 霜のふち＋氷のつや＋ゆきのつぶ
    const g = ctx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .85); g.addColorStop(0, 'rgba(200,235,255,0)'); g.addColorStop(1, 'rgba(210,240,255,.65)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(190,230,255,.35)'; ctx.beginPath(); ctx.ellipse(ENEMY_POS.x, ENEMY_POS.y + 6, 190, 30, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(FOX_POS.x, FOX_POS.y + 6, 120, 20, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; for (let i = 0; i < 34; i++) { const x = (i * 83 + Math.sin(t + i) * 20) % W, y = (t * (30 + i % 5 * 10) + i * 61) % H; ctx.globalAlpha = Math.min(1, a) * .8; ctx.beginPath(); ctx.arc(x, y, 1.6 + i % 3, 0, TAU); ctx.fill(); }
  }
  if (E.heat) { // 熱のゆらぎ・おき火
    const g = ctx.createLinearGradient(0, H, 0, H * .3); g.addColorStop(0, 'rgba(255,120,30,.55)'); g.addColorStop(1, 'rgba(255,120,30,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffb04a'; for (let i = 0; i < 26; i++) { const ph = (t * .5 + i * .137) % 1; ctx.globalAlpha = Math.min(1, a) * (1 - ph); ctx.beginPath(); ctx.arc((i * 71 + Math.sin(t * 2 + i) * 18) % W, H - ph * H * .8, 2 + i % 3, 0, TAU); ctx.fill(); }
  }
  if (E.spore) { ctx.fillStyle = E.tint; for (let i = 0; i < 22; i++) { const ph = (t * .15 + i * .173) % 1; ctx.globalAlpha = Math.min(1, a) * Math.sin(ph * Math.PI) * .6; ctx.beginPath(); ctx.arc((i * 97 + Math.sin(t + i) * 30) % W, H - ph * H, 5 + i % 4 * 3, 0, TAU); ctx.fill(); } }
  if (E.wind) { ctx.strokeStyle = '#d8fff0'; ctx.lineWidth = 2; for (let i = 0; i < 16; i++) { const y = (i * 53) % H, x = (W - (t * 700 + i * 140) % (W + 300)); ctx.globalAlpha = Math.min(1, a) * .5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 110, y); ctx.stroke(); } }
  if (E.dust) { ctx.fillStyle = '#c8a878'; for (let i = 0; i < 18; i++) { const ph = (t * .3 + i * .21) % 1; ctx.globalAlpha = Math.min(1, a) * (1 - ph) * .5; ctx.beginPath(); ctx.arc((i * 61 + ph * 80) % W, 400 + (i % 4) * 22 - ph * 40, 8 + i % 3 * 6, 0, TAU); ctx.fill(); } }
  ctx.restore();
}
// ---- ガード：六角形のバリア（ドーム）
function hexShield(cx, cy, a, glow = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const s = 21;
  for (let col = -5; col <= 5; col++) for (let row = -7; row <= 7; row++) {
    const gx = col * s * 1.5, gy = row * s * 1.74 + (col & 1 ? s * .87 : 0), nx = gx / 112, ny = gy / 128, d = nx * nx + ny * ny; if (d > 1) continue;
    const z = Math.sqrt(1 - d), x = cx + 8 + z * 62 + nx * 10, y = cy + ny * 128, r = s * (.34 + .62 * z), br = (.35 + .5 * Math.max(0, Math.sin(time * 2.4 + col * .9 + row * .6)) + .3 * (1 - d)) * glow;
    ctx.globalAlpha = Math.min(1, a * (.25 + .6 * z) * br);
    ctx.beginPath(); for (let k = 0; k < 6; k++) { const an = k * Math.PI / 3; const px = x + Math.cos(an) * r * (.55 + .45 * z), py = y + Math.sin(an) * r; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath();
    ctx.fillStyle = br > .8 ? '#e8faff' : '#38b8ff'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#bff3ff'; ctx.stroke();
  }
  const g = ctx.createRadialGradient(cx + 50, cy, 10, cx + 50, cy, 150); g.addColorStop(0, `rgba(120,220,255,${.22 * a})`); g.addColorStop(1, 'rgba(120,220,255,0)'); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx + 50, cy, 150, 0, TAU); ctx.fill();
  ctx.restore();
}
// ---- エフェクトの描画（画面いっぱいも）
function drawFx() {
  ctx.save();
  for (const f of fxs) {
    const p = f.t, a = 1 - p;
    ctx.globalCompositeOperation = (f.k === 'icespike') ? 'source-over' : 'lighter';
    switch (f.k) {
      case 'flash': ctx.globalAlpha = f.a * a; ctx.fillStyle = f.col; ctx.fillRect(-20, -20, W + 40, H + 40); break;
      case 'ring': { const r = f.r0 + (f.r1 - f.r0) * ease(p); ctx.globalAlpha = a; ctx.lineWidth = 3 + 12 * a; ctx.strokeStyle = f.col; ctx.beginPath(); if (f.flat) ctx.ellipse(f.x, f.y, r, r * .22, 0, 0, TAU); else ctx.arc(f.x, f.y, r, 0, TAU); ctx.stroke(); break; }
      case 'beam': { ctx.globalAlpha = a; ctx.lineCap = 'round'; ctx.strokeStyle = f.col; ctx.lineWidth = f.w * (1.4 - p); ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x1, f.y1); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = f.w * .45 * (1 - p); ctx.stroke(); break; }
      case 'wide': { const y = f.y, h = f.h * (1 - p * .5), x = f.dir < 0 ? W * (1 - ease(Math.min(1, p * 2.2))) : -W * (1 - ease(Math.min(1, p * 2.2))); ctx.globalAlpha = a * .9; const g = ctx.createLinearGradient(0, 0, W, 0); const hex = f.col.length === 7 ? f.col : '#ffffff'; if (f.dir < 0) { g.addColorStop(0, hex + '00'); g.addColorStop(.35, hex + 'aa'); g.addColorStop(1, hex + 'ff'); } else { g.addColorStop(0, hex + 'ff'); g.addColorStop(.65, hex + 'aa'); g.addColorStop(1, hex + '00'); } ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y - h / 2); ctx.lineTo(W, y + h / 2); ctx.closePath(); ctx.save(); ctx.translate(f.dir < 0 ? x - W * .1 : x, 0); ctx.fill(); ctx.restore(); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.fillRect(0, y - 2, W, 4 * a); break; }
      case 'jaws': ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; drawJaws(ctx, f.x, f.y, p, f.col); break;
      case 'slash': { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.ang); const L = f.L * (.4 + .6 * Math.min(1, p * 3)), th = (f.thin ? 8 : 22) * a; ctx.globalAlpha = a; const g = ctx.createLinearGradient(-L, 0, L, 0); g.addColorStop(0, f.col + '00'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, f.col + '00'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -th * 1.6, L, 0); ctx.quadraticCurveTo(0, th * .3, -L, 0); ctx.fill(); ctx.restore(); break; }
      case 'bolt': { if (!f.pts) { f.pts = []; let x = f.x, y = -20; const n = 9; for (let i = 0; i <= n; i++) { f.pts.push([x, y]); x = f.x + rand(-34, 34) * (1 - i / n); y = -20 + (f.y + 20) * (i + 1) / n; } } ctx.globalAlpha = (Math.floor(time * 30) % 2 ? .6 : 1) * a; ctx.lineJoin = 'miter'; for (const [w, c] of [[14, f.col], [5, '#ffffff']]) { ctx.lineWidth = w * (.5 + a * .5); ctx.strokeStyle = c; ctx.beginPath(); f.pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); } break; }
      case 'burst': { // 放射状のスピードライン＋ギザギザの星＋まんなかの光
        if (!f.sp) { f.sp = []; for (let i = 0; i < 26; i++) f.sp.push([i / 26 * TAU + rand(-.1, .1), rand(.6, 1.4), rand(.5, 1)]); f.star = []; for (let i = 0; i < 18; i++) f.star.push(i % 2 ? rand(.35, .55) : rand(.8, 1.1)); }
        const S = f.s, k = ease(Math.min(1, p * 2.4)), R = 130 * S;
        ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = a * .9;
        ctx.fillStyle = f.col; ctx.beginPath(); f.star.forEach((m, i) => { const an = i / 18 * TAU + .3; const r = R * .55 * m * k; i ? ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r) : ctx.moveTo(Math.cos(an) * r, Math.sin(an) * r); }); ctx.closePath(); ctx.fill();
        for (const [an, l, w] of f.sp) { const r0 = R * .22 * k, r1 = R * l * k * 1.25; const g = ctx.createLinearGradient(Math.cos(an) * r0, Math.sin(an) * r0, Math.cos(an) * r1, Math.sin(an) * r1); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, f.col); g.addColorStop(1, f.col + '00'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(Math.cos(an - .05 * w) * r0, Math.sin(an - .05 * w) * r0); ctx.lineTo(Math.cos(an) * r1, Math.sin(an) * r1); ctx.lineTo(Math.cos(an + .05 * w) * r0, Math.sin(an + .05 * w) * r0); ctx.closePath(); ctx.fill(); }
        const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, R * .5 * (1.2 - p * .4)); cg.addColorStop(0, '#ffffff'); cg.addColorStop(.5, '#fff6c0aa'); cg.addColorStop(1, f.col + '00'); ctx.globalAlpha = a; ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, R * .5, 0, TAU); ctx.fill();
        ctx.globalAlpha = a * .9; ctx.fillStyle = '#fff'; ctx.fillRect(-R * .9 * k, -1.5, R * 1.8 * k, 3); ctx.fillRect(-1.5, -R * .6 * k, 3, R * 1.2 * k);
        ctx.restore(); break; }
      case 'shield': case 'shieldhit': { const g = f.k === 'shield' ? Math.sin(Math.min(1, p * 1.6) * Math.PI * .5) * (p > .7 ? (1 - p) / .3 : 1) : 1; hexShield(f.x, f.y, g * (f.k === 'shieldhit' ? a * 1.4 : .9), f.k === 'shieldhit' ? 1.6 : 1); if (f.k === 'shieldhit') { const gg = ctx.createRadialGradient(f.x + 60, f.y, 2, f.x + 60, f.y, 120); gg.addColorStop(0, '#ffffff'); gg.addColorStop(.4, '#9fe8ff88'); gg.addColorStop(1, '#9fe8ff00'); ctx.globalAlpha = a; ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(f.x + 60, f.y, 120, 0, TAU); ctx.fill(); } break; }
      case 'icespike': { // 地面から にょきにょき生える氷のトゲ＋けむり
        const grow = ease(Math.min(1, p * 3.2)), fade = p > .7 ? 1 - (p - .7) / .3 : 1, S = f.s, r = rng(Math.floor(f.seed));
        ctx.globalAlpha = fade * .9; ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 9; i++) { const bx = f.x + (r() - .5) * 200 * S, by = f.y + (r() - .5) * 14, rr = (26 + r() * 22) * S * (.4 + grow * .8); ctx.beginPath(); ctx.arc(bx, by - rr * .2, rr, 0, TAU); ctx.fill(); }
        for (let i = 0; i < 11; i++) {
          const k = (i - 5) / 5, h = (70 + (1 - Math.abs(k)) * 110 + r() * 40) * S * grow, w = (16 + r() * 12) * S, bx = f.x + k * 105 * S + (r() - .5) * 14, by = f.y + Math.abs(k) * 8, lean = k * 22 + (r() - .5) * 20;
          const g = ctx.createLinearGradient(bx - w, 0, bx + w, 0); g.addColorStop(0, '#6aa8f0'); g.addColorStop(.45, '#eaf8ff'); g.addColorStop(1, '#8cc4f8');
          ctx.globalAlpha = fade; ctx.beginPath(); ctx.moveTo(bx - w, by); ctx.lineTo(bx + lean, by - h); ctx.lineTo(bx + w, by); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#2a4a8a'; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(bx - w * .1, by); ctx.lineTo(bx + lean, by - h); ctx.lineTo(bx + w, by); ctx.closePath(); ctx.fillStyle = 'rgba(70,130,220,.45)'; ctx.fill();
          ctx.beginPath(); ctx.moveTo(bx - w * .6, by - h * .1); ctx.lineTo(bx + lean * .9, by - h * .96); ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 2; ctx.stroke();
        }
        ctx.fillStyle = '#ffffff'; ctx.globalAlpha = fade * .95; for (let i = 0; i < 6; i++) { const bx = f.x + (r() - .5) * 220 * S, rr = (22 + r() * 16) * S * (.5 + grow * .6); ctx.beginPath(); ctx.arc(bx, f.y + 8 + r() * 6, rr, 0, TAU); ctx.fill(); }
        break; }
      case 'tornado': { // うずまく風：重なる輪
        const S = f.s, N = 16, hgt = 260 * S * ease(Math.min(1, p * 2.5)), fade = p > .75 ? 1 - (p - .75) / .25 : 1;
        for (let i = 0; i < N; i++) { const q = i / (N - 1), y = f.y - q * hgt, rx = (16 + q * 100) * S, ang = time * 9 + i * .8; ctx.globalAlpha = fade * (.35 + .5 * (1 - q)); ctx.lineWidth = 2 + 6 * (1 - q); ctx.strokeStyle = f.col; ctx.beginPath(); ctx.ellipse(f.x, y, rx, rx * .22, 0, ang, ang + 4.2); ctx.stroke(); ctx.lineWidth = 1.4; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.ellipse(f.x, y, rx, rx * .22, 0, ang + .3, ang + 3.2); ctx.stroke(); }
        const g = ctx.createRadialGradient(f.x, f.y - 20, 4, f.x, f.y - 20, 80 * S); g.addColorStop(0, f.col + 'aa'); g.addColorStop(1, f.col + '00'); ctx.globalAlpha = fade; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y - 20, 80 * S, 0, TAU); ctx.fill();
        break; }
      case 'orbit': { // かさなる光の輪（原子のよう）
        const S = f.s, grow = Math.sin(Math.min(1, p) * Math.PI), R = 105 * S * (.5 + grow * .6);
        for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(k * 1.05 + time * 3); ctx.globalAlpha = grow * .9; ctx.lineWidth = 9; ctx.strokeStyle = f.col; ctx.beginPath(); ctx.ellipse(0, 0, R, R * .38, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); const an = time * 8 + k * 2; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(Math.cos(an) * R, Math.sin(an) * R * .38, 6, 0, TAU); ctx.fill(); ctx.restore(); }
        const g = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, R); g.addColorStop(0, '#ffffffcc'); g.addColorStop(.35, f.col + '66'); g.addColorStop(1, f.col + '00'); ctx.globalAlpha = grow; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, TAU); ctx.fill();
        break; }
      case 'flames': { // もえあがる炎（どく＝むらさきの炎）
        const grow = ease(Math.min(1, p * 3)), fade = p > .65 ? 1 - (p - .65) / .35 : 1, S = f.s, r = rng(Math.floor(f.seed));
        for (let j = 0; j < 9; j++) { const bx = f.x + (j - 4) * 22 * S + (r() - .5) * 10, h = (80 + r() * 110 + (1 - Math.abs(j - 4) / 4) * 70) * S * grow, w = (14 + r() * 10) * S, sw = Math.sin(time * 10 + j * 1.7) * 10 * S, lean = (r() - .5) * 30;
          ctx.globalAlpha = fade * .95; const g = ctx.createLinearGradient(0, f.y, 0, f.y - h); g.addColorStop(0, f.col); g.addColorStop(.7, f.col2); g.addColorStop(1, '#ffffff'); ctx.fillStyle = g;
          ctx.beginPath(); ctx.moveTo(bx - w, f.y); ctx.bezierCurveTo(bx - w * 1.2, f.y - h * .4, bx + lean + sw * .3, f.y - h * .6, bx + lean + sw, f.y - h); ctx.bezierCurveTo(bx + w * 1.1 + sw * .3, f.y - h * .5, bx + w * 1.2, f.y - h * .3, bx + w, f.y); ctx.closePath(); ctx.fill();
          if (f.purple) { ctx.lineWidth = 2; ctx.strokeStyle = '#2a0a5a'; ctx.stroke(); } }
        const g2 = ctx.createRadialGradient(f.x, f.y - 20, 4, f.x, f.y - 20, 130 * S); g2.addColorStop(0, f.col2 + 'cc'); g2.addColorStop(1, f.col + '00'); ctx.globalAlpha = fade * grow; ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(f.x, f.y - 20, 130 * S, 0, TAU); ctx.fill();
        break; }
    }
  }
  ctx.restore();
}
function drawHud() {
  button('full', 770, 8, 52, 34, '', toggleFull, { c1: '#fff', c2: '#d8d0c0', dark: '#8a7a5a' }); txt('⛶', 796, 34, 20, '#000', 'center', null);
  if (G && mode === 'play') button('guide', 828, 8, 62, 34, 'そうび', showGuide, { size: 13, c1: '#fff', c2: '#d8d0c0', dark: '#8a7a5a' });
  button('snd', 896, 8, 52, 34, '', () => { toggleMute(); if (muted) Music.stop(); else { ac(); Music.play(mode === 'play' && B ? (B.def.boss ? 'boss' : 'battle') : 'title'); } }, { c1: '#fff', c2: '#d8d0c0', dark: '#8a7a5a' }); txt(muted ? '🔇' : '🔊', 922, 34, 18, '#000', 'center', null);
  if (mode !== 'play' || !B) return;
  txt(`${G.floor + 1} / ${TOTAL} かいそう`, 24, 32, 19, '#fff', 'left', OUT, 5);
  bar(24, 44, 300, 24, G.hp / G.maxHp, '#7cf0a0', '#2fb86a', `HP ${G.hp} / ${G.maxHp}`);
  if (G.block > 0) { icon(ctx, 'block', 348, 56, .9); txt(`${G.block}`, 366, 63, 20, '#bfe6ff', 'left', OUT, 4); }
  txt('AP', 24, 96, 16, '#ffe9b0', 'left', OUT, 4);
  for (let i = 0; i < Math.max(G.apPer, B.ap); i++) { ctx.beginPath(); ctx.arc(66 + i * 26, 90, 10, 0, TAU); ctx.fillStyle = i < B.ap ? '#ffd84a' : '#00000066'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke(); if (i < B.ap) { ctx.beginPath(); ctx.arc(63, 87, 3, 0, TAU); ctx.fillStyle = '#fff8'; ctx.fill(); } }
  txt(`💰 ${G.gold}`, 24, 118, 14, '#ffe27a', 'left', OUT, 4);
  for (let i = 0; i < 2; i++) { const x = 346 + i * 34; rrect(ctx, x, 74, 30, 30, 8); ctx.fillStyle = '#0a1a22aa'; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = OUT; ctx.stroke(); if (G.accs[i]) drawAcc(ctx, G.accs[i], x + 15, 89, .34); }
  const d = B.def;
  txt(d.name, 520, 70, 21, d.boss ? '#ffb4b4' : '#fff', 'left', OUT, 5);
  bar(520, 78, 410, 24, B.shown / B.maxhp, '#ff8a6a', '#d93a3a', `${Math.ceil(B.hp)} / ${B.maxhp}`);
  const it = B.intent, ic = { atk: 'atk', multi: 'atk', guard: 'guard', heal: 'heal', steal: 'steal', charge: 'charge', buff: 'charge', debuff: 'weak' }[it.t];
  rrect(ctx, 520, 108, 170, 34, 12); ctx.fillStyle = '#0a1a22cc'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
  txt('つぎ', 530, 131, 13, '#ffe9b0', 'left', null); icon(ctx, ic, 576, 125, .85);
  const dm = enemyDmg;
  txt({ atk: `${dm(it.v)}`, multi: `${dm(it.v)}×${it.n}`, guard: `+${it.v}`, heal: `+${it.v}`, steal: 'ぶきをぬすむ', charge: 'ためる…', buff: ST_NAME[it.k], debuff: ST_NAME[it.k] + 'に' }[it.t], 598, 132, ['steal', 'buff', 'debuff'].includes(it.t) ? 14 : 19, '#fff', 'left', OUT, 4);
  const bn = KIND[B.brk].name;
  txt(bn, 704, 130, 13, B.tailCut ? '#999' : '#ffd36b', 'left', OUT, 3.4);
  bar(752, 118, 178, 16, B.tailCut ? 0 : B.tailShown / B.tailMax, '#ffd36b', '#d98a2a', B.tailCut ? 'こわれた！' : '');
  if (B.aim === 'tail' && !B.tailCut) { rrect(ctx, 748, 114, 186, 24, 12); ctx.lineWidth = 3; ctx.strokeStyle = '#ff5f5f'; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]); }
  let sx = 520; const chip = (k, n) => { icon(ctx, k, sx + 10, 162, .62); txt(String(n), sx + 24, 169, 15, '#fff', 'left', OUT, 4); sx += 52; };
  if (B.block > 0) chip('block', B.block); if (B.burn > 0) chip('burn', B.burn); if (B.poison > 0) chip('poison', B.poison); if (B.tailCut) chip('weak', '↓');
  const tags = (S, x, y) => { for (const k in S) { if (!S[k]) continue; const label = `${ST_NAME[k]} ${S[k]}`; ctx.font = `800 13px ${FONT}`; const w = ctx.measureText(label).width + 16; rrect(ctx, x, y, w, 22, 11); ctx.fillStyle = '#0a1a22dd'; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = ST_COL[k]; ctx.stroke(); txt(label, x + w / 2, y + 16, 13, ST_COL[k], 'center', OUT, 3); x += w + 5; } };
  tags(B.pb, 24, 148); tags(B.eb, 520, 178);
  if (B.ab) { const A_ = AB[B.ab]; rrect(ctx, 700, 148, 146, 22, 11); ctx.fillStyle = '#0a1a22dd'; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = A_.col; ctx.stroke(); txt(`能力 ${A_.name}`, 773, 164, 12, A_.col, 'center', OUT, 3); txt(A_.help, 930, 196, 11.5, '#fff', 'right', OUT, 3.4); }
  const wk = weakOf(d.id);
  if (wk) { rrect(ctx, 852, 148, 80, 22, 11); ctx.fillStyle = '#0a1a22dd'; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = ELEM[wk].col; ctx.stroke(); txt(`弱点 ${ELEM_NAME[wk]}`, 892, 164, 12, ELEM[wk].col, 'center', OUT, 3); }
  if (B.foes.length > 1) for (let i = 0; i < B.foes.length; i++) {
    const f = foeView(i); if (f.dead) continue; const x = f.x - 62, sel = i === B.cur;
    bar(x, 418, 124, 14, f.shown / f.maxhp, '#ff8a6a', '#d93a3a', `${Math.ceil(f.hp)}`);
    const it2 = f.intent, lab = it2.t === 'atk' || it2.t === 'multi' ? '⚔' : it2.t === 'guard' ? '🛡' : it2.t === 'heal' ? '♥' : it2.t === 'debuff' ? '↓' : '↑';
    txt(lab, x - 4, 430, 14, '#fff', 'right', OUT, 3.4);
    if (sel) { const by = 190 + Math.sin(time * 6) * 4; poly(ctx, [[f.x - 12, by], [f.x + 12, by], [f.x, by + 16]], '#ffe27a', 3); }
    hit('foe' + i, f.x - 72, 200, 144, 234, () => { if (B.phase === 'idle') { select(i); SFX.tick(); } });
  }
  const can = canAct();
  for (let i = 0; i < 3; i++) {
    const r = RACK(i), w = G.rack[i], lock = B.locked.includes(i), usable = can && w && w.uses > 0 && !lock;
    const hov = usable && ptr.type === 'mouse' && ptr.x >= r.x && ptr.x <= r.x + r.w && ptr.y >= r.y && ptr.y <= r.y + r.h;
    ctx.save(); ctx.translate(0, hov ? -4 : 0);
    rrect(ctx, r.x, r.y + 4, r.w, r.h, 14); ctx.fillStyle = '#00000066'; ctx.fill();
    rrect(ctx, r.x, r.y, r.w, r.h, 14); ctx.fillStyle = w ? (usable ? vg(ctx, r.y, r.y + r.h, '#fffaf0', '#f2e2bd') : '#cfc3a8') : '#00000055'; ctx.fill(); ctx.lineWidth = 3.4; ctx.strokeStyle = hov ? '#ffcf5a' : OUT; ctx.stroke();
    if (w) {
      drawWeapon(ctx, w, r.x + 40, r.y + 44, .84);
      ctx.font = `800 ${w.name.length > 8 ? 12 : 14}px ${FONT}`; ctx.fillStyle = OUT; ctx.textAlign = 'left'; ctx.fillText(w.name, r.x + 84, r.y + 24);
      ctx.font = `700 11.5px ${FONT}`; ctx.fillStyle = '#5a4a3a'; const et = effText(w.eff); ctx.fillText(et.slice(0, 11), r.x + 84, r.y + 42); if (et.length > 11) ctx.fillText(et.slice(11, 22), r.x + 84, r.y + 57);
      const cap = w.cap || w.max; for (let k = 0; k < cap; k++) { ctx.beginPath(); ctx.arc(r.x + 90 + k * 11, r.y + 76, 4, 0, TAU); ctx.fillStyle = k < w.uses ? '#e8a12c' : '#00000033'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = OUT; ctx.stroke(); }
      if (lock) { ctx.fillStyle = '#2a1b2fcc'; rrect(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill(); txt('ぬすまれた！', r.x + r.w / 2, r.y + r.h / 2 + 6, 17, '#ff9a9a', 'center', OUT, 4); }
      if (w.elem) { rrect(ctx, r.x + r.w - 52, r.y - 8, 48, 18, 9); ctx.fillStyle = ELEM[w.elem].col; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = OUT; ctx.stroke(); txt(ELEM_NAME[w.elem], r.x + r.w - 28, r.y + 5, 11.5, '#fff', 'center', OUT, 3); }
      hit('use' + i, r.x, r.y, r.w, r.h, () => useWeapon(i), usable);
    }
    ctx.beginPath(); ctx.arc(r.x + 14, r.y + 14, 11, 0, TAU); ctx.fillStyle = OUT; ctx.fill(); txt(String(i + 1), r.x + 14, r.y + 19, 14, '#ffe27a', 'center', null);
    ctx.restore();
  }
  const [ax, ay, aw, ah] = BTN.aim; button('aim', ax, ay, aw, ah, B.aim === 'tail' ? `ねらい：${bn}` : 'ねらい：からだ', () => { if (!B.tailCut && (B.phase === 'idle' || B.phase === 'resolve')) { B.aim = B.aim === 'tail' ? 'body' : 'tail'; SFX.tick(); } }, { enabled: !B.tailCut && !B.dead, size: 15, c1: B.aim === 'tail' ? '#ffb4b4' : '#fff', c2: B.aim === 'tail' ? '#ff6f6f' : '#e0d4b8', dark: '#8a2e2e' });
  button('punch', BTN.punch[0], BTN.punch[1], BTN.punch[2], BTN.punch[3], `なぐる ${3 + G.floor}`, () => basic('punch'), { enabled: can, size: 15, c1: '#ffd9a0', c2: '#e89a4a' });
  button('guard', BTN.guard[0], BTN.guard[1], BTN.guard[2], BTN.guard[3], `まもる +${5 + G.floor}`, () => basic('guard'), { enabled: can, size: 15, c1: '#bfe6ff', c2: '#5aa0e0', dark: '#2a5a8a' });
  button('end', BTN.end[0], BTN.end[1], BTN.end[2], BTN.end[3], 'ターンおわり', endTurn, { enabled: B.phase === 'idle', size: 15, c1: '#fff', c2: '#e0d4b8', dark: '#8a7a5a' });
}
function drawFoxScene(mood, hp, offx = 0) {
  ctx.save(); ctx.translate(FOX_POS.x + offx, FOX_POS.y); ctx.scale(1.9, 1.9); drawFox(ctx, time, mood, hp); ctx.restore();
}
function drawScene() {
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; buttons = [];
  ctx.save();
  if (shake > .3) ctx.translate(rand(-shake, shake), rand(-shake, shake));
  rebuilt = false;
  drawStage(ctx, G ? G.floor : 0, time);
  drawAwakenBG(ctx);
  // 背景：まほうの せいしつで まわりが冷えたり熱くなったりする
  const [bk, ba] = baseEnv();
  drawEnvLayer(bk, ba); drawEnvLayer(env.kind2, env.a2); drawEnvLayer(env.kind, env.a);
  if (mode === 'title') {
    const id = titleIds[Math.floor(time / 3.2) % titleIds.length], k = (time % 3.2) / 3.2;
    drawEnemy({ def: { id, sc: FOE[id].sc, boss: FOE[id].boss }, hitT: 0, dead: false, deadT: 0, intro: k < .08 ? 1 - k / .08 : 0, mot: null }, 0);
    drawFoxScene('idle', 1);
  } else if (B) {
    for (let i = 0; i < B.foes.length; i++) { const f = foeView(i); if (!f.dead || f.deadT < 1) drawEnemy(f); }
    const P = foxPose(), hurtX = B.foxMood === 'hurt' ? -Math.sin(time * 60) * 4 : 0;
    ctx.save(); ctx.translate(FOX_POS.x + P.x + hurtX, FOX_POS.y + P.y);
    ctx.translate(0, -75); ctx.rotate(P.rot || 0); ctx.translate(0, 75); ctx.scale(1.75 * (P.sx || 1), 1.75 * (P.sy || 1));
    drawFox(ctx, time, B.foxMood, G.hp / G.maxHp, P); ctx.restore();
    if (P.arc != null && P.arc < 1) { // ふりぬきの あと
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(FOX_POS.x + P.x + 20, FOX_POS.y + P.y - 110); ctx.lineCap = 'round';
      const sweep = eout(P.arc / .55), fade = 1 - ein(P.arc);
      for (const [r, w, col, al] of [[112, 30, B.act.col || '#fff', .45], [106, 16, B.act.col || '#fff', .8], [106, 6, '#ffffff', 1], [80, 8, B.act.col || '#fff', .6]]) { ctx.globalAlpha = fade * al; ctx.lineWidth = w * fade; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, -2.5 + 2.2 * ein(P.arc), -2.5 + 3.7 * sweep); ctx.stroke(); }
      ctx.restore();
    }
    if (P.stab != null) { const q = eout(P.stab * 1.6), fade = 1 - ein(P.stab), x = FOX_POS.x + P.x + 60, y = FOX_POS.y - 92; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; for (let i = -2; i <= 2; i++) { ctx.globalAlpha = fade * (1 - Math.abs(i) * .25); ctx.strokeStyle = i ? (B.act.col || '#fff') : '#ffffff'; ctx.lineWidth = (6 - Math.abs(i) * 2) * fade; ctx.beginPath(); ctx.moveTo(x + q * 30 + Math.abs(i) * 14, y + i * 13); ctx.lineTo(x + q * 160 - Math.abs(i) * 20, y + i * 7); ctx.stroke(); } ctx.restore(); }
    if (G.block > 0 && (!B.act || B.act.type === 'brace')) hexShield(FOX_POS.x + 70, FOX_POS.y - 80, .45 + .1 * Math.sin(time * 4), .8);
  }
  for (const s of shots) { const e = s.t, x = s.x0 + (s.x1 - s.x0) * e, y = s.y0 + (s.y1 - s.y0) * e - Math.sin(Math.PI * e) * 40; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 2, x, y, 30); g.addColorStop(0, '#fff'); g.addColorStop(.4, s.col); g.addColorStop(1, s.col + '00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 30, 0, TAU); ctx.fill(); ctx.restore(); }
  for (const p of projs) { const e = ease(Math.min(1, p.t)); drawPart(ctx, p.part.foe, p.part.kind, p.x0 + (p.x1 - p.x0) * e, p.y0 + (p.y1 - p.y0) * e - Math.sin(Math.PI * e) * p.arc, p.rot, 1.1 - e * .2); }
  for (let i = 0; i < 16; i++) { const x = (i * 97 + time * (8 + i % 4 * 3)) % W, y = 120 + (i * 53) % 260 + Math.sin(time * 1.2 + i) * 14, a = .4 + .6 * Math.sin(time * 2 + i * 2); ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fillStyle = `rgba(255,240,150,${a * .25})`; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fillStyle = `rgba(255,255,200,${a})`; ctx.fill(); }
  for (const p of parts) {
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
    if (p.tail) { drawPart(ctx, p.tail, p.kind || 'tail', p.x, p.y, p.r, 1.2); }
    else if (p.hex) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 5); ctx.beginPath(); for (let k = 0; k < 6; k++) { const an = k * Math.PI / 3; k ? ctx.lineTo(Math.cos(an) * p.r, Math.sin(an) * p.r) : ctx.moveTo(Math.cos(an) * p.r, Math.sin(an) * p.r); } ctx.closePath(); ctx.fillStyle = '#7fd8ff'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); }
    else if (p.star) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 6); poly(ctx, [[0, -p.r * 1.8], [p.r * .6, -p.r * .6], [p.r * 1.8, 0], [p.r * .6, p.r * .6], [0, p.r * 1.8], [-p.r * .6, p.r * .6], [-p.r * 1.8, 0], [-p.r * .6, -p.r * .6]], p.col, 0); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fillStyle = p.col; ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  drawFx();
  ctx.restore();
  drawHud();
  for (const f of floats) { ctx.globalAlpha = clamp(f.life / .4, 0, 1); const s = f.size * (1 + Math.max(0, f.life - f.max + .15) * 1.5); txt(f.text, f.x, f.y, s, f.col, 'center', OUT, 5); } ctx.globalAlpha = 1;
  if (banner) { const k = banner.t / banner.max, a = clamp(Math.min(k * 5, (1 - k) * 8), 0, 1), s = ease(Math.min(1, (1 - k) * 6));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(480, 250); ctx.scale(.7 + s * .3, .7 + s * .3);
    rrect(ctx, -230, -46, 460, 92, 22); ctx.fillStyle = '#10303acc'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd36b'; ctx.stroke();
    txt(banner.a, 0, 6, 34, '#ffe27a', 'center', OUT, 7); txt(banner.b, 0, 34, 16, '#fff', 'center', OUT, 4); ctx.restore(); }
  if (mode === 'play' && B && ptr.type === 'mouse') txt('1・2・3 ぶき　4 なぐる　5 まもる　T ねらい　E ターンおわり', 24, 140, 12, '#ffe9b0', 'left', OUT, 3.4);
}

// ---------------------------------------------------------------- 入力
function pos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
function hitBtn(p) { for (let i = buttons.length - 1; i >= 0; i--) { const b = buttons[i]; if (b.en && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b; } return null; }
const wantMusic = () => (mode === 'play' && B) ? (B.def.boss ? 'boss' : 'battle') : (mode === 'camp' || mode === 'smith') ? 'shop' : 'title';
cv.addEventListener('pointerdown', e => {
  ac(); if (!Music.timer && !muted) Music.play(wantMusic());
  const p = pos(e); Object.assign(ptr, p, { type: e.pointerType, down: true, inside: true }); try { cv.setPointerCapture(e.pointerId); } catch (_) { }
  const b = hitBtn(p); if (b) { ptr.btn = b; if (b.act) b.act(); }
});
cv.addEventListener('pointermove', e => { Object.assign(ptr, pos(e), { type: e.pointerType, inside: true }); });
cv.addEventListener('pointerup', () => { ptr.btn = null; ptr.down = false; });
cv.addEventListener('pointercancel', () => { ptr.btn = null; ptr.down = false; });
cv.addEventListener('pointerleave', () => { ptr.inside = false; });
ov.addEventListener('pointerdown', () => { ac(); if (!Music.timer && !muted) Music.play(wantMusic()); });
addEventListener('keydown', e => {
  if (AC && !Music.timer && !muted) Music.play(wantMusic());
  if (mode !== 'play') return;
  if (['1', '2', '3'].includes(e.key)) useWeapon(+e.key - 1);
  if (e.key === '4') basic('punch'); if (e.key === '5') basic('guard');
  if (e.key === 't' || e.key === 'T') { if (B && !B.tailCut) { B.aim = B.aim === 'tail' ? 'body' : 'tail'; SFX.tick(); } }
  if (e.key === 'e' || e.key === 'E') endTurn();
  if (e.key === 'q' || e.key === 'Q' || e.key === 'Tab') { e.preventDefault(); cycleTarget(); }
  if (e.key === 'g' || e.key === 'G') showGuide();
});

// ---------------------------------------------------------------- てきの しあげ：陰・ハイライト・質感
const TEX = {};
function texFor(id) {
  if (TEX[id]) return TEX[id];
  const Fo = FOE[id], c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); const r = rng(id.length * 31 + id.charCodeAt(0));
  const scaly = ['rockwyvern', 'tongue', 'hydra', 'yamata', 'frog', 'goblin', 'fanbeast', 'goldslime', 'firedrake', 'frostdrake', 'dragonking', 'crab', 'beetle', 'scorpion'].includes(id), furry = ['wolf', 'icewolf', 'weasel', 'owl', 'minotaur', 'bat', 'boar', 'bear', 'lightcat', 'thunderbird', 'phoenix', 'spider'].includes(id), stone = ['golem', 'skeleton', 'treant', 'mimic'].includes(id);
  g.strokeStyle = Fo.col[0]; g.fillStyle = Fo.col[0];
  if (scaly) { g.globalAlpha = .5; g.lineWidth = 2; for (let y = 0; y < 160; y += 14) for (let x = (y / 14 % 2) * 9; x < 170; x += 18) { g.beginPath(); g.arc(x, y, 9, 0, Math.PI); g.stroke(); } }
  else if (furry) { g.globalAlpha = .55; g.lineWidth = 1.6; for (let i = 0; i < 260; i++) { const x = r() * 160, y = r() * 160; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3, y + 5, x + 1, y + 12); g.stroke(); } }
  else if (stone) { g.globalAlpha = .5; for (let i = 0; i < 160; i++) { g.beginPath(); g.arc(r() * 160, r() * 160, r() * 3 + .6, 0, TAU); g.fill(); } g.lineWidth = 1.6; for (let i = 0; i < 7; i++) { g.beginPath(); let x = r() * 160, y = r() * 160; g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += r() * 22 - 8, y += r() * 22 - 8); g.stroke(); } }
  else { g.globalAlpha = .35; for (let i = 0; i < 120; i++) { g.beginPath(); g.arc(r() * 160, r() * 160, r() * 2.4 + .5, 0, TAU); g.fill(); } }
  return TEX[id] = c;
}
let fxA = null;
function finishEnemy(e, id, S) {
  if (!fxA) { fxA = document.createElement('canvas'); fxA.width = fxA.height = S; }
  const A = fxA.getContext('2d'), src = e.canvas;
  e.save(); e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'source-atop';
  if (typeof SPEC === 'undefined' || !SPEC[id] && id !== 'mimic' && id !== 'treant') { e.globalAlpha = .22; e.fillStyle = e.createPattern(texFor(id), 'repeat'); e.fillRect(0, 0, S, S); e.globalAlpha = 1; }
  const gr = e.createLinearGradient(0, S * .15, 0, S * .93); gr.addColorStop(0, 'rgba(255,248,220,.2)'); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,0,40,.2)');
  e.fillStyle = gr; e.fillRect(0, 0, S, S);
  const rim = (dx, dy, col, a, blur) => {
    A.setTransform(1, 0, 0, 1, 0, 0); A.globalCompositeOperation = 'source-over'; A.clearRect(0, 0, S, S); A.drawImage(src, 0, 0);
    A.globalCompositeOperation = 'destination-out'; A.filter = `blur(${blur}px)`; A.drawImage(src, dx, dy); A.filter = 'none';
    A.globalCompositeOperation = 'source-in'; A.fillStyle = col; A.fillRect(0, 0, S, S);
    e.globalAlpha = a; e.drawImage(fxA, 0, 0); e.globalAlpha = 1;
  };
  washEnemy(e, id, S);
  rim(-20, -26, '#12002a', .3, 3); rim(9, 11, '#fff0c8', .24, 1.5);
  const sp = e.createRadialGradient(S * .4, S * .42, 4, S * .4, S * .42, S * .3); sp.addColorStop(0, 'rgba(255,240,200,.12)'); sp.addColorStop(1, 'rgba(255,255,255,0)'); e.fillStyle = sp; e.fillRect(0, 0, S, S);
  e.restore();
}

// ---------------------------------------------------------------- メインループ
function resize() {
  const s = Math.min(innerWidth / W, innerHeight / H), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(H * s) + 'px'; cv.width = Math.round(W * s * dpr); cv.height = Math.round(H * s * dpr);
}
addEventListener('resize', resize);
let last = 0, SPEED = 1;
function frame(ts) {
  const dt = Math.min(.033, (ts - last) / 1000 || .016); last = ts;
  for (let i = 0; i < SPEED; i++) { try { update(dt); } catch (err) { console.error(err); } }
  try { drawScene(); } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}
resize(); showTitle(); requestAnimationFrame(frame);
window.__shippo = { get G() { return G; }, get B() { return B; }, newRun, startBattle, showTitle, endTurn, useWeapon, basic, killEnemy, showSmith, showCamp, FOE, POOLS, ELEM, KIND, makeWeapon, makeAcc, enemyFx, elemFx, fx, setEnv, env, setFloor(n) { G.floor = n; }, setSpeed(n) { SPEED = n; }, setFoe(id) { G.foes[G.floor] = id; }, Music };
