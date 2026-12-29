// node tools/shot.mjs <url> <out.png> [w] [h] [waitMs]
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [, , url, out, w = 1280, h = 800, wait = 600] = process.argv;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('[' + m.type() + ']', m.text())); p.on('pageerror', (e) => console.log('[pageerror]', e.stack || e.message));
await p.goto(url); await p.waitForTimeout(+wait); await p.screenshot({ path: out }); await b.close();
