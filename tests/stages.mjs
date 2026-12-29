// 难度曲线：用 AI 充当玩家，按一路通关的等级/武器强化，统计每关胜率与出手数。用法 node tests/stages.mjs <每关局数> <玩家水平>
import { run } from './sim.mjs'; import { STAGES, expNeed, upgradeCost, easeOf } from '../web/js/game/data.js';
const N = +(process.argv[2] || 12), L = +(process.argv[3] || 3), S = +(process.env.SHARD || 0), NS = +(process.env.SHARDS || 1); let lv = 1, exp = 0, gold = 200, w = 0;
STAGES.forEach((g, i) => {
  while (gold >= upgradeCost(w) && w < 10) { gold -= upgradeCost(w); w++; }
  if (i % NS === S) { let win = 0, shots = 0, turns = 0, hp = 0, par = 0, stuck = 0; for (let s = 0; s < N; s++) {
    const us = [{ kind: 'hero', id: s % 2 ? 'bao' : 'mai', team: 0, ai: L, lv, wlv: w, weapon: s % 3 ? 'steamer' : 'chili', items: ['encore', 'triple', 'oil', 'fan', 'umbrella', 'tea'], x: g.xs?.[0] }]; if (g.ally) us.push({ kind: 'hero', id: s % 2 ? 'mai' : 'bao', team: 0, ai: 3, lv, wlv: Math.max(0, w - 1), weapon: s % 2 ? 'chili' : 'steamer', items: ['oil', 'triple', 'tea'] });
    for (const [id, l] of g.foes) us.push({ kind: 'foe', id, team: 1, ai: g.ai, lv: l, atkMul: (g.soft || 1) * easeOf(+(process.env.FAIL || 0)), x: g.xs?.[1] }); const { b } = run({ map: g.map, seed: s * 77 + i * 5 + 1, windMax: g.wind, noBox: !!g.tutorial, units: us }, 120); if (b.phase !== 'over') stuck++;
    const ts = b.units.filter((u) => !u.team).reduce((a, u) => a + u.stat.shots, 0); turns += b.turn; if (b.winner === 0) { win++; shots += ts; hp += b.units[0].hp / b.units[0].maxHp; if (ts <= g.par) par++; } }
    console.log(g.id, g.name.padEnd(7, '　'), `玩家${lv}级+${w}`, '胜率', (win / N * 100).toFixed(0).padStart(3) + '%', '胜局出手', (shots / Math.max(1, win)).toFixed(1), '/ 限', g.par, '达标', par, '余血', (hp / Math.max(1, win) * 100).toFixed(0) + '%', stuck ? '未终止 ' + stuck : ''); }
  exp += g.exp; gold += g.gold + 45; while (exp >= expNeed(lv)) { exp -= expNeed(lv); lv++; }
});
