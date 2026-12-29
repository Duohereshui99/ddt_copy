// 联机数据的编码与校验。一回合的行动压成二十来个字符；收到的东西一律不信任，解不开就当没收到。
import { ITEM_ORDER, HEROES, WEAPONS, HERO_WEAPONS, MAP_LIST, SLOTS } from '../game/data.js';
import { HATS } from '../art/hats.js';
const L = 'abcdefghijklmnopqrstuvwxyz', has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), num = (v, a, b, d) => typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d, r1 = (v) => Math.round(v * 10) / 10;

export const packItems = (a) => a.map((k) => L[ITEM_ORDER.indexOf(k)] || '').join('');
export const unpackItems = (s) => { const a = [...new Set(String(s || '').slice(0, 12))].map((c) => ITEM_ORDER[L.indexOf(c)]).filter(Boolean).slice(0, SLOTS); return a.length ? a : ['encore', 'triple', 'oil', 'fan', 'umbrella', 'tea']; };

// 行动：回合_单位_x_y_朝向_仰角_动作_佐料
export function packAct(r) {
  const ops = (r.ops || []).map(([k, v]) => k === 'i' ? L[ITEM_ORDER.indexOf(v)] : k === 'u' ? 'U' : k === 'b' ? 'B' + v : '').join('');
  return [r.k.toString(36), r.u.toString(36), r1(r.x), r1(r.y), r.f > 0 ? 1 : 0, Math.round(r.a), r.dead ? 'd' : r.pass ? 'p' + r.pass : Math.round(r.p * 10), ops].join('_');
}
const RE = /^([0-9a-z]{1,3})_([0-9a-z])_(-?\d{1,5}(?:\.\d)?)_(-?\d{1,5}(?:\.\d)?)_([01])_(-?\d{1,3})_(d|p1|p2|\d{1,4})_([a-zUB0-9]{0,60})$/;
export function unpackAct(s) {
  const m = typeof s === 'string' && RE.exec(s); if (!m) return null; const o = { k: parseInt(m[1], 36), u: parseInt(m[2], 36), x: +m[3], y: +m[4], f: m[5] === '1' ? 1 : -1, a: +m[6], ops: [] };
  for (const q of m[8].matchAll(/([a-z])|(U)|B(\d+)/g)) { if (q[1]) { const id = ITEM_ORDER[L.indexOf(q[1])]; if (id) o.ops.push(['i', id]); } else if (q[2]) o.ops.push(['u']); else o.ops.push(['b', +q[3]]); }
  if (m[7] === 'd') o.dead = 1; else if (m[7][0] === 'p') o.pass = +m[7][1]; else o.p = Math.max(1, Math.min(100, +m[7] / 10)); return o;
}
export const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, '').trim().slice(0, 8);
export const isPid = (s) => typeof s === 'string' && /^[a-z0-9]{6,16}$/.test(s);

// 玩家在房间里的公开状态
export function cleanPlayer(d) {
  if (!d || typeof d !== 'object' || d.v !== 1 || !isPid(d.id)) return null;
  return { id: d.id, t: num(d.t, 0, 9e15, 9e15), e: d.e === 1, n: cleanName(d.n) || '无名点心', h: has(HEROES, d.h) ? d.h : 'bao', w: HERO_WEAPONS.includes(d.w) ? d.w : 'steamer', c: has(HATS, d.c) ? d.c : 'none', i: unpackItems(d.i), s: d.s === 1 ? 1 : 0, r: d.r === 1, z: d.z === 1, g: typeof d.g === 'string' ? d.g.slice(0, 12) : '', raw: d };
}
export const OPT = { m: 'rand', tt: 25, sz: 1, ai: 2 };
export function cleanOpt(o) { const q = o && typeof o === 'object' ? o : {}; return { m: MAP_LIST.includes(q.m) ? q.m : 'rand', tt: [15, 25, 40].includes(q.tt) ? q.tt : 25, sz: [1, 2, 3].includes(q.sz) ? q.sz : 1, ai: num(q.ai, 1, 5, 2) | 0 }; }

// 开局配置：房主生成，全房间照着同一份开打
export function packGame(g) { return { g: g.g, sd: g.sd, m: g.m, tt: g.tt, u: g.u.map((u) => [u.o || '', u.h, u.w, u.c, packItems(u.i), u.s, u.n, u.ai || 0]) }; }
export function unpackGame(G) {
  if (!G || typeof G !== 'object' || typeof G.g !== 'string' || !/^[a-z0-9]{4,12}$/.test(G.g) || !Array.isArray(G.u) || G.u.length < 2 || G.u.length > 6 || !MAP_LIST.includes(G.m)) return null;
  const u = G.u.map((a) => Array.isArray(a) ? { o: isPid(a[0]) ? a[0] : '', h: has(HEROES, a[1]) ? a[1] : 'bao', w: HERO_WEAPONS.includes(a[2]) ? a[2] : 'steamer', c: has(HATS, a[3]) ? a[3] : 'none', i: unpackItems(a[4]), s: a[5] === 1 ? 1 : 0, n: cleanName(a[6]) || '无名点心', ai: num(a[7], 0, 5, 0) | 0 } : null);
  if (u.includes(null) || !u.some((x) => !x.s) || !u.some((x) => x.s)) return null; return { g: G.g, sd: num(G.sd, 1, 2147483646, 1) | 0, m: G.m, tt: [15, 25, 40].includes(G.tt) ? G.tt : 25, u };
}
export const gameCfg = (G) => ({ map: G.m, seed: G.sd, windMax: 4, turnTime: G.tt, units: G.u.map((u) => ({ kind: 'hero', id: u.h, name: u.n, weapon: u.w, hat: u.c, items: u.i, lv: 5, wlv: 2, team: u.s, owner: u.o || undefined, ctrl: u.o ? 'human' : 'ai', ai: u.ai || 3 })) });
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
