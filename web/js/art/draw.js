import { covered } from '../core/glyphs.js';
// 画笔库：统一光源（左上）、统一茶褐描边，所有图形都走"底色 + 暗面 + 亮边 + 描边"四步。
export const INK = '#4a281b';
export const TAU = Math.PI * 2;

export const P = (fn) => { const p = new Path2D(); fn(p); return p; };
export const oval = (x, y, rx, ry = rx, rot = 0) => P((p) => p.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU));
export const box = (x, y, w, h, r = 0) => P((p) => p.roundRect(x, y, w, h, r));
export const svg = (d) => new Path2D(d);
export const poly = (pts, close = true) => P((p) => {
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
  if (close) p.closePath();
});
// 经过各点的平滑闭合曲线
export const blob = (pts, k = 0.5) => P((p) => {
  const n = pts.length, g = (i) => pts[(i + n) % n];
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), m = k / 3 * 2;
    p.bezierCurveTo(b[0] + (c[0] - a[0]) * m / 2, b[1] + (c[1] - a[1]) * m / 2, c[0] - (d[0] - b[0]) * m / 2, c[1] - (d[1] - b[1]) * m / 2, c[0], c[1]);
  }
  p.closePath();
});

export function fill(c, p, f) { c.fillStyle = f; c.fill(p); }
export function line(c, p, s = INK, w = 2.2) {
  c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(p);
}
export function inside(c, p, fn) { c.save(); c.clip(p); fn(c); c.restore(); }
export function rg(c, x, y, r, stops, fx = x, fy = y, r0 = 0) {
  const g = c.createRadialGradient(fx, fy, r0, x, y, r);
  stops.forEach((s, i) => Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s));
  return g;
}
export function lg(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((s, i) => Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s));
  return g;
}

// 图形减去"平移后的自己" = 月牙形的明暗面
function crescent(c, p, dx, dy, color) {
  const q = new Path2D();
  q.rect(-2000, -2000, 4000, 4000);
  q.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy]));
  c.fillStyle = color; c.fill(q, 'evenodd');
}
// 贴纸式着色：base 底色，shade 右下暗面，light 左上亮边
export function solid(c, p, base, o = {}) {
  const { shade, light, ink = INK, w = 2.2, s = [-3.4, -4], l = [2.2, 2.4] } = o;
  fill(c, p, base);
  if (shade || light || o.deco) inside(c, p, () => {
    if (o.deco) o.deco(c);
    if (shade) crescent(c, p, s[0], s[1], shade);
    if (light) crescent(c, p, l[0], l[1], light);
  });
  if (ink) line(c, p, ink, w);
}

export function makeCanvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h));
  return cv;
}
// 把矢量部件烘焙成位图：x0,y0 为左上角的局部坐标，k 为超采样倍数
export function bake(x0, y0, w, h, fn, k = 4) {
  const img = makeCanvas(w * k, h * k), c = img.getContext('2d');
  c.scale(k, k); c.translate(-x0, -y0);
  fn(c);
  return { img, x0, y0, w, h };
}
export const put = (c, s, x = 0, y = 0) => c.drawImage(s.img, s.x0 + x, s.y0 + y, s.w, s.h);

export function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
export function srand(seed) {
  let s = seed >>> 0 || 1;
  const f = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.pick = (a) => a[Math.floor(f() * a.length)];
  return f;
}

// 带粗描边的美术字
export const FONT = '"Kailong","WDXL Lubrifont SC","PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';
const SYS = '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';
export function label(c, text, x, y, size, fillStyle, o = {}) {
  const { ink = INK, w = size * 0.2, align = 'center', base = 'middle', drop = 0 } = o;
  c.font = covered(text) ? `${size}px ${FONT}` : `700 ${size * .94}px ${SYS}`; c.textAlign = align; c.textBaseline = base; c.lineJoin = 'round';
  if (drop) { c.strokeStyle = ink; c.lineWidth = w; c.strokeText(text, x, y + drop); }
  if (w) { c.strokeStyle = ink; c.lineWidth = w; c.strokeText(text, x, y); }
  c.fillStyle = fillStyle; c.fillText(text, x, y);
}
