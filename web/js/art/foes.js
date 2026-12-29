// 隔夜军团：过夜发霉、冻硬、烤焦、泡涨的点心们，以及三位厨电头目。
import { INK, P, oval, svg, box, poly, blob, fill, line, inside, solid, rg, lg, srand } from './draw.js';
import { TORSO, arc, knot } from './heroes.js';

const rags = (base, shade, light, patch) => (c) => {
  const p = svg('M-9.5,-29 C-14,-23 -17,-12 -15.5,-5 L-11,-8 L-7,-3 L-2,-7 L3,-2.6 L7,-7 L11,-3.4 L15.4,-6 C16.6,-12 14,-23 9.5,-29 Z');
  solid(c, p, base, { shade, light });
  inside(c, p, () => { fill(c, box(-9, -17, 8, 8, 1.5), patch); line(c, svg('M-9,-17 h8 v8 h-8 Z M-10.6,-14 h3 M-10.6,-11 h3 M-6,-18.6 v3'), INK, 1); line(c, svg('M10,-30 L-2,-17 M-9,-30 L4,-19'), light, 2.2); });
  line(c, p, INK, 2.3);
};

export const FOE_ART = {
  // 霉馒头
  mold: {
    skin: '#dcd8bd', sleeve: '#7b6f8c', sleeveD: '#57506a', shoe: '#4b4458', top: [0, -24, 1],
    face: { x: 3.5, y: 3, s: 1, blush: null, brow: 1.4, iris: '#6a8f5e' }, mood: { eye: 'angry', mouth: 'fang', brow: 1 },
    head(c) {
      const p = svg('M-29,10 C-32,-8 -26,-22 -12,-24.5 C-4,-26.4 8,-26.4 15,-24 C28,-20 32,-6 29,10 C27.6,21 20,23.6 0,23.6 C-20,23.6 -27.6,21 -29,10 Z');
      solid(c, p, rg(c, -8, -8, 46, ['#f8f4de', '#e6dfc3', '#cbc2a0']), { shade: '#b0a684', light: '#fffef0', s: [-4.4, -4.8], w: 2.6 });
      inside(c, p, () => {
        const r = srand(11);
        for (const [x, y, s] of [[-21, -13, 10], [22, -14, 8.6], [-26, 12, 7], [15, 22, 8], [2, -24, 6]]) {
          fill(c, blob([[x - s, y], [x - s * .5, y - s * .8], [x + s * .4, y - s * .9], [x + s, y - s * .1], [x + s * .6, y + s * .8], [x - s * .5, y + s * .8]]), '#8fbd98');
          fill(c, blob([[x - s * .6, y], [x - s * .2, y - s * .5], [x + s * .5, y - s * .4], [x + s * .6, y + s * .3], [x - s * .2, y + s * .5]]), '#5d8f6e');
          for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = s * (.7 + r() * .6); fill(c, oval(x + Math.cos(a) * d, y + Math.sin(a) * d, .9 + r() * .8), i % 2 ? '#3f7052' : '#bfe0bf'); }
        }
      }); line(c, p, INK, 2.6);
    },
    body: rags('#7b6f8c', '#57506a', '#a99cc0', '#c7a55c'),
  },
  // 冷冻饺
  frost: {
    skin: '#d8eefa', sleeve: '#4a7fc0', sleeveD: '#34608f', shoe: '#2f4f78', top: [0, -20, 1.02],
    face: { x: 3.5, y: 4, s: 1, blush: '#8fc4f0', brow: 1.4, iris0: '#1f3350', iris: '#4a86c8', lineInk: '#1f3350' }, mood: { eye: 'angry', mouth: 'wave', brow: 1 },
    head(c) {
      const p = svg('M-33,8 C-34,-8 -22,-20 -3,-22 C16,-23 31,-12 34,4 C35,14 24,22 4,23.6 C-16,24.6 -32,20 -33,8 Z');
      solid(c, p, rg(c, -6, -6, 46, ['#ffffff', '#dff1fb', '#a9d2ec']), { shade: '#8bbbdc', light: '#fff', s: [-4.4, -4.8], w: 2.6 });
      for (const [x, y, a] of [[-26, -9, -.7], [-17, -17, -.45], [-6, -21, -.15], [6, -21.6, .1], [17, -18, .4], [26, -10.6, .75]]) { c.save(); c.translate(x, y); c.rotate(a); solid(c, svg('M-5,4 C-6,-4 -3,-7.5 0,-7.5 C3,-7.5 6,-4 5,4 Z'), '#eef8fe', { shade: '#a9d2ec', light: '#fff', w: 2, s: [-1.4, -1.6], l: [1, 1] }); c.restore(); }
      const f = svg('M-31,-4 C-26,-18 -12,-24 0,-24 C14,-24 26,-17 31,-4 C27,-9 24,-3 20,-9 C16,-14 12,-6 7,-12 C2,-17 -3,-9 -8,-14 C-13,-17 -16,-7 -21,-11 C-25,-13 -27,-6 -31,-4 Z');
      c.globalAlpha = .92; solid(c, f, '#ffffff', { shade: '#cfe9f8', w: 1.8, ink: '#6fa4c8', s: [-1.6, -2.4] }); c.globalAlpha = 1;
      for (const [x, h] of [[-20, 10], [-12, 6.4], [17, 8], [25, 12]]) solid(c, poly([[x - 3, 18.6], [x + 3, 18.6], [x + .4, 20 + h]]), '#c5eafc', { ink: '#5b97c0', w: 1.5 });
    },
    body(c) { rags('#4a7fc0', '#34608f', '#8db9ea', '#d8eefa')(c); solid(c, svg('M-12,-28 C-4,-23 8,-23 13,-28 L14,-22 C6,-17.6 -6,-17.6 -13,-22 Z'), '#e8583f', { shade: '#b23a28', light: '#ff9b80', w: 1.9, s: [-1, -2] }); },
  },
  // 焦锅巴
  crust: {
    skin: '#8a5530', sleeve: '#3f3a44', sleeveD: '#2a2630', shoe: '#2a1a14', top: [0, -24, .96],
    face: { x: 3.5, y: 2.5, s: 1.02, blush: null, brow: 1.7, iris0: '#ffcf3d', iris: '#ff7a1c', lineInk: '#1c0d08' }, mood: { eye: 'angry', mouth: 'grit', brow: 1 },
    head(c) {
      const p = poly([[-24, -13], [-15, -24], [-3, -21], [6, -27], [19, -20], [30, -7], [27, 8], [30, 16], [15, 24], [2, 21], [-11, 25], [-26, 17], [-29, 3]]);
      solid(c, p, rg(c, -4, -4, 42, ['#b67642', '#8a522c', '#4e2b19']), { shade: '#331a10', light: '#dd9d5e', s: [-4, -4.4], w: 2.8 });
      inside(c, p, () => {
        const r = srand(3); for (let i = 0; i < 34; i++) { const x = -27 + r() * 56, y = -25 + r() * 48; if (Math.abs(x - 4) < 16 && y > -9 && y < 17) continue; const q = oval(x, y, 3 + r() * 1.6, 1.9 + r(), r() * 3); fill(c, q, r() > .5 ? 'rgba(235,170,100,.55)' : 'rgba(40,18,10,.4)'); }
        for (const d of ['M-24,-13 L-14,-9 L-17,-2', 'M6,-27 L4,-18 L12,-14 L10,-10', 'M30,-7 L23,-4 L26,4', 'M-26,17 L-18,13 L-15,18', 'M15,24 L18,17']) { line(c, svg(d), '#ff6a1c', 3); line(c, svg(d), '#ffe07a', 1.2); }
      }); line(c, p, INK, 2.8);
    },
    body: rags('#4a4450', '#2f2a36', '#7d7688', '#a4432c'),
  },
  // 泡面团
  noodle: {
    skin: '#ffe3a4', sleeve: '#d9423a', sleeveD: '#a32a26', shoe: '#7a2a22', top: [0, -26, 1],
    face: { x: 3.5, y: 4, s: 1, brow: 1.2, iris: '#b06a1c' }, mood: { eye: 'half', mouth: 'fang', brow: .7 },
    head(c) {
      const hair = blob([[-28, 6], [-31, -10], [-20, -27], [-4, -31], [14, -30], [28, -19], [31, 0], [26, 13], [12, 10], [-14, 12]]);
      solid(c, hair, '#f6c44e', { shade: '#d8932c', light: '#ffe9a0', w: 2.6 });
      inside(c, hair, () => { for (let k = 0; k < 9; k++) { const y0 = -29 + k * 5.2; line(c, P((q) => { q.moveTo(-33, y0 + 6); for (let x = -33; x < 33; x += 6) q.quadraticCurveTo(x + 3, y0 + 6 + ((x / 6 | 0) % 2 ? 5 : -5) - Math.abs(x) * .02, x + 6, y0 + 6); }), k % 2 ? '#c9851f' : '#fff0b8', 1.8); } }); line(c, hair, INK, 2.6);
      const f = svg('M-23,3 C-22,-8 -10,-11 3,-11 C17,-11 28,-7 28,4 C28,18 17,23.6 3,23.6 C-12,23.6 -24,17 -23,3 Z');
      solid(c, f, rg(c, -4, 0, 34, ['#fff3cf', '#ffe3a4', '#f5c56c']), { shade: '#e3a848', light: '#fffbe8', s: [-3, -3.6], w: 2.2 });
      for (const d of ['M-20,-8 C-22,2 -28,4 -25,14 C-24,18 -29,20 -28,24', 'M27,-8 C30,0 26,6 30,13 C31,17 28,19 30,23']) { line(c, svg(d), INK, 6.4); line(c, svg(d), '#f6c44e', 3.6); line(c, svg(d), '#ffe9a0', 1.2); }
      solid(c, oval(-14, -21, 7.4), '#fff', { shade: '#e6dcd6', w: 1.9, s: [-1.4, -1.4] }); line(c, P((q) => { for (let i = 0; i < 20; i++) { const a = i * .5, r = 1 + i * .22; i ? q.lineTo(-14 + Math.cos(a) * r, -21 + Math.sin(a) * r) : q.moveTo(-13, -21); } }), '#f0648a', 1.9);
    },
    body(c) { const p = svg('M-13,-29 L-11,-4 C-6,-1 6,-1 11,-4 L13,-29 Z'); solid(c, p, '#fff4e0', { shade: '#e2cfae', light: '#fff' }); inside(c, p, () => { fill(c, svg('M-20,-24 L20,-24 L20,-8 L-20,-8 Z'), '#d9423a'); line(c, svg('M-20,-24 H20 M-20,-8 H20'), INK, 1.2); c.fillStyle = '#ffd15c'; for (let x = -12; x < 14; x += 6) fill(c, poly([[x, -20], [x + 3, -16], [x, -12], [x - 3, -16]]), '#ffd15c'); }); line(c, p, INK, 2.3); },
  },
  // 臭豆腐
  tofu: {
    skin: '#7c7c88', sleeve: '#5b7a3a', sleeveD: '#3f5827', shoe: '#2f2f36', top: [0, -25, 1.02], big: 1.06,
    face: { x: 3.5, y: 4, s: 1.04, blush: null, brow: 1.5, iris0: '#d9f26a', iris: '#8fbf2c', lineInk: '#17171c' }, mood: { eye: 'half', mouth: 'fang', brow: 1 },
    head(c) {
      const p = box(-27, -24, 55, 48, 8);
      solid(c, p, rg(c, -6, -8, 48, ['#77777f', '#565660', '#3b3b45']), { shade: '#2a2a33', light: '#a3a3ae', s: [-4.4, -4.8], w: 2.7 });
      for (const [x, y, r] of [[-20, 8, 2.8], [-15, 17, 2], [22, 15, 2.6], [23, -4, 2], [-21, -3, 1.8], [12, 20, 1.6], [-4, 20.4, 1.4]]) { fill(c, oval(x, y, r), '#25252d'); fill(c, oval(x - .5, y - .5, r * .4), '#8b8b96'); }
      const s = svg('M-27,-17 C-26,-25 -21,-26 -16,-25.5 L20,-25.5 C26,-26 29,-22 28.4,-15 C28,-9 23,-9.5 22,-14 C20,-18 16,-17 15.4,-12 C15,-7.5 10,-8 9.6,-12.6 C9,-17 3,-17 1,-13.6 C-1,-9 -5,-9.6 -6,-14 C-8,-18 -13,-16 -14,-11 C-15,-5 -21,-5 -21.6,-11 C-22,-15 -26,-13 -27,-17 Z');
      solid(c, s, lg(c, 0, -26, 0, -8, ['#ff6b45', '#cf2f20']), { shade: '#981c14', light: '#ffb08c', s: [-1.6, -2.4], w: 2 });
      for (const [x, y, a] of [[-14, -21, .4], [-2, -22, 1.8], [9, -20.6, .9], [19, -21, 2.6]]) { fill(c, oval(x, y, 3, 1.5, a), '#8fce52'); line(c, oval(x, y, 3, 1.5, a), '#47782a', .8); }
    },
    body: rags('#5b7a3a', '#3f5827', '#93b86a', '#e0b64a'),
  },
};

