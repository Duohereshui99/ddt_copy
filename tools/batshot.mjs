// node tools/batshot.mjs <out前缀> <query> <w> <h> <t1,t2,...秒>：逐帧推进并截图
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [, , out, query, w = 1280, h = 720, ts = '3,6,9'] = process.argv; const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('[' + m.type() + ']', m.text())); p.on('pageerror', (e) => console.log('[pageerror]', e.stack || e.message));
await p.goto('http://127.0.0.1:8123/tests/battle.html?hold=1&' + query); await p.waitForTimeout(400); let now = 0;
for (const t of ts.split(',')) { await p.evaluate((n) => { for (let i = 0; i < n; i++) v.frame(1 / 60, window.__ai ||= new (v.constructor, Object)()); }, 0); await p.evaluate(async ([n]) => { const { AIDriver } = await import('/web/js/game/ai.js'); window.D ||= new AIDriver(b, 3); for (let i = 0; i < n; i++) v.frame(1 / 60, D); }, [Math.round((t - now) * 60)]); now = +t; await p.screenshot({ path: `${out}_${t}.png` }); }
console.log(JSON.stringify(await p.evaluate(() => ({ log, turn: b.turn, phase: b.phase, vis: v.fx.p.length })))); await b.close();
