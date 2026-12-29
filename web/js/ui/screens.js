// 战斗以外的所有界面：主界面、闯关、备战、电脑对战、同屏双人、设置、帮助、结算。
import { h, $, btn, iconBtn, icon, cvs, portrait, itemIcon, weaponIcon, hatIcon, coin, stamp, toast, drawUnit, drawProj, shareTag } from './dom.js';
import { HEROES, WEAPONS, HERO_WEAPONS, ITEMS, ITEM_ORDER, SLOTS, FOES, WORLDS, STAGES, MAP_LIST, AI_NAMES, MAX_WLV, MAX_LV, upgradeCost, expNeed, lvHp, lvAtk } from '../game/data.js';
import { MAPS, buildMap } from '../game/maps.js';
import { paintMap } from '../art/terrain.js';
import { HATS } from '../art/hats.js';
import { Backdrop } from '../art/backdrop.js';
import { INK, P, box, svg, fill, line, label } from '../art/draw.js';
import { store, starCount, cleared, unlocked } from '../core/store.js';
import { sfx, setVolume } from '../core/audio.js';

const S = () => store.s, look = (s = S()) => ({ id: s.hero, weapon: s.weapon, hat: s.hat });
const sum = (o) => Object.values(o).reduce((a, v) => a + starCount(v), 0);
export const purse = () => h('div.purse', { 'aria-label': `铜板 ${S().gold}` }, coin(24), h('b', null, String(S().gold)));

// 二级界面的统一外框
function panel(app, title, back, body, o = {}) {
  const el = h('section.panel', { class: o.cls || '' }, h('header.bar', null, iconBtn('back', '返回', () => back()), h('h1', null, title), h('div.sp'), o.right === undefined ? purse() : o.right), h('div.body', null, body)); app.show(el, back); return el;
}
const chips = (name, list, cur, on) => { const g = h('div.chips', { role: 'radiogroup', 'aria-label': name }); const paint = () => { for (const b of g.children) { const k = b.dataset.k === String(cur); b.classList.toggle('on', k); b.setAttribute('aria-checked', k); } }; for (const [k, t] of list) g.append(h('button.chip', { type: 'button', role: 'radio', 'data-k': String(k), on: { click: () => { cur = k; sfx('click'); paint(); on(k); } } }, t)); paint(); return g; };

// ───────── 主界面
export function home(app) {
  const s = S(), n = STAGES.findIndex((g) => !cleared(g.id)), next = n < 0 ? null : STAGES[n];
  const plank = (t, d, cls, fn) => h('button.plank', { class: cls, type: 'button', on: { click: () => { sfx('click'); fn(); } } }, h('b', null, t), h('span', null, d));
  app.show(h('section.home', null,
    h('div.who', null, h('button.idc', { type: 'button', title: '备战', on: { click: () => { sfx('click'); app.go('gear'); } } }, portrait({ id: s.hero, hat: s.hat }, 52, 'happy'), h('div', null, h('b', null, HEROES[s.hero].name), h('span', null, `${s.lv} 级`), h('i.xp', null, h('i', { style: { width: (s.lv >= MAX_LV ? 100 : s.exp / expNeed(s.lv) * 100) + '%' } })))), purse(), h('div.sp'), shareTag(iconBtn('share', '分享页面')), iconBtn('help', '玩法说明', () => app.help()), iconBtn('gear', '设置', () => app.settings())),
    h('div.logo', null, h('h1', { 'aria-label': '开笼大吉' }, ...'开笼大吉'.split('').map((c, i) => h('span', { style: { '--i': i }, 'aria-hidden': 'true' }, c))), h('p', null, '头一笼蒸汽被偷了，一炮一炮打回来')),
    h('nav.planks', { 'aria-label': '主菜单' },
      plank('闯关', next ? `下一关：${next.id} ${next.name}` : '全部打通，去补齐红印', 'main', () => app.go('world')),
      plank('对战', '和电脑来一局', '', () => app.go('free')), plank('同屏', '一台设备两人打', '', () => app.go('duo')), plank('联机', '开房间约朋友', '', () => app.go('online')), plank('备战', '换人、换炮、配佐料', '', () => app.go('gear')))));
}

