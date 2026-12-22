'use strict';
// しっぽクロー：敵の固有能力。強くなる時は 見た目も変わる
const AB = {
  revive: { name: 'ふっかつ', col: '#bfe4ff', help: '1回だけ よみがえり、強くなる' },
  rage: { name: 'いかり', col: '#ff4a30', help: 'HPが半分になると 強くなる' },
  grow: { name: 'せいちょう', col: '#ffb020', help: '番がくるたび 強くなる' },
  split: { name: 'ぶんれつ', col: '#70e8a0', help: 'たおすと 小さく分かれる' },
  regen: { name: 'さいせい', col: '#8ae060', help: '番がくるたび HPがもどる' },
  thorns: { name: 'とげ', col: '#e0e070', help: 'こうげきすると ダメージを返される' },
  drain: { name: 'きゅうけつ', col: '#ff6a9a', help: 'あたえたダメージで HPがもどる' },
  dodge: { name: 'みかわし', col: '#a0d8ff', help: 'ときどき こうげきを かわす' },
  armor: { name: 'よろい', col: '#8fd8ff', help: 'ぶいを こわすまで ダメージをへらす' },
};
const AB_OF = {};
for (const [k, ids] of Object.entries({
  revive: 'mushroom skeleton ghost phoenix dragonking yamata', rage: 'boar bear minotaur wolf icewolf firedrake crab', grow: 'goblin thunderbird lich',
  split: 'slime blueslime jelly', regen: 'treant hydra frog tongue', thorns: 'beetle scorpion', drain: 'bat spider eyeball', dodge: 'wisp weasel fanbeast lightcat owl goldslime',
  armor: 'golem knightslime rockwyvern frostdrake mimic',
})) for (const id of ids.split(' ')) AB_OF[id] = k;

const abInit = id => ({ ab: AB_OF[id] || null, form: 0, stacks: 0, atkMul: 1, risen: false, safe: 0, shove: 0, horns: null });
const lookOf = f => f.form ? f.ab : (f.ab === 'armor' && !f.tailCut) || f.ab === 'thorns' ? f.ab : null;

function evolve(banner_) {
  const col = charCol(B); B.horns = null; shake = 18; flash(B.ab === 'revive' ? '#e8f6ff' : col, .45, .6); SFX.roar();
  if (B.ab === 'revive') B.lightAt = time;
  fx('ring', { x: EN_BODY.x, y: EN_BODY.y, r0: 20, r1: 260, col, dur: .7 }); fx('orbit', { x: EN_BODY.x, y: EN_BODY.y, s: 1.4, dur: .9, col });
  setBanner(banner_, `${B.def.name} の こうげきが 強くなった！`, 1.7);
}
// HPが0になった時。たおれずに すむなら true
function tryRise() {
  if (B.ab === 'revive' && !B.risen) {
    B.risen = true; B.hp = Math.round(B.maxhp * .55); B.burn = B.poison = 0; B.block = 0; B.form = 1; B.atkMul = 1.45; B.safe = time + 1;
    floatText(EN_BODY.x, EN_BODY.y - 170, 'よみがえった！', AB.revive.col, 34); evolve('ふっかつ！'); return true;
  }
  if (B.ab === 'split' && !B.risen && !B.def.boss) {
    B.risen = true; const hp = Math.max(8, Math.round(B.maxhp * .34)), id = B.def.id;
    const small = () => ({ ...B.def, hp, pat: B.def.pat.map(q => q.v != null && q.t !== 'heal' ? { ...q, v: Math.max(1, Math.round(q.v * .6)) } : { ...q }) });
    Object.assign(B, { def: small(), hp, maxhp: hp, shown: hp, burn: 0, poison: 0, block: 0, safe: time + .9, intro: .35, tailCut: B.tailCut });
    floatText(EN_BODY.x, EN_BODY.y - 170, 'ぶんれつ！', AB.split.col, 34); SFX.slip(); burst(EN_BODY.x, EN_BODY.y, AB.split.col, 26);
    if (B.foes.length === 1) { // 1体だけなら 2体に分かれる
      B.mul = .72; B.x = SPOTS[1][0]; saveFoe();
      const twin = { ...B.foes[0], def: small(), x: SPOTS[1][1], slot: 1, idx: 1, eb: noSt(), intro: .55, mot: null };
      twin.intent = twin.def.pat[1 % twin.def.pat.length]; B.foes.push(twin); placeFoe();
    } else B.mul *= .8;
    return true;
  }
  return false;
}
// こうげきを うけた時（ダメージを返す。0なら かわした）
function abHit(body, o) {
  if (o.fixed) return body;
  if (B.ab === 'dodge' && Math.random() < .2) { floatText(EN_BODY.x, EN_BODY.y - 130, 'かわした！', AB.dodge.col, 28); B.shove = -.4; SFX.swing(); return 0; }
  if (B.ab === 'armor' && !B.tailCut) body = Math.max(1, Math.round(body * .6));
  if (B.ab === 'thorns' && G.hp > 1) { const d = Math.max(1, Math.round(2 + G.floor * .5)); G.hp = Math.max(1, G.hp - d); floatText(FOX_POS.x, FOX_POS.y - 120, `とげ -${d}`, AB.thorns.col, 24); }
  return body;
}
function abAfterHit() {
  if (B.ab === 'rage' && !B.form && B.hp > 0 && B.hp <= B.maxhp * .5) { B.form = 1; B.atkMul = 1.4; floatText(EN_BODY.x, EN_BODY.y - 170, 'おこった！', AB.rage.col, 34); evolve('いかり！'); }
}
// 敵の番の はじめ
function abTurn() {
  if (B.ab === 'regen' && B.hp < B.maxhp) { const v = Math.round(B.maxhp * .07); B.hp = Math.min(B.maxhp, B.hp + v); floatText(EN_BODY.x - 40, EN_BODY.y - 120, `+${v}`, AB.regen.col, 26); fx('orbit', { x: EN_BODY.x, y: EN_BODY.y, s: .9, dur: .7, col: AB.regen.col }); }
  if (B.ab === 'grow' && B.stacks < 5) { B.stacks++; B.atkMul = 1 + .12 * B.stacks; floatText(EN_BODY.x + 40, EN_BODY.y - 150, `せいちょう ${B.stacks}`, AB.grow.col, 24); if (B.stacks === 2) { B.form = 1; evolve('せいちょう！'); } else if (B.stacks > 2) B.horns = null; }
}
const abDrain = v => { if (B && B.ab === 'drain' && !B.dead && v > 0) { const h = Math.ceil(v * .6); B.hp = Math.min(B.maxhp, B.hp + h); floatText(EN_BODY.x, EN_BODY.y - 150, `きゅうけつ +${h}`, AB.drain.col, 22); } };