// ───────── 头目：整身绘制，原点在脚底中心，朝右；o = {t, attack, hurt, eye}
function bossEyes(c, x1, x2, y, r, o, col = '#ffcf3d', col2 = '#ff6a1c') {
  for (const [x, d] of [[x1, -1], [x2, 1]]) {
    if (o.hurt) { line(c, P((p) => { p.moveTo(x + d * r, y - r * .8); p.lineTo(x - d * r * .7, y); p.lineTo(x + d * r, y + r * .8); }), '#1c0d08', 4); continue; }
    const e = oval(x, y, r * .92, r * (o.blink ? .12 : 1.12));
    fill(c, e, lg(c, x, y - r, x, y + r, [col, col2])); line(c, e, INK, 2.4);
    if (!o.blink) { fill(c, oval(x + 1.6, y + 1, r * .34, r * .5), '#24110a'); fill(c, oval(x - r * .24, y - r * .4, r * .24), '#fff'); }
    line(c, P((p) => { p.moveTo(x - d * r * 1.15, y - r * .52); p.lineTo(x + d * r * 1.25, y - r * 1.52); }), INK, 6.4);
  }
}
const leg = (c, x, w, h, col, sh) => solid(c, box(x - w / 2, -h, w, h, [2, 2, 6, 6]), col, { shade: sh, s: [-3, -3], w: 2.6 });
const fist = (c, x, y, col, sh, li, r = 11) => { solid(c, oval(x, y, r, r * .92), col, { shade: sh, light: li, w: 2.6 }); line(c, P((p) => { p.moveTo(x + r * .2, y - r * .5); p.quadraticCurveTo(x + r * .7, y - r * .1, x + r * .3, y + r * .5); }), INK, 1.6); };

