'use strict';
/* 生き物・装備・潜航地点の数字 */
// ai: hunt=おそう flee=にげる drift=ただよう crawl=はう boss=主
const SP = {
  lantern: { n: 'ハダカイワシ', shape: 'lantern', size: .34, hp: 6, pay: 300, ai: 'school', spd: 2.4, look: { amp: .07, k: 7, rough: .22, metal: .75, scale: .5, glow: 0x63c8ff, gl: 1.4, iris: 0x9fb7bd, env: 1.4, hinge: .16 }, note: '腹の発光器で自分の影を消す。深海でもっとも数の多い魚のなかま。' },
  hatchet: { n: 'テンガンムネエソ', shape: 'hatchet', size: .62, hp: 16, pay: 1200, ai: 'flee', spd: 2.6, look: { amp: .06, k: 6, rough: .12, metal: .95, glow: 0x7fb8ff, gl: 1.6, iris: 0xd9c46a, env: 1.8, mott: .15, hinge: .1 }, note: '鏡のような体と、上だけを見る筒の目をもつ。' },
  viper: { n: 'ホウライエソ', shape: 'viper', size: 1.7, hp: 42, pay: 4200, ai: 'hunt', dmg: 11, spd: 2.2, dash: 11, look: { alb: 1.8, amp: .085, k: 7.5, eel: .45, rough: .3, metal: .35, scale: .8, glow: 0x5fd0ff, gl: 1.3, iris: 0x9fd6c4, env: 1.1, hinge: .15, gape: 1.35 }, note: '口からはみ出す牙で獲物を串ざしにする。背びれの先の光でおびきよせる。' },
  fangtooth: { n: 'オニキンメ', shape: 'fangtooth', size: 1.15, hp: 60, pay: 6000, ai: 'hunt', dmg: 14, spd: 2.8, dash: 12, look: { alb: 1.9, amp: .06, k: 5.5, rough: .5, scale: .8, bump: .02, iris: 0x7fa6a8, hinge: .24, gape: .95 }, note: '体のわりに、海でいちばん大きな牙をもつ魚。' },
  atolla: { n: 'クロカムリクラゲ', shape: 'atolla', size: 1.5, hp: 26, pay: 2600, ai: 'drift', dmg: 9, spd: .5, look: { amp: 0, rough: .18, mott: .25, bump: .006, glow: 0x3f8cff, gl: 1.2, sss: 0x5a1010, env: 1.2 }, note: 'おそわれると青い光をぐるぐる回して、もっと大きな敵を呼ぶ。' },
  mendako: { n: 'メンダコ', shape: 'mendako', size: .85, hp: 34, pay: 24000, rare: 1, ai: 'flee', spd: 1.7, look: { amp: 0, rough: .4, mott: .35, bump: .008, iris: 0x33506b, sss: 0x4a1505 }, note: '耳のようなひれでパタパタ泳ぐ、平たいタコ。飼うのがとてもむずかしい。' },
  oarfish: { n: 'リュウグウノツカイ', shape: 'oarfish', size: 8.5, hp: 110, pay: 62000, rare: 1, ai: 'flee', spd: 2, look: { amp: .035, k: 13, eel: 1, rough: .16, metal: .85, mott: .2, freq: 6, iris: 0xd8d8c0, env: 1.6, hinge: .03, bump: .004 }, note: '赤い冠と銀のリボンの体。人魚伝説のもとになったといわれる。' },
  isopod: { n: 'ダイオウグソクムシ', shape: 'isopod', size: 1.0, hp: 70, pay: 5200, ai: 'crawl', dmg: 10, spd: .9, dash: 7, look: { alb: 0.62, amp: 1, rough: .45, mott: .5, bump: .02, iris: 0xbfe8dc, env: .8 }, note: '海底のそうじ屋。5年以上なにも食べずに生きた記録がある。' },
  angler: { n: 'チョウチンアンコウ', shape: 'angler', size: 1.6, hp: 95, pay: 11000, ai: 'lure', dmg: 20, spd: 1.3, dash: 13, look: { alb: 1.7, amp: .035, k: 4, rough: .5, mott: .6, bump: .03, glow: 0x7dffd8, gl: 1.6, iris: 0x5c7f86, hinge: .24, gape: 1 }, note: '頭の光は発光バクテリア。暗やみに光だけが浮かんでいたら、近づいてはいけない。' },
  gulper: { n: 'フクロウナギ', shape: 'gulper', size: 3.4, hp: 80, pay: 12000, ai: 'hunt', dmg: 17, spd: 1.8, dash: 10, look: { alb: 2.4, amp: .06, k: 13, eel: 1, rough: .45, mott: .5, bump: .006, glow: 0xff5a86, gl: 1.4, iris: 0x88a0a0, hinge: .235, gape: 1.15 }, note: '体の4分の1が口。ふくろのように広がって、自分より大きな獲物も飲みこむ。' },
  rattail: { n: 'ヨロイダラ', shape: 'rattail', size: 1.9, hp: 90, pay: 9000, ai: 'flee', spd: 2.7, look: { alb: 1.9, amp: .055, k: 9, eel: .7, rough: .55, scale: 1, bump: .014, iris: 0x8fc0c8, hinge: .12 }, note: '海底の近くをさかさ立ちするように泳ぐ、深海底の代表選手。' },
  frill: { n: 'ラブカ', shape: 'frill', size: 3.2, hp: 170, pay: 26000, ai: 'hunt', dmg: 22, spd: 2.2, dash: 14, look: { alb: 2, amp: .06, k: 9, eel: .9, rough: .42, mott: .45, bump: .006, iris: 0x9ac7a8, hinge: .115, gape: .9 }, note: '3億年前からほとんど姿を変えていない、生きた化石のサメ。歯は300本。' },
  goblin: { n: 'ミツクリザメ', shape: 'goblin', size: 4, hp: 240, pay: 42000, ai: 'hunt', dmg: 28, spd: 2.6, dash: 17, look: { alb: 0.85, amp: .05, k: 7, eel: .35, rough: .4, mott: .35, bump: .006, iris: 0x4d5f55, hinge: .215, gape: .95, gill: [.27, .013, 5, .035], sss: 0x2a0c0a }, note: 'あごが前へ飛び出し、一瞬で獲物をとらえる。英名はゴブリンシャーク。' },
  coelacanth: { n: 'シーラカンス', shape: 'coelacanth', size: 2.1, hp: 190, pay: 98000, rare: 1, ai: 'flee', spd: 1.8, look: { amp: .035, k: 5, rough: .45, scale: 1, bump: .016, mott: .3, iris: 0x86e0b0, hinge: .12, gape: .6 }, note: '6500万年前に絶滅したと思われていた。手足のようなひれをもつ。' },
  vampire: { n: 'コウモリダコ', shape: 'vampire', size: 1.0, hp: 140, pay: 120000, rare: 1, ai: 'flee', spd: 2.4, look: { amp: .3, rough: .38, mott: .5, bump: .008, glow: 0x5cb8ff, gl: 1.5, iris: 0x3f8fe0, sss: 0x300606 }, note: '学名は「地獄の吸血イカ」。イカでもタコでもない、ただ1種の生き残り。' },
  sixgill: { n: 'カグラザメ', shape: 'sixgill', size: 6, hp: 480, pay: 90000, ai: 'hunt', dmg: 34, spd: 2.4, dash: 15, look: { alb: 2, amp: .045, k: 6, eel: .25, rough: .42, mott: .45, bump: .012, iris: 0x7dffb0, hinge: .15, gape: .75, gill: [.2, .017, 6, .06] }, note: 'えらの数が6対ある古い型のサメ。緑に光る目で、クジラの死がいに集まる。' },
  snail: { n: 'シンカイクサウオ', shape: 'snail', size: .95, hp: 120, pay: 260000, rare: 1, ai: 'flee', spd: 2.1, look: { amp: .06, k: 7, eel: .5, rough: .24, mott: .12, bump: .004, sss: 0x7a2c28, iris: 0x1a2030, env: 1, hinge: .06, gape: .5 }, note: '水深8000mより深くで泳ぐ、世界一深い場所の魚。体はゼリーのようにやわらかい。' },
  squid: { n: 'ダイオウイカ', shape: 'squid', size: 13, hp: 2600, pay: 1500000, rare: 1, ai: 'hunt', dmg: 38, spd: 3.4, dash: 19, look: { amp: .16, rough: .3, mott: .7, freq: 2.2, bump: .012, iris: 0xe8d8a0, sss: 0x2a0806, env: 1 }, note: '目玉はバレーボールほど。生きて泳ぐ姿は、ほとんど撮影されていない。' },
  megamouth: { n: 'メガマウスザメ', shape: 'megamouth', size: 7, hp: 330, pay: 52000, rare: 1, ai: 'flee', spd: 1.5, look: { amp: .04, k: 5.5, eel: .2, rough: .4, mott: .4, freq: 6, bump: .02, iris: 0x8a9a90, hinge: .185, gape: .75, gill: [.21, .014, 5, .07] }, note: '巨大な口でプランクトンをこしとる、おとなしいサメ。見つかった例は世界でも数えるほど。' },
  sleeper: { n: 'オンデンザメ', shape: 'sleeper', size: 8.5, hp: 820, pay: 120000, ai: 'hunt', dmg: 34, spd: 1.9, dash: 14, look: { alb: 1.5, amp: .035, k: 5.5, eel: .25, rough: .5, mott: .75, freq: 7, bump: .03, iris: 0xa8c8b8, hinge: .125, gape: .8, gill: [.2, .013, 5, .05] }, note: 'ゆっくり泳ぎ、一気に吸いこむ巨大ザメ。目にぶら下がるのは寄生する生き物。' },
  dunkle: { n: 'ダンクルオステウス', shape: 'dunkle', size: 11, hp: 1500, pay: 260000, rare: 1, ai: 'hunt', dmg: 32, spd: 2.3, dash: 15, look: { alb: 1.25, amp: .04, k: 5, eel: .1, rough: .5, mott: .6, freq: 7, bump: .035, iris: 0xd8b060, hinge: .2, gape: .85, scale: .3 }, note: '3億6千万年前の海の王者。骨のよろいと、はさみのような牙。生き残りがいるとは誰も思わなかった。' },
  megalodon: { n: 'メガロドン', shape: 'megalodon', size: 20, hp: 3300, pay: 1700000, rare: 1, ai: 'hunt', dmg: 40, spd: 3.6, dash: 21, look: { alb: 1.2, amp: .035, k: 5, eel: .05, rough: .36, mott: .4, freq: 9, bump: .025, iris: 0x15181a, hinge: .155, gape: .8, gill: [.2, .0125, 5, .06], env: .8 }, note: '全長20m。クジラを食べていた史上最大のサメ。滅んだはずの影が、沈没船のまわりを回っている。' },
  leviathan: { n: 'リヴァイアサン', shape: 'leviathan', size: 42, hp: 6200, pay: 7000000, rare: 1, ai: 'hunt', dmg: 46, spd: 4.6, dash: 22, look: { alb: 1.5, amp: .05, k: 15, eel: 1, rough: .32, mott: .55, freq: 14, bump: .12, scale: .8, glow: 0xff7a3a, gl: 1.5, iris: 0xffc23a, hinge: .078, gape: .9, env: 1 }, note: '全長42m。古い海図の端に描かれていた怪物。体の灯りが、海溝の闇を星座のように流れていく。' }
};
for (const k in SP) SP[k].id = k;
const ORDER = Object.keys(SP);

