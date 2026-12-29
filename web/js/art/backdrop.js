// 分层视差背景。每层是可横向循环的位图（周期 TW），越远越淡、移动越慢。
import { INK, P, oval, svg, box, poly, blob, fill, line, inside, solid, rg, lg, makeCanvas, srand } from './draw.js';
import { THEMES } from './themes.js';
import { lantern } from './deco.js';

const TW = 1600, TH = 640, K = Math.PI * 2 / TW;
const ridge = (seed, amps) => (x) => amps.reduce((s, [n, a], i) => s + Math.sin(x * K * n + seed * (i + 1.7)) * a, 0);
function hill(c, y0, f, col, H = TH) { const p = P((q) => { q.moveTo(0, H); for (let x = 0; x <= TW; x += 8) q.lineTo(x, y0 + f(x)); q.lineTo(TW, H); q.closePath(); }); fill(c, p, col); return p; }
// 横向环绕绘制：靠边的物件在两侧各画一次
const wrap = (c, x, w, fn) => { for (const d of [0, -TW, TW]) if (x + d + w > 0 && x + d - w < TW) { c.save(); c.translate(x + d, 0); fn(c); c.restore(); } };
const mist = (c, y, h, col) => fill(c, box(0, y, TW, h), lg(c, 0, y, 0, y + h, [[0, col + '00'], [1, col]]));

function cloud(c, x, y, s, a, b) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const p = svg('M-92,20 C-112,18 -110,-10 -84,-10 C-82,-38 -44,-46 -30,-24 C-16,-56 38,-54 42,-20 C66,-34 96,-14 84,6 C104,8 102,22 88,22 Z');
  fill(c, p, a); inside(c, p, () => { fill(c, svg('M-120,30 L-120,8 C-80,16 -60,2 -36,8 C-10,16 14,-2 44,6 C70,12 90,6 120,10 L120,40 Z'), b); }); c.restore();
}
// 远处的小浮岛剪影
function islet(c, y, s, col, col2, roof) {
  c.translate(0, y); c.scale(s, s);
  fill(c, svg('M-120,0 C-100,-18 100,-18 120,0 C96,34 60,50 30,92 C16,108 -12,108 -26,90 C-52,52 -98,34 -120,0 Z'), lg(c, 0, -14, 0, 100, [col, col2])); fill(c, svg('M-120,0 C-100,-20 100,-20 120,0 C90,12 -90,12 -120,0 Z'), roof[2]);
  c.translate(-12, -12); fill(c, box(-30, -34, 60, 36), roof[0]); fill(c, svg('M-48,-32 C-34,-40 -26,-54 -18,-60 H18 C26,-54 34,-40 48,-32 Z'), roof[1]); fill(c, box(-20, -78, 40, 20), roof[0]); fill(c, svg('M-36,-76 C-24,-84 -18,-94 0,-102 C18,-94 24,-84 36,-76 Z'), roof[1]); for (const x of [-20, -5, 10]) fill(c, box(x, -24, 10, 13, 1), roof[3]);
}