// ───────── 闯关地图
const posters = {}; // 海报画一次缓存
function poster(i) {
  return posters[i] ||= cvs(300, 470, (c) => { const w = WORLDS[i], g = STAGES.filter((x) => x.w === i), m = MAPS[g[0].map]; new Backdrop(w.id).draw(c, 300, 470, { x: 700 + i * 300, y: 500, z: .62 }, { w: 2000, h: 1000 }, 3); const boss = [['mold', 'frost'], ['cooker'], ['frost', 'tofu'], ['micro'], ['freezer']][i]; boss.forEach((id, k) => { const b = !!FOES[id].boss; c.save(); c.translate(boss.length > 1 ? 92 + k * 118 : 150, 236); const q = b ? 1.02 : 1.35; c.scale(boss.length > 1 && k ? -q : q, q); drawUnit(c, { id, weapon: FOES[id].boss ? null : WEAPONS[FOES[id].weapon].art, seed: k }, { t: 1 + k, aim: .5 }); c.restore(); }); }, 2);
}
export function world(app, at) {
  let first = at ?? STAGES.findIndex((g) => !cleared(g.id)); if (first < 0) first = STAGES.length - 1; const got = sum(S().stars);
  const cards = WORLDS.map((w, i) => { const list = STAGES.map((g, k) => [g, k]).filter(([g]) => g.w === i), open = unlocked(list[0][1]);
    const el = h('article.poster', { class: open ? '' : 'shut' }, poster(i), h('div.ph', null, h('h2', null, `${'一二三四五'[i]}、${w.name}`), h('p', null, open ? w.sub : '打通上一站再来')),
      h('div.nodes', null, list.map(([g, k]) => { const ok = unlocked(k), v = S().stars[g.id] || 0; return h('button.node', { class: (g.boss ? 'boss ' : '') + (ok ? '' : 'lock ') + (k === first ? 'now' : ''), type: 'button', disabled: !ok, 'aria-label': `${g.id} ${g.name}${ok ? `，红印 ${starCount(v)} 枚` : '，未解锁'}`, on: { click: () => { sfx('click'); stageSlip(app, g); } } }, h('i', null, ok ? g.id : icon('lock', 20)), h('b', null, g.name), h('span.st', null, [1, 2, 4].map((b) => stamp(22, v & b)))); }))); return el; });
  const strip = h('div.strip', { tabindex: 0, 'aria-label': '关卡地图，可左右滑动' }, cards); panel(app, '闯关', () => app.go('home'), strip, { cls: 'world', right: [h('div.purse', { 'aria-label': `红印 ${got} 枚` }, stamp(26, 1), h('b', null, `${got}/${STAGES.length * 3}`)), purse()] });
  const t = cards[STAGES[first].w]; strip.scrollLeft = t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2;
}
export function stageSlip(app, g) {
  const v = S().stars[g.id] || 0, boss = g.foes.find(([id]) => FOES[id].boss), need = Math.max(...g.foes.map(([, l]) => l)); const row = (b, t) => h('li', { class: v & b ? 'got' : '' }, stamp(30, v & b), t);
  app.openModal(slip(`${g.id}　${g.name}`, [h('div.foes', null, g.foes.map(([id, lv]) => h('div', null, portrait({ id }, boss ? 104 : 66), h('b', null, FOES[id].name), h('span', null, `${lv} 级`))), g.ally ? h('div.ally', null, portrait({ id: allyId() }, 66), h('b', null, HEROES[allyId()].name), h('span', null, '帮手')) : null), h('p.say', null, g.say),
    h('ul.goals', null, row(1, '打赢这一关'), row(2, `你和帮手合计 ${g.par} 炮以内`), row(4, '结束时体力还剩一半')), h('p.rw', null, coin(20), cleared(g.id) ? `再打一次得 ${Math.round(g.gold * .4)}，新红印每枚加 30` : `首次通关得 ${g.gold}，红印每枚加 30`),
    S().lv < need * 2 - 1 && !cleared(g.id) ? h('p.warn', null, `对手有点硬，建议先去"备战"把武器升一升`) : null], [btn('开打', () => { app.closeModal(); app.playStage(g); }, 'go lg')], app));
}
export const allyId = () => S().hero === 'mai' ? 'bao' : 'mai';
export function slip(title, body, foot, app, o = {}) { return h('div.slip', { class: o.cls || '', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('header', null, h('h2', null, title), o.noClose ? null : iconBtn('close', '关闭', () => (o.onClose || (() => app.closeModal()))())), body, foot?.length ? h('footer', null, foot) : null); }

// ───────── 备战：角色 / 武器 / 佐料 / 帽子
export function gear(app, tab = 'hero', back) {
  const s = S(), fig = cvs(230, 230, null, 2), info = h('div.info'), grid = h('div.grid'), tabs = h('div.tabs', { role: 'tablist' }); let sel = null; back ||= () => app.go('home');
  const T = [['hero', '角色'], ['weapon', '武器'], ['item', '佐料'], ['hat', '帽子']]; const el = panel(app, '备战', back, [h('div.stagebox', null, fig, info), h('div.shop', null, tabs, grid)], { cls: 'gear' });
  const money = () => $('.purse', el).replaceWith(purse());
  const buy = (price, name, ok) => { if (s.gold < price) { sfx('no'); toast(`还差 ${price - s.gold} 铜板，去闯关挣一点`); return; } s.gold -= price; ok(); store.save(); sfx('coin'); toast(`${name} 到手`); money(); draw(); };
  const preview = () => { const q = { ...look() }; if (sel) { if (tab === 'hero') q.id = sel; if (tab === 'weapon') q.weapon = sel; if (tab === 'hat') q.hat = sel; } return q; };
  app.anim = (t) => fig.redraw((c) => { c.translate(108, 206); c.scale(2.05, 2.05); fill(c, P((p) => p.ellipse(0, 2, 34, 6, 0, 0, 7)), 'rgba(110,60,20,.22)'); drawUnit(c, preview(), { t, aim: .55 + Math.sin(t * .8) * .25, mood: 'idle' }); });
  const stat = (n, v, max, txt) => h('div.stat', null, h('span', null, n), h('i', null, h('i', { style: { width: Math.min(100, v / max * 100) + '%' } })), h('b', null, txt));
  function drawInfo() {
    info.innerHTML = '';
    if (tab === 'hero') { const id = sel || s.hero, d = HEROES[id], own = s.heroes.includes(id); info.append(h('h2', null, d.name), h('p.sub', null, `${d.food}　“${d.line}”`), stat('体力', d.hp * lvHp(s.lv), 2300, Math.round(d.hp * lvHp(s.lv))), stat('火力', d.atk * lvAtk(s.lv), 170, Math.round(d.atk * lvAtk(s.lv))), stat('手速', d.agi, 80, d.agi), stat('暴击', d.crit, 30, d.crit + '%'), h('p.tal', null, h('b', null, d.talent), d.tdesc), own ? (id === s.hero ? h('p.on', null, icon('check'), '出战中') : btn('派他出战', () => { s.hero = id; store.save(); sfx('up'); draw(); }, 'ok')) : btn([coin(20), ` ${d.price} 请来`], () => buy(d.price, d.name, () => { s.heroes.push(id); s.hero = id; }), 'go')); }
    else if (tab === 'weapon') { const id = sel || s.weapon, d = WEAPONS[id], own = s.weapons.includes(id), l = s.wlv[id] || 0; info.append(h('h2', null, d.name + (l ? ` +${l}` : '')), h('p.sub', null, d.desc), stat('威力', d.dmg * (1 + .05 * l), 460, Math.round(d.dmg * (1 + .05 * l))), stat('范围', d.r, 90, d.r), stat('抗风', 1.25 - d.wind, .75, d.wind > 1 ? '弱' : d.wind > .85 ? '中' : '强'), stat('出手', 140 - d.delay, 56, d.delay < 95 ? '快' : d.delay < 110 ? '中' : '慢'), h('p.tal', null, h('b', null, '大招 ' + d.ult.name), d.ult.desc), h('p.sub', null, `仰角 ${d.min}° ~ ${d.max}°`));
      if (!own) info.append(btn([coin(20), ` ${d.price} 买下`], () => buy(d.price, d.name, () => { s.weapons.push(id); s.weapon = id; }), 'go')); else info.append(h('div.two', null, id === s.weapon ? h('p.on', null, icon('check'), '使用中') : btn('换上', () => { s.weapon = id; store.save(); sfx('up'); draw(); }, 'ok'), l >= MAX_WLV ? h('p.on', null, '已满级') : btn(['强化 +1 ', coin(20), ` ${upgradeCost(l)}`], () => { const c = upgradeCost(l); if (s.gold < c) { sfx('no'); toast(`还差 ${c - s.gold} 铜板`); return; } s.gold -= c; s.wlv[id] = l + 1; store.save(); sfx('up'); toast(`${d.name} 强化到 +${l + 1}`); money(); draw(); }, 'alt'))); }
    else if (tab === 'item') { const id = sel || s.items[0], d = ITEMS[id]; info.append(h('h2', null, d.name), h('p.sub', null, d.desc), h('p', null, `耗 ${d.cost} 蒸汽，${d.uses > 8 ? '不限次数' : `每局 ${d.uses} 次`}`), h('p.tal', null, h('b', null, `带了 ${s.items.length}/${SLOTS} 种`), '点一下选中，再点一下带上或放下'), h('div.slots', null, Array.from({ length: SLOTS }, (_, i) => h('span', null, s.items[i] ? itemIcon(s.items[i], 34) : null, h('kbd', null, String(i + 1)))))); }
    else { const id = sel || s.hat, d = HATS[id], own = s.hats.includes(id); info.append(h('h2', null, d.name), h('p.sub', null, id === 'none' ? '清清爽爽。' : '只图好看，不加属性。'), own ? (id === s.hat ? h('p.on', null, icon('check'), '戴着呢') : btn('戴上', () => { s.hat = id; store.save(); sfx('up'); draw(); }, 'ok')) : btn([coin(20), ` ${d.price} 买下`], () => buy(d.price, d.name, () => { s.hats.push(id); s.hat = id; }), 'go')); }
  }
  function draw() {
    tabs.innerHTML = ''; for (const [k, t] of T) tabs.append(h('button', { type: 'button', role: 'tab', 'aria-selected': k === tab, class: k === tab ? 'on' : '', on: { click: () => { sfx('click'); tab = k; sel = null; draw(); } } }, t));
    const y = grid.scrollTop; grid.innerHTML = ''; const card = (id, name, pic, own, on, extra, price) => { const c = h('button.card', { type: 'button', class: (own ? '' : 'no ') + (on ? 'use ' : '') + ((sel || cur()) === id ? 'sel' : ''), 'aria-pressed': on, on: { click: () => { sfx('click'); if (tab === 'item' && sel === id) { const i = s.items.indexOf(id); if (i >= 0) { if (s.items.length > 1) s.items.splice(i, 1); } else if (s.items.length < SLOTS) s.items.push(id); else toast(`最多带 ${SLOTS} 种，先放下一种`); store.save(); } sel = id; draw(); } } }, pic, h('b', null, name), extra || (own ? null : h('span.pr', null, coin(16), String(price))), on ? h('em', null, tab === 'item' ? String(s.items.indexOf(id) + 1) : icon('check', 16)) : null); grid.append(c); };
    if (tab === 'hero') for (const id in HEROES) card(id, HEROES[id].name, portrait({ id }, 76), s.heroes.includes(id), id === s.hero, null, HEROES[id].price); else if (tab === 'weapon') for (const id of HERO_WEAPONS) card(id, WEAPONS[id].name, weaponIcon(id, 92, 62), s.weapons.includes(id), id === s.weapon, s.weapons.includes(id) && s.wlv[id] ? h('span.pr', null, '+' + s.wlv[id]) : null, WEAPONS[id].price); else if (tab === 'item') for (const id of ITEM_ORDER) card(id, ITEMS[id].name, itemIcon(id, 60), true, s.items.includes(id), h('span.pr', null, `蒸汽 ${ITEMS[id].cost}`)); else for (const id in HATS) card(id, HATS[id].name, hatIcon(id, 76), s.hats.includes(id), id === s.hat, null, HATS[id].price);
    grid.scrollTop = y; drawInfo();
  }
  const cur = () => tab === 'hero' ? s.hero : tab === 'weapon' ? s.weapon : tab === 'hat' ? s.hat : s.items[0]; draw();
}

// ───────── 地图缩略图
// 每张图画一次并缓存；分帧画，不卡界面
const thumbs = {}, wait4 = {}; let thumbBusy = 0;
function thumbStep() { const id = Object.keys(wait4)[0]; if (!id) { thumbBusy = 0; return; } const list = wait4[id]; delete wait4[id]; const m = buildMap(id), W = 336, H = 192, big = document.createElement('canvas'); big.width = W; big.height = H; const c = big.getContext('2d'), k = W / m.w, z = k * .96; c.save(); c.scale(2, 2); new Backdrop(m.def.theme).draw(c, 168, 96, { x: 900, y: 420, z: .2 }, { w: m.w, h: m.h }, 2); c.restore(); const art = paintMap(m, .3), oy = H * .99 - m.h * z; c.imageSmoothingQuality = 'high'; for (const im of [art.soft, art.hard]) if (im) c.drawImage(im, W * .02, oy, m.w * z, m.h * z); thumbs[id] = big; for (const n of list) n.getContext('2d').drawImage(big, 0, 0); setTimeout(thumbStep, 16); }
export function mapThumb(id) { const n = document.createElement('canvas'); n.width = 336; n.height = 192; if (thumbs[id]) n.getContext('2d').drawImage(thumbs[id], 0, 0); else { (wait4[id] ||= []).push(n); if (!thumbBusy) { thumbBusy = 1; setTimeout(thumbStep, 60); } } return n; }
const mapPick = (cur, on) => { const g = h('div.maps', { role: 'radiogroup', 'aria-label': '地图' }), all = ['rand', ...MAP_LIST]; const paint = () => { for (const b of g.children) { const k = b.dataset.k === cur; b.classList.toggle('on', k); b.setAttribute('aria-checked', k); } }; for (const id of all) g.append(h('button.map', { type: 'button', role: 'radio', 'data-k': id, on: { click: () => { cur = id; sfx('click'); paint(); on(id); } } }, id === 'rand' ? h('span.q', null, '？') : mapThumb(id), h('b', null, id === 'rand' ? '随机' : MAPS[id].name))); paint(); return g; };
export { mapPick, chips, panel };

const free0 = { size: 1, ai: 2, map: 'rand', time: 25 };
export function free(app) {
  const o = free0; panel(app, '对战', () => app.go('home'), h('div.form', null, h('h3', null, '人数'), chips('人数', [[1, '1 对 1'], [2, '2 对 2'], [3, '3 对 3']], o.size, (v) => o.size = v), h('h3', null, '电脑水平'), chips('电脑水平', AI_NAMES.slice(1).map((n, i) => [i + 1, n]), o.ai, (v) => o.ai = v), h('h3', null, '每回合'), chips('每回合时间', [[15, '15 秒'], [25, '25 秒'], [40, '40 秒'], [0, '不限时']], o.time, (v) => o.time = v), h('h3', null, '地图'), mapPick(o.map, (v) => o.map = v), h('div.gorow', null, btn('开打', () => app.playFree(o), 'go lg'), btn('练习场', () => app.playPractice(o.map), 'alt'), h('p', null, '练习场里靶子不还手，火候和佐料管够。'))));
}

const duo0 = { map: 'rand', p: [null, null], time: 25 };
export function duo(app) {
  const o = duo0; o.p[0] ||= { id: S().hero, weapon: S().weapon, hat: S().hat }; o.p[1] ||= { id: 'mai', weapon: 'chili', hat: 'none' }; const H = Object.keys(HEROES);
  const side = (i) => { const p = o.p[i], el = h('div.side', { class: i ? 't1' : 't0' }), step = (list, k, d) => { p[k] = list[(list.indexOf(p[k]) + d + list.length) % list.length]; sfx('click'); draw(); }; const row = (n, list, k, name) => h('div.pick', null, iconBtn('left', `上一个${n}`, () => step(list, k, -1)), h('span', null, h('small', null, n), name), iconBtn('right', `下一个${n}`, () => step(list, k, 1))); function draw() { el.innerHTML = ''; el.append(h('h2', null, i ? '二号玩家' : '一号玩家'), cvs(166, 150, (c) => { c.translate(i ? 92 : 74, 138); c.scale(i ? -1.36 : 1.36, 1.36); drawUnit(c, p, { t: 1, aim: .6 }); }), row('角色', H, 'id', HEROES[p.id].name), row('武器', HERO_WEAPONS, 'weapon', WEAPONS[p.weapon].name), row('帽子', Object.keys(HATS), 'hat', HATS[p.hat].name)); } draw(); return el; };
  panel(app, '同屏双人', () => app.go('home'), h('div.form', null, h('p', null, '轮流操作同一台设备。角色和武器全部开放，双方等级相同。'), h('div.vs', null, side(0), side(1)), h('h3', null, '每回合'), chips('每回合时间', [[15, '15 秒'], [25, '25 秒'], [40, '40 秒'], [0, '不限时']], o.time, (v) => o.time = v), h('h3', null, '地图'), mapPick(o.map, (v) => o.map = v), h('div.gorow', null, btn('开打', () => app.playDuo(o), 'go lg'))));
}

// ───────── 设置与帮助
export function settings(app, extra) {
  const q = S().set, sl = (n, k) => h('label.rng', null, h('span', null, n), h('input', { type: 'range', min: 0, max: 100, value: String(Math.round(q[k] * 100)), on: { input: (e) => { q[k] = e.target.value / 100; setVolume({ [k]: q[k] }); store.save(); }, change: () => k === 'sfx' && sfx('box') } }));
  const tg = (n, d, k) => { const b = h('button.tog', { type: 'button', role: 'switch', 'aria-checked': String(!!q[k]), on: { click: () => { q[k] = !q[k]; b.setAttribute('aria-checked', String(q[k])); sfx('click'); store.save(); app.applySettings(); } } }, h('span', null, n, h('small', null, d)), h('i')); return b; };
  const full = document.fullscreenEnabled ? btn(document.fullscreenElement ? '退出全屏' : '全屏', () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => toast('这里不能全屏')); app.closeModal(); }, 'alt sm', { icon: 'full' }) : null;
  app.openModal(slip(extra ? '暂停' : '设置', [extra || null, sl('音乐', 'music'), sl('声效', 'sfx'), h('h3', null, '瞄准线'), chips('瞄准线', [[0, '不显示'], [1, '短'], [2, '完整']], q.assist, (v) => { q.assist = v; store.save(); app.applySettings(); }), tg('减少晃动', '关掉震屏、慢动作和大幅动画', 'reduced'), tg('省电画面', '特效减半，旧手机更流畅', 'lowFx'), h('div.two', null, full, extra ? null : btn('清空存档', () => confirmReset(app), 'alt sm'))], null, app, { onClose: () => app.closeModal() }));
}
function confirmReset(app) { app.openModal(slip('清空存档', [h('p', null, '等级、铜板、武器和红印都会清零，找不回来。')], [btn('留着', () => app.closeModal(), 'ok'), btn('清空', () => { store.reset(); app.closeModal(); app.go('home'); toast('已经清空'); }, 'go')], app)); }
export function help(app) {
  const K = (k, t) => h('tr', null, h('td', null, k.split(' ').map((x) => h('kbd', null, x))), h('td', null, t));
  app.openModal(slip('玩法说明', [h('p', null, '轮到你时：走位，调仰角，看风旗，按住蓄力，松手开炮。先把对面全部打倒，或者轰进海里，就赢了。'), h('div.hcols', null, h('div', null, h('h3', null, '键盘'), h('table', null, K('← →', '转身、走路'), K('↑ ↓', '调仰角'), K('空格', '按住蓄力，松手开炮'), K('1 ~ 6', '用佐料'), K('Q', '开大招'), K('P', '跳过本回合'), K('C', '镜头回到自己'), K('Esc', '菜单'))), h('div', null, h('h3', null, '触屏和鼠标'), h('ul', null, h('li', null, '按住 ◀ ▶ 走路，▲ ▼ 或拖动角度盘调仰角'), h('li', null, '按住"开炮"蓄力，松手发射'), h('li', null, '拖动画面看四周，双指或滚轮缩放'), h('li', null, '点小地图直接看那里')))),
    h('h3', null, '几条诀窍'), h('ul', null, h('li', null, '蓝色小旗是上一炮的力度，白点是上一炮的路线，照着加减。'), h('li', null, '风越大，仰角越高偏得越多。顶风就压低一点。'), h('li', null, '蒸汽要省着用：走远了就剩不下多少给佐料。'), h('li', null, '挖掉脚下的地，对手会掉进海里直接出局。'), h('li', null, '用的佐料越多，下次出手越晚。左上角能看到顺序。'), h('li', null, '天上掉的外卖箱，走过去或打中都算捡到。'))], [btn('知道了', () => app.closeModal(), 'ok')], app, { cls: 'wide' }));
}