// ---- 見た目の変化：色を変え、体の中から 角や結晶を生やし、ふちを光らせる
function findRoots(cv) {
  const N = 110, s = document.createElement('canvas'); s.width = s.height = N; const g = s.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data, top = [];
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (d[(y * N + x) * 4 + 3] > 200) { top.push([x, y]); break; }
  if (top.length < 8) return [];
  const cx = (top[0][0] + top[top.length - 1][0]) / 2, out = [], k = cv.width / N;
  for (let i = 0; i < 7; i++) { const p = top[Math.floor((i + .5) / 7 * top.length)]; out.push({ x: p[0] * k, y: (p[1] + 5) * k, ang: -Math.PI / 2 + (p[0] - cx) / N * 2.4, len: (.8 + (i % 3) * .28) }); }
  return out;
}
let abA = null;
function drawForm(e, f, S) {
  const look = lookOf(f); if (!look) return;
  const col = charCol(f), big = f.form, src = e.canvas;
  if (!f.horns) f.horns = findRoots(src);
  e.save(); e.setTransform(1, 0, 0, 1, 0, 0);
  if (big) { // 体の色を変える
    e.globalCompositeOperation = 'source-atop';
    e.fillStyle = col; e.globalAlpha = look === 'rage' ? .24 : .16; e.fillRect(0, 0, S, S); e.globalAlpha = 1;
  }
  // 角・結晶（体の後ろに描くので、根もとは 体の中にうまる）
  e.globalCompositeOperation = 'destination-over'; e.lineJoin = 'round';
  const L = S * (big ? .1 + .012 * f.stacks : .062);
  for (const h of f.horns) {
    const ux = Math.cos(h.ang), uy = Math.sin(h.ang), l = L * h.len, root = [h.x - ux * 26, h.y - uy * 26], mid = [h.x + ux * l * .55 - uy * l * .14, h.y + uy * l * .55 + ux * l * .14], tip = [h.x + ux * l, h.y + uy * l];
    const P = taper([root, mid, tip], l * .34, 2, .15, 9);
    const gr = e.createLinearGradient(root[0], root[1], tip[0], tip[1]); gr.addColorStop(0, '#2a1810'); gr.addColorStop(.5, col); gr.addColorStop(1, '#ffffff');
    // destination-over は 後に描いたものが下になるので、ひかり → 本体 → ふち の順
    curve(e, [mid, tip], 3, '#ffffffcc'); pathOf(e, P); e.fillStyle = gr; e.fill(); e.lineWidth = 9; e.strokeStyle = OUT; e.stroke();
  }
  if (big) { // ふちの光
    if (!abA) { abA = document.createElement('canvas'); abA.width = abA.height = S; }
    const A = abA.getContext('2d'); A.globalCompositeOperation = 'source-over'; A.clearRect(0, 0, S, S); A.drawImage(src, 0, 0); A.globalCompositeOperation = 'source-in'; A.fillStyle = col; A.fillRect(0, 0, S, S);
    e.globalAlpha = .5; for (const [dx, dy] of [[-7, -7], [7, -5]]) e.drawImage(abA, dx, dy);
  }
  e.restore();
}