export const BOSS_ART = {
  // 高压锅将军
  cooker: {
    w: 150, h: 168, eyeY: -92,
    draw(c, o) {
      const puff = Math.sin(o.t * 5) * 1.4 + (o.attack || 0) * -6;
      leg(c, -30, 22, 24, '#4c4650', '#322d36'); leg(c, 30, 22, 24, '#5b5460', '#3b3640');
      const pot = svg('M-62,-88 L-58,-28 C-56,-16 -44,-13 0,-13 C44,-13 56,-16 58,-28 L62,-88 Z');
      for (const d of [-1, 1]) { c.save(); c.scale(d, 1); solid(c, box(56, -84, 27, 15, 6), '#4c4650', { shade: '#2f2a34', light: '#857d90', w: 2.6 }); c.restore(); fist(c, d * 78 + (o.attack || 0) * 10, -58 + Math.sin(o.t * 2.4 + d) * 2.5, '#d8e0e5', '#93a2ad', '#fff', 13); }
      solid(c, pot, lg(c, -62, 0, 62, 0, ['#f4f8fa', '#c6d1d8', '#8b9aa5', '#b6c2ca']), { shade: '#74848f', light: '#ffffff', s: [-6, -6], w: 3 });
      inside(c, pot, () => { fill(c, box(-70, -28, 140, 7), '#e0452f'); line(c, svg('M-70,-28 H70 M-70,-21 H70'), INK, 1.6); c.globalAlpha = .55; fill(c, svg('M-50,-86 L-40,-86 L-37,-32 L-46,-32 Z'), '#fff'); c.globalAlpha = 1; });
      c.save(); c.translate(0, puff);
      solid(c, svg('M-68,-90 C-68,-104 -60,-108 -46,-112 C-20,-122 20,-122 46,-112 C60,-108 68,-104 68,-90 C40,-84 -40,-84 -68,-90 Z'), lg(c, 0, -120, 0, -86, ['#f7fafb', '#b9c6ce', '#83929d']), { shade: '#6d7d88', light: '#fff', s: [-4, -4], w: 3 });
      solid(c, box(-24, -127, 48, 12, 5), '#3f3a44', { shade: '#28232c', light: '#7d7688', w: 2.6, s: [-2, -3] });
      c.save(); c.translate(0, -127); c.rotate(Math.sin(o.t * 26) * (.05 + (o.attack || 0) * .28)); solid(c, box(-8, -20, 16, 20, 4), '#e0452f', { shade: '#a42a1c', light: '#ff947a', w: 2.6, s: [-3, -2] }); solid(c, box(-12, -26, 24, 9, 4), '#ffcf57', { shade: '#d99a28', light: '#fff2b0', w: 2.4, s: [-2, -2] }); c.restore();
      c.restore();
      bossEyes(c, -20, 24, -66, 11, o);
      const g = oval(24, -66, 17); line(c, g, INK, 7.4); line(c, g, '#ffcf57', 4); line(c, svg('M41,-62 C47,-56 47,-48 42,-42'), INK, 2.2);
      line(c, o.hurt ? svg('M-16,-38 C-8,-44 6,-32 18,-40') : svg('M-18,-42 C-6,-34 12,-34 22,-43'), INK, 4);
      if (!o.hurt) for (const x of [-8, 11]) { const f = poly([[x - 4, -39], [x + 4, -39], [x, -31]]); fill(c, f, '#fff'); line(c, f, INK, 1.8); }
    },
  },
  // 叮叮大将（微波炉）
  micro: {
    w: 176, h: 160, eyeY: -78,
    draw(c, o) {
      const glow = .5 + .5 * Math.sin(o.t * 3) + (o.attack || 0);
      leg(c, -48, 20, 22, '#3f3a44', '#28232c'); leg(c, 46, 20, 22, '#4c4650', '#322d36');
      for (const d of [-1, 1]) fist(c, d * 92 + (o.attack || 0) * 12, -48 + Math.sin(o.t * 2.2 + d * 2) * 3, '#f2ead8', '#bcae92', '#fff', 14);
      const b = box(-82, -124, 164, 106, 14);
      solid(c, b, lg(c, 0, -124, 0, -18, ['#fff8e8', '#ece0c8', '#cdbd9d']), { shade: '#a99776', light: '#fff', s: [-6, -6], w: 3 });
      const win = box(-70, -112, 104, 82, 10); solid(c, win, rg(c, -18, -70, 74, ['#ffb53d', '#e8701c', '#6e2a12']), { shade: '#4a1c0c', s: [-5, -5], w: 3 });
      inside(c, win, () => { c.globalAlpha = Math.min(.6, .22 * glow); fill(c, oval(-18, -70, 60, 44), '#fff2b0'); c.globalAlpha = .2; for (let x = -66; x < 36; x += 6) line(c, P((p) => { p.moveTo(x, -114); p.lineTo(x, -28); }), '#2a1008', 1.4); c.globalAlpha = .4; fill(c, svg('M-64,-108 L-46,-108 L-62,-62 L-68,-62 Z'), '#fff'); c.globalAlpha = 1; });
      line(c, win, INK, 3);
      bossEyes(c, -38, 6, -74, 12, o, '#fff6c8', '#ffcf3d');
      const m = o.hurt ? svg('M-36,-44 C-28,-52 -8,-36 4,-46') : svg('M-38,-50 C-28,-40 -4,-40 6,-50 C2,-32 -32,-32 -38,-50 Z');
      if (!o.hurt) fill(c, m, '#3a130a'); line(c, m, INK, 3.4);
      if (!o.hurt) for (const x of [-26, -8]) { const f = poly([[x - 4.4, -45.4], [x + 4.4, -45.4], [x, -37]]); fill(c, f, '#fff'); line(c, f, INK, 1.6); }
      const lcd = box(42, -111, 32, 16, 3); fill(c, lcd, '#12352c'); line(c, lcd, INK, 2.2); c.font = 'bold 12px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#7dffb8'; c.fillText(o.lcd || '0:03', 58, -102.4);
      for (const [y, col] of [[-78, '#e0452f'], [-49, '#2f9e7e']]) { c.save(); c.translate(58, y); c.rotate(o.t * (y < -60 ? .8 : -.5)); solid(c, oval(0, 0, 11), col, { shade: 'rgba(40,10,10,.35)', light: 'rgba(255,255,255,.55)', w: 2.6 }); line(c, svg('M0,0 V-8'), '#fff', 3); c.restore(); }
      // 顶上两只铃：叮、叮
      for (const [x, d] of [[-34, -1], [34, 1]]) { c.save(); c.translate(x, -124); c.rotate(d * .16 + Math.sin(o.t * 30 + d) * (.02 + (o.attack || 0) * .2)); solid(c, box(-4, -10, 8, 11, 2), '#5b5460', { w: 2.4 }); solid(c, svg('M-19,-9 C-19,-28 -9,-33 0,-33 C9,-33 19,-28 19,-9 Z'), lg(c, -18, -30, 18, -8, ['#fff0a0', '#ffc93e', '#d98f1c']), { shade: '#bd7612', light: '#fffbd0', w: 2.8, s: [-3, -3] }); solid(c, oval(0, -35, 4), '#e0452f', { light: '#ffa48c', w: 2, l: [1, 1] }); c.restore(); }
      line(c, P((p) => { p.moveTo(0, -124); p.lineTo(Math.sin(o.t * 30) * (1 + (o.attack || 0) * 7), -146); }), INK, 5); solid(c, oval(Math.sin(o.t * 30) * (1 + (o.attack || 0) * 7), -149, 6), '#5b5460', { light: '#b9b2c4', w: 2.4, l: [1.4, 1.4] });
    },
  },
  // 冰柜大王
  freezer: {
    w: 176, h: 236, eyeY: -166,
    draw(c, o) {
      const at = o.attack || 0;
      leg(c, -36, 24, 18, '#3f5670', '#283a50'); leg(c, 36, 24, 18, '#4a6480', '#30465e');
      for (const d of [-1, 1]) {
        const y = -84 + Math.sin(o.t * 1.9 + d * 1.6) * 4; line(c, P((p) => { p.moveTo(d * 60, -112); p.quadraticCurveTo(d * 88, -110, d * 86 + at * 14, y); }), INK, 16); line(c, P((p) => { p.moveTo(d * 60, -112); p.quadraticCurveTo(d * 88, -110, d * 86 + at * 14, y); }), '#9fc4de', 11);
        fist(c, d * 88 + at * 16, y + 4, '#d8f1ff', '#86bbdc', '#fff', 15);
      }
      const b = box(-64, -212, 128, 198, 16);
      solid(c, b, lg(c, -64, 0, 64, 0, ['#eef8ff', '#c7e2f3', '#8db9d8']), { shade: '#6a9bc0', light: '#fff', s: [-7, -7], w: 3.2 });
      line(c, svg('M-64,-112 H64'), INK, 5); line(c, svg('M-60,-114.6 H60'), '#fff', 1.6);
      // 下门：攻击时露出寒气
      const d2 = box(-54, -104, 108, 82, 9);
      if (at > .05) { fill(c, d2, rg(c, 0, -62, 70, ['#ffffff', '#a9e6ff', '#2f7fc0'])); line(c, d2, INK, 2.6); for (const [x, y, s] of [[-26, -56, 1.2], [18, -48, 1.4], [2, -78, 1]]) { c.save(); c.translate(x, y); c.scale(s, s); c.rotate(x); const i = svg('M-11,-7 L2,-12 L12,-6 L11,7 L-2,12 L-12,6 Z'); solid(c, i, '#d8f4ff', { ink: '#2f6f9c', w: 2 }); c.restore(); } }
      else { solid(c, d2, '#dff0fa', { shade: '#a9cde4', light: '#fff', w: 2.2, s: [-4, -4] }); for (const [x, y, r, col] of [[-34, -84, .3, '#e0452f'], [20, -58, -.25, '#ffcf57'], [-8, -44, .12, '#2f9e7e']]) { c.save(); c.translate(x, y); c.rotate(r); solid(c, box(-10, -7, 20, 14, 3), col, { shade: 'rgba(50,20,20,.3)', light: 'rgba(255,255,255,.55)', w: 2 }); c.restore(); } }
      for (const y of [-150, -74]) solid(c, box(46, y - 18, 9, 36, 4.4), '#5b6f84', { shade: '#3b4c5e', light: '#a6b8c8', w: 2.4, s: [-2, -3] });
      bossEyes(c, -28, 18, -166, 13, o, '#8ff0ff', '#2f8fe0');
      const mou = svg('M-44,-142 C-30,-150 -14,-148 -5,-140 C4,-148 20,-150 34,-142 L30,-120 L24,-134 L18,-112 L11,-133 L4,-116 L-3,-134 L-10,-108 L-17,-133 L-24,-116 L-30,-134 L-38,-122 Z');
      solid(c, mou, lg(c, 0, -148, 0, -110, ['#ffffff', '#c5ecff', '#7cc6ee']), { ink: '#2f6f9c', w: 2.4 });
      const cr = poly([[-50, -210], [-56, -242], [-34, -224], [-20, -250], [-2, -226], [16, -252], [32, -224], [54, -240], [48, -210]]);
      solid(c, cr, lg(c, 0, -250, 0, -208, ['#f4fdff', '#a5e4ff', '#4ba9e0']), { shade: '#3b8fc8', light: '#fff', s: [-4, -3], w: 3, ink: '#1f4a70' }); for (const [x, col] of [[-28, '#e0452f'], [0, '#ffcf57'], [28, '#e0452f']]) solid(c, oval(x, -218, 5), col, { light: 'rgba(255,255,255,.6)', w: 2, l: [1.2, 1.2] });
    },
  },
};
