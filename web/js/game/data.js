// 全部数值与文案都在这里，调平衡只改这一个文件。

export const HEROES = {
  bao: { name: '包小满', food: '奶黄包', hp: 1000, atk: 100, agi: 50, crit: 8, steam: 100, price: 0,
    talent: '馅料十足', tdesc: '火候积攒速度 +30%', heat: 1.3, line: '头一笼，归我开！' },
  mai: { name: '烧小卖', food: '烧卖', hp: 980, atk: 106, agi: 58, crit: 20, steam: 100, price: 0,
    talent: '头顶好料', tdesc: '暴击率 +12%', line: '馅儿多，火力就猛。' },
  matuan: { name: '麻团团', food: '芝麻球', hp: 1050, atk: 97, agi: 42, crit: 6, steam: 100, price: 500,
    talent: '外酥里糯', tdesc: '受到的爆炸伤害 -10%', armor: 0.9, line: '滚过来的，都是朋友。' },
  zong: { name: '粽将军', food: '肉粽', hp: 1220, atk: 101, agi: 32, crit: 6, steam: 95, price: 800,
    talent: '五花大绑', tdesc: '免疫击退，扣锅盖减伤提高到 75%', steady: 1, shield: 0.75, line: '末将在此，谁敢解绳！' },
  qing: { name: '青团儿', food: '青团', hp: 1040, atk: 102, agi: 55, crit: 8, steam: 105, price: 900,
    talent: '艾草清风', tdesc: '自己的炮弹受风力影响 -45%', windMul: 0.55, line: '风往哪吹，都不碍事。' },
  xia: { name: '虾饺仙', food: '虾饺', hp: 950, atk: 107, agi: 74, crit: 12, steam: 125, price: 1200,
    talent: '晶莹剔透', tdesc: '蒸汽上限 +25，出手更快', line: '皮薄馅大，手脚也快。' },
};

