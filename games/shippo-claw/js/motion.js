'use strict';
// しっぽクロー：キツネの こうげきと まもりの 動き（時間から姿勢を なめらかに作る）
const eio = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };          // ゆっくり始まって ゆっくり止まる
const eout = k => { k = clamp(k, 0, 1); return 1 - Math.pow(1 - k, 3); };       // いきおいよく出て すっと止まる
const ein = k => { k = clamp(k, 0, 1); return k * k * k; };                     // ためてから 一気に
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const mixN = (a, b, k) => a + (b - a) * k;
// 姿勢の並び [時刻, {値}] を なめらかに つなぐ
function track(t, keys) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [ta, A] = keys[i], [tb, B_, ease_ = eio] = keys[i + 1], k = ease_(seg(t, ta, tb)), P = {};
  for (const n of ['x', 'y', 's', 'swing', 'rot', 'sx', 'sy', 'reach']) P[n] = mixN(A[n], B_[n], k);
  return P;
}
const POSE0 = { x: 0, y: 0, s: 0, swing: .4, rot: 0, sx: 1, sy: 1, reach: 27 };
const K = o => ({ ...POSE0, ...o });
const isShield = w => !!w && (w.base.kind === 'hide' || w.base.kind === 'shell');
// こうげきの 長さと、当たる時刻
function actSpec(w, toEnemy, times) {
  if (!toEnemy) return { type: 'brace', dur: 1.0, hit: .4, extra: 0 };
  const extra = .3 * (Math.max(1, times) - 1);
  if (isShield(w)) return { type: 'shield', dur: 2.0 + extra, hit: .95, extra };
  const form = w ? FORM_OF[w.base.kind] : 'claw';
  if (form === 'magic') return { type: form, dur: 1.75 + extra, hit: 1.0, extra };
  return { type: form, dur: 1.9 + extra, hit: .98, extra };
}
function actPose(a) {
  const t = a.t, dx = a.dx, E = a.extra, D = a.dur, w = a.w;
  let P;
  if (a.type === 'brace') { // 盾を かまえる：一歩ふんばって、ぐっと前に出す
    P = track(t, [[0, K()], [.18, K({ s: .5, sx: 1.08, sy: .9, x: -8, swing: -.5 })], [.42, K({ s: .55, x: 6, swing: 0, reach: 34, rot: .1, sy: .94, sx: 1.04 }), eout], [D, K({ s: .55, swing: 0, reach: 30, rot: .06, sy: .96 })]]);
    P.shield = 1;
  } else if (a.type === 'shield') { // かまえる → ためる → 体ごと 押し込む → ふりぬく → もどる
    const push = [[0, K()], [.24, K({ s: .55, swing: 0, reach: 30, x: -6, sy: .92, sx: 1.06 })], [.55, K({ s: .5, swing: .05, reach: 16, x: -26, rot: -.1, sy: .86, sx: 1.12 })],
      [.95, K({ s: .55, swing: 0, reach: 34, x: dx - 6, rot: .24, sx: 1.14, sy: .9 }), ein], [1.3 + E, K({ s: .7, swing: -.05, reach: 46, x: dx + 46, rot: .34, sx: 1.06, sy: .95 }), eout],
      [1.48 + E, K({ s: .8, swing: -.35, reach: 40, x: dx + 30, rot: -.06, y: -14, sy: 1.08, sx: .95 }), eout], [D, K()]];
    P = track(t, push);
    if (t > .98 && t < 1.3 + E) { P.x += Math.sin(t * 70) * 2.2; P.y += Math.abs(Math.sin(t * 46)) * -1.5; } // 押し合いの ふるえ
    if (t > 1.48 + E) P.y -= Math.sin(Math.PI * seg(t, 1.48 + E, D)) * 46;
    P.shield = t > .1 && t < 1.7 + E ? 1 : 0;
  } else if (a.type === 'magic') { // 杖をかかげて 浮かび、ふりおろして 放つ
    P = track(t, [[0, K()], [.3, K({ s: .8, swing: -1.2, x: -10, sy: .92, sx: 1.05 })], [.75, K({ s: 1, swing: -1.65, reach: 36, y: -44, rot: -.16, sy: 1.06 })], [.92, K({ s: 1, swing: -2.1, reach: 36, y: -54, rot: -.24 })],
      [1.08, K({ s: 1, swing: .15, reach: 42, y: -30, x: 18, rot: .24, sx: 1.08 }), ein], [1.35 + E, K({ s: 1, swing: .35, reach: 36, y: -10, rot: .08 })], [D, K()]]);
    P.y += Math.sin(t * 9) * 3 * seg(t, .4, .7) * (1 - seg(t, 1.3, 1.6));
  } else { // 近づく → 立ってためる → とびかかって ふる → のこす → 宙返りで もどる
    const spear = a.type === 'spear', whip = a.type === 'whip';
    const wind = spear ? K({ s: .95, swing: .12, reach: 6, x: dx - 40, rot: -.2, sx: .96, sy: .96 }) : whip ? K({ s: 1, swing: -3.5, reach: 30, x: dx - 34, rot: -.3, sy: 1.05 }) : K({ s: 1, swing: -2.5, reach: 30, x: dx - 26, rot: -.28, sy: 1.07, sx: .95 });
    const hitP = spear ? K({ s: .9, swing: .06, reach: 52, x: dx + 34, rot: .22, sx: 1.16, sy: .9 }) : whip ? K({ s: 1, swing: .55, reach: 44, x: dx + 8, y: -16, rot: .26, sx: 1.08 }) : K({ s: 1, swing: 1.15, reach: 36, x: dx + 26, y: -4, rot: .42, sx: 1.1, sy: .9 });
    P = track(t, [[0, K()], [.16, K({ sy: .88, sx: 1.1, x: -8 })], [.5, K({ x: dx - 30, rot: .08 }), eio], [.66, K({ s: .5, x: dx - 26, sy: .84, sx: 1.14, swing: -.9 })],
      [.86, { ...wind, y: spear ? 0 : -52 }, eout], [.98, hitP, ein], [1.24 + E, { ...hitP, swing: hitP.swing + .18, rot: hitP.rot * .5, sy: .94, sx: 1.05, y: 0 }, eout], [1.42 + E, K({ s: .4, x: dx, sy: .86, sx: 1.12, swing: .9 })], [D, K()]]);
    if (t > .16 && t < .5) { const k = seg(t, .16, .5); P.run = k * TAU * 2; P.y -= Math.abs(Math.sin(k * Math.PI * 2)) * 18; }
    if (t > 1.42 + E) { const k = seg(t, 1.42 + E, D); P.y -= Math.sin(Math.PI * k) * 92; P.rot -= eio(k) * TAU; } // 宙返り
    if (E && t > .98 && t < .98 + E + .14) { // 連続こうげき
      const k = ((t - .98) % .3) / .3, q = k < .55 ? -eio(k / .55) : -1 + ein((k - .55) / .45);
      if (spear) P.reach += q * 34; else { P.swing += q * 2.6; P.rot += q * .26; } P.y += q * 16;
    }
    // ふりぬきの あと（当たる瞬間の前後）
    if (!spear && t > .86 && t < 1.2) P.arc = seg(t, .86, 1.2);
    if (spear && t > .9 && t < 1.22) P.stab = seg(t, .9, 1.22);
  }
  const hasW = w && t > (a.type === 'shield' || a.type === 'brace' ? .06 : .55) && t < D - .22;
  P.w = hasW ? w : null; if (!hasW) P.swing = P.s > .3 ? P.swing : null;
  return P;
}
// 盾を かまえたまま 待つ姿勢
const bracePose = (w, t) => ({ ...K({ s: .55, swing: 0, reach: 30 + Math.sin(t * 2.4) * 1.5, rot: .06, sy: .96 + Math.sin(t * 2.4) * .012 }), w, shield: 1 });
