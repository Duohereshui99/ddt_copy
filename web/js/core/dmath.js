// 确定性数学库：只用四则运算与 Math.sqrt / Math.floor，
// 保证不同浏览器算出逐位一致的弹道（联机时双方各自模拟，结果必须相同）。
export const PI = 3.141592653589793;
export const TAU = PI * 2;
export const HALF = PI / 2;
export const DEG = PI / 180;

export function dsin(x) {
  x -= Math.floor((x + PI) / TAU) * TAU;
  if (x > HALF) x = PI - x;
  else if (x < -HALF) x = -PI - x;
  const q = x * x;
  return x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 + q * (-1 / 39916800 + q / 6227020800))))));
}
export const dcos = (x) => dsin(x + HALF);

function atanSmall(x) {
  const q = x * x;
  return x * (1 + q * (-1 / 3 + q * (1 / 5 + q * (-1 / 7 + q * (1 / 9 + q * (-1 / 11 + q * (1 / 13 - q / 15)))))));
}
const SQ3 = 1.7320508075688772;
export function datan(x) {
  if (x < 0) return -datan(-x);
  if (x > 1) return HALF - datan(1 / x);
  if (x > 0.2679491924311227) return PI / 6 + atanSmall((x * SQ3 - 1) / (SQ3 + x));
  return atanSmall(x);
}
export function datan2(y, x) {
  if (x > 0) return datan(y / x);
  if (x < 0) return y >= 0 ? datan(y / x) + PI : datan(y / x) - PI;
  return y > 0 ? HALF : y < 0 ? -HALF : 0;
}

export const len = (x, y) => Math.sqrt(x * x + y * y);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;

// mulberry32：整数运算，跨平台一致
export function makeRng(seed) {
  let s = seed >>> 0;
  const f = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.save = () => s;
  f.load = (v) => { s = v | 0; };
  return f;
}
