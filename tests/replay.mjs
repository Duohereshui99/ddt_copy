// 联机一致性：A 端用电脑实打，B 端只靠行动记录重演，每回合比对摘要
import { Battle } from '../web/js/game/battle.js'; import { AIDriver } from '../web/js/game/ai.js'; import { MAPS } from '../web/js/game/maps.js'; import { HEROES, HERO_WEAPONS, ITEM_ORDER } from '../web/js/game/data.js';
const H = Object.keys(HEROES), S = +(process.env.SHARD || 0), NS = +(process.env.SHARDS || 1); let bad = 0, acts = 0, bytes = 0, games = 0;
for (const [mi, map] of Object.keys(MAPS).entries()) {
  if (mi % NS !== S) continue;
  for (let s = 1; s <= 4; s++) {
    const mk = (t, i) => ({ kind: 'hero', id: H[(s + i * 2 + t) % 6], team: t, weapon: HERO_WEAPONS[(s * 3 + i * 5 + t) % 8], ai: 4, items: ITEM_ORDER.slice((s + i) % 5, (s + i) % 5 + 6), lv: 1 + s * 3 });
    const cfg = { map, seed: s * 91 + mi, windMax: 4, turnTime: 20, units: [mk(0, 0), mk(0, 1), mk(1, 0), mk(1, 1)] };
    const a = new Battle(cfg), b = new Battle(JSON.parse(JSON.stringify(cfg))), ai = new AIDriver(a, s), log = [], dig = {}; let n = 0;
    while (a.phase !== 'over' && a.turn < 70 && n++ < 1e5) { ai.tick(); a.tick(); for (const e of a.drain()) { if (e.t === 'act') { const j = JSON.stringify(e.act); log.push(j); bytes += j.length; acts++; } if (e.t === 'turn') dig[a.turn] = a.digest(); } }
    let i = 0, wait = 0; n = 0; let ok = true;
    while (b.phase !== 'over' && b.turn < 70 && n++ < 1e5 && ok) { if (b.phase === 'aim' && log[i] && ++wait > (i * 7) % 60) { wait = 0; if (!b.replay(JSON.parse(log[i++]))) { ok = false; console.log('重演被拒', map, s, b.turn); } } b.tick(); for (const e of b.drain()) if (e.t === 'turn' && dig[b.turn] !== b.digest()) { ok = false; console.log('分歧', map, s, '回合', b.turn, '\n A', dig[b.turn], '\n B', b.digest()); break; } }
    games++; if (!ok || a.digest() !== b.digest() || a.winner !== b.winner) { bad++; if (ok) console.log('终局不同', map, s, a.turn, b.turn); }
  }
}
console.log(`对局 ${games}，行动 ${acts}，平均 ${(bytes / acts).toFixed(0)} 字节，不一致 ${bad}`); process.exitCode = bad ? 1 : 0;
