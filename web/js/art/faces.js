// 表情：眼、眉、嘴独立绘制，按心情组合。坐标以脸部中心为原点，朝右。
import { INK, P, oval, svg, fill, line, inside, lg } from './draw.js';

const EYE = '#3b1c12';

function eyeOpen(c, x, y, s, o) {
  const rx = 4.5 * s, ry = 6.3 * s;
  const e = oval(x, y, rx, ry);
  fill(c, e, lg(c, x, y - ry, x, y + ry, [o.iris0 || EYE, o.iris0 || EYE, o.iris || '#8a4a2a']));
  const lx = (o.look?.[0] || 0) * 0.9, ly = (o.look?.[1] || 0) * 0.9;
  fill(c, oval(x - 1.3 * s + lx, y - 2.5 * s + ly, 1.9 * s, 2.1 * s), '#fff');
  fill(c, oval(x + 1.6 * s + lx * 0.6, y + 2.6 * s + ly * 0.6, 0.95 * s), 'rgba(255,255,255,.9)');
  if (o.lash) {
    const d = o.lash;
    line(c, P((p) => {
      p.moveTo(x - rx * 0.9, y - ry * 0.75); p.quadraticCurveTo(x, y - ry * 1.32, x + rx * 1.05, y - ry * 0.62);
      p.moveTo(x + d * rx * 0.9, y - ry * 0.72); p.lineTo(x + d * rx * 1.75, y - ry * 1.12);
    }), EYE, 1.8 * s);
  }
}

