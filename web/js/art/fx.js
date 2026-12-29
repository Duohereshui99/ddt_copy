// 特效：烟团、火花、碎块、冲击波、飘字。全部用预烘焙贴图与简单图形，不用滤镜和混合模式。
import { INK, P, oval, poly, svg, fill, line, inside, rg, bake, put, label, FONT } from './draw.js';

const S = {
  bun: { puff: ['#fffaf0', '#ffe3b0', '#e0a860'], drops: ['#f2b23c', '#ffe08a', '#fff3dc'], word: ['嘭！', '啪叽！', '爆汁！'], ring: '#fff3cf' },
  chili: { puff: ['#ffe885', '#ff8a3c', '#c9321f'], drops: ['#e32f22', '#ff8a3c', '#ffd15c'], word: ['轰！', '辣！', '好辣！'], ring: '#ffe07a' },
  sesame: { puff: ['#fff0c4', '#f0b45e', '#b8641f'], drops: ['#fff6d8', '#e9a24a', '#fff6d8'], word: ['嘭！', '咚！'], ring: '#ffe9b0' },
  stick: { puff: ['#fff6e2', '#e6c79a', '#a8754a'], drops: ['#d9a05c', '#8f5426', '#d5372a'], word: ['笃！', '扎！'], ring: '#fff1d0' },
  lid: { puff: ['#ffffff', '#ccd8de', '#8798a4'], drops: ['#c5d0d6', '#ffcf57', '#fff'], word: ['哐！', '当！'], ring: '#ffffff' },
  tea: { puff: ['#f9f4dc', '#cdb67c', '#8a6a34'], drops: ['#c57a2b', '#eeb159', '#9ac36a'], word: ['哗！', '烫！'], ring: '#f4e9b8' },
  durian: { puff: ['#fbf7b4', '#c9c448', '#7f7e28'], drops: ['#dcd766', '#8b8a2c', '#fff3a0'], word: ['轰！', '好臭！'], ring: '#f7f3a6' },
  pin: { puff: ['#ffffff', '#f3e6d0', '#cdb892'], drops: ['#ffffff', '#ecb468', '#c78438'], word: ['碾！', '咚！'], ring: '#ffffff' },
  ice: { puff: ['#ffffff', '#c5ecfb', '#6fb9dc'], drops: ['#d5f3ff', '#8fd0ee', '#ffffff'], word: ['咔！', '冻！'], ring: '#e6f9ff', shard: 1 },
  mold: { puff: ['#eef4d0', '#9fbf8a', '#4f8160'], drops: ['#7fae7c', '#4f8160', '#dfe9c4'], word: ['噗！', '霉！'], ring: '#e2f0c4' },
  crust: { puff: ['#ffcf6a', '#a4562c', '#3e2114'], drops: ['#6e4024', '#ff8a2c', '#2b160d'], word: ['焦！', '砰！'], ring: '#ffb35c' },
  noodle: { puff: ['#fff6d0', '#f3c552', '#c98a26'], drops: ['#f6c95a', '#ffeaa4', '#c98a26'], word: ['哧溜！', '砰！'], ring: '#fff0b8' },
  tofu: { puff: ['#d4e88a', '#7d9a4a', '#3b4a2a'], drops: ['#5a5a62', '#d5372a', '#8fce52'], word: ['臭！', '噗！'], ring: '#d9f26a' },
  valve: { puff: ['#ffffff', '#d9e3e8', '#93a2ad'], drops: ['#b4c1c9', '#e0452f', '#fff'], word: ['嗤——', '轰！'], ring: '#ffffff' },
  egg: { puff: ['#fffbe8', '#ffc94a', '#e88a1c'], drops: ['#ffb52e', '#fff3dc', '#ffd15c'], word: ['炸蛋！', '砰！'], ring: '#fff0a0' },
  dust: { puff: ['#fff6e2', '#e2cda6', '#b89a6c'], drops: ['#d9b27c'], word: [], ring: '#fff' },
};
S.frost = S.ice; S.needle = { ...S.durian, word: [] }; S.leaf = S.tea;

