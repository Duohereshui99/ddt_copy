// 六位点心英雄：头是点心，身上是茶楼行头。头部坐标以头心为原点，身体以脚底为原点，一律朝右。
import { INK, P, oval, svg, box, fill, line, inside, solid, rg, lg, srand } from './draw.js';

const TORSO = svg('M-9.5,-29 C-14,-23 -16.5,-12 -14.5,-6 C-9,-1.6 9,-1.6 14.5,-6 C16.5,-12 14,-23 9.5,-29 Z');
const arc = (pts) => P((p) => { p.moveTo(pts[0], pts[1]); p.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); });
const knot = (c, x, y, col) => { line(c, P((p) => { p.moveTo(x - 4.4, y); p.lineTo(x + 4.4, y); }), INK, 3.4); line(c, P((p) => { p.moveTo(x - 4, y); p.lineTo(x + 4, y); }), col, 1.8); solid(c, oval(x, y, 2), col, { w: 1.1 }); };

export const HERO_ART = {
  // 奶黄包：包褶 + 流心
  bao: {
    skin: '#ffeccb', sleeve: '#e0452f', sleeveD: '#b52d22', shoe: '#3e4a78',
    top: [1, -27, 1], face: { x: 3.5, y: 3, s: 1.02, brow: 1.15, iris: '#a4562c' },
    head(c) {
      const p = svg('M-28,9 C-33.5,-6 -25,-21 -10,-25.5 C-7,-30.5 -3,-32 1,-31 C5,-32.5 10,-30 12,-25.5 C26,-21 33,-6 28,9 C25,22.5 11,25.5 0,25.5 C-11,25.5 -25,22.5 -28,9 Z');
      solid(c, p, rg(c, -8, -8, 46, ['#fffaf0', '#fff0d6', '#ffe0b4']), { shade: '#f1cd9c', light: '#ffffff', s: [-4.5, -5], w: 2.6 });
      inside(c, p, () => {
        for (const [a, b, d, e, f, g] of [[-3, -28, -14, -22, -20, -9], [-1, -28, -8, -20, -10, -11], [2, -28, 3, -20, 2, -12.5], [4, -28, 11, -21, 14, -11], [6, -28, 18, -22, 23.5, -8]]) {
          line(c, arc([a + 1.4, b, d + 1.4, e, f + 1.6, g]), 'rgba(255,255,255,.95)', 1.7);
          line(c, arc([a, b, d, e, f, g]), '#dba873', 1.9);
        }
      });
      const y = svg('M-8.5,-27 C-9.5,-33 -4,-36.5 1,-36 C7,-37 12,-33 10.5,-27 C10,-22.5 7.6,-23.5 6.6,-26 C5.6,-24 5,-18.5 2.6,-18.5 C0,-18.5 .4,-24.5 -1.6,-25 C-3.4,-25 -3,-22 -5.2,-22 C-7.4,-22 -8.3,-24 -8.5,-27 Z');
      solid(c, y, lg(c, 0, -36, 0, -18, ['#ffd65a', '#ffae22']), { shade: '#f08c12', light: '#fff0a6', s: [-2, -2.4], l: [1.6, 1.8], w: 2.2 });
    },
    body(c) {
      solid(c, TORSO, '#e0452f', { shade: '#b02b22', light: '#ff8560' });
      inside(c, TORSO, () => { fill(c, box(-18, -12.6, 36, 3.6), '#ffc84a'); line(c, P((p) => { p.moveTo(-18, -12.6); p.lineTo(18, -12.6); p.moveTo(-18, -9); p.lineTo(18, -9); }), INK, 1.1); });
      knot(c, 3, -23.6, '#ffd873'); knot(c, 3, -17.6, '#ffd873');
      line(c, TORSO, INK, 2.3);
    },
  },
  // 烧卖：皱边 + 虾肉馅 + 青豆
  mai: {
    skin: '#ffe28a', sleeve: '#1c9a86', sleeveD: '#127060', shoe: '#c23a4a',
    top: [0, -25, 0.95], face: { x: 3.5, y: 4.5, s: 1, lash: 1, brow: 0.8, iris: '#2f8f7a', blush: '#ff8b62' },
    head(c) {
      const f = svg('M-19,-15 C-21,-27 -10,-34.5 1,-34 C12,-34.5 22,-27 20,-15 Z');
      solid(c, f, rg(c, -4, -28, 26, ['#ffc0a0', '#f79573', '#e2704f']), { shade: '#d15c40', light: '#ffdcc4', s: [-3, -3] });
      const r = srand(7);
      for (let i = 0; i < 12; i++) fill(c, oval(-13 + r() * 28, -30 + r() * 13, 1.3 + r(), 1 + r() * .7, r() * 3), r() > .5 ? '#ffe9d6' : '#c94f38');
      const w = svg('M-25,10 C-27,2 -24,-4 -25.5,-9 C-30,-12 -31,-19 -26,-20.5 C-23,-22.5 -20,-20 -18,-17.5 C-16,-22 -11,-22.5 -8.5,-18 C-6,-22.5 -.5,-22.5 1.4,-18 C4,-22.5 9.6,-22.5 11.6,-18 C14,-22.4 19,-22 20.6,-17.6 C22.5,-20.5 26.5,-22 29,-20 C33,-17.5 31,-11.5 27,-9 C25.5,-4 28,2 26.4,10 C24,22 11,25 .5,25 C-11,25 -23,22 -25,10 Z');
      solid(c, w, rg(c, -7, -4, 44, ['#fff0a0', '#ffd95e', '#f7bb3c']), { shade: '#e79f2c', light: '#fff9cf', s: [-4.2, -4.6], w: 2.6 });
      inside(c, w, () => { for (const [a, b, d, e, f2, g] of [[-18, -16, -21, -8, -20, 3], [-8.5, -17, -11, -11, -11.5, -7], [1.4, -17, 1.4, -13, 1.4, -10], [11.6, -17, 14, -12, 14.5, -8], [20.6, -16, 24, -8, 23, 3]]) { line(c, arc([a + 1.5, b, d + 1.5, e, f2 + 1.5, g]), '#fff5b8', 1.6); line(c, arc([a, b, d, e, f2, g]), '#d98d22', 1.8); } });
      solid(c, oval(1, -35.5, 6.2, 5.8), rg(c, -1, -38, 9, ['#c4ec7a', '#7cc247', '#4c9a34']), { shade: '#3f8a30', light: '#e8ffb4', s: [-1.8, -2], l: [1.4, 1.4] });
    },
    body(c) {
      solid(c, TORSO, '#1c9a86', { shade: '#11695b', light: '#57d2b8' });
      inside(c, TORSO, () => {
        line(c, P((p) => { p.moveTo(-1, -30); p.quadraticCurveTo(8, -24, 13, -14); p.lineTo(14, -2); }), '#fff4d9', 2.6);
        for (const [x, y] of [[-7, -17], [-1, -10], [-9, -8], [5, -15]]) { fill(c, oval(x, y, 1.9), '#ffd15c'); fill(c, oval(x, y, .8), '#fff'); }
      });
      line(c, P((p) => { p.moveTo(-14.4, -5.6); p.quadraticCurveTo(0, 0, 14.4, -5.6); }), '#fff4d9', 2.4); line(c, TORSO, INK, 2.3);
    },
  },
  // 麻团：满身芝麻
  matuan: {
    skin: '#f0b45e', sleeve: '#fff1d6', sleeveD: '#e3c391', shoe: '#7a4526', big: 1.06,
    top: [0, -26, 1.02], face: { x: 3.5, y: 2.5, s: 1.04, brow: 1, iris: '#6b3a1e', blush: '#f0683c' },
    head(c) {
      const p = oval(0, -1, 29.5, 27.5);
      solid(c, p, rg(c, -9, -12, 46, ['#ffd58a', '#eda54a', '#cf7a2a']), { shade: '#bb6722', light: '#ffe9b0', s: [-4.4, -5], w: 2.6 });
      const r = srand(21), put = [];
      for (let i = 0; i < 400 && put.length < 44; i++) {
        const a = r() * 6.283, d = Math.sqrt(r()) * 27, x = Math.cos(a) * d, y = Math.sin(a) * d * .94 - 1;
        if (Math.abs(x - 3.5) < 19 && y > -10 && y < 18) continue;
        if (put.some((q) => Math.hypot(q[0] - x, q[1] - y) < 5)) continue;
        put.push([x, y]);
        const s = oval(x, y, 2.5, 1.55, a + r());
        fill(c, oval(x + .6, y + .9, 2.5, 1.6, a), 'rgba(120,60,15,.45)'); fill(c, s, '#fff6d8'); line(c, s, '#a8682a', .8);
      }
      c.globalAlpha = .55; fill(c, oval(-12, -17, 8, 4, -.6), '#fff'); c.globalAlpha = 1;
    },
    body(c) {
      solid(c, TORSO, '#fff1d6', { shade: '#e8c896', light: '#fff' });
      const a = svg('M-7,-26 L9,-26 L13,-15 L13.6,-4.6 Q0,0 -13,-4.4 L-12,-15 Z');
      solid(c, a, '#35549b', { shade: '#263d78', light: '#6d90d8', w: 1.8 });
      solid(c, oval(2, -13.4, 5.2), '#ffcf57', { shade: '#eda52c', w: 1.4, s: [-1.4, -1.4] });
      line(c, P((p) => { p.moveTo(-.4, -14.6); p.lineTo(4.4, -14.6); p.moveTo(2, -16.6); p.lineTo(2, -10.4); }), '#a4421f', 1.4);
      line(c, TORSO, INK, 2.3);
    },
  },
  // 粽子：竹叶兜帽 + 红绳 + 将军缨
  zong: {
    skin: '#fff3dc', sleeve: '#8b5a2f', sleeveD: '#643d1d', shoe: '#4a281b', big: 1.05,
    top: [0, -30, 0.86], face: { x: 3, y: 7, s: .98, brow: 1.9, iris: '#5c7a2e' },
    cape: true,
    head(c) {
      const p = svg('M-3,-34 C1,-38 5,-36 7,-32 C14,-18 25,-3 32,13 C34,20 30,24 24,24.5 C8,27 -10,27 -25,24.5 C-31,24 -34,19 -31,12.5 C-24,-3 -12,-18 -3,-34 Z');
      solid(c, p, lg(c, -20, -20, 24, 24, ['#8cc25a', '#5b9a42', '#3f7a35']), { shade: '#2f6430', light: '#c0e48c', s: [-4.4, -4.6], w: 2.6 });
      inside(c, p, () => {
        for (let i = 0; i < 7; i++) line(c, P((q) => { q.moveTo(-34 + i * 5, 26); q.quadraticCurveTo(-16 + i * 3, -4, 1 + i, -36); }), i % 2 ? 'rgba(35,80,35,.4)' : 'rgba(215,245,160,.45)', 1.3);
        const fold = svg('M8,-34 C10,-10 20,8 36,14 L36,-30 Z'); fill(c, fold, 'rgba(25,75,40,.35)'); line(c, svg('M7,-33 C10,-10 20,8 34,15'), '#2a5a2c', 1.8);
      });
      const f = svg('M-19,12 C-21,1 -10,-8 3,-8 C16,-8 26,1 24.5,12 C23,21 13,23.5 2.5,23.5 C-9,23.5 -18,21 -19,12 Z');
      solid(c, f, rg(c, -2, 2, 30, ['#fffdf5', '#fff2d8', '#f5dcb0']), { shade: '#e8c690', light: '#fff', s: [-2.6, -3], w: 2 });
      // 红绳
      for (const d of ['M-22.5,-1 C-8,-13 16,-13 26.6,0', 'M-29,18 C-26,20 -22,20 -18.6,17']) { line(c, svg(d), INK, 5.4); line(c, svg(d), '#e8402e', 3); line(c, svg(d), 'rgba(255,190,150,.8)', 1); }
      solid(c, oval(-22, 0, 4.2, 3), '#e8402e', { shade: '#b42a20', w: 1.7, s: [-1, -1] });
      line(c, svg('M-23,2 C-27,6 -26,9 -30,11'), INK, 4); line(c, svg('M-23,2 C-27,6 -26,9 -30,11'), '#e8402e', 2);
      // 盔缨
      const t = svg('M1,-34 C-8,-37 -17,-35 -21,-28 C-14,-30 -12,-27 -9,-24 C-6,-28 -1,-29 3,-31 Z');
      solid(c, t, '#e8402e', { shade: '#b42a20', light: '#ff8a68', w: 2, s: [-1.5, -2] });
      solid(c, oval(2.4, -34.4, 4), '#ffcf57', { shade: '#e39a24', light: '#fff2b0', w: 1.8, s: [-1.2, -1.4], l: [1, 1] });
    },
    body(c) {
      solid(c, TORSO, '#a86f36', { shade: '#7b4a20', light: '#dba262' });
      inside(c, TORSO, () => { for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { const s = oval(-15 + x * 6 + (y % 2) * 3, -24 + y * 6, 3.4, 4.2); fill(c, s, y % 2 ? '#c8893f' : '#dba14e'); line(c, s, '#6d4019', 1); } });
      solid(c, oval(2, -17, 5), '#ffd15c', { shade: '#e09a26', light: '#fff3b4', w: 1.6, s: [-1.4, -1.6], l: [1.2, 1.2] });
      line(c, TORSO, INK, 2.3);
    },
  },
  // 青团：油亮艾草皮 + 小叶芽
  qing: {
    skin: '#a9d47c', sleeve: '#fbf6e6', sleeveD: '#d8cfa8', shoe: '#5b7a3a',
    top: [0, -26, 1], face: { x: 3.5, y: 3, s: 1.02, brow: .85, iris: '#3f7a35', lineInk: '#22331a', iris0: '#22331a', blush: '#f58a6a' },
    head(c) {
      const p = svg('M-29,3 C-29,-14 -17,-26.5 0,-26.5 C17,-26.5 29,-14 29,3 C29,19 16,25 0,25 C-16,25 -29,19 -29,3 Z');
      solid(c, p, rg(c, -9, -12, 48, ['#b5e07c', '#76b552', '#468a3c', '#34702f']), { shade: '#2f682e', light: '#d8f5a4', s: [-4.4, -5], w: 2.6 });
      const r = srand(5); inside(c, p, () => { for (let i = 0; i < 26; i++) { const x = -26 + r() * 52, y = -24 + r() * 46; fill(c, oval(x, y, .9 + r() * .7), r() > .5 ? 'rgba(30,75,30,.4)' : 'rgba(230,255,170,.5)'); } });
      c.globalAlpha = .85; fill(c, svg('M-20,-9 C-19,-17 -12,-22 -5,-22.5 C-10,-19 -15,-14 -16,-8 C-16.5,-5.5 -20,-5.5 -20,-9 Z'), '#f8ffe6'); fill(c, oval(-17.5, -1.4, 1.7, 2.3), '#f8ffe6'); c.globalAlpha = 1;
      const l1 = svg('M0,-25 C-2,-33 -10,-37 -17,-35 C-15,-28 -8,-24 0,-25 Z'), l2 = svg('M0,-25 C1,-35 9,-41 18,-39 C17,-30 9,-24 0,-25 Z');
      solid(c, l1, '#8fce52', { shade: '#5f9f39', light: '#d4f59a', w: 2.1, s: [-1.4, -1.8], l: [1.2, 1.2] }); solid(c, l2, '#a6dc62', { shade: '#6fb040', light: '#e0fba8', w: 2.1, s: [-1.4, -1.8], l: [1.2, 1.2] });
      line(c, svg('M0,-25 C5,-30 10,-34 15,-37 M0,-25 C-5,-28 -9,-31 -14,-33'), '#4e8c33', 1.2);
    },
    body(c) {
      solid(c, TORSO, '#fbf6e6', { shade: '#ddd2ac', light: '#fff' });
      inside(c, TORSO, () => { line(c, svg('M-9,-30 L6,-14 M10,-30 L-1,-19'), '#5a9a45', 3); fill(c, box(-18, -14.4, 36, 4.6), '#5a9a45'); line(c, svg('M-18,-14.4 H18 M-18,-9.8 H18'), INK, 1.1); });
      line(c, svg('M7,-11 C9,-8 8,-5 10,-3'), INK, 4); line(c, svg('M7,-11 C9,-8 8,-5 10,-3'), '#7dbb57', 2.2); line(c, TORSO, INK, 2.3);
    },
  },
  // 虾饺：半透明皮 + 梳形褶冠
  xia: {
    skin: '#ffe3da', sleeve: '#ff9aa2', sleeveD: '#dd6f7c', shoe: '#d9566a',
    top: [0, -20, 1.02], face: { x: 3.5, y: 3.5, s: 1, lash: 1, brow: .75, iris: '#c2566a', blush: '#ff7f8c' },
    head(c) {
      const p = svg('M-33,9 C-35,1 -30,-6 -27,-10 C-29,-17 -22,-20 -19,-17.5 C-18.5,-24 -11,-25.5 -8.5,-21.5 C-6.5,-27.5 1,-28 3,-23 C5.5,-28 13,-26.5 14,-21 C17.5,-25 24,-21.5 23,-16 C28,-17 32,-12 29,-7.5 C33,-2 36,3 34,9 C30,21 14,24.5 0,24.5 C-14,24.5 -29,21 -33,9 Z');
      solid(c, p, rg(c, 0, 4, 40, ['#ffb9ab', '#ffcfc2', '#fff0ea', '#fffaf7']), { shade: '#f2bdb4', light: '#fff', s: [-4, -4.6], w: 2.6 });
      inside(c, p, () => {
        c.globalAlpha = .5; line(c, svg('M-22,12 C-14,20 12,21 24,10'), '#ff8d7d', 4.4); line(c, svg('M-26,4 C-24,8 -21,11 -17,13'), '#ff8d7d', 3.6); c.globalAlpha = 1;
        for (const [a, b, d, e, f, g] of [[-19, -17, -20, -9, -17, -4], [-8.5, -21, -10, -13, -9, -8], [3, -22.5, 2, -15, 2.5, -9.5], [14, -20.5, 15, -13, 14, -8], [23, -15.5, 24, -9, 21, -4]]) { line(c, arc([a + 1.4, b, d + 1.4, e, f + 1.4, g]), '#fff', 1.7); line(c, arc([a, b, d, e, f, g]), '#eaa198', 1.8); }
      });
      c.globalAlpha = .8; fill(c, oval(-23, -4, 3, 6, .5), '#fff'); c.globalAlpha = 1;
    },
    body(c) {
      const sk = svg('M-9.5,-29 C-13,-22 -19,-10 -18.5,-4.6 C-15,-3.4 -14,-1.6 -10,-3 C-7,-.6 -3,-.6 0,-2.6 C3,-.6 7,-.6 10,-3 C14,-1.6 15,-3.4 18.5,-4.6 C19,-10 13,-22 9.5,-29 Z');
      solid(c, sk, '#ff9aa2', { shade: '#e0707e', light: '#ffd0cf' });
      inside(c, sk, () => { line(c, svg('M-9,-30 L5,-17 M10,-30 L0,-20'), '#fff6ea', 3); fill(c, box(-20, -17.6, 40, 4), '#fff6ea'); line(c, svg('M-20,-17.6 H20 M-20,-13.6 H20'), INK, 1); });
      solid(c, svg('M-2,-15.6 C-8,-21 -11,-15 -9,-12 C-7,-11 -4,-13 -2,-15.6 C1,-20 6,-18 5,-13.4 C3,-11 0,-13 -2,-15.6 Z'), '#ffd15c', { w: 1.3 }); line(c, sk, INK, 2.3);
    },
  },
};
export { TORSO, arc, knot };