// spd 初速倍率 / wind 受风倍率 / r 爆炸半径 / min,max 仰角范围 / delay 出手延迟
export const WEAPONS = {
  steamer: { name: '小笼炮', proj: 'bun', kind: 'normal', dmg: 228, r: 66, spd: 1, wind: 1, min: 5, max: 85, delay: 100, price: 0,
    desc: '四平八稳，指哪打哪。', ult: { name: '满笼开花', desc: '落点上空倒下一整笼，六只小笼包接连砸落。' } },
  chili: { name: '朝天椒火箭', proj: 'chili', kind: 'normal', dmg: 258, r: 52, spd: 1.13, wind: 0.8, min: 12, max: 70, delay: 104, price: 0,
    desc: '又快又辣，爆炸范围偏小。', ult: { name: '变态辣', desc: '巨型朝天椒，范围翻倍，并让目标持续灼烧两回合。' } },
  sling: { name: '麻团弹弓', proj: 'sesame', kind: 'bounce', bounces: 2, dmg: 296, r: 70, spd: 1, wind: 1, min: 5, max: 80, delay: 96, price: 400,
    desc: '落地会弹两下，越弹越疼，能翻过矮墙。', ult: { name: '芝麻开花', desc: '炸开后迸出六颗小麻团，四处乱蹦。' } },
  stick: { name: '穿云筷弩', proj: 'stick', kind: 'pierce', pierce: 76, dmg: 258, r: 54, direct: 1.6, spd: 1.2, wind: 0.65, min: -8, max: 62, delay: 90, price: 600,
    desc: '直接命中伤害极高，能扎穿薄墙。', ult: { name: '一筷入魂', desc: '几乎走直线，贯穿厚达两百步的山体。' } },
  lid: { name: '回旋锅盖', proj: 'lid', kind: 'boomerang', back: 320, dmg: 302, r: 66, spd: 1.12, wind: 1.1, min: 10, max: 78, delay: 100, price: 700,
    desc: '飞出去会拐回来，专打掩体背后。', ult: { name: '三环套月', desc: '三只锅盖走三条弧线，一起回旋。' } },
  tea: { name: '青花茶炮', proj: 'tea', kind: 'normal', heal: 0.08, dmg: 180, r: 69, spd: 0.97, wind: 1, min: 20, max: 85, delay: 92, price: 700,
    desc: '炸伤敌人，也能给范围内的队友回血。', ult: { name: '功夫茶', desc: '全队恢复 25% 体力，再砸出一大壶滚茶。' } },
  durian: { name: '榴莲勺炮', proj: 'durian', kind: 'normal', knock: 150, dmg: 262, r: 82, spd: 0.9, wind: 0.6, min: 18, max: 80, delay: 122, price: 1000,
    desc: '威力惊人还会把人炸飞，就是出手慢。', ult: { name: '榴莲忘返', desc: '榴莲王落地后，尖刺向四面八方飞射。' } },
  pin: { name: '滚地擀面杖', proj: 'pin', kind: 'roll', dmg: 302, r: 68, spd: 0.98, wind: 0.8, min: 0, max: 66, delay: 102, price: 900,
    desc: '落地后顺坡滚动，撞上敌人才炸。', ult: { name: '千层碾', desc: '一路滚一路炸，碾出一条千层沟。' } },
  // ── 隔夜军团专用
  f_mold: { name: '霉球', art: 'steamer', proj: 'mold', kind: 'normal', dmg: 205, r: 56, spd: 1, wind: 1, min: 5, max: 85, delay: 100 },
  f_frost: { name: '冻坨', art: 'sling', proj: 'ice', kind: 'bounce', bounces: 1, dmg: 208, r: 54, spd: 1, wind: 1, min: 5, max: 80, delay: 100, freezeP: 0.22 },
  f_crust: { name: '焦炭', art: 'chili', proj: 'crust', kind: 'normal', dmg: 255, r: 50, spd: 1.1, wind: 0.8, min: 10, max: 72, delay: 104, burn: 0.03 },
  f_noodle: { name: '面饼', art: 'tea', proj: 'noodle', kind: 'normal', dmg: 210, r: 66, spd: 1, wind: 1, min: 10, max: 85, delay: 96 },
  f_tofu: { name: '臭方', art: 'durian', proj: 'tofu', kind: 'roll', dmg: 262, r: 72, spd: 0.92, wind: 0.7, min: 12, max: 78, delay: 112, burn: 0.04 },
  b_valve: { name: '高压弹', proj: 'valve', kind: 'normal', dmg: 265, r: 86, spd: 1.05, wind: 0.6, min: 10, max: 80, delay: 100 },
  b_egg: { name: '炸蛋', proj: 'egg', kind: 'bounce', bounces: 2, dmg: 225, r: 64, spd: 1.02, wind: 0.8, min: 10, max: 80, delay: 100 },
  b_frost: { name: '冰坨', proj: 'frost', kind: 'normal', dmg: 275, r: 84, spd: 1.05, wind: 0.6, min: 5, max: 80, delay: 100, freezeP: 0.25 },
};
export const HERO_WEAPONS = ['steamer', 'chili', 'sling', 'stick', 'lid', 'tea', 'durian', 'pin'];
export const MAX_WLV = 10;
export const upgradeCost = (lv) => 80 + lv * 60 + lv * lv * 12;