const BUILD = {
  dawn(far, mid, near, th) {
    // 远山是一屉屉包子
    const r = srand(4); for (let i = 0; i < 9; i++) { const x = i * 178 + r() * 40, w = 130 + r() * 60, h = 170 + r() * 110; wrap(far, x, w * 1.3, (c) => { c.translate(0, 470); const p = svg(`M${-w},60 C${-w * 1.1},${-h * .5} ${-w * .5},${-h * .92} ${-w * .12},${-h} Q0,${-h * 1.12} ${w * .12},${-h} C${w * .5},${-h * .92} ${w * 1.1},${-h * .5} ${w},60 Z`); fill(c, p, lg(c, 0, -h, 0, 60, [th.far[0], th.far[1]])); c.globalAlpha = .3; for (const k of [-.55, -.2, .2, .55]) line(c, P((q) => { q.moveTo(0, -h * 1.02); q.quadraticCurveTo(w * k * .7, -h * .8, w * k, -h * .42); }), '#fff', 5); c.globalAlpha = 1; }); }
    mist(far, 360, 280, '#ffe9c4');
    hill(mid, 440, ridge(2, [[2, 34], [5, 15], [9, 6]]), lg(mid, 0, 380, 0, 620, [th.mid[0], th.mid[1]]));
    for (const [x, y, s] of [[260, 250, .95], [840, 180, 1.2], [1330, 290, .85]]) wrap(mid, x, 160, (c) => islet(c, y, s, '#d9c69a', '#b99a70', ['#fff1d2', '#c9695a', '#8fbf8a', '#d99c60']));
    mist(mid, 400, 240, '#ffe4bc');
    for (let i = 0; i < 12; i++) wrap(near, i * 134 + 30, 200, (c) => cloud(c, 0, 500 + (i % 3) * 34, 1.3 + (i % 4) * .22, '#fffaf0', '#f8dfc0'));
  },
  tea(far, mid, near, th) {
    // 桂林式的圆峰
    const r = srand(9); for (let i = 0; i < 11; i++) { const x = i * 146 + r() * 60, w = 62 + r() * 46, h = 210 + r() * 170; wrap(far, x, w * 1.6, (c) => { c.translate(0, 540); const p = svg(`M${-w * 1.5},60 C${-w * .9},${-h * .3} ${-w * .9},${-h * .9} ${-w * .1},${-h} C${w * .8},${-h * .96} ${w * .8},${-h * .3} ${w * 1.5},60 Z`); fill(c, p, lg(c, 0, -h, 0, 40, [th.far[0], th.far[1]])); inside(c, p, () => { c.globalAlpha = .35; fill(c, svg(`M${w * .1},${-h} C${w * .1},${-h * .6} ${w * .5},${-h * .3} ${w * .5},60 L${w * 2},60 L${w * 2},${-h} Z`), '#6fae9c'); c.globalAlpha = 1; }); }); }
    mist(far, 380, 260, '#eef7d4');
    for (const [y, sd, a, b] of [[360, 1, '#9ccf8e', '#bfe0a4'], [440, 5, '#7fbd76', '#a4d08a']]) { const f = ridge(sd, [[2, 46], [3, 22], [7, 8]]), p = hill(mid, y, f, lg(mid, 0, y - 60, 0, 640, [a, b])); inside(mid, p, () => { for (let k = 0; k < 12; k++) line(mid, P((q) => { for (let x = 0; x <= TW; x += 12) { const yy = y + f(x) + 14 + k * 17 + Math.sin(x * K * 6 + k) * 3; x ? q.lineTo(x, yy) : q.moveTo(x, yy); } }), k % 2 ? 'rgba(255,255,230,.35)' : 'rgba(40,100,50,.22)', 4); }); }
    wrap(mid, 980, 160, (c) => islet(c, 150, 1, '#a6c48a', '#7a9c6a', ['#fff6dc', '#3f8f74', '#7fc06a', '#d9a860']));
    mist(mid, 470, 170, '#e9f6cf');
    const f = ridge(8, [[2, 30], [5, 14]]), p = hill(near, 500, f, lg(near, 0, 440, 0, 640, [th.near[0], th.near[1]])); inside(near, p, () => { for (let k = 0; k < 7; k++) for (let x = (k % 2) * 17; x < TW; x += 34) fill(near, oval(x, 520 + f(x) + k * 24, 19, 12), k % 2 ? '#6fb26a' : '#5fa463'); });
  },
  snow(far, mid, near, th) {
    const r = srand(12); for (let i = 0; i < 8; i++) { const x = i * 200 + r() * 60, w = 170 + r() * 70, h = 250 + r() * 130; wrap(far, x, w, (c) => { c.translate(0, 560); fill(c, svg(`M${-w},40 Q${-w * .3},${-h * .7} 0,${-h} Q${w * .3},${-h * .7} ${w},40 Z`), lg(c, 0, -h, 0, 40, [th.far[0], th.far[1]])); fill(c, svg(`M0,${-h} Q${w * .22},${-h * .78} ${w * .36},${-h * .56} Q${w * .24},${-h * .46} ${w * .16},${-h * .58} Q${w * .08},${-h * .4} ${-w * .02},${-h * .56} Q${-w * .14},${-h * .38} ${-w * .2},${-h * .56} Q${-w * .3},${-h * .46} ${-w * .37},${-h * .55} Q${-w * .2},${-h * .8} 0,${-h} Z`), '#fff'); }); }
    mist(far, 400, 240, '#fbe4ea');
    const f = ridge(3, [[2, 36], [5, 14]]); hill(mid, 440, f, lg(mid, 0, 380, 0, 640, [th.mid[0], th.mid[1]])); line(mid, P((q) => { for (let x = 0; x <= TW; x += 8) x ? q.lineTo(x, 440 + f(x)) : q.moveTo(x, 440 + f(x)); }), '#fff', 9);
    for (let i = 0; i < 26; i++) { const x = r() * TW, s = .6 + r() * .7; wrap(mid, x, 60, (c) => { c.translate(0, 446 + f(x)); c.scale(s, s); for (const [y, w, h] of [[0, 32, 40], [-26, 25, 36], [-50, 17, 32]]) { fill(c, poly([[0, y - h], [w, y], [-w, y]]), '#7f82c0'); fill(c, poly([[0, y - h], [w * .45, y - h * .5], [0, y - h * .62], [-w * .45, y - h * .5]]), '#f4f2ff'); } }); }
    mist(mid, 480, 160, '#f5e2f2');
    for (let i = 0; i < 12; i++) wrap(near, i * 134 + 60, 200, (c) => cloud(c, 0, 520 + (i % 3) * 30, 1.3 + (i % 4) * .2, '#ffffff', '#e2daf4'));
  },
  chili(far, mid, near, th) {
    wrap(far, 800, 700, (c) => { c.translate(0, 610); c.scale(.86, .86); fill(c, svg('M-560,40 C-300,-60 -170,-300 -92,-420 Q0,-392 92,-420 C170,-300 300,-60 560,40 Z'), lg(c, 0, -420, 0, 40, ['#7a2c34', '#c25a40'])); fill(c, svg('M-92,-420 Q0,-392 92,-420 C70,-380 60,-330 44,-300 C34,-250 24,-270 14,-330 C4,-280 -8,-200 -22,-210 C-34,-230 -30,-320 -50,-330 C-70,-350 -80,-390 -92,-420 Z'), lg(c, 0, -420, 0, -200, ['#fff0a0', '#ff9a2c', '#f0502a'])); for (let i = 0; i < 5; i++) cloud(c, Math.sin(i * 2.1) * 34 + i * 30, -452 - i * 30, .62 + i * .13, `rgba(255,${170 - i * 14},110,.55)`, 'rgba(200,80,60,.4)'); });
    const f0 = ridge(6, [[3, 34], [7, 22], [13, 10]]); hill(far, 500, f0, lg(far, 0, 440, 0, 640, ['#a8483c', '#dc7a46'])); mist(far, 460, 180, '#ff9a4c');
    const r = srand(17), f = (x) => ridge(2, [[2, 30], [5, 20]])(x) + Math.abs(Math.sin(x * K * 11)) * -34; hill(mid, 470, f, lg(mid, 0, 400, 0, 640, [th.mid[0], th.mid[1]]));
    for (let i = 0; i < 16; i++) { const x = r() * TW, s = .7 + r() * .8; wrap(mid, x, 80, (c) => { c.translate(0, 478 + f(x)); c.scale(s * (i % 2 ? 1 : -1), s); line(c, svg('M0,10 C-4,-30 6,-60 0,-92'), '#5c2330', 6); for (const [y, a] of [[-40, .3], [-66, 2.4], [-88, -.9]]) { c.save(); c.translate(0, y); c.rotate(a); fill(c, svg('M0,-5 C14,-11 30,-6 44,0 C30,7 12,8 0,5 Z'), '#b83a30'); c.restore(); } }); }
    mist(mid, 500, 140, '#e8663a');
    hill(near, 540, ridge(4, [[3, 20], [8, 12]]), lg(near, 0, 500, 0, 640, [th.near[0], th.near[1]])); for (let i = 0; i < 20; i++) fill(near, oval(r() * TW, 560 + r() * 70, 18 + r() * 34, 3 + r() * 4), '#ff8a3c88');
  },
  night(far, mid, near, th) {
    const r = srand(23), pagoda = (c, x, base, s, col, win) => wrap(c, x, 120 * s, (q) => { q.translate(0, base); q.scale(s, s); const n = 3 + (x | 0) % 3; for (let i = 0; i < n; i++) { const w = 62 - i * 9, y = -i * 54; fill(q, box(-w * .72, y - 40, w * 1.44, 42), col); fill(q, svg(`M${-w - 16},${y - 34} C${-w},${y - 42} ${-w * .7},${y - 54} ${-w * .5},${y - 58} H${w * .5} C${w * .7},${y - 54} ${w},${y - 42} ${w + 16},${y - 34} Z`), col); for (const k of [-.45, 0, .45]) if (r() > .25) fill(q, box(w * k - 6, y - 26, 12, 15, 2), win); } fill(q, box(-2, -n * 54 - 26, 4, 24), col); });
    for (let i = 0; i < 10; i++) pagoda(far, i * 164 + r() * 50, 560, .9 + r() * .8, i % 2 ? th.far[0] : th.far[1], '#ffcf7a'); fill(far, box(0, 550, TW, 90), th.far[1]); mist(far, 440, 200, '#7a4f8f');
    for (let i = 0; i < 9; i++) { const x = i * 180 + r() * 40; wrap(mid, x, 140, (c) => { c.translate(0, 600); const w = 74 + (i % 3) * 14, h = 100 + (i % 4) * 22; fill(c, box(-w, -h, w * 2, h + 40), th.mid[i % 2]); fill(c, svg(`M${-w - 26},${-h + 6} C${-w},${-h - 6} ${-w * .7},${-h - 36} ${-w * .5},${-h - 44} H${w * .5} C${w * .7},${-h - 36} ${w},${-h - 6} ${w + 26},${-h + 6} Z`), '#262252'); for (let a = -2; a <= 2; a++) for (let b = 0; b < 2; b++) if (r() > .3) { fill(c, box(a * 28 - 9, -h + 22 + b * 34, 18, 22, 2), r() > .4 ? '#ffc861' : '#ff8f5a'); } }); }
    for (const [x0, y0] of [[0, 300], [530, 360], [1070, 320]]) { const w = 533, sag = 74, yy = (k) => y0 + Math.sin(k * Math.PI) * sag; line(mid, P((q) => { for (let i = 0; i <= 20; i++) { const k = i / 20; i ? q.lineTo(x0 + w * k, yy(k)) : q.moveTo(x0, yy(k)); } }), '#1b1838', 3); for (let i = 1; i < 8; i++) wrap(mid, x0 + w * i / 8, 40, (c) => { c.save(); c.globalAlpha = .4; fill(c, oval(0, yy(i / 8) + 20, 36), rg(c, 0, yy(i / 8) + 20, 36, ['#ffd98a', 'rgba(255,160,80,0)'])); c.restore(); lantern(c, 0, yy(i / 8) + 22, .82, i % 2 ? undefined : ['#ffe08a', '#ffb03c', '#d9801c']); }); }
    mist(mid, 480, 160, '#4a3a7c');
    for (let i = 0; i < 12; i++) wrap(near, i * 134, 200, (c) => cloud(c, 0, 530 + (i % 3) * 30, 1.3 + (i % 4) * .2, '#5d4f94', '#43407e'));
  },
  ice(far, mid, near, th) {
    // 巨型冷库的层架和冻货
    const r = srand(31); for (let row = 0; row < 3; row++) { const y = 170 + row * 160; for (let x = 0; x < TW; x += 72 + r() * 40) { const w = 40 + r() * 34, h = 44 + r() * 66, k = r(); wrap(far, x, 90, (c) => { c.translate(0, y); k < .4 ? fill(c, box(-w / 2, -h, w, h, 5), th.far[1]) : k < .7 ? fill(c, svg(`M${-w * .6},0 C${-w * .7},${-h * .7} ${-w * .3},${-h} 0,${-h} C${w * .3},${-h} ${w * .7},${-h * .7} ${w * .6},0 Z`), '#7fb6cd') : fill(c, svg(`M${-w * .3},0 V${-h * .7} L${-w * .16},${-h} H${w * .16} L${w * .3},${-h * .7} V0 Z`), '#5d9ab8'); }); } fill(far, box(0, y, TW, 16), '#3f7896'); fill(far, box(0, y, TW, 4), '#bfe6f2'); } mist(far, 420, 220, '#8fcadd');
    for (let i = 0; i < 13; i++) { const x = i * 124 + r() * 40, w = 30 + r() * 28, h = 190 + r() * 210; wrap(mid, x, w * 2, (c) => { c.translate(0, 640); const p = poly([[-w, 0], [-w * .8, -h * .75], [0, -h], [w * .8, -h * .75], [w, 0]]); fill(c, p, lg(c, -w, 0, w, 0, ['#a9dcec', '#5a9fbe', '#3c7a9a'])); line(c, svg(`M0,${-h} L${-w * .2},0`), 'rgba(255,255,255,.5)', 3); }); } mist(mid, 460, 180, '#a5dbe6');
    for (let i = 0; i < 12; i++) wrap(near, i * 134 + 20, 200, (c) => cloud(c, 0, 530 + (i % 3) * 28, 1.3 + (i % 4) * .2, '#e6f8fd', '#b5dfec'));
  },
};

