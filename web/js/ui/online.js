// 联机界面：进门（起名、开房、进房）→ 房间（选边、准备、房主选项）→ 开打 → 回房间。
import { h, $, btn, iconBtn, icon, portrait, toast, cvs, drawUnit, shareTag } from './dom.js';
import { panel, chips, mapPick, slip, result } from './screens.js';
import { HEROES, WEAPONS, HERO_WEAPONS, MAP_LIST, AI_NAMES } from '../game/data.js';
import { MAPS } from '../game/maps.js';
import { store, gainExp } from '../core/store.js';
import { sfx } from '../core/audio.js';
import { openLink } from '../net/transport.js';
import { Lobby, rid } from '../net/lobby.js';
import { Match } from '../net/match.js';
import { cleanName, cleanPlayer, cleanOpt } from '../net/codec.js';
import { covered } from '../core/glyphs.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)], TT = [[15, '15 秒'], [25, '25 秒'], [40, '40 秒']];
export const EMOTES = ['好球！', '手滑了……', '看我的！', '快点儿嘛', '这风不对', '再来一局！'];
const sysf = (s) => covered(s) ? '' : 'sysf', ses = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { } } };
let pid; const myPid = () => pid ||= ((v) => /^[a-z0-9]{8}$/.test(v || '') ? v : (v = rid(8), ses.set('kailong.pid', v), v))(ses.get('kailong.pid'));
const prof = () => { const s = store.s; return { n: cleanName(s.set.name) || HEROES[s.hero].name, h: s.hero, w: s.weapon, c: s.hat, i: s.items }; };
let link; export const warm = () => (link ||= openLink()).then((l) => { if (!l) link = null; return l; });

export function online(app) { if (app.lobby?.room) room(app); else door(app); }

