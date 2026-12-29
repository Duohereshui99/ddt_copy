// 把地图构件画成千层糕、蒸笼、瓷盘……输出两层位图：soft（会被炸开）与 hard（炸不动，盖在上面）。
import { INK, P, oval, svg, box, poly, blob, fill, line, inside, solid, rg, lg, makeCanvas, srand } from './draw.js';
import { THEMES } from './themes.js';
import { DECO } from './deco.js';

const toPath = (a) => P((p) => { p.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) p.lineTo(a[i], a[i + 1]); p.closePath(); });

function paintCake(c, pr, th, H) {
  const body = toPath(pr.poly), n = pr.topN, r = srand(pr.seed * 97 + 5), top = []; for (let i = 0; i < n; i++) top.push([pr.poly[i * 2], pr.poly[i * 2 + 1]]);
  let x0 = top[0][0], x1 = top[n - 1][0], y0 = Infinity, y1 = -Infinity; for (let i = 1; i < pr.poly.length; i += 2) { y0 = Math.min(y0, pr.poly[i]); y1 = Math.max(y1, pr.poly[i]); } y1 = Math.min(y1, H + 60);
  line(c, body, INK, 8); fill(c, body, th.layers[0]);
  inside(c, body, () => {
    // 夹层：跟着地势轻轻起伏
    const LH = 34, base = top.map((p) => p[1]).reduce((a, b) => a + b, 0) / n;
    const wave = (x, k) => Math.sin(x * .006 + pr.seed + k * .35) * 9 + Math.sin(x * .019 + k) * 3.4 + (top[Math.max(0, Math.min(n - 1, Math.round((x - x0) / (x1 - x0) * (n - 1))))][1] - base) * .42;
    for (let k = -12; ; k++) {
      const y = base + k * LH; if (y > y1 + 240) break; if (y < y0 - 260) continue;
      const band = P((p) => { p.moveTo(x0 - 20, y + wave(x0, k)); for (let x = x0 - 20; x <= x1 + 24; x += 24) p.lineTo(x, y + wave(x, k)); for (let x = x1 + 24; x >= x0 - 20; x -= 24) p.lineTo(x, y + LH + 1 + wave(x, k + 1)); p.closePath(); });
      fill(c, band, th.layers[((k % 4) + 4) % 4]);
      line(c, P((p) => { for (let x = x0 - 20; x <= x1 + 24; x += 24) x === x0 - 20 ? p.moveTo(x, y + wave(x, k)) : p.lineTo(x, y + wave(x, k)); }), 'rgba(255,255,255,.34)', 3);
      line(c, P((p) => { for (let x = x0 - 20; x <= x1 + 24; x += 24) { const yy = y + LH - 3 + wave(x, k + 1); x === x0 - 20 ? p.moveTo(x, yy) : p.lineTo(x, yy); } }), 'rgba(70,30,20,.13)', 5);
    }
    // 气孔与果粒
    const cnt = Math.round((x1 - x0) * Math.min(420, y1 - y0) / 5200);
    for (let i = 0; i < cnt; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), s = 2 + r() * 5; if (r() < .5) { fill(c, oval(x, y, s, s * .62, r() * 3), th.fleck[0] + '99'); fill(c, oval(x - .8, y - 1, s * .55, s * .26), 'rgba(255,255,255,.35)'); } else fill(c, oval(x, y, s * .6, s * .4, r() * 3), th.fleck[1] + 'aa'); }
    // 边缘压暗 + 整体上亮下暗
    c.globalAlpha = .32; line(c, body, th.deep.replace(/,[^,]*\)$/, ',1)'), 34); c.globalAlpha = .3; line(c, body, th.deep.replace(/,[^,]*\)$/, ',1)'), 14); c.globalAlpha = 1;
    fill(c, body, lg(c, 0, y0, 0, y1, [[0, 'rgba(255,255,255,.14)'], [.35, 'rgba(255,255,255,0)'], [1, th.deep]]));
  });
  line(c, body, INK, 3);
  // 淋面：上缘一整条，下缘随机垂滴
  const drips = []; for (let x = x0 + 26; x < x1 - 20; x += 24 + r() * 46) drips.push([x, 9 + r() * 7, (10 + r() * 30) * th.drip]);
  const thick = (x) => { let t = 13 + Math.sin(x * .05 + pr.seed) * 2.6; for (const [dx, w, h] of drips) { const u = Math.abs(x - dx) / w; if (u < 1.8) t = Math.max(t, 13 + h * Math.exp(-u * u * 1.7)); } const e = Math.min(x - x0, x1 - x); return e < 26 ? 5 + (t - 5) * Math.max(0, e / 26) : t; };
  const lip = (y) => (th.drip > 1.2 ? 5 : 3.4), low = []; for (const [x, y] of top) low.push([x, y + thick(x)]);
  const icing = P((p) => { p.moveTo(x0 - 2, top[0][1] + 2); for (const [x, y] of top) p.lineTo(x, y - lip(y)); p.lineTo(x1 + 2, top[n - 1][1] + 2); for (let i = n - 1; i >= 0; i--) p.lineTo(low[i][0], low[i][1]); p.closePath(); });
  c.save(); c.translate(0, 5); c.globalAlpha = .28; fill(c, icing, '#2a1010'); c.restore(); c.globalAlpha = 1;
  fill(c, icing, th.top[0]);
  inside(c, icing, () => {
    const low2 = P((p) => { low.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); }); line(c, low2, th.top[1], 15); line(c, low2, th.top[2], 6);
    line(c, P((p) => { top.forEach(([x, y], i) => i ? p.lineTo(x, y + 2.6) : p.moveTo(x, y + 2.6)); }), th.topL, 5.4);
    for (const [dx, , h] of drips) if (h > 18) { const i = Math.round((dx - x0) / (x1 - x0) * (n - 1)); c.globalAlpha = .7; fill(c, oval(dx - 2.6, top[i][1] + 12 + h * .42, 2, 5), '#fff'); c.globalAlpha = 1; }
  });
  line(c, icing, INK, 2.8);
  // 表面小物：草丛 / 糖粒 / 辣椒籽
  for (let i = 6; i < n - 6; i += 5 + Math.floor(r() * 12)) {
    const [x, y] = top[i], k = r();
    if (th.fx === 'steam' || th.fx === 'leaf') { for (const [dx, h, col] of [[-4, 8, th.top[1]], [0, 11, th.top[0]], [4, 8, th.top[1]]]) { const g = svg(`M${x + dx - 2},${y} Q${x + dx - 1 + (k - .5) * 5},${y - h} ${x + dx * 1.8},${y - h - 3} Q${x + dx + 2.4},${y - h * .5} ${x + dx + 2.4},${y} Z`); fill(c, g, col); line(c, g, INK, 1.4); } }
    else if (k < .6) { const g = oval(x, y - 3, 3.4 + k * 3, 3 + k * 2); solid(c, g, th.top[0], { shade: th.top[1], light: th.topL, w: 1.5, s: [-1, -1.2], l: [.8, .8] }); }
  }
}

