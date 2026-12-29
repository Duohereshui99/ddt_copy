// 压力测试：随机地图、随机配置大量对局，检查必定终止、单位不会卡死、数值不越界
import { run } from './sim.mjs'; import { MAPS } from '../web/js/game/maps.js'; import { HEROES, HERO_WEAPONS, ITEM_ORDER, FOES } from '../web/js/game/data.js'; import { makeRng } from '../web/js/core/dmath.js';
const N = +(process.argv[2] || 40), S = +(process.env.SHARD || 0), r = makeRng(S * 1000 + 7), R = (k) => r.int(0, k - 1), M = Object.keys(MAPS), H = Object.keys(HEROES), F = Object.keys(FOES); let bad = 0, long = 0, T = 0, t0 = Date.now(), n = 0;
for (; n < N && Date.now() - t0 < 50000; n++) {
  const map = r.pick(M), k = 1 + R(3), us = []; for (let i = 0; i < k; i++) { us.push({ kind: 'hero', id: r.pick(H), team: 0, ai: 1 + R(5), lv: 1 + R(12), wlv: R(10), weapon: r.pick(HERO_WEAPONS), items: ITEM_ORDER.slice(R(5)).slice(0, 6) }); us.push(r() < .5 ? { kind: 'foe', id: r.pick(F), team: 1, ai: 1 + R(5), lv: 1 + R(6) } : { kind: 'hero', id: r.pick(H), team: 1, ai: 1 + R(5), lv: 1 + R(12), weapon: r.pick(HERO_WEAPONS), items: ITEM_ORDER.slice(R(5)).slice(0, 6) }); }
  const cfg = { map, seed: 1 + R(1e9), windMax: r() * 5, turnTime: r() < .5 ? 20 : 0, units: us }; let q; try { q = run(cfg, 200); } catch (e) { bad++; console.log('异常', map, e.stack.split('\n').slice(0, 3).join(' | ')); continue; }
  const b = q.b; T += b.turn; if (b.turn > 48) long++; if (b.phase !== 'over') { bad++; console.log('未终止', JSON.stringify({ map, seed: cfg.seed, phase: b.phase, turn: b.turn })); } for (const u of b.units) if (![u.x, u.y, u.hp, u.steam, u.heat].every(Number.isFinite) || u.hp < 0 || u.hp > u.maxHp || (u.alive && b.T.at(u.x, u.y - 30) && b.T.at(u.x, u.y - 50))) { bad++; console.log('状态异常', map, u.id, u.x, u.y, u.hp); }
}
console.log(`随机对局 ${n}，平均 ${(T / n).toFixed(1)} 回合，拖入散汽 ${long}，问题 ${bad}`); process.exitCode = bad ? 1 : 0;