// ───────── 进门
function door(app, note) {
  const s = store.s, last = ses.get('kailong.room'), name = h('input.txt.sysf', { type: 'text', maxlength: '8', autocomplete: 'off', placeholder: HEROES[s.hero].name, 'aria-label': '昵称', on: { input: () => { s.set.name = cleanName(name.value); store.save(); } } }); name.value = s.set.name;
  const code = h('input.txt.code', { type: 'text', maxlength: '4', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: '四位房号', 'aria-label': '四位房号', on: { keydown: (e) => { if (e.key === 'Enter') enter(code.value); } } }); if (last) code.value = last.toUpperCase();
  const st = h('p.netst', { role: 'status' }), mk = btn('开个房间', () => enter(rid(4), true), 'go lg'), go = btn('进房间', () => enter(code.value), 'ok'); let busy = false;
  const rooms = h('div.oprooms'), lock = (on, t) => { busy = on; mk.disabled = go.disabled = on; st.textContent = t || ''; };
  async function enter(c, create) {
    c = String(c).trim().toLowerCase(); if (busy) return; if (!/^[a-z0-9]{4}$/.test(c)) { sfx('no'); toast('房号是四位字母或数字'); code.focus(); return; } lock(true, '正在敲门……'); const l = await warm(); if (app.page !== 'online' || !st.isConnected) return; if (!l) { lock(false, ''); off(); return; }
    const lb = new Lobby(myPid()); try { const got = await lb.join(l, c, prof(), create); if (app.page !== 'online' || !st.isConnected) { lb.leave(); return; } app.lobby = lb; app.leaveRoom = () => bye(app); ses.set('kailong.room', got); room(app); } catch (e) { lb.leave(); lock(false, { limit_reached: '房间满了，换个房号或等一会儿', not_permitted: '你的账号在这里不能联机', not_granted: '你的账号在这里不能联机' }[e?.code] || '没敲开门，过一会儿再试'); }
  }
  const off = () => { st.textContent = window.claude?.use ? '这里连不上联机服务。登录后由页面所有者邀请进来的人才能联机；也可以用"同屏"两个人轮流打。' : '这个网址没有联机服务。用项目自带的服务器（npm start）打开才能联机；也可以用"同屏"两个人轮流打。'; mk.disabled = go.disabled = true; };
  panel(app, '联机', () => app.go('home'), h('div.form.door', null, note ? h('p.warn', null, note) : null, h('h3', null, '你的昵称'), name, h('p', null, `用"备战"里的角色出战：${HEROES[s.hero].name}，${WEAPONS[s.weapon].name}。联机时所有人等级相同。`),
    h('div.doors', null, h('div', null, h('h2', null, '开房间'), h('p', null, '拿到房号，发给朋友。最多六个人，三对三。'), mk), h('div', null, h('h2', null, '进房间'), h('p', null, last ? '上次的房号已经填好。' : '填朋友给你的房号。'), h('div.two', null, code, go))), st, rooms));
  st.textContent = '正在连接……'; warm().then((l) => { if (!st.isConnected || busy) return; if (!l) { off(); return; } st.textContent = ''; if (!l.rooms) return; let key = '', stop = null; const draw = () => { if (!rooms.isConnected) { stop?.(); return; } const L = openRooms(l), k = JSON.stringify(L); if (k === key) return; key = k; rooms.replaceChildren(...(L.length ? [h('h3', null, '开着的房间'), ...L.map((r) => h('div.oproom', null, portrait({ id: r.h, hat: r.c }, 46), h('div', null, h('b', { class: sysf(r.n) }, `${r.n} 的房间`), h('span', null, `${r.code.toUpperCase()} · ${r.sz} 对 ${r.sz} · ${r.k} 人${r.g ? ' · 正在打' : ''}`)), btn(r.g ? '去看看' : '进去', () => enter(r.code), 'alt sm')))] : [])); }; stop = l.watch(draw); draw(); });
}
// 大厅里别人开着的房间：先来的是房主
function openRooms(l) {
  return l.rooms().map(({ code, ds }) => { const ps = ds.map(cleanPlayer).filter(Boolean).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)), H = ps[0]; return H && { code, n: H.n, h: H.h, c: H.c, k: ps.length, sz: cleanOpt(H.raw.o || {}).sz, g: ps.some((p) => p.g) ? 1 : 0, t: H.t }; }).filter(Boolean).sort((a, b) => a.g - b.g || a.t - b.t).slice(0, 8);
}
function bye(app) { const lb = app.lobby; app.lobby = null; app.leaveRoom = null; lb?.leave(); }