// cost 蒸汽消耗 / uses 每局次数
export const ITEMS = {
  encore: { name: '再来一笼', cost: 45, uses: 9, delay: 22, desc: '本回合多开一炮，每炮伤害变为 78%。' },
  triple: { name: '三鲜散射', cost: 40, uses: 9, delay: 16, desc: '一炮变三发，每发伤害 55%。' },
  oil: { name: '浇红油', cost: 32, uses: 9, delay: 14, desc: '本回合伤害 +35%，可以叠两次。' },
  yeast: { name: '老面发酵', cost: 20, uses: 9, delay: 6, desc: '爆炸范围 +35%，弹坑也更大。' },
  fan: { name: '蒲扇', cost: 15, uses: 9, delay: 2, desc: '把风扇到反方向。' },
  umbrella: { name: '油纸伞', cost: 50, uses: 4, delay: 0, desc: '射出纸伞，落到哪里人就飞到哪里。' },
  tea: { name: '热茶', cost: 40, uses: 3, delay: 8, desc: '恢复自己 25% 体力。' },
  lid: { name: '扣锅盖', cost: 25, uses: 3, delay: 6, desc: '下一次受到的伤害减少 60%。' },
  ice: { name: '冰镇', cost: 48, uses: 2, delay: 14, desc: '这一炮命中后，目标冻住一回合。' },
  scent: { name: '闻香弹', cost: 42, uses: 2, delay: 12, desc: '炮弹靠近敌人时会自己拐过去。' },
};
export const ITEM_ORDER = ['encore', 'triple', 'oil', 'yeast', 'fan', 'umbrella', 'tea', 'lid', 'ice', 'scent'];
export const SLOTS = 6;
export const DEFAULT_LOADOUT = ['encore', 'triple', 'oil', 'fan', 'umbrella', 'tea'];

export const FOES = {
  mold: { name: '霉馒头', hp: 620, atk: 72, agi: 38, crit: 4, weapon: 'f_mold', items: ['oil'] },
  frost: { name: '冷冻饺', hp: 660, atk: 76, agi: 46, crit: 5, weapon: 'f_frost', items: ['lid', 'oil'] },
  crust: { name: '焦锅巴', hp: 560, atk: 90, agi: 60, crit: 14, weapon: 'f_crust', items: ['oil', 'encore'] },
  noodle: { name: '泡面团', hp: 760, atk: 80, agi: 50, crit: 6, weapon: 'f_noodle', items: ['triple', 'tea'] },
  tofu: { name: '臭豆腐', hp: 980, atk: 82, agi: 30, crit: 5, weapon: 'f_tofu', items: ['lid', 'yeast'] },
  cooker: { name: '高压锅将军', boss: 1, hp: 2600, atk: 84, agi: 44, crit: 6, weapon: 'b_valve', items: [], hr: 56, hy: 62, skill: 'vent', heavy: 1 },
  micro: { name: '叮叮大将', boss: 1, hp: 3000, atk: 88, agi: 48, crit: 6, weapon: 'b_egg', items: [], hr: 62, hy: 66, skill: 'ding', heavy: 1 },
  freezer: { name: '冰柜大王', boss: 1, hp: 3600, atk: 94, agi: 50, crit: 8, weapon: 'b_frost', items: [], hr: 66, hy: 104, skill: 'hail', heavy: 1 },
};

