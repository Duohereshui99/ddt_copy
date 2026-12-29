// 八件厨房神兵与各种炮弹。武器以握把为原点、朝 +x；炮弹以中心为原点。
import { INK, P, oval, svg, box, poly, fill, line, inside, solid, rg, lg, srand, blob } from './draw.js';

const BAM = ['#ffe3a0', '#eebb62', '#c98a3a'];
function steamerRing(c, x, w, h) {
  const p = box(x, -h / 2, w, h, 3.2);
  solid(c, p, lg(c, 0, -h / 2, 0, h / 2, BAM), { shade: '#b87a30', light: '#fff1c2', s: [0, -4], l: [0, 2], w: 2.2 });
  inside(c, p, () => {
    for (let i = -h / 2 + 4; i < h / 2; i += 5) line(c, P((q) => { q.moveTo(x, i); q.lineTo(x + w, i + 1.4); }), 'rgba(130,75,25,.35)', 1);
    line(c, P((q) => { q.moveTo(x + w * .72, -h); q.lineTo(x + w * .72, h); }), 'rgba(120,65,20,.55)', 1.5);
  });
  line(c, p, INK, 2.2);
}

export const PROJ_ART = {
  bun(c) {
    const p = svg('M-12.5,5 C-15,-3 -10,-9 -4,-10.5 C-2,-13.5 3,-13.5 5,-10.5 C11,-9 15,-3 12.5,5 C11,10.5 5,11.5 0,11.5 C-5,11.5 -11,10.5 -12.5,5 Z');
    solid(c, p, rg(c, -4, -4, 19, ['#fffdf6', '#fff0d6', '#ffdcae']), { shade: '#eec38e', light: '#fff', s: [-2.4, -2.6], l: [1.4, 1.4] });
    inside(c, p, () => { for (const x of [-7, -2.4, 2.4, 7]) line(c, P((q) => { q.moveTo(.6, -12); q.quadraticCurveTo(x * .8, -7, x, -2.6); }), '#d59d66', 1.4); });
  },
  chili(c) {
    const p = svg('M-13,-3.6 C-9,-9 1,-8.4 9,-4.4 C14,-2 19,0 24,-3 C22,4 12,7.4 2,6.8 C-6,6.6 -14,3.4 -13,-3.6 Z');
    solid(c, p, lg(c, 0, -8, 0, 8, ['#ff6a48', '#e32f22', '#b81c1a']), { shade: '#a01717', light: '#ffb08c', s: [-1, -3], l: [1, 2] });
    solid(c, svg('M-12,-5 C-16,-7.4 -18,-3 -17,1 C-15,5 -11.6,4 -10.6,2 C-12.6,.6 -12.6,-2 -12,-5 Z'), '#5fae3c', { shade: '#3f8429', light: '#a6e070', w: 1.9, s: [-1, -1] });
    line(c, svg('M-17,-1 C-20,-1 -21,-4 -24,-4'), INK, 4.6); line(c, svg('M-17,-1 C-20,-1 -21,-4 -24,-4'), '#5fae3c', 2.4);
  },
  sesame(c) {
    const p = oval(0, 0, 11.5); solid(c, p, rg(c, -4, -4, 18, ['#ffd58a', '#eda54a', '#cf7a2a']), { shade: '#b8641f', light: '#ffe9b0', s: [-2.4, -2.6], l: [1.3, 1.3] });
    for (const [x, y, a] of [[-5, -5, .4], [1, -7, 1.2], [6, -3, 2], [-7, 1, 1.6], [0, 0, .2], [5, 4, .9], [-3, 6, 2.4]]) { const s = oval(x, y, 1.9, 1.2, a); fill(c, s, '#fff6d8'); line(c, s, '#a8682a', .6); }
  },
  stick(c) {
    const p = poly([[-26, -3], [22, -1.6], [28, 0], [22, 1.6], [-26, 3]]);
    solid(c, p, lg(c, 0, -3, 0, 3, ['#f3c67c', '#c5813a']), { w: 2 });
    fill(c, box(-26, -2.6, 13, 5.2, 1), '#d5372a'); line(c, P((q) => { q.moveTo(-13, -3); q.lineTo(-13, 3); q.moveTo(-17, -3); q.lineTo(-17, 3); }), '#ffd15c', 1.3); line(c, p, INK, 2);
  },
  lid(c) {
    const p = oval(0, 0, 15, 12.5); solid(c, p, rg(c, -5, -5, 22, ['#f4f7f8', '#c5d0d6', '#8c9ba6']), { shade: '#74848f', light: '#fff', s: [-2.6, -2.8], l: [1.5, 1.5] });
    line(c, oval(0, 0, 10, 8), 'rgba(80,95,105,.45)', 1.2); solid(c, oval(0, -1, 4.2, 3.8), '#8a4a28', { shade: '#5f2e16', light: '#c58455', w: 1.7, s: [-1.2, -1.2], l: [.9, .9] });
  },
  tea(c) {
    const p = svg('M-10,-6 L10,-6 C10.5,2 7,8.6 0,8.6 C-7,8.6 -10.5,2 -10,-6 Z');
    solid(c, p, '#fdfcf6', { shade: '#cfd6e4', light: '#fff', s: [-2.2, -2] }); line(c, svg('M-8.6,0 C-4,2.6 4,2.6 8.6,0'), '#2f5fae', 1.8);
    solid(c, oval(0, -6, 10, 3.2), '#c57a2b', { light: '#eeb159', w: 1.8, l: [0, 1.2] });
  },
  durian(c) {
    const pts = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, r = i % 2 ? 13 : 18.5; pts.push([Math.cos(a) * r * 1.06, Math.sin(a) * r]); }
    solid(c, poly(pts), rg(c, -6, -6, 26, ['#e6e07a', '#b9b43f', '#86862a']), { shade: '#6f7022', light: '#f7f3a6', s: [-3, -3.4], l: [1.6, 1.8] });
    for (const [x, y] of [[-7, -5], [0, -8], [7, -4], [-10, 3], [-3, 1], [4, 2], [10, 4], [-6, 8], [1, 9]]) { const t = poly([[x - 2.8, y + 2.2], [x + .4, y - 3.2], [x + 3, y + 2.2]]); fill(c, t, '#dcd766'); line(c, t, '#6b6b20', 1); }
    line(c, svg('M0,-17 C0,-21 3,-23 5,-24'), INK, 5); line(c, svg('M0,-17 C0,-21 3,-23 5,-24'), '#8a6a34', 2.6);
  },
  pin(c) {
    for (const x of [-22, 15]) solid(c, box(x, -3.4, 7, 6.8, 3), '#c4793a', { shade: '#8f4f20', w: 1.8, s: [0, -2] });
    solid(c, box(-16, -7.5, 32, 15, 5), lg(c, 0, -8, 0, 8, ['#ffe2ab', '#ecb468', '#c78438']), { light: '#fff1cf', l: [0, 2] });
    line(c, svg('M-10,-3 H4 M-6,3 H9'), 'rgba(130,75,30,.4)', 1.1);
  },
  umbrella(c) {
    const p = svg('M-19,2 C-18,-12 -8,-18 0,-18 C8,-18 18,-12 19,2 C15,-1.6 11,-1.6 9.4,2 C6,-1.6 3,-1.6 0,2 C-3,-1.6 -6,-1.6 -9.4,2 C-11,-1.6 -15,-1.6 -19,2 Z');
    line(c, svg('M0,-20 V16 C0,21 6,21 6,16'), INK, 4.6); line(c, svg('M0,-20 V16 C0,21 6,21 6,16'), '#c98a4a', 2.2);
    solid(c, p, lg(c, 0, -18, 0, 2, ['#ff8a5e', '#e0452f']), { shade: '#b2301f', light: '#ffc19c', s: [-2.4, -2] });
    inside(c, p, () => { line(c, svg('M0,-18 C-5,-12 -9,-5 -9.4,2 M0,-18 V2 M0,-18 C5,-12 9,-5 9.4,2'), 'rgba(90,25,15,.55)', 1.2); fill(c, oval(-13, -4, 2.4), '#ffe0a0'); fill(c, oval(5, -8, 2.4), '#ffe0a0'); fill(c, oval(13.6, -3, 1.8), '#ffe0a0'); });
  },
  ice(c) {
    const p = svg('M-11,-7 L2,-12 L12,-6 L11,7 L-2,12 L-12,6 Z');
    solid(c, p, lg(c, -10, -10, 10, 10, ['#f4fdff', '#a8e2f8', '#5cb4e4']), { ink: '#2f6f9c', w: 2 }); line(c, svg('M-11,-7 L-1,-1 L12,-6 M-1,-1 L-2,12'), '#eafaff', 1.8); fill(c, svg('M-8,-5 L-2,-8 L-5,-3 Z'), '#fff');
  },
  mold(c) {
    const p = blob([[-12, 1], [-8, -9], [1, -11], [10, -7], [12, 3], [5, 11], [-6, 10]]);
    solid(c, p, rg(c, -4, -4, 18, ['#dfe9c4', '#9fbf8a', '#63916a']), { shade: '#4b7655', light: '#f4fbe0', s: [-2.4, -2.6], l: [1.4, 1.4] });
    for (const [x, y, r] of [[-4, -3, 2.8], [4, -4, 1.9], [3, 4, 2.7], [-5, 5, 1.6]]) fill(c, oval(x, y, r), '#4f8160');
  },
  crust(c) {
    solid(c, poly([[-13, -4], [-5, -11], [6, -9], [14, -1], [8, 9], [-4, 11], [-12, 6]]), rg(c, -3, -4, 19, ['#a4673a', '#6e4024', '#3e2114']), { shade: '#2b160d', light: '#d99a5c', s: [-2.4, -2.6], l: [1.3, 1.4] });
    line(c, svg('M-7,-5 L-1,0 L-4,6 M1,-6 L5,-1 L3,5'), '#ff9a3c', 1.7);
  },
  noodle(c) {
    const p = box(-12, -10, 24, 20, 5); solid(c, p, '#f6c95a', { shade: '#d8972f', light: '#ffeaa4', s: [-2.4, -2.6], l: [1.4, 1.4] });
    inside(c, p, () => { for (let y = -8; y < 12; y += 4.4) line(c, P((q) => { q.moveTo(-13, y); for (let x = -13; x < 13; x += 5) q.quadraticCurveTo(x + 2.5, y + (x % 2 ? 4 : -4), x + 5, y); }), '#c98a26', 1.4); });
  },
  tofu(c) {
    solid(c, box(-10.5, -10.5, 21, 21, 3.4), '#5a5a62', { shade: '#393942', light: '#8a8a94', s: [-2.6, -2.8], l: [1.5, 1.5] });
    for (const [x, y, r] of [[-4, -4, 2], [4, -2, 1.5], [-1, 4, 2.3], [5.6, 5, 1.2], [-6, 2, 1]]) fill(c, oval(x, y, r), '#2a2a31');
    fill(c, svg('M-10,-10 C-4,-13 6,-13 10,-10 C9,-5 6,-7 4,-5 C2,-3 0,-8 -3,-6 C-6,-4 -9,-6 -10,-10 Z'), '#d5372a');
  },
  valve(c) {
    solid(c, svg('M-13,-9 H6 C14,-8 18,-3 18,0 C18,3 14,8 6,9 H-13 Z'), lg(c, 0, -9, 0, 9, ['#f1f5f7', '#b4c1c9', '#73828d']), { shade: '#5d6c77', light: '#fff', s: [0, -3], l: [0, 1.8] });
    fill(c, box(-8, -8.4, 4.4, 16.8), '#e0452f'); line(c, svg('M-13,-9 L-20,-13 L-18,0 L-20,13 L-13,9'), INK, 2.2);
  },
  egg(c) {
    const p = svg('M-13,0 C-13,-7 -4,-11 5,-10 C12,-9 15,-4 15,0 C15,4 12,9 5,10 C-4,11 -13,7 -13,0 Z');
    solid(c, p, rg(c, -2, -4, 20, ['#fffaf0', '#ffe6c8', '#eebf90']), { shade: '#dba673', light: '#fff', s: [-2.2, -2.6], l: [1.4, 1.4] });
    line(c, svg('M-4,-10 L-1,-4 L-5,0 L0,4 L-3,10'), '#ff7a2c', 2); line(c, svg('M-4,-10 L-1,-4 L-5,0 L0,4 L-3,10'), '#ffd15c', .9);
  },
  frost(c) {
    PROJ_ART.ice(c);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; line(c, P((q) => { q.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); q.lineTo(Math.cos(a) * 19, Math.sin(a) * 19); }), '#bfeaff', 2.4); }
  },
  needle(c) { solid(c, poly([[-9, -3.4], [10, 0], [-9, 3.4]]), '#c9c448', { shade: '#8b8a2c', light: '#f3efa0', w: 1.7, s: [0, -1.6], l: [0, 1] }); },
  leaf(c) { const p = svg('M-15,0 C-8,-10 8,-10 16,0 C8,10 -8,10 -15,0 Z'); solid(c, p, '#7cc04b', { shade: '#4f8f33', light: '#c5ef8b', s: [-1.4, -2.4] }); line(c, svg('M-15,0 H12'), '#3f7a2c', 1.4); },
};

