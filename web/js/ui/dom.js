// 极小的 DOM 工具：h() 建节点，cvs() 建高清小画布，toast() 提示。
import { ico, ITEM_ART, drawCoin, drawStamp } from '../art/icons.js';
import { drawPortrait, drawUnit, drawWeapon, drawProj } from '../art/rig.js';
import { HATS } from '../art/hats.js';
import { sfx } from '../core/audio.js';

export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ');
  if (props) for (const k in props) { const v = props[k]; if (v === undefined || v === null || v === false) continue; if (k === 'html') e.innerHTML = v; else if (k === 'on') for (const t in v) e.addEventListener(t, v[t]); else if (k === 'style' && typeof v === 'object') for (const s in v) e.style.setProperty(s, v[s]); else if (k === 'class') e.className += ' ' + v; else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat(3)) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); return e;
}
export const icon = (n, s) => { const t = document.createElement('template'); t.innerHTML = ico(n, s); return t.content.firstChild; };
export function cvs(w, hh, draw, k) {
  const d = k || Math.max(2, Math.min(3, window.devicePixelRatio || 1)), c = document.createElement('canvas'); c.width = w * d; c.height = hh * d; c.style.width = w + 'px'; c.style.height = hh + 'px'; const g = c.getContext('2d'); g.scale(d, d); draw?.(g); c.redraw = (f) => { g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, hh); f(g); }; return c;
}
export const portrait = (look, size, mood) => cvs(size, size, (c) => drawPortrait(c, look, size, mood));
export const itemIcon = (id, size) => cvs(size, size, (c) => { c.translate(size / 2, size / 2); c.scale(size / 50, size / 50); ITEM_ART[id](c); });
export const weaponIcon = (id, w, hh = w * .7) => cvs(w, hh, (c) => { c.translate(w * .4, hh * .58); const k = w / 104; c.scale(k, k); c.rotate(-.3); drawWeapon(c, id); });
export const hatIcon = (id, size) => cvs(size, size, (c) => { c.translate(size / 2, size * .62); c.scale(size / 92, size / 92); if (id === 'none') { c.strokeStyle = 'rgba(120,70,40,.55)'; c.lineWidth = 6; c.beginPath(); c.arc(0, -8, 24, 0, 7); c.moveTo(-17, 9); c.lineTo(17, -25); c.stroke(); } else { if (HATS[id].face) c.scale(1.7, 1.7); HATS[id].draw(c); } });
export const figure = (look, w, hh, pose = {}, k = 1) => cvs(w, hh, (c) => { c.translate(w / 2, hh - 8); c.scale(k, k); drawUnit(c, look, { t: 1.2, aim: .6, ...pose }); });
export const coin = (s = 18) => cvs(s, s, (c) => { c.translate(s / 2, s / 2); drawCoin(c, s * .43); });
export const stamp = (s, on, ch) => cvs(s, s, (c) => { c.translate(s / 2, s / 2); drawStamp(c, s * .37, on, ch); });
export { drawUnit, drawProj, drawPortrait };

export function btn(label, fn, cls = '', o = {}) { return h('button.btn' + (cls ? '.' + cls.replace(/ /g, '.') : ''), { type: 'button', disabled: o.disabled, title: o.title, 'aria-label': o.aria, on: { click: (e) => { sfx(o.sfx || 'click'); fn?.(e); } } }, o.icon && icon(o.icon, o.is || 20), label); }
export const iconBtn = (name, aria, fn, cls = '') => h('button.ibtn' + (cls ? '.' + cls : ''), { type: 'button', 'aria-label': aria, title: aria, on: { click: (e) => { sfx('click'); fn?.(e); } } }, icon(name));
// 平台的分享入口：标签由页面运行环境接管，能分享时才显示；自己架服务器时一直隐藏
export const shareTag = (b) => h('claude-share', { hidden: true }, b);

let toastT;
export function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
