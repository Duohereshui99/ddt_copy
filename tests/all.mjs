// 把全部无头测试拆成互不依赖的几份并行跑，任何一份失败就以非零退出。用法 node tests/all.mjs
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import os from 'node:os';
const jobs = [['sim.mjs'], ['replay.mjs', [], { SHARD: 0, SHARDS: 2 }], ['replay.mjs', [], { SHARD: 1, SHARDS: 2 }], ['soak.mjs', ['60']], ['online.mjs', ['2']], ['online.mjs', ['2'], { LOBBY: 1, SEED: 2 }]], t0 = Date.now(); let bad = 0;
const run = ([f, args = [], env = {}]) => new Promise((ok) => {
  let out = ''; const p = spawn(process.execPath, [fileURLToPath(new URL(f, import.meta.url)), ...args], { env: { ...process.env, ...env } }); p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  p.on('close', (code) => { if (code) bad++; const tag = Object.entries(env).map(([k, v]) => `${k}=${v}`).join(' '); console.log(`${code ? '失败' : '通过'} ${f} ${tag}\n${out.trimEnd().replace(/^/gm, '  ')}`); ok(); });
});
const next = async () => { while (jobs.length) await run(jobs.shift()); }; await Promise.all(Array.from({ length: Math.max(1, Math.min(4, os.cpus().length - 1)) }, next)); console.log(bad ? `${bad} 份测试失败` : `全部通过，用时 ${((Date.now() - t0) / 1000).toFixed(0)} 秒`); process.exit(bad ? 1 : 0);