export const WEAPON_ART = {
  // 小笼炮：三节蒸笼叠成的炮管
  steamer: {
    muzzle: 42, hold: [6, 5],
    draw(c) {
      solid(c, svg('M-20,-7 C-27,-6 -27,6 -20,7 Z'), '#8a4a28', { shade: '#5f2e16', w: 2 });
      steamerRing(c, -20, 18, 21); steamerRing(c, -3, 18, 24); steamerRing(c, 14, 20, 28);
      solid(c, box(33, -16, 6, 32, 2.6), lg(c, 0, -16, 0, 16, ['#fff0c0', '#d99c48']), { shade: '#a9702c', s: [0, -4], w: 2.2 });
      solid(c, oval(39, 0, 4.4, 13), '#6b3a1c', { w: 2 });
      solid(c, box(-6, -13.4, 6, 26.8, 2), '#e0452f', { shade: '#a82a1e', light: '#ff8a68', s: [0, -4], l: [0, 2], w: 1.9 });
      line(c, svg('M-3,13 C-5,19 -2,22 -5,28'), INK, 4.2); line(c, svg('M-3,13 C-5,19 -2,22 -5,28'), '#e0452f', 2.2);
    },
  },
  // 朝天椒：爆竹纸裹竹筒
  chili: {
    muzzle: 48, hold: [4, 5],
    draw(c) {
      c.save(); c.translate(27, 0); c.scale(1.02, 1.02); PROJ_ART.chili(c); c.restore();
      const t = box(-22, -10, 50, 20, 4);
      solid(c, t, lg(c, 0, -10, 0, 10, ['#ff7a52', '#e0452f', '#a82a1e']), { light: '#ffb390', l: [0, 2] });
      for (const x of [-22, 22]) solid(c, box(x, -11.6, 7, 23.2, 2), lg(c, 0, -11, 0, 11, ['#ffe58f', '#e8a92f']), { shade: '#b87a1c', s: [0, -3], w: 2 });
      solid(c, poly([[2, -7], [9, 0], [2, 7], [-5, 0]]), '#ffcf57', { w: 1.6 }); line(c, svg('M2,-3.6 V3.6 M-1.4,0 H5.4'), '#a4321c', 1.7);
      line(c, svg('M-22,0 C-28,-2 -27,-9 -33,-9'), INK, 3.6); line(c, svg('M-22,0 C-28,-2 -27,-9 -33,-9'), '#d8b98a', 1.7);
    },
  },
  // 麻团弹弓
  sling: {
    muzzle: 34, hold: [8, 4],
    draw(c, o = {}) {
      const pull = -2 - (o.charge || 0) * 15;
      line(c, P((p) => { p.moveTo(26, -17); p.lineTo(pull, 0); }), INK, 4.8); line(c, P((p) => { p.moveTo(26, -17); p.lineTo(pull, 0); }), '#d5372a', 2.6);
      const w = svg('M8,24 C7,14 12,9 17,6 C21,2 21,-4 21,-15 C21,-21 30,-21 30,-15 C30,-7 30,-2 27,3 C30,8 30,12 30,17 C30,23 21,23 21,17 C21,14 20,13 18,14 C16,17 16,21 16,25 C16,30 8,30 8,24 Z');
      solid(c, w, lg(c, 8, 0, 30, 0, ['#c98144', '#8f4f24']), { shade: '#6e3716', light: '#eeb479', s: [-2.4, -2.4] });
      for (const y of [-14.5, 16]) solid(c, box(20, y - 2.6, 11, 5.2, 2), '#ffcf57', { w: 1.6 });
      line(c, P((p) => { p.moveTo(26, 16); p.lineTo(pull, 1); }), INK, 4.8); line(c, P((p) => { p.moveTo(26, 16); p.lineTo(pull, 1); }), '#d5372a', 2.6);
      if (!o.empty) { c.save(); c.translate(pull + 5, 0); PROJ_ART.sesame(c); c.restore(); }
    },
  },
  // 筷子弩
  stick: {
    muzzle: 44, hold: [2, 6],
    draw(c, o = {}) {
      const pull = 12 - (o.charge || 0) * 18;
      const bow = svg('M20,-27 C33,-19 35,-8 34,0 C35,8 33,19 20,27 C27,16 28,8 27.6,0 C28,-8 27,-16 20,-27 Z');
      line(c, P((p) => { p.moveTo(21, -25); p.lineTo(pull, -1); p.lineTo(21, 25); }), INK, 2.6); line(c, P((p) => { p.moveTo(21, -25); p.lineTo(pull, -1); p.lineTo(21, 25); }), '#fff1d0', 1.2);
      solid(c, bow, lg(c, 20, 0, 36, 0, ['#8f4f24', '#c98144']), { shade: '#6e3716', light: '#eeb479', s: [-1.6, -2] });
      solid(c, svg('M-24,-4 H30 V5 H4 L0,15 H-8 L-6,5 H-14 L-20,13 H-27 Z'), lg(c, 0, -4, 0, 14, ['#b56c34', '#7e4420']), { shade: '#5f2e12', light: '#e6a869', s: [-1.6, -2.4] });
      if (!o.empty) { c.save(); c.translate(24, -6.4); PROJ_ART.stick(c); c.restore(); }
    },
  },
  // 回旋锅盖
  lid: {
    muzzle: 34, hold: [6, 9],
    draw(c) { c.save(); c.translate(15, -3); c.scale(1.62, 1.62); PROJ_ART.lid(c); c.restore(); },
  },
  // 茶壶炮：青花瓷
  tea: {
    muzzle: 46, hold: [-13, 3],
    draw(c) {
      line(c, svg('M-13,-9 C-31,-15 -31,13 -11,10'), INK, 8.4); line(c, svg('M-13,-9 C-31,-15 -31,13 -11,10'), '#fdfcf6', 4.4);
      solid(c, svg('M14,5 C24,6 27,-3 34,-8 L42,-13 L46,-5 C38,-1 33,14 16,15 Z'), '#fdfcf6', { shade: '#c6d0e4', light: '#fff', s: [-2, -2.6] });
      const p = oval(2, 1, 19, 16.5); solid(c, p, '#fdfcf6', { shade: '#c3cee3', light: '#fff', s: [-3.4, -4] });
      inside(c, p, () => { line(c, svg('M-20,12 C-10,17 12,17 24,11'), '#2f5fae', 2.4); for (const [x, y, r] of [[-3, 0, 4], [6, 4, 3.2], [2, -6, 2.6]]) { for (let i = 0; i < 5; i++) fill(c, oval(x + Math.cos(i * 1.257) * r * .8, y + Math.sin(i * 1.257) * r * .8, r * .52), '#3a6cc0'); fill(c, oval(x, y, r * .36), '#fff'); } });
      line(c, p, INK, 2.2);
      solid(c, svg('M-9,-13 C-6,-19 10,-19 13,-13 Z'), '#2f5fae', { shade: '#214684', light: '#6f9be0', w: 2, s: [-1.4, -1.6], l: [1, 1] }); solid(c, oval(2, -20, 3.6), '#ffcf57', { shade: '#dd9a28', w: 1.7, s: [-1, -1] });
    },
  },
  // 榴莲勺炮：大汤勺甩榴莲
  durian: {
    muzzle: 38, hold: [-4, 4],
    draw(c, o = {}) {
      solid(c, svg('M-32,-3.6 H14 V3.6 H-32 C-36,3.6 -36,-3.6 -32,-3.6 Z'), lg(c, 0, -4, 0, 4, ['#d9914f', '#94501f']), { w: 2 });
      if (!o.empty) { c.save(); c.translate(24, -9); PROJ_ART.durian(c); c.restore(); }
      solid(c, svg('M8,-6 C9,14 41,14 43,-6 C36,-1 16,-1 8,-6 Z'), lg(c, 8, 0, 42, 0, ['#eef3f5', '#9fadb7']), { shade: '#7b8a95', light: '#fff', s: [-2, -3] });
    },
  },
  // 擀面杖
  pin: {
    muzzle: 42, hold: [-2, 5],
    draw(c) {
      for (const x of [-29, 32]) solid(c, box(x, -4.4, 11, 8.8, 4), lg(c, 0, -4, 0, 4, ['#d9854a', '#8f4f20']), { w: 2 });
      solid(c, box(-20, -10.5, 53, 21, 6.4), lg(c, 0, -10, 0, 10, ['#ffe6b4', '#eebb70', '#c78438']), { light: '#fff5d8', l: [0, 2.4], w: 2.4 });
      line(c, svg('M-12,-4 H8 M-4,2.4 H22 M-14,6 H4'), 'rgba(130,75,30,.38)', 1.3);
      solid(c, box(-4, -11.4, 7, 22.8, 2), '#2f9e7e', { shade: '#1f7259', light: '#79d8ba', s: [0, -4], l: [0, 2], w: 1.9 });
    },
  },
};