const bamboo = ['#ffe6a8', '#f0c06a', '#cf9140'];
function paintSteamer(c, pr) {
  const { x, y, w, n } = pr;
  for (let i = 0; i < n; i++) {
    const yy = y - (i + 1) * 46, b = box(x - w / 2, yy, w, 46, 5); solid(c, b, lg(c, x - w / 2, 0, x + w / 2, 0, [bamboo[1], bamboo[0], bamboo[1], bamboo[2]]), { shade: 'rgba(120,64,18,.45)', s: [-5, -5], w: 3.2 });
    inside(c, b, () => {
      for (let k = 0; k < w / 15; k++) line(c, P((p) => { p.moveTo(x - w / 2 + 7 + k * 15, yy + 13); p.lineTo(x - w / 2 + 7 + k * 15, yy + 46); }), 'rgba(120,66,20,.4)', 1.7);
      fill(c, box(x - w / 2, yy, w, 13), 'rgba(255,240,190,.75)'); fill(c, box(x - w / 2, yy + 34, w, 6), 'rgba(140,78,24,.55)'); line(c, P((p) => { p.moveTo(x - w / 2, yy + 13); p.lineTo(x + w / 2, yy + 13); }), 'rgba(90,45,15,.8)', 1.7);
    }); line(c, b, INK, 3.2);
    for (const sx of [-1, 1]) { const t = box(x + sx * w * .3 - 5, yy + 7, 10, 32, 3); solid(c, t, '#d9a04c', { shade: '#a86e28', w: 1.8, s: [-2, -2] }); }
  }
  const lid = svg(`M${x - w / 2 - 4},${y - n * 46 + 2} Q${x - w / 2 - 2},${y - n * 46 - 8.6} ${x - w / 2 + 12},${y - n * 46 - 9} H${x + w / 2 - 12} Q${x + w / 2 + 2},${y - n * 46 - 8.6} ${x + w / 2 + 4},${y - n * 46 + 2} Z`);
  solid(c, lid, lg(c, 0, y - n * 46 - 9, 0, y - n * 46 + 2, ['#fff3cc', '#e0a550']), { w: 3 });
}
function paintStick(c, pr) {
  const b = toPath(pr.poly), { x0, y0, x1, y1, th } = pr, a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  line(c, b, INK, 6); fill(c, b, '#c8383a');
  inside(c, b, () => { c.save(); c.translate(x0, y0); c.rotate(a); fill(c, box(-4, -th, L + 20, th * 2), lg(c, 0, -th / 2, 0, th / 2, ['#ff8a62', '#d5372a', '#8f1f20'])); fill(c, box(L * .62, -th, L, th * 2), lg(c, 0, -th / 2, 0, th / 2, ['#ffe2ab', '#e0a85c', '#a86c30'])); for (const k of [.05, .09, .58, .62]) fill(c, box(L * k, -th, 5, th * 2), '#ffcf57'); c.restore(); });
  line(c, b, INK, 3);
}
function porcelain(c, b, x, y, w, h) {
  line(c, b, INK, 7); fill(c, b, lg(c, x - w / 2, y, x + w / 2, y + h, ['#ffffff', '#f3f6fc', '#c3d0ea']));
  inside(c, b, () => { c.globalAlpha = .9; });
}
function paintPlate(c, pr) {
  const { x, y, w } = pr, b = toPath(pr.poly); porcelain(c, b, x, y, w, 24);
  inside(c, b, () => { line(c, P((p) => { p.moveTo(x - w, y + 6); p.lineTo(x + w, y + 6); }), '#2f5fae', 3); for (let k = -w * .34; k <= w * .34; k += 26) { line(c, P((p) => { p.moveTo(x + k - 8, y + 15); p.quadraticCurveTo(x + k, y + 9, x + k + 8, y + 15); }), '#3a6cc0', 2.2); fill(c, oval(x + k, y + 16, 2.4), '#3a6cc0'); } fill(c, box(x - w / 2, y - 6, w, 4.6), '#fff'); });
  line(c, b, INK, 3);
}
function paintBowl(c, pr) {
  const { x, y, w, h } = pr, b = toPath(pr.poly); porcelain(c, b, x, y, w, h);
  inside(c, b, () => { const r = w / 2; line(c, P((p) => { p.ellipse(x, y, r - 5, h - 6, 0, 0, Math.PI); }), '#2f5fae', 2.4); for (let i = 1; i < 12; i++) { const a = Math.PI * i / 12; fill(c, oval(x + Math.cos(a) * (r - 8), y + Math.sin(a) * (h - 10), 3.2), '#3a6cc0'); } });
  line(c, b, INK, 3);
  const f = P((p) => { p.moveTo(x - w * .16, y + h - 4); p.lineTo(x - w * .13, y + h + 10); p.lineTo(x + w * .13, y + h + 10); p.lineTo(x + w * .16, y + h - 4); }); solid(c, f, '#e9eefa', { shade: '#b9c6e4', w: 3 }); line(c, f, '#2f5fae', 1.4);
}
function paintSteel(c, pr) {
  const { x, y, w, h, kind } = pr, b = box(x, y, w, h, 7), ice = kind === 'frozen';
  line(c, b, INK, 6.5); fill(c, b, lg(c, 0, y, 0, y + h, ice ? ['#f2fbff', '#a9d8ee', '#5f9fc4'] : kind === 'stove' ? ['#8d8794', '#57515e', '#332e39'] : ['#f3f6f8', '#b8c4cc', '#7a8893']));
  inside(c, b, () => {
    fill(c, box(x, y, w, 5), 'rgba(255,255,255,.7)');
    if (kind === 'stove') for (let k = 40; k < w; k += 90) { fill(c, box(x + k, y + 13, 44, 12, 5), '#1d1822'); fill(c, svg(`M${x + k + 6},${y + 25} q6,-12 10,-3 q5,-14 11,0 q6,-10 10,3 Z`), '#ff8a2c'); fill(c, svg(`M${x + k + 13},${y + 25} q4,-7 7,-1 q4,-7 8,1 Z`), '#ffe07a'); }
    else for (let k = 18; k < w; k += 46) { fill(c, oval(x + k, y + h * .58, 3.4), ice ? '#4a8fb8' : '#66737e'); fill(c, oval(x + k - 1, y + h * .58 - 1, 1.2), '#fff'); }
  }); line(c, b, INK, 3);
  if (ice) { const r = srand(w | 0); for (let k = 8; k < w - 8; k += 12 + r() * 18) { const l = 10 + r() * 24, i = poly([[x + k - 4, y + h - 1], [x + k + 4, y + h - 1], [x + k, y + h + l]]); solid(c, i, '#d5f3ff', { shade: '#8fcdea', ink: '#3f7fa8', w: 1.8, s: [-1.4, 0] }); } fill(c, box(x + 2, y - 5, w - 4, 9, 5), '#fff'); line(c, box(x + 2, y - 5, w - 4, 9, 5), '#6fa4c8', 1.6); }
}

