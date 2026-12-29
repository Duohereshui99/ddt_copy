// 头饰：以头顶锚点为原点。
import { INK, P, oval, svg, box, poly, fill, line, inside, solid, rg, lg } from './draw.js';

export const HATS = {
  none: { name: '不戴', price: 0, draw() {} },
  scallion: { name: '葱花', price: 120, draw(c) {
    for (const [d, col] of [['M-1,4 C-4,-8 -13,-14 -17,-24 C-8,-20 0,-12 3,2 Z', '#6fbf45'], ['M1,4 C0,-10 2,-20 9,-30 C12,-18 8,-8 5,3 Z', '#8fd85a'], ['M2,4 C6,-4 14,-10 23,-12 C19,-3 12,2 6,5 Z', '#5aa838']]) solid(c, svg(d), col, { shade: '#3f8430', light: '#d0f59a', s: [-1.4, -2], l: [1.2, 1.2] });
    solid(c, box(-6, 0, 14, 8, 3), '#fffbe8', { shade: '#dfe3b4', w: 2, s: [-1.6, -2] });
  } },
  douli: { name: '斗笠', price: 200, draw(c) {
    const p = svg('M-37,11 C-24,0 -10,-12 -2,-21 C0,-23.4 3,-23.4 5,-21 C13,-12 26,0 39,11 C24,17 -22,17 -37,11 Z');
    solid(c, p, lg(c, -20, -20, 26, 14, ['#ffe9ae', '#eec06a', '#c98d3d']), { shade: '#b0742a', light: '#fff5d0', s: [-3, -3.4], w: 2.6 });
    inside(c, p, () => { for (let i = -3; i <= 3; i++) line(c, P((q) => { q.moveTo(1.5, -23); q.lineTo(1.5 + i * 13, 17); }), 'rgba(120,70,20,.45)', 1.2); for (const y of [-10, 0, 9]) line(c, P((q) => { q.moveTo(-44, y + 5); q.quadraticCurveTo(1, y + 11, 47, y + 5); }), 'rgba(120,70,20,.4)', 1.2); });
    line(c, p, INK, 2.6);
  } },
  chef: { name: '主厨高帽', price: 280, draw(c) {
    const t = svg('M-19,-6 C-34,-12 -29,-33 -14,-30 C-10,-42 12,-42 16,-30 C31,-33 35,-12 21,-6 L20,4 L-18,4 Z');
    solid(c, t, '#ffffff', { shade: '#d9dfe8', light: '#fff', s: [-3.4, -4], w: 2.6 }); line(c, svg('M-8,-6 C-9,-14 -10,-18 -13,-22 M9,-6 C10,-14 12,-18 15,-22'), '#c2cad6', 1.8);
    solid(c, box(-21, 0, 43, 11, 4), '#e0452f', { shade: '#ad2c1e', light: '#ff8a6c', s: [-2, -3], l: [0, 1.8], w: 2.4 });
  } },
  shades: { name: '墨镜', price: 320, face: true, draw(c) {
    for (const x of [-9.8, 9.8]) { const e = svg(`M${x - 8.6},-6.6 H${x + 8.6} C${x + 9},2 ${x + 5},6.4 ${x},6.4 C${x - 5},6.4 ${x - 9},2 ${x - 8.6},-6.6 Z`); solid(c, e, lg(c, 0, -7, 0, 7, ['#2a2230', '#4d3f63']), { w: 2.4 }); fill(c, poly([[x - 5, -4.6], [x - 1, -4.6], [x - 5, 2.4], [x - 7, 0]]), 'rgba(255,255,255,.55)'); }
    line(c, svg('M-19,-6.6 H19'), INK, 3.4);
  } },
  flower: { name: '牡丹簪', price: 360, draw(c) {
    c.save(); c.translate(-13, 6); c.rotate(-.35);
    for (const [x, y, a] of [[-14, 7, 2.6], [12, 10, .7]]) { c.save(); c.translate(x, y); c.rotate(a); solid(c, svg('M-2,0 C2,-8 12,-8 18,0 C12,7 2,7 -2,0 Z'), '#6fbf45', { shade: '#3f8430', w: 1.8, s: [-1, -1.4] }); c.restore(); }
    for (let i = 0; i < 7; i++) { const a = i * .8976; solid(c, oval(Math.cos(a) * 9, Math.sin(a) * 8.4, 7.4, 6.6, a), '#ff7f9c', { shade: '#dd4f73', light: '#ffc2cf', w: 1.8, s: [-1.4, -1.6], l: [1.2, 1.2] }); }
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + .4; solid(c, oval(Math.cos(a) * 4, Math.sin(a) * 3.8, 5, 4.6, a), '#ffa3b6', { shade: '#ec6b8a', w: 1.4, s: [-1, -1] }); }
    solid(c, oval(0, 0, 3), '#ffcf57', { w: 1.4 }); c.restore();
  } },
  bunny: { name: '玉兔耳', price: 420, draw(c) {
    for (const [x, r] of [[-10, -.3], [12, .22]]) { c.save(); c.translate(x, 6); c.rotate(r); solid(c, svg('M-8,0 C-12,-20 -8,-39 0,-40 C8,-39 12,-20 8,0 Z'), '#fff', { shade: '#dcd8ea', light: '#fff', w: 2.5, s: [-2.6, -3] }); fill(c, svg('M-3.6,-6 C-6,-19 -4,-32 0,-33 C4,-32 6,-19 3.6,-6 Z'), '#ffb3c0'); c.restore(); }
  } },
  steamer: { name: '蒸笼帽', price: 480, draw(c) {
    const b = svg('M-26,-2 L-24,12 C-12,17 14,17 26,12 L28,-2 Z'); solid(c, b, lg(c, 0, -4, 0, 16, ['#ffe3a0', '#e9b358', '#c07f32']), { shade: '#a96d26', s: [-3, -2.4], w: 2.5 });
    line(c, svg('M-25,4 C-10,9.4 12,9.4 27,4'), 'rgba(110,60,20,.6)', 1.7);
    const l = svg('M-29,-1 C-26,-15 -10,-20 1,-20 C12,-20 28,-15 31,-1 C16,5 -14,5 -29,-1 Z'); solid(c, l, lg(c, -10, -20, 14, 4, ['#fff0c0', '#eebf6a', '#c98d3d']), { shade: '#b0742a', light: '#fff8dc', s: [-3, -3.4], w: 2.5 });
    inside(c, l, () => { for (let i = -4; i <= 4; i++) { line(c, P((q) => { q.moveTo(i * 9 - 14, -24); q.lineTo(i * 9 + 12, 8); q.moveTo(i * 9 + 16, -24); q.lineTo(i * 9 - 10, 8); }), 'rgba(130,75,25,.34)', 1.3); } }); line(c, l, INK, 2.5);
    solid(c, box(-6, -26, 14, 8, 3.4), '#e0452f', { shade: '#a42a1c', light: '#ff9a80', w: 2.2, s: [-1.4, -2], l: [1, 1.2] });
  } },
  tiger: { name: '虎头帽', price: 560, draw(c) {
    for (const x of [-20, 23]) { solid(c, oval(x, -7, 9), '#ff9a2e', { shade: '#dd6d12', light: '#ffc97a', w: 2.4, s: [-1.8, -2] }); fill(c, oval(x, -6, 4.2), '#fff1d6'); }
    const p = svg('M-29,17 C-33,-4 -18,-16 1.5,-16 C21,-16 36,-4 32,17 C28,9 22,5 14,8 C8,3 -5,3 -11,8 C-19,5 -25,9 -29,17 Z');
    solid(c, p, lg(c, 0, -16, 0, 16, ['#ffb84a', '#ff8c1e']), { shade: '#e06c10', light: '#ffdc9a', s: [-3, -3.4], w: 2.6 });
    line(c, svg('M-5,-11 H8 M-3.4,-6.8 H6.4 M-5,-2.4 H8 M1.5,-11 V-2.4'), INK, 2.6); line(c, svg('M-23,-1 L-15,-3 M-25,5 L-17,3.4 M26,-1 L18,-3 M28,5 L20,3.4'), INK, 2.4);
  } },
  ingot: { name: '元宝冠', price: 720, draw(c) {
    const p = svg('M-25,-9 C-20,-3 -14,-5 -9,-9 C-7,-20 11,-20 13,-9 C18,-5 24,-3 29,-9 C31,6 20,14 2,14 C-16,14 -27,6 -25,-9 Z');
    solid(c, p, lg(c, 0, -18, 0, 14, ['#fff3a8', '#ffcf3e', '#f0a020']), { shade: '#cf7f12', light: '#fffbd8', s: [-3, -3.4], w: 2.6 }); line(c, svg('M-9,-9 C-4,-4 8,-4 13,-9'), '#c47a14', 2);
    solid(c, oval(2, 5, 4.4), '#e0452f', { light: '#ffb09c', w: 1.8, l: [1.2, 1.2] });
  } },
  lion: { name: '醒狮头', price: 960, draw(c) {
    for (const [x, col] of [[-26, '#2f9e7e'], [29, '#2f9e7e']]) solid(c, svg(`M${x},4 C${x - 9},-6 ${x - 5},-17 ${x},-19 C${x + 6},-16 ${x + 9},-6 ${x},4 Z`), col, { shade: '#1c6e56', light: '#86dcc2', w: 2.3, s: [-1.8, -2] });
    const p = svg('M-31,15 C-34,-10 -18,-25 1.5,-25 C22,-25 37,-10 34,15 C22,8 -18,8 -31,15 Z'); solid(c, p, lg(c, 0, -25, 0, 14, ['#ff6b4a', '#dc3323']), { shade: '#a5211a', light: '#ffa58a', s: [-3.4, -4], w: 2.6 });
    const f = P((q) => { q.moveTo(-31, 15); for (let i = 0; i < 9; i++) { const x = -31 + i * 7.3; q.quadraticCurveTo(x + 1, 21 - Math.abs(i - 4) * .3, x + 3.6, 11); q.quadraticCurveTo(x + 6, 21, x + 7.3, 12); } q.quadraticCurveTo(1.5, 1, -31, 15); }); solid(c, f, '#fff8e6', { shade: '#e6cfa0', w: 2 });
    for (const [x, d] of [[-11, -1], [14, 1]]) { solid(c, oval(x, -5, 7.6), '#fff', { w: 2.2 }); fill(c, oval(x + 1, -4, 3.6), '#24110a'); fill(c, oval(x - .6, -6, 1.3), '#fff'); line(c, P((q) => { q.moveTo(x - 7.4 * d * -1, -15); q.quadraticCurveTo(x, -18.6, x + 8 * d, -12.6); }), '#ffcf57', 3.4); }
    solid(c, oval(1.5, -20, 6.4), '#ffcf57', { shade: '#dd9a28', light: '#fff2b0', w: 2.2, s: [-1.8, -2], l: [1.4, 1.4] }); for (const x of [-7, 10]) solid(c, oval(x, -29, 5), x < 0 ? '#8fd8f5' : '#ff9ab4', { light: '#fff', w: 2, l: [1.3, 1.3] });
  } },
};