// ───────── 房间
function room(app) {
  const lb = app.lobby, box = h('div.form.room'), foot = h('div.gorow'), opts = h('div'); let key = '', ok = '';
  const el = panel(app, '房间', () => { ses.set('kailong.room', null); bye(app); app.go('online'); }, box, { cls: 'online', right: h('div.purse.rcode', { 'aria-label': `房号 ${lb.code}` }, h('small', null, '房号'), h('b', null, lb.code.toUpperCase()), iconBtn('copy', '复制房号', () => copy(lb.code.toUpperCase()))) });
  const seat = (p, s) => h('div.seat', { class: p ? (p.me ? 'me ' : '') + (p.r || p === lb.host ? 'rdy' : '') : 'free' }, p ? [portrait({ id: p.h, hat: p.c }, 58, p.r ? 'happy' : 'idle'), h('div', null, h('b', { class: sysf(p.n) }, p.n, p.me ? h('i', null, '你') : null), h('span', null, `${HEROES[p.h].name} · ${WEAPONS[p.w].name}`)), h('em', null, p.g ? '对局中' : p === lb.host ? '房主' : p.r ? '好了' : '没准备')] : [h('span.q', null, icon(s === 'bot' ? 'cpu' : 'plus', 26)), h('div', null, h('b', null, lb.opt.sz > 1 && lb.list.length > 1 ? `电脑（${AI_NAMES[lb.opt.ai]}）` : '空位'), h('span', null, '等人来坐'))]);
  const side = (i) => { const ps = lb.list.filter((p) => p.s === i), my = lb.list.find((p) => p.me); return h('div.side', { class: i ? 't1' : 't0' }, h('h2', null, i ? '右边' : '左边'), ps.map((p) => seat(p)), Array.from({ length: Math.max(0, lb.opt.sz - ps.length) }, () => seat(null, lb.opt.sz > 1 ? 'bot' : '')), my && my.s !== i ? btn('坐这边', () => lb.set({ s: i, r: 0 }), 'alt sm') : null); };
  function draw() {
    if (app.page !== 'online' || !box.isConnected) return; const g = lb.game(), me = lb.find(lb.pid); if (g && !app.ses && lb.done !== g.g && g.u.some((u) => u.o === lb.pid)) { play(app, g); return; }
    const o = lb.opt, k = JSON.stringify([lb.list.map((p) => [p.id, p.n, p.h, p.w, p.c, p.s, p.r, p.g, p.me]), o, g?.g, lb.isHost, lb.link]); if (k === key) return; key = k; const H = lb.isHost, why = lb.blocked();
    const tip = !lb.link ? '网络断了，正在重连……' : g ? '他们正在打，等这局结束' : H ? why || '都好了，开打吧' : me?.r ? '等房主开打' : '选好边就点准备'; const f = document.activeElement?.dataset?.f;
    foot.replaceChildren(...[g ? btn('去观战', () => play(app, g, true), 'ok', { icon: 'eye' }) : H ? btn('开打', () => { const w = lb.blocked(); if (w) { sfx('no'); toast(w); return; } start(app); }, 'go lg', { disabled: !!why }) : btn(me?.r ? '再等等' : '准备好了', () => lb.set({ r: me?.r ? 0 : 1 }), me?.r ? 'alt lg' : 'go lg'), btn('换装备', () => { lb.set({ r: 0 }); app.keepRoom = 1; app.go('gear', 'hero', () => { lb.set(lb.prof(prof())); app.go('online'); }); app.keepRoom = 0; }, 'alt'), h('p', { role: 'status' }, tip)].filter(Boolean));
    if (H !== ok || !opts.childElementCount || !H) { ok = H; opts.replaceChildren(...(H ? [h('h3', null, '人数'), chips('人数', [[1, '1 对 1'], [2, '2 对 2'], [3, '3 对 3']], o.sz, (v) => lb.setOpt({ sz: v })), h('h3', null, '空位交给电脑'), chips('电脑水平', AI_NAMES.slice(1).map((n, i) => [i + 1, n]), o.ai, (v) => lb.setOpt({ ai: v })), h('h3', null, '每回合'), chips('每回合时间', TT, o.tt, (v) => lb.setOpt({ tt: v })), h('h3', null, '地图'), mapPick(o.m, (v) => lb.setOpt({ m: v }))] : [h('p.set', null, `${o.sz} 对 ${o.sz}，${o.m === 'rand' ? '随机地图' : MAPS[o.m].name}，每回合 ${o.tt} 秒${o.sz > 1 ? `，空位由${AI_NAMES[o.ai]}电脑补上` : ''}`)])); }
    vs.replaceChildren(side(0), side(1)); if (f) $(`[data-f="${f}"]`, box)?.focus();
  }
  const vs = h('div.vs'); box.append(h('p.share', null, '把房号 ', h('b', null, lb.code.toUpperCase()), ' 发给朋友，让对方打开同一个页面，在"联机"里填上。', shareTag(btn('分享页面', null, 'alt sm', { icon: 'share' }))), vs, foot, opts);
  lb.subs.clear(); lb.on((w) => { if (w === 'end') { const d = lb.dead; bye(app); if (app.ses?.net) app.quit('online'); else if (app.page === 'online') door(app, d === 'revoked' || d === 'not_granted' ? '联机权限被收回了。' : '和房间断开了，重新进一次就好。'); return; } draw(); }); draw();
}
async function copy(t) { try { await navigator.clipboard.writeText(t); toast('房号已复制'); } catch { toast(`房号 ${t}`, 4000); } }