export function paintMap(map, S = 1) {
  const th = THEMES[map.def.theme], mk = () => { const cv = makeCanvas(map.w * S, map.h * S), c = cv.getContext('2d'); c.scale(S, S); return [cv, c]; };
  const [soft, a] = mk(), hardList = map.prims.filter((p) => p.hard); let hard = null, b = null; if (hardList.length) [hard, b] = mk();
  // 摆设先画在糕体后面，会随地形一起被炸掉
  for (const [k, x] of map.def.deco || []) { let y = -1; for (const p of map.prims) if (p.kind === 'cake' && x >= p.poly[0] && x <= p.poly[(p.topN - 1) * 2]) { const i = Math.round((x - p.poly[0]) / (p.poly[(p.topN - 1) * 2] - p.poly[0]) * (p.topN - 1)); y = p.poly[i * 2 + 1]; } if (y > 0 && DECO[k]) { a.save(); a.translate(x, y + 4); DECO[k](a, x); a.restore(); } }
  for (const p of map.prims) if (p.kind === 'cake') paintCake(a, p, th, map.h);
  for (const p of map.prims) if (p.kind === 'stick') paintStick(a, p); else if (p.kind === 'steamer') paintSteamer(a, p);
  for (const p of hardList) p.kind === 'plate' ? paintPlate(b, p) : p.kind === 'bowl' ? paintBowl(b, p) : paintSteel(b, p);
  return { soft, softC: a, hard, S, theme: th };
}
// 炸出弹坑：擦掉 + 焦边
export function carveArt(art, x, y, r) {
  const c = art.softC; c.save(); c.globalCompositeOperation = 'source-atop';
  c.strokeStyle = 'rgba(58,24,14,.5)'; c.lineWidth = 15; c.beginPath(); c.arc(x, y, r + 3, 0, 7); c.stroke(); c.strokeStyle = 'rgba(40,14,8,.85)'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r + 1.5, 0, 7); c.stroke();
  c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore();
}
