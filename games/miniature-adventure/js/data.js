// 仲間・敵・わざの数字
'use strict';
const TYPE = { cut: { n: '斬', c: '#e8402f' }, hit: { n: '打', c: '#f0a81c' }, mag: { n: '魔', c: '#3f8fe0' } };
const ALLY = {
  haru: { n: 'ハル', job: '指ぬきの剣士', type: 'cut', hp: 44, ghp: 6.4, atk: 10.5, gatk: 1.55, spd: 10, col: '#e2452f', txt: '手のひらサイズになってしまった、この部屋の主。武器はえんぴつの剣。',
    sk: [{ n: 'ぐるぐる斬り', cost: 2, k: 'all', type: 'cut', pow: .85, d: '敵ぜんぶを 斬る' }, { n: 'とどめの一筆', cost: 3, k: 'one', type: 'cut', pow: 2.5, d: '1体に とても強い 斬り' }] },
  penta: { n: 'ペンタ', job: '氷のペンギン', type: 'mag', hp: 38, ghp: 5.6, atk: 10, gatk: 1.5, spd: 8, col: '#3f9fe0', txt: 'びんの王冠が じまん。つめたい息で なんでも こおらせる。',
    sk: [{ n: 'こおりの息', cost: 2, k: 'all', type: 'mag', pow: .8, d: '敵ぜんぶに 魔法', fx: '#a8e2ff' }, { n: 'ゆきのたて', cost: 2, k: 'shield', d: '3ターン みんなの 受けるダメージを へらす', fx: '#d8f3ff' }] },
  moko: { n: 'もこ', job: 'ぬいもの医者', type: 'hit', hp: 48, ghp: 6.6, atk: 8.6, gatk: 1.3, spd: 6, col: '#c98a52', txt: '古い ぬいぐるみ。はりと糸で、みんなの傷を ぬいあわせる。',
    sk: [{ n: 'ぬいぬい', cost: 1, k: 'heal', pow: .5, d: '1人を 回復', fx: '#ffb3c4' }, { n: 'ふかふかハグ', cost: 3, k: 'healall', pow: .42, d: 'みんなを 回復。たおれた仲間も 起きる', fx: '#ffd0a8' }] },
  gao: { n: 'ガオ', job: 'ソフビの怪獣', type: 'hit', hp: 52, ghp: 7, atk: 11.2, gatk: 1.65, spd: 5, col: '#5fb344', txt: 'こわい顔だけど、ひとりで寝るのは にがて。炎は本物そっくり。',
    sk: [{ n: 'しっぽドカン', cost: 2, k: 'one', type: 'hit', pow: 1.75, stab: 2, d: '1体を 打つ。すごく ぐらつかせる' }, { n: 'ほのおの息', cost: 3, k: 'all', type: 'mag', pow: 1.1, d: '敵ぜんぶに 炎の魔法', fx: '#ff8a35' }] },
  kage: { n: 'カゲマル', job: 'カッター忍者', type: 'cut', hp: 38, ghp: 5.4, atk: 11.4, gatk: 1.75, spd: 14, col: '#4a4270', txt: 'ベッドの下の くらやみで修行中。「拙者」と言いたいだけ。',
    sk: [{ n: 'かげぬい', cost: 2, k: 'one', type: 'cut', pow: 1.4, stun: 1, d: '1体を 斬り、1回 動けなくする' }, { n: 'みだれ斬り', cost: 3, k: 'rand', type: 'cut', pow: .72, hits: 4, d: 'ばらばらに 4回 斬る' }] },
  mimi: { n: 'ミミ', job: 'マッチ棒の魔女', type: 'mag', hp: 36, ghp: 5.2, atk: 11.8, gatk: 1.8, spd: 9, col: '#8a5fc0', txt: '月の夜にだけ 魔法がつかえる…と言うが、昼でも つかえる。',
    sk: [{ n: 'ほしのあめ', cost: 3, k: 'all', type: 'mag', pow: 1.2, d: '敵ぜんぶに 星の魔法', fx: '#ffe27a' }, { n: 'ねじまきダンス', cost: 2, k: 'power', d: '3ターン みんなの 攻撃力アップ', fx: '#ffb3d1' }] },
  buriki: { n: 'ブリキン', job: 'ブリキのロボ', type: 'hit', hp: 60, ghp: 7.8, atk: 10.4, gatk: 1.55, spd: 4, col: '#c9402f', txt: 'たなの てっぺんで 40年 仲間を待っていた。ねじは まだ まわる。',
    sk: [{ n: 'ロケットパンチ', cost: 2, k: 'one', type: 'hit', pow: 2.1, d: '1体に 強い 打撃', fx: '#cfd4da' }, { n: 'てっぺき', cost: 1, k: 'taunt', d: '2ターン 敵の攻撃を ひきつけて 半分にする', fx: '#ffe58a' }] },
  maneki: { n: 'まねき', job: '金のまねきねこ', type: 'hit', hp: 54, ghp: 7.2, atk: 12, gatk: 1.8, spd: 11, col: '#e8b02e', txt: 'シールを ぜんぶ集めた人の前にだけ あらわれる、伝説のフィギュア。',
    sk: [{ n: 'こばんシャワー', cost: 3, k: 'all', type: 'hit', pow: 1.3, d: '敵ぜんぶに 小判の雨', fx: '#ffd75e' }, { n: 'ふくまねき', cost: 2, k: 'healall', pow: .3, d: 'みんなを 回復。たおれた仲間も 起きる', fx: '#fff0a8' }] }
};
const ORDER = ['haru', 'penta', 'moko', 'gao', 'kage', 'mimi', 'buriki', 'maneki'];
// stab: ころぶまでの ぐらぐら の数
const FOE = {
  keshi: { n: 'ケシゴン', hp: 25, atk: 7, spd: 5, weak: 'cut', stab: 2, mv: [{ n: 'とびかかり', pow: 1 }, { n: 'けしカス', k: 'all', pow: .55, fx: '#d8d4dd' }] },
  togarin: { n: 'トガリン', hp: 28, atk: 8.4, spd: 9, weak: 'hit', stab: 2, mv: [{ n: 'とがりづき', pow: 1.1 }, { n: '二れんづき', pow: .62, hits: 2 }] },
  clipper: { n: 'ダブルクリッパー', hp: 36, atk: 8, spd: 4, weak: 'mag', stab: 2, mv: [{ n: 'はさむ', pow: 1.1 }, { n: 'ちからをためる', k: 'charge' }] },
  hokori: { n: 'ほこりん', hp: 22, atk: 7, spd: 8, weak: 'mag', stab: 1, mv: [{ n: 'もふもふアタック', pow: 1 }, { n: 'ほこりまみれ', k: 'all', pow: .5, fx: '#a9a3b3' }] },
  sock: { n: 'ソックン', hp: 32, atk: 8.2, spd: 7, weak: 'cut', stab: 2, mv: [{ n: 'かみつき', pow: 1.1 }, { n: 'まきつき', pow: .7, stun: 1 }] },
  dice: { n: 'コロダイ', hp: 34, atk: 7.6, spd: 6, weak: 'hit', stab: 2, mv: [{ n: 'サイコロころがし', k: 'dice', pow: .42 }] },
  chui: { n: 'チューイ', hp: 25, atk: 7.6, spd: 13, weak: 'mag', stab: 2, mv: [{ n: 'ゼンマイダッシュ', pow: 1 }, { n: 'ネジどろぼう', pow: .7, steal: 1 }] },
  daruma: { n: 'ダルマッチョ', hp: 46, atk: 9, spd: 3, weak: 'cut', stab: 3, mv: [{ n: 'ずつき', pow: 1.15 }, { n: 'ちからをためる', k: 'charge' }] },
  pikari: { n: 'ピカリ', hp: 24, atk: 7.6, spd: 11, weak: 'hit', stab: 1, mv: [{ n: 'まぶしいビーム', k: 'shoot', pow: 1, fx: '#fff0a0' }, { n: 'でんき ぶんけ', k: 'heal', pow: .3, fx: '#fff0a0' }] },
  wani: { n: 'ガチャワニ', boss: 1, title: '文ぼうぐの 番人', hp: 235, atk: 9, spd: 6, weak: 'mag', stab: 4, mv: [{ n: 'ガチャン！', pow: 1.1 }, { n: 'はりの れんしゃ', k: 'shoot', pow: .5, hits: 3, fx: '#dfe4ec' }, { n: '大口をあけた', k: 'charge' }] },
  sucker: { n: 'スイコミ大王', boss: 1, title: 'ゆかの 支配者', hp: 185, atk: 7.3, spd: 7, weak: 'cut', stab: 4, mv: [{ n: 'たいあたり', pow: 1.15 }, { n: 'ごうおん すいこみ', k: 'all', pow: .62, steal: 1, fx: '#9aa2b8' }, { n: 'ほこりを はきだした', k: 'summon', id: 'hokori' }, { n: 'モーターぜんかい', k: 'charge' }] },
  jiriri: { n: 'ジリリ大帝', boss: 1, title: '時をまもる 金の王', hp: 270, atk: 8.6, spd: 9, weak: 'hit', stab: 4, mv: [{ n: '王の つえ', pow: 1.2 }, { n: 'めざましベル', k: 'all', pow: .65, fx: '#ffd75e' }, { n: '時間よ とまれ', k: 'shoot', pow: .7, stun: 1, fx: '#b99cff' }, { n: 'ねじを まいている', k: 'charge' }] }
};
const foeStat = (id, lv) => { const f = FOE[id]; return { hp: Math.round(f.hp * (f.boss ? 1.16 : 1.1) * (1 + .185 * (lv - 1))), atk: f.atk * 1.16 * (1 + .16 * (lv - 1)), xp: (5 + lv * 1.8) * (f.boss ? 5 : 1), beads: Math.round((4 + lv) * (f.boss ? 7 : 1)) }; };
const need = lv => 12 + lv * 6;
const polishCost = s => [40, 90, 170][s];
const allyStat = (id, lv, star) => { const a = ALLY[id], k = 1 + .1 * (star || 0); return { hp: Math.round((a.hp + a.ghp * (lv - 1)) * k), atk: (a.atk + a.gatk * (lv - 1)) * k }; };