// ───────── 对局
function start(app) {
  const lb = app.lobby, used = new Set(); const G = lb.build(() => pick(MAP_LIST), (side) => { const id = pick(Object.keys(HEROES).filter((k) => !side.includes(k) && !used.has(k))) || pick(Object.keys(HEROES)); used.add(id); return { h: id, w: pick(HERO_WEAPONS), c: pick(['none', 'scallion', 'douli', 'chef']), i: ['encore', 'triple', 'oil', 'tea', 'umbrella', 'lid'], n: HEROES[id].name }; });
  lb.launch(G); play(app, lb.game() || G);
}
function play(app, G, watch) {
  const lb = app.lobby; if (!lb || app.ses?.net) return; const m = new Match(lb, G), my = G.u.find((u) => u.o === lb.pid), team = my ? my.s : 0; if (watch) m.play = false;
  const boot = () => {
    const s = app.begin({ mode: 'net', net: m, me: m.me, team, cfg: m.cfg(), waitText: (u) => u.owner && m.away[u.owner] ? `${u.name} 掉线了，电脑先替` : u.owner || !u.name ? `${u.name} 正在瞄准` : `${u.name}（电脑）正在瞄准`, again: null, leave: () => { m.end(); if (m.play) { ses.set('kailong.room', null); bye(app); app.quit('home'); } else { lb.done = G.g; app.quit('online'); } },
      onEnd: (r) => finish(app, r, m, G) }); talk(app, s, lb, m); return s;
  };
  m.onAway = (n, off) => toast(off ? `${n} 掉线了，电脑先替` : `${n} 回来了`); m.onRebuild = () => { toast('重新对齐画面……'); boot(); }; boot();
}
function finish(app, r, m, G) {
  m.end(); if (!m.play) { app.quit('online'); return; } const gold = r.turns < 3 ? 0 : r.win ? 80 : 30, exp = r.turns < 3 ? 0 : r.win ? 45 : 20, up = gainExp(exp); store.s.gold += gold; app.tally(r); store.save(); const foe = G.u.filter((u) => u.s !== (r.units.find((u) => u.me)?.team ?? 0)).map((u) => u.n).join('、');
  result(app, r, { gold, exp, up, say: r.draw ? '谁也没站住。' : r.win ? `赢了 ${foe}` : `${foe} 赢了这局`, foot: [btn('回房间', () => app.quit('online'), 'go lg')] });
}
// 喊话：六句固定的话，不收自由文字
function talk(app, s, lb, m) {
  let n = 0, t0 = 0; const pop = h('div.emos', { hidden: true }, EMOTES.map((t, i) => h('button', { type: 'button', on: { click: () => { pop.hidden = true; if (Date.now() - t0 < 1500) return; t0 = Date.now(); lb.set({ E: [m.gid, ++n + (t0 % 1e6), i] }); const u = s.b.units.find((x) => m.me(x) && x.alive); if (u) s.view.say(u, t, 2.4); } } }, t)));
  if (m.play) { s.hud.tools.prepend(iconBtn('talk', '喊话', () => { pop.hidden = !pop.hidden; })); s.hud.root.append(pop); } const seen = {}; for (const p of lb.list) if (Array.isArray(p.raw.E)) seen[p.id] = p.raw.E[1];
  s.onTick = () => { for (const p of lb.list) { const e = p.raw.E; if (p.me || !Array.isArray(e) || e[0] !== m.gid || e[1] === seen[p.id]) continue; seen[p.id] = e[1]; const u = s.b.units.find((x) => x.owner === p.id && x.alive), w = EMOTES[e[2]]; if (u && w) { s.view.say(u, w, 2.4); sfx('box'); } } };
}
