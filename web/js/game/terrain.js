// 地形遮罩：0 空气 / 1 可破坏 / 2 硬物（瓷盘、钢板，炸不动）。光栅化全用四则运算，保证各端一致。
import { len } from '../core/dmath.js';

export class Terrain {
  constructor(w, h) { this.w = w; this.h = h; this.m = new Uint8Array(w * h); }

  at(x, y) { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.m[y * this.w + x]; }

  // pts: 扁平数组 [x0,y0,x1,y1,…]，奇偶填充
  fillPoly(pts, v = 1) {
    const { w, h, m } = this, n = pts.length / 2;
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < n; i++) { const y = pts[i * 2 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(h - 1, Math.ceil(y1));
    const xs = [];
    for (let y = y0; y <= y1; y++) {
      const cy = y + 0.5; xs.length = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const ay = pts[j * 2 + 1], by = pts[i * 2 + 1];
        if ((ay <= cy) !== (by <= cy)) xs.push(pts[j * 2] + (cy - ay) / (by - ay) * (pts[i * 2] - pts[j * 2]));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const a = Math.max(0, Math.ceil(xs[k] - 0.5)), b = Math.min(w - 1, Math.floor(xs[k + 1] - 0.5));
        for (let x = a, o = y * w; x <= b; x++) m[o + x] = v;
      }
    }
  }

  carve(cx, cy, r) {
    const { w, h, m } = this; let n = 0;
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(h - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - cy, q = r * r - dy * dy; if (q <= 0) continue;
      const s = Math.sqrt(q), a = Math.max(0, Math.ceil(cx - s - 0.5)), b = Math.min(w - 1, Math.floor(cx + s - 0.5));
      for (let x = a, o = y * w; x <= b; x++) if (m[o + x] === 1) { m[o + x] = 0; n++; }
    }
    return n;
  }

  // 从 y 往下找第一处可站立的表面；找不到返回 -1
  surface(x, y, maxY = this.h) {
    x = Math.floor(x); if (x < 0 || x >= this.w) return -1;
    const { w, m } = this; y = Math.max(0, Math.floor(y));
    for (let o = y * w + x; y < maxY; y++, o += w) if (m[o]) return y;
    return -1;
  }

  // 脚下附近的表面：允许向上爬 up 像素、向下贴 down 像素。返回表面 y，或 null（悬空）/ -1（被墙挡住）
  foot(x, y, up, down) {
    x = Math.floor(x); y = Math.floor(y);
    if (this.at(x, y - up - 1) && this.at(x, y - up)) return -1;
    for (let k = y - up; k <= y + down; k++) if (this.at(x, k)) return k;
    return null;
  }

  // 碰撞点法线（指向空气一侧）
  normal(x, y, r = 7) {
    let nx = 0, ny = 0;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r && this.at(x + i, y + j)) { nx -= i; ny -= j; }
    const l = len(nx, ny); return l ? [nx / l, ny / l] : [0, -1];
  }

  hashCode() { let h = 2166136261; const { m } = this; for (let i = 0; i < m.length; i += 7) h = Math.imul(h ^ m[i], 16777619); return h >>> 0; }
}
