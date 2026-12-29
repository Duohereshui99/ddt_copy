// AI 自对弈：检查每张图都能打完、无异常、结果确定性可复现，并输出平衡统计
import { Battle } from '../web/js/game/battle.js'; import { AIDriver } from '../web/js/game/ai.js';
import { MAPS } from '../web/js/game/maps.js'; import { HEROES, HERO_WEAPONS, DEFAULT_LOADOUT, STAGES } from '../web/js/game/data.js';
export function run(cfg, maxTurns = 90) {
  const b = new Battle(cfg), ai = new AIDriver(b, cfg.seed * 7 + 1); let n = 0; const ev = {};
  while (b.phase !== 'over' && b.turn < maxTurns && n < 60 * 60 * 30) { ai.tick(); b.tick(); n++; for (const e of b.drain()) ev[e.t] = (ev[e.t] || 0) + 1; }
  return { b, n, ev };
}
if (process.argv[1].endsWith('sim.mjs')) {
  const H = Object.keys(HEROES), lv = +(process.argv[2] || 3); let bad = 0; const S = +(process.env.SHARD || 0), NS = +(process.env.SHARDS || 1);
  for (const [mi, m] of Object.keys(MAPS).entries()) {
    if (mi % NS !== S) continue;
    let turns = 0, sea = 0, t0 = performance.now(), wins = [0, 0, 0], secs = 0, hit = 0, shots = 0; const N = 4;
    for (let s = 1; s <= N; s++) {
      const mk = (team, i) => ({ kind: 'hero', id: H[(s * 3 + i + team * 2) % 6], team, weapon: HERO_WEAPONS[(s * 5 + i * 3 + team) % 8], ai: lv, items: DEFAULT_LOADOUT });
      const cfg = { map: m, seed: s * 13 + 5, windMax: 3.5, units: [mk(0, 0), mk(0, 1), mk(1, 0), mk(1, 1)] };
      const r = run(cfg); if (r.b.phase !== 'over') { bad++; console.log('  未终止', m, s, r.b.turn, r.b.units.map((u) => `${u.id}/${u.weapon}:${u.hp}@${u.x | 0},${u.y | 0}`).join(' ')); }
      turns += r.b.turn; secs += r.n / 60; wins[r.b.winner === -1 ? 2 : r.b.winner]++; hit += r.b.units.reduce((a, u) => a + u.stat.hits, 0); shots += r.b.units.reduce((a, u) => a + u.stat.shots, 0);
      if (s === 1) { const r2 = run(cfg); if (r2.b.digest() !== r.b.digest()) { bad++; console.log('  不确定！', m); } }
    }
    console.log(m.padEnd(9), '平均回合', (turns / N).toFixed(1), '时长', (secs / N).toFixed(0) + 's', '命中', (hit / shots * 100).toFixed(0) + '%', '胜负', wins.join('/'), (performance.now() - t0).toFixed(0) + 'ms');
  }
  if (bad) console.log('有问题 ' + bad); process.exitCode = bad ? 1 : 0;
}
