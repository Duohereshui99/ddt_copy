// 主界面画面：千层糕浮岛上一屉大蒸笼，开场揭盖冒汽，六位点心探头。
import { Backdrop } from '../art/backdrop.js';
import { INK, P, oval, box, svg, poly, fill, line, inside, solid, lg, rg, label } from '../art/draw.js';
import { drawUnit } from '../art/rig.js';
import { FX } from '../art/fx.js';
import { THEMES } from '../art/themes.js';
import { lantern } from '../art/deco.js';

const ease = (t) => 1 - (1 - t) ** 3, back = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CREW = [['xia', -200, -26, 'flower'], ['qing', -124, -34, 'none'], ['zong', 124, -36, 'none'], ['matuan', 204, -26, 'none'], ['mai', 52, 2, 'none'], ['bao', -48, 6, 'chef']];

export class HomeScene {
  constructor(cv, set) { this.cv = cv; this.c = cv.getContext('2d', { alpha: false }); this.set = set; this.bg = new Backdrop('dawn'); this.fx = new FX(set.lowFx); this.t = 0; this.full = 1; this.resize(); }
  resize() { const r = this.cv.getBoundingClientRect(); this.vw = Math.max(1, r.width); this.vh = Math.max(1, r.height); let d = Math.min(devicePixelRatio || 1, 2); const cap = this.set.lowFx ? 1.1e6 : 2.6e6; if (this.vw * this.vh * d * d > cap) d = Math.sqrt(cap / (this.vw * this.vh)); this.d = d; this.cv.width = Math.round(this.vw * d); this.cv.height = Math.round(this.vh * d); this.isle = null; }
  // 摆位：宽屏放右侧，竖屏放中间
  place() { const w = this.vw, h = this.vh, wide = w > 820 && w > h * 1.05; if (wide) { const k = Math.min(w * .5 / 690, h / 830); return { x: w * .712, y: h * .84, k }; } const k = Math.min(w / 690, h * .42 / 560); return { x: w * .5, y: h * .625, k }; }
  frame(dt) {
    dt = Math.min(dt, .05); this.t += dt; const c = this.c, w = this.vw, h = this.vh, t = this.t; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.globalAlpha = 1; this.bg.draw(c, w, h, { x: 900 + Math.sin(t * .05) * 260 + t * 5, y: 560, z: .62 }, { w: 2200, h: 1100 }, t); if (!this.full) return;
    const p = this.place(), open = this.set.reduced ? 1 : clamp((t - .35) / .7, 0, 1); c.save(); c.translate(p.x, p.y); c.scale(p.k, p.k);
    this.island(c, w, h, p); this.rim(c, 1);
    if (open > .1 && Math.random() < dt * (open < 1 ? 90 : 15)) this.fx.steam((Math.random() - .5) * 460, -300, 1, open < 1 ? 2.6 : 1.7);
    if (open >= 1 && !this.pop) { this.pop = 1; if (!this.set.reduced) this.fx.confetti(0, -300, 34, ['#ffcf57', '#e0452f', '#38b28a', '#fff', '#5f8fe0']); }
    this.fx.step(dt); this.fx.draw(c);
    CREW.forEach(([id, x, y, hat], i) => { const u = this.set.reduced ? 1 : clamp((t - .62 - i * .09) / .42, 0, 1); if (u <= 0) return; const up = back(u), hop = Math.abs(Math.sin(t * 2.1 + i * 1.3)) * 7; c.save(); c.clip(this.mouth ||= P((q) => { q.moveTo(-340, -700); q.lineTo(-340, -206); q.lineTo(-289, -206); q.bezierCurveTo(-204, -172, 204, -172, 289, -206); q.lineTo(340, -206); q.lineTo(340, -700); q.closePath(); })); c.translate(x, -196 + y + 150 * (1 - up) - hop); const s = 1.55; c.scale(x > 60 ? -s : s, s); drawUnit(c, { id, hat, seed: i * 2.1 }, { t: t + i, noWeapon: 1, cheer: i > 3 || (Math.sin(t * .7 + i * 1.7) > .55), aim: 0, mood: i % 3 === 0 ? 'happy' : 'idle' }); c.restore(); });
    this.rim(c, 0); this.lid(c, open, t); c.restore();
  }
  island(c, w, h, p) {
    if (!this.isle) { const W = Math.max(1100, w / p.k * 1.1), pts = []; for (let i = 0; i <= 200; i++) { const x = -W / 2 + W * i / 200; pts.push([x, Math.sin(x * .017) * 5 + (x / W) ** 2 * 130]); } this.isle = { W, pts }; }
    const { W, pts } = this.isle, th = THEMES.dawn, H = (h - p.y) / p.k + 60, body = P((q) => { pts.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); q.lineTo(W * .42, 330); q.quadraticCurveTo(0, 520, -W * .42, 330); q.closePath(); });
    solid(c, body, th.layers[0], { w: 5 }); inside(c, body, () => { for (let k = 0; k < 13; k++) { fill(c, P((q) => { const y = k * 34; q.moveTo(-W, y); for (let x = -W / 2; x <= W / 2; x += 30) q.lineTo(x, y + Math.sin(x * .008 + k * .5) * 9 + (x / W) ** 2 * 90); for (let x = W / 2; x >= -W / 2; x -= 30) q.lineTo(x, y + 35 + Math.sin(x * .008 + k * .5 + .5) * 9 + (x / W) ** 2 * 90); q.closePath(); }), th.layers[k % 4]); } fill(c, box(-W, 0, W * 2, H + 400), lg(c, 0, 0, 0, 380, ['rgba(120,58,30,0)', 'rgba(120,58,30,.5)'])); }); line(c, body, INK, 5);
    const ice = P((q) => { pts.forEach(([x, y], i) => i ? q.lineTo(x, y - 5) : q.moveTo(x, y - 5)); for (let i = pts.length - 1; i >= 0; i--) { const [x, y] = pts[i]; q.lineTo(x, y + 15 + Math.max(0, Math.sin(x * .071) * 13 + Math.sin(x * .043 + 1) * 13) ** 1.12); } q.closePath(); }); fill(c, ice, th.top[0]); inside(c, ice, () => { line(c, P((q) => pts.forEach(([x, y], i) => i ? q.lineTo(x, y + 1) : q.moveTo(x, y + 1))), th.topL, 7); }); line(c, ice, INK, 4);
    fill(c, oval(0, 4, 300, 17), 'rgba(40,70,20,.3)');
    for (const [x, s] of [[-352, 1], [356, -1]]) { c.save(); c.translate(x, 6); solid(c, box(-7, -230, 14, 236, 4), '#b9793c', { shade: '#7e4c20', light: '#e6b070', w: 3 }); solid(c, box(-44, -238, 88, 13, 5), '#a9682f', { shade: '#7e4c20', w: 3 }); for (const d of [-30, 30]) { c.save(); c.translate(d, -226); c.rotate(Math.sin(this.t * 1.6 + d + x) * .06); lantern(c, 0, 30, 1.24); c.restore(); } c.restore(); }
  }
  rim(c, behind) {
    const W = 292, layer = (y, H, f) => { const b = P((q) => { q.moveTo(-W, y - H); q.bezierCurveTo(-W * .7, y - H + 34, W * .7, y - H + 34, W, y - H); q.lineTo(W - 4, y - 8); q.bezierCurveTo(W * .7, y + 30, -W * .7, y + 30, -W + 4, y - 8); q.closePath(); }); solid(c, b, lg(c, -W, 0, W, 0, ['#e9b358', '#ffe6a8', '#f3c674', '#c98a3c']), { shade: 'rgba(120,64,18,.4)', light: 'rgba(255,248,214,.8)', w: 5, s: [-9, -6], l: [5, 4] }); inside(c, b, () => { for (let k = -13; k <= 13; k++) { const a = k / 13.6, x = Math.sin(a * 1.45) / Math.sin(1.45) * W; line(c, P((q) => { q.moveTo(x, y - H); q.lineTo(x * .99, y + 40); }), 'rgba(120,66,20,.34)', 3); } const arc = (o, col, w) => line(c, P((q) => { q.moveTo(-W, y - H + o); q.bezierCurveTo(-W * .7, y - H + o + 34, W * .7, y - H + o + 34, W, y - H + o); }), col, w); arc(9, '#ffeebb', 17); arc(20, 'rgba(90,45,15,.75)', 3); arc(H - 24, 'rgba(150,84,28,.6)', 13); }); line(c, b, INK, 5); };
    if (behind) { solid(c, oval(0, -206, W, 27), '#a9682f', { w: 5 }); fill(c, oval(0, -198, W - 18, 20), '#7c4318'); return; }
    layer(-8, 96); layer(-104, 100);
    const pl = P((q) => q.roundRect(-92, -118, 184, 74, 12)); solid(c, pl, '#e0402f', { shade: '#a92518', light: '#ff8a70', w: 5, s: [-5, -6], l: [3, 4] }); line(c, P((q) => q.roundRect(-82, -109, 164, 56, 8)), '#ffcf57', 3); label(c, '头笼', 0, -79, 50, '#ffe7b0', { ink: '#7c1b10', w: 9 });
  }
  lid(c, open, t) {
    const e = ease(open), bob = open >= 1 ? Math.sin(t * 1.5) * 7 : 0; c.save(); c.translate(e * 48, -204 - e * 268 + bob); c.rotate(e * .16 + (open >= 1 ? Math.sin(t * 1.1) * .018 : 0)); const W = 300, d = svg(`M${-W},4 C${-W * .92},-58 ${-W * .4},-98 0,-98 C${W * .4},-98 ${W * .92},-58 ${W},4 C${W * .7},38 ${-W * .7},38 ${-W},4 Z`);
    solid(c, d, lg(c, -W, -90, W, 20, ['#fff0c0', '#efc06a', '#c98d3d']), { shade: 'rgba(150,84,28,.55)', light: '#fffae0', w: 5.4, s: [-9, -9], l: [6, 7] }); inside(c, d, () => { for (let k = -10; k <= 10; k++) { line(c, P((q) => { q.moveTo(k * 40 - 90, -120); q.lineTo(k * 40 + 90, 60); q.moveTo(k * 40 + 90, -120); q.lineTo(k * 40 - 90, 60); }), 'rgba(130,75,25,.26)', 4); } line(c, svg(`M${-W},-4 C${-W * .7},30 ${W * .7},30 ${W},-4`), '#ffeebb', 14); line(c, svg(`M${-W},-14 C${-W * .7},18 ${W * .7},18 ${W},-14`), 'rgba(90,45,15,.6)', 3); }); line(c, d, INK, 5.4); solid(c, box(-34, -122, 68, 32, 13), '#e0402f', { shade: '#a42a1c', light: '#ff9a80', w: 5, s: [-4, -5], l: [3, 4] }); c.restore();
  }
}