// ───────── 结算：点心纸小票
export function result(app, r, o) {
  const acc = r.shots ? Math.round(r.hits / r.shots * 100) : 0, line2 = (a, b) => h('tr', null, h('td', null, a), h('td', null, b)), rows = [line2('出手 / 命中', `${r.shots} 炮，${acc}%`), line2('总伤害', String(r.dmg)), line2('最狠一炮', String(r.best)), line2('打倒', `${r.kills} 个`)];
  const st = o.stars ? h('div.stamps', null, [[1, '打赢'], [2, `${o.par} 炮以内`], [4, '体力过半']].map(([b, t], i) => h('div', { class: o.stars & b ? 'on' : '', style: { '--i': i } }, stamp(66, o.stars & b), h('span', null, t)))) : null;
  const title = o.title || (r.draw ? '同归于尽' : r.win ? '开笼大吉' : '蒸过头了'); app.openModal(slip(title, [h('div.rtop', null, cvs(150, 140, (c) => { c.translate(75, 130); c.scale(1.5, 1.5); drawUnit(c, o.look || look(), { t: 1, noWeapon: 1, cheer: r.win, mood: r.win ? 'happy' : 'sad' }); }), st || h('p.say', null, o.say || '')), h('table.bill', null, rows), o.gold || o.exp ? h('p.rw', null, coin(24), h('b', null, `+${o.gold}`), h('span', null, `经验 +${o.exp}`), o.up ? h('em', null, `升到 ${S().lv} 级！`) : null) : null, o.tip ? h('p.warn', null, o.tip) : null], o.foot, app, { noClose: 1, cls: r.win ? 'won' : 'lost' }));
  if (o.stars) [1, 2, 4].forEach((b, i) => o.stars & b && setTimeout(() => sfx('stamp'), 420 + i * 260));
}
