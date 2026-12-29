// 镜像对局：每件武器对小笼炮、每位英雄对包小满，双方换边各打一遍
import { run } from './sim.mjs'; import { HEROES, HERO_WEAPONS, DEFAULT_LOADOUT } from '../web/js/game/data.js';
const S = +(process.env.SHARD || 0), NS = +(process.env.SHARDS || 1), maps = ['pier', 'terrace', 'cloudtea', 'peaks', 'market', 'taro'], seeds = +(process.argv[2] || 3), out = [];
const duel = (a, b, tag) => {
  let w = 0, n = 0, t0 = 0, dmg = 0, shots = 0, turns = 0;
  for (const m of maps) for (let s = 1; s <= seeds; s++) for (const side of [0, 1]) {
    const mk = (x, team) => ({ kind: 'hero', id: x[0], weapon: x[1], team, ai: 3, items: DEFAULT_LOADOUT });
    const r = run({ map: m, seed: s * 31 + 7, windMax: 3, units: side ? [mk(b, 0), mk(a, 1)] : [mk(a, 0), mk(b, 1)] }); n++; if (r.b.winner === side) w++; if (r.b.winner === 0) t0++; const u = r.b.units[side]; dmg += u.stat.dmg; shots += u.stat.shots; turns += r.b.turn;
  }
  return `${tag.padEnd(10)} 胜率 ${(w / n * 100).toFixed(0).padStart(3)}%  每炮 ${(dmg / shots).toFixed(0)}  回合 ${(turns / n).toFixed(1)}  左方胜 ${(t0 / n * 100).toFixed(0)}%`;
};
const jobs = [...HERO_WEAPONS.map((w) => [['bao', w], ['bao', 'steamer'], w]), ...Object.keys(HEROES).slice(1).map((h) => [[h, 'steamer'], ['bao', 'steamer'], h])];
const only = process.argv[3]?.split(','); jobs.filter((j) => !only || only.includes(j[2])).forEach((j, i) => { if (i % NS === S) console.log(duel(...j)); });