const SITES = [
  { id: 0, n: '大陸棚の崖', sub: '光がとどく最後の場所', d0: 210, d1: 560, press: 0, fog: 0x06263a, k: .034, amb: [0x2a6d92, 0x0a1a22, 1.5], sun: 1, rock: 0x4d5552, rock2: 0x1f2a2c, silt: 0x9a9480, seed: 3, spawn: { lantern: 3, hatchet: 7, viper: 5, atolla: 4 }, rare: { mendako: .8, oarfish: .45, megamouth: .75 }, boss: { sp: 'frill', n: '崖の古鮫', s: 1.35, hp: 2.6, pay: 60000 } },
  { id: 1, n: '冷水サンゴの森', sub: '太陽を知らないサンゴ', d0: 860, d1: 1240, press: 1, fog: 0x020d16, k: .037, amb: [0x15364c, 0x05080c, .8], sun: 0, rock: 0x4a4744, rock2: 0x1c1a1b, silt: 0x8d857a, seed: 21, spawn: { lantern: 1, fangtooth: 5, angler: 5, isopod: 5, gulper: 2, atolla: 4 }, rare: { mendako: .6, coelacanth: .5 }, giant: 'dunkle', boss: { sp: 'angler', n: '大提灯', s: 2.7, hp: 9, pay: 150000 } },
  { id: 2, n: '熱水の煙突群', sub: '350℃の黒い煙', d0: 2150, d1: 2620, press: 2, fog: 0x070808, k: .04, amb: [0x2b3034, 0x120805, .7], sun: 0, rock: 0x443a31, rock2: 0x15110f, silt: 0x6f6350, seed: 47, spawn: { rattail: 6, goblin: 3, gulper: 4, fangtooth: 5, frill: 3, sleeper: 1 }, rare: { vampire: .7, coelacanth: .3 }, boss: { sp: 'goblin', n: '赤鼻の悪魔', s: 1.9, hp: 8, pay: 420000 } },
  { id: 3, n: '鯨骨と沈没船', sub: '死がいがつくる楽園', d0: 3680, d1: 4120, press: 3, fog: 0x02080b, k: .036, amb: [0x1b3038, 0x04070a, .75], sun: 0, rock: 0x3e4242, rock2: 0x181a1c, silt: 0xa29c8d, seed: 90, spawn: { isopod: 8, rattail: 6, frill: 4, goblin: 4, angler: 3, sleeper: 2 }, rare: { vampire: .6, coelacanth: .5 }, giant: 'megalodon', boss: { sp: 'sixgill', n: '墓守りの大鮫', s: 1.75, hp: 7.5, pay: 900000 } },
  { id: 4, n: '超深海 海溝の底', sub: '人類がほとんど見ていない場所', d0: 8200, d1: 10350, press: 4, fog: 0x030409, k: .039, amb: [0x1a1c34, 0x040407, .7], sun: 0, rock: 0x3a3540, rock2: 0x131118, silt: 0x9d907c, seed: 131, spawn: { angler: 6, viper: 6, isopod: 5, sixgill: 3, gulper: 4 }, rare: { snail: 1, vampire: .5 }, giant: 'leviathan', boss: { sp: 'squid', n: 'ダイオウイカ', s: 1.25, hp: 4, pay: 3000000 } }
];
const UPS = {
  press: { n: '耐圧殻', d: 'より深い海へ潜れる', cost: [32000, 140000, 480000, 1500000], v: ['600m', '1,300m', '2,800m', '4,500m', '11,000m'] },
  hull: { n: '装甲', d: '機体の耐久力', cost: [12000, 38000, 110000, 320000, 800000], v: [100, 145, 200, 270, 360, 480] },
  bat: { n: 'バッテリー', d: '潜っていられる時間', cost: [9000, 28000, 80000, 220000, 600000], v: [180, 230, 290, 360, 440, 540] },
  thr: { n: 'スラスター', d: '速さと急加速', cost: [10000, 32000, 95000, 260000, 700000], v: [6.4, 7.3, 8.3, 9.3, 10.4, 11.6] },
  lamp: { n: '投光器', d: '光のとどく距離と広さ', cost: [8000, 26000, 78000, 220000, 580000], v: [30, 35, 41, 47, 54, 62] },
  hold: { n: '捕獲カプセル', d: '持ち帰れる生き物の数', cost: [14000, 52000, 160000, 420000], v: [2, 3, 4, 6, 8] }
};
const WPS = {
  harpoon: { n: '水中銛', d: 'まっすぐ飛ぶ銛。静かで、電力をほとんど使わない。', cost: [0, 11000, 36000, 120000, 380000], dmg: 13, cd: .5 },
  shock: { n: '電撃コイル', d: '近くの敵3体まで連なる放電。当たると一瞬しびれる。', cost: [28000, 34000, 90000, 240000, 620000], dmg: 17, cd: .75, e: 1.6 },
  torpedo: { n: '追尾魚雷', d: '狙った獲物を追いかけて爆発する。弾数に限りあり。', cost: [70000, 60000, 150000, 380000, 900000], dmg: 85, cd: 1.3, ammo: [6, 7, 9, 11, 14] },
  laser: { n: '青色レーザー', d: '水に吸収されにくい青い光。当て続けて焼き切る。', cost: [190000, 130000, 300000, 700000, 1600000], dmg: 62, cd: 0, e: 4 }
};
const WORD = Object.keys(WPS), wdmg = (id, lv = S.wp[id]) => WPS[id].dmg * (1 + .42 * (lv - 1));
const TANKS = { n: '水槽の広さ', cost: [30000, 110000, 360000, 1100000], v: [4, 7, 11, 16, 24] }, DECOR = { n: '館内の演出', cost: [25000, 90000, 280000, 850000], v: [1, 1.3, 1.65, 2.1, 2.7] };
const upv = k => UPS[k].v[S.up[k]];
/* 水族館のかせぎ: 1分あたり */
const fishWorth = f => SP[f.sp].pay * (SP[f.sp].rare ? 1 : 2.2) * f.s * (f.v ? 4 : 1) * (f.boss ? 2.5 : 1);
const fishIncome = f => 60 + Math.pow(fishWorth(f), .82) * .16;
function aquaIncome() { const on = S.fish.filter(f => f.on); if (!on.length) return 0; const kinds = new Set(on.map(f => f.sp)).size; return on.reduce((a, f) => a + fishIncome(f), 0) * DECOR.v[S.decor] * (1 + (kinds - 1) * .08); }
const variantName = v => v === 'gold' ? '黄金の' : v === 'albino' ? '白化した' : '';
const isHuge = f => f.s > 1.6 && !f.boss, fishName = f => f.boss ? (SITES.find(s => s.boss.sp === f.sp)?.boss.n || SP[f.sp].n) : variantName(f.v) + (isHuge(f) ? '巨大' : '') + SP[f.sp].n;