const cache = new Map();
const puffSprite = (cols) => { const k = cols.join(); let v = cache.get(k); if (!v) cache.set(k, v = bake(-26, -26, 52, 52, (c) => { const p = svg('M-22,4 C-26,-8 -16,-18 -8,-17 C-2,-26 14,-24 16,-13 C25,-11 26,4 18,9 C16,20 0,22 -5,16 C-14,20 -23,13 -22,4 Z'); fill(c, p, cols[1]); inside(c, p, () => { fill(c, svg('M-30,14 C-10,4 14,14 30,-4 L30,30 L-30,30 Z'), cols[2]); fill(c, oval(-6, -9, 11, 7, -.3), cols[0]); }); }, 2)); return v; };
const flashSprite = () => { let v = cache.get('flash'); if (!v) cache.set('flash', v = bake(-64, -64, 128, 128, (c) => fill(c, oval(0, 0, 64), rg(c, 0, 0, 64, [[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,248,205,.92)'], [.7, 'rgba(255,205,110,.35)'], [1, 'rgba(255,170,60,0)']])), 1.5)); return v; };
const star = (r) => { const p = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .3 : r; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return poly(p); };
const STAR = star(1), HEART = svg('M0,.9 C-1.2,.1 -1.1,-.9 -.5,-.9 C-.2,-.9 0,-.7 0,-.45 C0,-.7 .2,-.9 .5,-.9 C1.1,-.9 1.2,.1 0,.9 Z'), LEAF = svg('M-1,0 C-.5,-.7 .5,-.7 1,0 C.5,.7 -.5,.7 -1,0 Z');
const R = (a, b) => a + (b - a) * Math.random();

export class FX {
  constructor(low = false) { this.p = []; this.t = []; this.low = low; }
  add(o) { if (this.p.length < (this.low ? 180 : 420)) this.p.push({ vx: 0, vy: 0, g: 0, drag: 0, rot: 0, vr: 0, age: 0, delay: 0, ...o }); }
  text(s, x, y, o = {}) { this.t.push({ s: String(s), x, y, vy: -46, age: 0, life: 1.15, size: 26, color: '#fff', ink: INK, pop: 1, ...o }); if (this.t.length > 40) this.t.shift(); }

  boom(x, y, r, art, o = {}) {
    const s = S[art] || S.bun, k = r / 60, n = (v) => Math.ceil(v * (this.low ? .5 : 1));
    this.add({ k: 'flash', x, y, size: r * 1.9, life: .2 }); this.add({ k: 'ring', x, y, size: r * .5, to: r * 1.75, life: .42, color: s.ring, w: 9 * k + 2 });
    const sp = puffSprite(s.puff);
    for (let i = 0; i < n(11 * Math.min(1.7, k) + 3); i++) { const a = R(0, 6.28), d = R(.1, .75) * r; this.add({ k: 'puff', sp, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * R(20, 95), vy: Math.sin(a) * R(20, 80) - 40, drag: 2.6, size: R(.5, 1.15) * k * 1.15 + .1, life: R(.5, 1.05), rot: R(0, 6), vr: R(-1.6, 1.6), delay: R(0, .07) }); }
    for (let i = 0; i < n(15 * Math.min(1.8, k)); i++) { const a = R(-3.0, -.14), v = R(130, 430) * Math.sqrt(k); this.add({ k: s.shard ? 'shard' : i % 3 ? 'drop' : 'chunk', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 720, size: R(2.4, 6.4), life: R(.5, 1.1), color: s.drops[i % s.drops.length], rot: R(0, 6), vr: R(-12, 12) }); }
    for (let i = 0; i < n(6); i++) { const a = R(0, 6.28), v = R(200, 420); this.add({ k: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4, size: R(5, 11), life: R(.25, .5), color: '#fff6c8' }); }
    if (!o.small && s.word.length && r > 42 && Math.random() < (o.word ?? .55)) this.text(s.word[Math.floor(Math.random() * s.word.length)], x + R(-16, 16), y - r * .7, { size: 30 + 16 * k, color: s.puff[0], vy: -18, life: .85, rot: R(-.22, .22), pop: 1.6 });
  }
  dirt(x, y, r, cols) { for (let i = 0; i < (this.low ? 5 : 12); i++) { const a = R(-2.8, -.34), v = R(120, 360); this.add({ k: 'chunk', x: x + R(-r, r) * .5, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 820, size: R(4, 10), life: R(.6, 1.2), color: cols[i % cols.length], rot: R(0, 6), vr: R(-9, 9) }); } }
  puff(x, y, n, art = 'dust', sp = 60, size = .5) { const q = puffSprite((S[art] || S.dust).puff); for (let i = 0; i < n; i++) this.add({ k: 'puff', sp: q, x: x + R(-8, 8), y: y + R(-6, 4), vx: R(-sp, sp), vy: R(-sp, 0) * .7, drag: 3, size: size * R(.6, 1.2), life: R(.3, .65), rot: R(0, 6), vr: R(-2, 2) }); }
  steam(x, y, n = 1, s = .5) { const q = puffSprite(['#ffffff', '#fdf6ea', '#efe0cc']); for (let i = 0; i < n; i++) this.add({ k: 'puff', sp: q, x: x + R(-5, 5), y, vx: R(-12, 12), vy: R(-46, -26), size: s * R(.6, 1), life: R(.6, 1.1), rot: R(0, 6), vr: R(-1, 1), a: .8 }); }
  sparkle(x, y, n, color, kind = 'star', rad = 34) { for (let i = 0; i < n; i++) { const a = R(0, 6.28), d = R(.2, 1) * rad; this.add({ k: kind, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: 0, vy: R(-80, -26), size: R(4, 9), life: R(.5, 1), color, delay: R(0, .25), vr: R(-3, 3) }); } }
  splash(x, y, cols) { for (let i = 0; i < 22; i++) { const v = R(140, 460), a = R(-2.2, -.94); this.add({ k: 'drop', x: x + R(-12, 12), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 900, size: R(3, 8), life: R(.6, 1.1), color: cols[i % cols.length] }); } this.add({ k: 'ring', x, y, size: 10, to: 74, life: .6, color: cols[cols.length - 1], w: 5, flat: .3 }); }
  confetti(x, y, n, cols) { for (let i = 0; i < n; i++) { const a = R(-2.6, -.5), v = R(260, 720); this.add({ k: 'paper', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 420, drag: 1.1, size: R(5, 10), life: R(1.6, 2.8), color: cols[i % cols.length], rot: R(0, 6), vr: R(-10, 10) }); } }

  step(dt) {
    for (const o of this.p) { if (o.delay > 0) { o.delay -= dt; continue; } o.age += dt; o.vy += o.g * dt; if (o.drag) { const q = Math.exp(-o.drag * dt); o.vx *= q; o.vy *= q; } o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt; }
    this.p = this.p.filter((o) => o.age < o.life);
    for (const o of this.t) { o.age += dt; o.y += o.vy * dt; o.vy *= Math.exp(-1.7 * dt); } this.t = this.t.filter((o) => o.age < o.life);
  }
  draw(c) {
    for (const o of this.p) {
      if (o.delay > 0) continue; const u = o.age / o.life, e = 1 - u;
      switch (o.k) {
        case 'puff': { const s = o.size * (u < .2 ? .5 + u * 2.5 : 1 - (u - .2) * .55); c.save(); c.globalAlpha = (o.a || 1) * Math.min(1, e * 2.2); c.translate(o.x, o.y); c.rotate(o.rot); c.scale(s, s); put(c, o.sp); c.restore(); break; }
        case 'flash': { const s = o.size / 64 * (.7 + u * .5); c.save(); c.globalAlpha = e; c.translate(o.x, o.y); c.scale(s, s); put(c, flashSprite()); c.restore(); break; }
        case 'ring': { const r = o.size + (o.to - o.size) * (1 - e * e * e); c.globalAlpha = e; c.strokeStyle = o.color; c.lineWidth = Math.max(.5, o.w * e); c.beginPath(); c.ellipse(o.x, o.y, r, r * (o.flat || 1), 0, 0, 7); c.stroke(); break; }
        case 'drop': c.globalAlpha = Math.min(1, e * 3); c.fillStyle = o.color; c.beginPath(); { const l = Math.min(2.2, 1 + Math.hypot(o.vx, o.vy) / 420); c.ellipse(o.x, o.y, o.size * l * .8, o.size * .72, Math.atan2(o.vy, o.vx), 0, 7); } c.fill(); break;
        case 'chunk': case 'shard': case 'paper': c.save(); c.globalAlpha = Math.min(1, e * 3); c.translate(o.x, o.y); c.rotate(o.rot); c.fillStyle = o.color; { const s = o.size; if (o.k === 'shard') { c.beginPath(); c.moveTo(-s, 0); c.lineTo(0, -s * .5); c.lineTo(s * 1.6, 0); c.lineTo(0, s * .5); c.closePath(); c.fill(); c.strokeStyle = '#3f8fc0'; c.lineWidth = 1; c.stroke(); } else if (o.k === 'paper') c.fillRect(-s / 2, -s / 3 * Math.cos(o.rot * 2), s, s / 1.5 * Math.cos(o.rot * 2)); else { c.beginPath(); c.moveTo(-s, -s * .4); c.lineTo(s * .2, -s * .9); c.lineTo(s, s * .1); c.lineTo(s * .1, s * .8); c.lineTo(-s * .8, s * .5); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke(); } } c.restore(); break;
        case 'star': case 'heart': case 'leaf': c.save(); c.globalAlpha = Math.min(1, e * 2); c.translate(o.x, o.y); c.rotate(o.rot); { const s = o.size * (o.k === 'star' ? .4 + e * .8 : 1); c.scale(s, s); } c.fillStyle = o.color; c.fill(o.k === 'heart' ? HEART : o.k === 'leaf' ? LEAF : STAR); c.restore(); break;
      }
    }
    c.globalAlpha = 1;
  }
  drawText(c, z) {
    const inv = Math.max(1, .8 / z);
    for (const o of this.t) {
      const u = o.age / o.life, s = (o.age < .12 ? .4 + o.age / .12 * (.6 + o.pop * .28) : o.age < .24 ? 1 + o.pop * .28 * (1 - (o.age - .12) / .12) : 1) * inv;
      c.save(); c.globalAlpha = u > .72 ? (1 - u) / .28 : 1; c.translate(o.x, o.y); if (o.rot) c.rotate(o.rot); c.scale(s, s); label(c, o.s, 0, 0, o.size, o.color, { ink: o.ink, w: o.size * .24 }); c.restore();
    }
    c.globalAlpha = 1;
  }
}
export { S as BOOM_STYLE, puffSprite };