export const WORLDS = [
  { id: 'dawn', name: '晨雾码头', sub: '天刚亮，蒸汽就被人偷走了' },
  { id: 'tea', name: '茶山梯田', sub: '高压锅将军占了炒茶灶' },
  { id: 'snow', name: '糖霜雪岭', sub: '冷冻饺的老窝' },
  { id: 'chili', name: '红油火山', sub: '焦锅巴在这儿越烤越凶' },
  { id: 'night', name: '灯笼夜市', sub: '打穿夜市，直捣冷冻库' },
];
// par：三星要求的回合数（己方出手次数）；ai：1~5
export const STAGES = [
  { id: '1-1', w: 0, name: '头一笼', map: 'pier', foes: [['mold', 1]], ai: 1, wind: 0, par: 6, gold: 90, exp: 40, tutorial: 1, soft: .5, xs: [690, 1400], say: '蒸汽被霉馒头堵了！先教你怎么开炮。' },
  { id: '1-2', w: 0, name: '两只霉馒头', map: 'pier', foes: [['mold', 1], ['mold', 1]], ai: 1, wind: 2, par: 8, soft: .8, gold: 110, exp: 50, say: '起风了。看旗子，顺风少用点力。' },
  { id: '1-3', w: 0, name: '筷子桥', map: 'bridge', foes: [['mold', 1], ['frost', 1]], ai: 2, wind: 2.5, par: 9, soft: .75, gold: 140, exp: 60, say: '桥是筷子搭的，炸断了对面就过不来。' },
  { id: '2-1', w: 1, name: '采茶路上', map: 'terrace', foes: [['mold', 2], ['noodle', 1]], ai: 1, wind: 3, par: 9, soft: .85, gold: 160, exp: 70, say: '他们占着高处。仰角抬高，往下砸。' },
  { id: '2-2', w: 1, name: '云中茶园', map: 'cloudtea', foes: [['noodle', 2], ['mold', 2], ['frost', 2]], ally: 1, ai: 2, wind: 3, par: 11, gold: 190, exp: 85, say: '有帮手来了，你俩对付三个。' },
  { id: '2-3', w: 1, name: '高压锅将军', map: 'stove', foes: [['cooker', 1]], ally: 1, ai: 2, wind: 3, par: 12, gold: 320, exp: 140, boss: 1, say: '离他太近会被蒸汽掀飞，保持距离！' },
  { id: '3-1', w: 2, name: '双峰对望', map: 'peaks', foes: [['frost', 2], ['frost', 2]], ai: 2, wind: 3.5, par: 10, soft: .85, gold: 220, exp: 100, say: '冻坨会弹一下，别站在坡底。' },
  { id: '3-2', w: 2, name: '芋泥峡谷', map: 'taro', foes: [['tofu', 4]], ai: 3, wind: 3.5, par: 9, gold: 240, exp: 110, say: '臭豆腐皮厚。挖掉他脚下的芋泥，让他自己掉下去。' },
  { id: '3-3', w: 2, name: '冷锋过境', map: 'peaks', foes: [['frost', 3], ['tofu', 2], ['frost', 3]], ally: 1, ai: 3, wind: 4, par: 13, gold: 280, exp: 125, say: '风大。扇一扇蒲扇，风就听你的。' },
  { id: '4-1', w: 3, name: '红油火山', map: 'volcano', foes: [['crust', 3], ['crust', 3]], ally: 1, ai: 3, wind: 3.5, par: 10, gold: 280, exp: 125, say: '焦锅巴出手快，火气也大，先下手为强。' },
  { id: '4-2', w: 3, name: '炭烤悬崖', map: 'kiln', foes: [['crust', 3], ['tofu', 2], ['noodle', 3]], ally: 1, ai: 3, wind: 4, par: 13, gold: 310, exp: 140, say: '灶台之间没有路，掉下去就是一锅红油。' },
  { id: '4-3', w: 3, name: '叮叮大将', map: 'counter', foes: [['micro', 4]], ally: 1, ai: 4, wind: 3.5, par: 14, gold: 520, exp: 220, boss: 1, say: '听到"叮"一声就要小心，他在给自己加热。' },
  { id: '5-1', w: 4, name: '夜市开张', map: 'market', foes: [['noodle', 4], ['crust', 4]], ally: 1, ai: 4, wind: 4, par: 11, gold: 340, exp: 150, say: '棚顶也能站人，抢高处。' },
  { id: '5-2', w: 4, name: '灯下混战', map: 'market', foes: [['tofu', 3], ['frost', 4], ['crust', 4]], ally: 1, ai: 3, wind: 4.5, par: 13, gold: 380, exp: 170, say: '最后一道关，后面就是冷冻库。' },
  { id: '5-3', w: 4, name: '冰柜大王', map: 'fridge', foes: [['freezer', 3]], ally: 1, ai: 4, wind: 3, par: 18, gold: 900, exp: 400, boss: 1, say: '头笼蒸汽就锁在他肚子里。开笼！' },
];

export const MAP_LIST = ['pier', 'bridge', 'terrace', 'cloudtea', 'peaks', 'taro', 'volcano', 'kiln', 'market'];
// 同一关连输时，对手火力每次减一成，最多三成；打赢清零
export const easeOf = (fails) => 1 - 0.1 * Math.min(3, fails || 0);
export const AI_NAMES = ['', '学徒', '帮厨', '师傅', '大厨', '厨神'];
export const expNeed = (lv) => 80 + (lv - 1) * 60;
export const MAX_LV = 30;
export const lvHp = (lv) => 1 + 0.03 * (lv - 1);
export const lvAtk = (lv) => 1 + 0.02 * (lv - 1);