export function face(c, m = {}, o = {}) {
  const s = o.s || 1, gap = (o.gap || 9.4) * s, ey = -1.5 * s, eye = m.eye || 'open';
  const L = -gap, R = gap;
  // 腮红
  if (o.blush !== null) {
    c.globalAlpha = m.eye === 'hurt' ? 0.75 : 0.55;
    fill(c, oval(L - 5.2 * s, 7.4 * s, 4.4 * s, 2.7 * s), o.blush || '#ff8f7a');
    fill(c, oval(R + 5.2 * s, 7.4 * s, 4.4 * s, 2.7 * s), o.blush || '#ff8f7a');
    c.globalAlpha = 1;
  }
  const w = 2.5 * s, ink = o.lineInk || EYE;
  for (const [x, d] of [[L, -1], [R, 1]]) {
    if (eye === 'open' || eye === 'angry' || eye === 'half' || eye === 'cry') {
      if (eye === 'half' || eye === 'angry') {
        // 眼皮压住上缘
        const lid = eye === 'half' ? 0.34 : 0.26, tilt = eye === 'angry' ? d * 0.36 : 0;
        c.save();
        c.translate(x, ey - 6.3 * s + 12.6 * s * lid); c.rotate(tilt);
        const clip = P((p) => p.rect(-20, 0, 40, 40));
        c.clip(clip); c.rotate(-tilt); c.translate(-x, -(ey - 6.3 * s + 12.6 * s * lid));
        eyeOpen(c, x, ey, s, { ...o, look: m.look, lash: 0 });
        c.restore();
        c.save(); c.translate(x, ey - 6.3 * s + 12.6 * s * lid); c.rotate(tilt);
        line(c, P((p) => { p.moveTo(-5.2 * s, 0); p.lineTo(5.2 * s, 0); }), ink, w); c.restore();
      } else eyeOpen(c, x, ey, s, { ...o, look: m.look, lash: o.lash ? d : 0 });
      if (eye === 'cry') { fill(c, oval(x + d * 2 * s, ey + 9 * s, 2.4 * s, 3.4 * s), '#8fd8f5'); }
    } else if (eye === 'blink') {
      line(c, P((p) => { p.moveTo(x - 4.6 * s, ey + 1); p.quadraticCurveTo(x, ey + 3.8 * s, x + 4.6 * s, ey + 1); }), ink, w);
    } else if (eye === 'happy') {
      line(c, P((p) => { p.moveTo(x - 4.8 * s, ey + 2.4 * s); p.quadraticCurveTo(x, ey - 5.4 * s, x + 4.8 * s, ey + 2.4 * s); }), ink, w * 1.1);
    } else if (eye === 'hurt') {
      line(c, P((p) => { p.moveTo(x + d * 4.4 * s, ey - 4 * s); p.lineTo(x - d * 3.6 * s, ey); p.lineTo(x + d * 4.4 * s, ey + 4 * s); }), ink, w * 1.1);
    } else if (eye === 'dizzy') {
      line(c, P((p) => {
        for (let i = 0; i <= 26; i++) {
          const a = i * 0.52 + (m.t || 0) * 6, r = i * 0.21 * s;
          const px = x + Math.cos(a) * r, py = ey + Math.sin(a) * r; i ? p.lineTo(px, py) : p.moveTo(px, py);
        }
      }), ink, w * 0.75);
    }
  }
  // 眉
  const brow = m.brow ?? (eye === 'angry' ? 1 : 0);
  if (o.brow !== 0 && eye !== 'dizzy') {
    const by = ey - (eye === 'happy' ? 10 : 10.6) * s, bw = (o.brow || 1) * 2.4 * s;
    for (const [x, d] of [[L, -1], [R, 1]]) {
      line(c, P((p) => {
        p.moveTo(x - d * 4 * s, by + brow * 3.4 * s); p.quadraticCurveTo(x + d * 0.6 * s, by - 1.6 * s + brow * s, x + d * 5 * s, by - brow * 1.6 * s + (1 - Math.abs(brow)) * 1.2 * s);
      }), o.browInk || ink, bw);
    }
  }
  // 嘴
  const my = 9.6 * s, mouth = m.mouth || 'smile';
  if (mouth === 'smile') line(c, P((p) => { p.moveTo(-3.6 * s, my - 1); p.quadraticCurveTo(0, my + 3.4 * s, 3.6 * s, my - 1); }), ink, 2.1 * s);
  else if (mouth === 'cat') line(c, P((p) => { p.moveTo(-5 * s, my - 1.2); p.quadraticCurveTo(-2.6 * s, my + 3.2 * s, 0, my - .6); p.quadraticCurveTo(2.6 * s, my + 3.2 * s, 5 * s, my - 1.2); }), ink, 2 * s);
  else if (mouth === 'frown') line(c, P((p) => { p.moveTo(-3.8 * s, my + 2.4); p.quadraticCurveTo(0, my - 2.6 * s, 3.8 * s, my + 2.4); }), ink, 2.1 * s);
  else if (mouth === 'wave') line(c, P((p) => { p.moveTo(-5.4 * s, my); p.quadraticCurveTo(-3.6 * s, my - 3 * s, -1.8 * s, my); p.quadraticCurveTo(0, my + 3 * s, 1.8 * s, my); p.quadraticCurveTo(3.6 * s, my - 3 * s, 5.4 * s, my); }), ink, 2 * s);
  else if (mouth === 'o') { const e = oval(0, my + 1, 2.6 * s, 3.2 * s); fill(c, e, '#8c2f22'); line(c, e, ink, 1.6 * s); }
  else if (mouth === 'open') {
    const e = svg(`M${-5.6 * s},${my - 2.6 * s} Q0,${my - 1.2 * s} ${5.6 * s},${my - 2.6 * s} Q${5.2 * s},${my + 6 * s} 0,${my + 6.2 * s} Q${-5.2 * s},${my + 6 * s} ${-5.6 * s},${my - 2.6 * s} Z`);
    fill(c, e, '#8c2f22'); inside(c, e, () => fill(c, oval(0, my + 6.4 * s, 4 * s, 3.4 * s), '#f27a6c')); line(c, e, ink, 1.8 * s);
  } else if (mouth === 'grit') {
    const e = P((p) => p.roundRect(-5.6 * s, my - 2.6 * s, 11.2 * s, 5.8 * s, 2.4 * s));
    fill(c, e, '#fff8ea'); line(c, P((p) => { for (const x of [-2.6, 0, 2.6]) { p.moveTo(x * s, my - 2 * s); p.lineTo(x * s, my + 2.8 * s); } p.moveTo(-5 * s, my + .3 * s); p.lineTo(5 * s, my + .3 * s); }), ink, 0.9 * s); line(c, e, ink, 1.8 * s);
  } else if (mouth === 'fang') {
    line(c, P((p) => { p.moveTo(-5 * s, my); p.quadraticCurveTo(0, my + 2 * s, 5 * s, my - 1); }), ink, 2 * s);
    const e = svg(`M${1 * s},${my + .7 * s} L${4.4 * s},${my} L${3 * s},${my + 4 * s} Z`); fill(c, e, '#fff8ea'); line(c, e, ink, 1.2 * s);
  }
}

// 心情 → 表情
export const MOODS = {
  idle: { eye: 'open', mouth: 'smile' },
  aim: { eye: 'angry', mouth: 'smile', brow: 0.8 },
  strain: { eye: 'angry', mouth: 'grit', brow: 1 },
  fire: { eye: 'open', mouth: 'open', brow: 0.6 },
  hurt: { eye: 'hurt', mouth: 'wave', brow: -0.6 },
  happy: { eye: 'happy', mouth: 'open', brow: -0.2 },
  sad: { eye: 'cry', mouth: 'frown', brow: -1 },
  dizzy: { eye: 'dizzy', mouth: 'wave' },
  smug: { eye: 'half', mouth: 'cat' },
  shock: { eye: 'open', mouth: 'o', brow: -0.8 },
  evil: { eye: 'angry', mouth: 'fang', brow: 1 },
};
export { INK };
