// 存档：本机 localStorage 立即写；若页面运行环境提供云存档（见 net/cloud.js），再异步同步一份。
import { HEROES, HERO_WEAPONS, ITEMS, DEFAULT_LOADOUT, SLOTS, STAGES, MAX_WLV, MAX_LV, expNeed } from '../game/data.js';
import { HATS } from '../art/hats.js';
const KEY = 'kailong.save.v1', num = (v, a, b, d) => Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : d, obj = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export const fresh = () => ({ v: 1, t: 0, rz: 0, gold: 200, lv: 1, exp: 0, hero: 'bao', weapon: 'steamer', hat: 'none', heroes: ['bao', 'mai'], weapons: ['steamer', 'chili'], hats: ['none'], wlv: {}, items: [...DEFAULT_LOADOUT], stars: {}, fail: {}, stat: { win: 0, lose: 0, shots: 0, hits: 0, best: 0, kills: 0 }, seen: {}, set: { music: .55, sfx: .8, assist: 1, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, lowFx: false, name: '' } });

export function clean(r) { // 不信任任何读回来的内容
  const s = fresh(); r = obj(r); if (r.v !== 1) return s; const own = (a, all, base) => [...new Set([...base, ...(Array.isArray(a) ? a.filter((k) => Object.hasOwn(all, k)) : [])])], W = Object.fromEntries(HERO_WEAPONS.map((k) => [k, 1]));
  s.t = num(r.t, 0, 9e15, 0); s.rz = num(r.rz, 0, 9e15, 0); s.gold = Math.floor(num(r.gold, 0, 9999999, s.gold)); s.lv = Math.floor(num(r.lv, 1, MAX_LV, 1)); s.exp = Math.floor(num(r.exp, 0, 1e6, 0));
  s.heroes = own(r.heroes, HEROES, s.heroes); s.weapons = own(r.weapons, W, s.weapons); s.hats = own(r.hats, HATS, s.hats); if (s.heroes.includes(r.hero)) s.hero = r.hero; if (s.weapons.includes(r.weapon)) s.weapon = r.weapon; if (s.hats.includes(r.hat)) s.hat = r.hat;
  for (const k of HERO_WEAPONS) { const v = Math.floor(num(obj(r.wlv)[k], 0, MAX_WLV, 0)); if (v) s.wlv[k] = v; } const it = Array.isArray(r.items) ? [...new Set(r.items.filter((k) => Object.hasOwn(ITEMS, k)))].slice(0, SLOTS) : []; if (it.length) s.items = it;
  for (const g of STAGES) { const v = Math.floor(num(obj(r.stars)[g.id], 0, 7, 0)); if (v) s.stars[g.id] = v; const f = Math.floor(num(obj(r.fail)[g.id], 0, 9, 0)); if (f) s.fail[g.id] = f; } for (const k in s.stat) s.stat[k] = Math.floor(num(obj(r.stat)[k], 0, 1e9, 0)); for (const k in obj(r.seen)) if (/^[a-z0-9-]{1,20}$/.test(k)) s.seen[k] = 1;
  const q = obj(r.set); s.set.music = num(q.music, 0, 1, s.set.music); s.set.sfx = num(q.sfx, 0, 1, s.set.sfx); s.set.assist = Math.floor(num(q.assist, 0, 2, 1)); if (typeof q.reduced === 'boolean') s.set.reduced = q.reduced; s.set.lowFx = q.lowFx === true; s.set.name = String(q.name || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 10); return s;
}
export const store = {
  s: null, remote: null,
  load(from) { let r = from; if (!r) try { r = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { } this.s = clean(r); return this.s; },
  save() { this.s.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { } this.remote?.(this.s); },
  reset() { const k = this.s.set; this.s = fresh(); this.s.set = k; this.s.rz = Date.now(); this.save(); return this.s; },
  // 云端读回来的存档并进本机：进度取多的一边，铜板和装备以较新的为准；清空过的旧档不复活
  absorb(raw) { const m = merge(this.s, clean(raw)), was = JSON.stringify(this.s); Object.assign(this.s, m); return JSON.stringify(this.s) !== was; },
};
export function merge(a, b) {
  const rz = Math.max(a.rz, b.rz); if (a.t < rz && b.t >= rz) return b; if (b.t < rz && a.t >= rz) return a; if (!a.t) return { ...b, set: a.set.name ? a.set : b.set }; if (!b.t) return a;
  const n = a.t >= b.t ? a : b, o = n === a ? b : a, m = { ...n, rz }; for (const k of ['heroes', 'weapons', 'hats']) m[k] = [...new Set([...n[k], ...o[k]])]; m.wlv = { ...n.wlv }; for (const k in o.wlv) m.wlv[k] = Math.max(m.wlv[k] || 0, o.wlv[k]); m.stars = { ...n.stars }; for (const k in o.stars) m.stars[k] = (m.stars[k] || 0) | o.stars[k];
  if (o.lv > n.lv || (o.lv === n.lv && o.exp > n.exp)) { m.lv = o.lv; m.exp = o.exp; } m.stat = {}; for (const k in n.stat) m.stat[k] = Math.max(n.stat[k], o.stat[k]); m.seen = { ...o.seen, ...n.seen }; m.set = a.set; return m;
}
// 三个红印：位 1 获胜，位 2 限定回合，位 4 体力过半
export const starCount = (v) => (v & 1) + (v >> 1 & 1) + (v >> 2 & 1);
export const cleared = (id) => !!((store.s.stars[id] || 0) & 1);
export function unlocked(i) { return i === 0 || cleared(STAGES[i - 1].id); }
export function gainExp(n) { const s = store.s; let up = 0; if (s.lv >= MAX_LV) return 0; s.exp += n; while (s.lv < MAX_LV && s.exp >= expNeed(s.lv)) { s.exp -= expNeed(s.lv); s.lv++; up++; } if (s.lv >= MAX_LV) s.exp = 0; return up; }