export class Backdrop {
  constructor(id) {
    const th = this.th = THEMES[id], mk = () => { const cv = makeCanvas(TW, TH); return [cv, cv.getContext('2d')]; };
    const [f, fc] = mk(), [m, mc] = mk(), [n, nc] = mk(); BUILD[id](fc, mc, nc, th);
    this.layers = [{ img: f, k: .12, base: .98 }, { img: m, k: .26, base: 1.02 }, { img: n, k: .44, base: 1.1 }];
    const sky = this.sky = makeCanvas(8, 512), sc = sky.getContext('2d'); fill(sc, box(0, 0, 8, 512), lg(sc, 0, 0, 0, 512, th.sky));
    const su = this.sun = makeCanvas(520, 520), s = su.getContext('2d'), R = th.sun.r; s.translate(260, 260); fill(s, oval(0, 0, 258), rg(s, 0, 0, 258, [[0, th.sun.halo + 'dd'], [.3, th.sun.halo + '88'], [1, th.sun.halo + '00']])); fill(s, oval(0, 0, R), th.sun.c);
    if (th.sun.moon) { for (const [x, y, q] of [[-14, -10, 9], [12, 14, 7], [16, -16, 5]]) fill(s, oval(x, y, q), '#efe0b8'); }
    const cl = this.cl = makeCanvas(260, 110); cloud(cl.getContext('2d'), 130, 72, 1.1, th.cloud, th.cloudD);
    const r = srand(77); this.clouds = Array.from({ length: 7 }, (_, i) => ({ x: r() * 1.4, y: .06 + r() * .32, s: .5 + r() * .7, v: .004 + r() * .006, a: th.stars ? .35 : .85 }));
    this.stars = th.stars ? Array.from({ length: 70 }, () => [r(), r() * .5, .6 + r() * 1.5, r() * 7]) : null;
  }
  // cam: {x,y} 世界坐标中心, z 缩放
  draw(c, vw, vh, cam, map, t) {
    c.drawImage(this.sky, 0, 0, vw, vh); const th = this.th, dx = (cam.x - map.w / 2) * cam.z, dy = (cam.y - map.h * .58) * cam.z;
    if (this.stars) for (const [x, y, s, p] of this.stars) { c.globalAlpha = .45 + .5 * Math.sin(t * 1.4 + p); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(x * vw, y * vh - dy * .02, s, 0, 7); c.fill(); } c.globalAlpha = 1;
    const ss = Math.max(.7, Math.min(1.2, vh / 760)), sx = th.sun.x * vw - dx * .03, sy = th.sun.y * vh - dy * .05; c.drawImage(this.sun, sx - 260 * ss, sy - 260 * ss, 520 * ss, 520 * ss);
    for (const k of this.clouds) { const w = 260 * k.s * ss, x = (((k.x + t * k.v) % 1.4) - .2) * (vw + w) - dx * .06; c.globalAlpha = k.a; c.drawImage(this.cl, x, k.y * vh - dy * .08, w, 110 * k.s * ss); } c.globalAlpha = 1;
    for (const L of this.layers) {
      const z = (.62 + (cam.z - .62) * L.k * 1.6) * Math.max(1, vh / 900), w = TW * z, h = TH * z, y = vh * L.base - h - dy * L.k; let x = -((cam.x * L.k * cam.z) % w); if (x > 0) x -= w;
      for (; x < vw; x += w) c.drawImage(L.img, x, y, w + 1, h); if (y + h < vh) { c.fillStyle = th.sky[th.sky.length - 1]; c.fillRect(0, y + h - 1, vw, vh - y - h + 1); }
    }
  }
}
