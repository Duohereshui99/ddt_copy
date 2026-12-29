// 键盘 / 鼠标 / 触屏 → 对战指令。所有指令都经过 ctl，联机时也由它记录。
export class Input {
  constructor(session) {
    this.s = session; this.k = {}; this.walkT = 0; this.dir = 0; this.aimD = 0; this.aimT = 0; this.ptr = new Map(); this.off = [];
    const on = (t, e, f, o) => { t.addEventListener(e, f, o); this.off.push(() => t.removeEventListener(e, f, o)); };
    on(window, 'keydown', (e) => this.down(e)); on(window, 'keyup', (e) => this.up(e)); on(window, 'blur', () => this.reset());
    const cv = session.view.cv;
    on(cv, 'pointerdown', (e) => { cv.setPointerCapture(e.pointerId); this.ptr.set(e.pointerId, [e.clientX, e.clientY]); session.view.drag = 1; cv.classList.add('grab'); });
    on(cv, 'pointermove', (e) => { const p = this.ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (this.ptr.size === 1) { session.view.pan(dx, dy); } else if (this.ptr.size === 2) { const o = [...this.ptr].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (d0 > 10) session.view.zoomBy(d1 / d0); session.view.pan(dx / 2, dy / 2); } p[0] = e.clientX; p[1] = e.clientY; });
    for (const t of ['pointerup', 'pointercancel']) on(cv, t, (e) => { this.ptr.delete(e.pointerId); if (!this.ptr.size) { session.view.drag = 0; cv.classList.remove('grab'); } });
    on(cv, 'wheel', (e) => { e.preventDefault(); session.view.zoomBy(Math.exp(-e.deltaY * .0012)); }, { passive: false }); on(cv, 'dblclick', () => session.view.center());
  }
  reset() { this.k = {}; this.dir = 0; this.aimD = 0; this.s.cmd.move(0); this.s.cmd.aim(0); if (this.spc) { this.spc = 0; this.s.cmd.release(); } }
  key(e) { const c = e.code; return c === 'ArrowLeft' || c === 'KeyA' ? 'L' : c === 'ArrowRight' || c === 'KeyD' ? 'R' : c === 'ArrowUp' || c === 'KeyW' ? 'U' : c === 'ArrowDown' || c === 'KeyS' ? 'D' : c === 'Space' ? 'F' : c === 'KeyQ' || c === 'KeyR' || c === 'KeyB' ? 'Q' : c === 'KeyP' ? 'P' : c === 'KeyC' ? 'C' : c === 'Escape' ? 'E' : /^(Digit|Numpad)[1-9]$/.test(c) ? c.slice(-1) : ''; }
  down(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || this.s.dead) return; if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return; const k = this.key(e); if (!k) return;
    if (this.s.modal) { if (k === 'E') { e.preventDefault(); this.s.closeModal(); } return; } // 弹窗开着时把按键还给弹窗
    e.preventDefault(); if (e.repeat || this.k[k]) return; this.k[k] = 1; const c = this.s.cmd;
    if (k === 'L') c.move(-1); else if (k === 'R') c.move(1); else if (k === 'U') c.aim(1); else if (k === 'D') c.aim(-1); else if (k === 'F') { this.spc = 1; document.activeElement?.blur?.(); c.charge(); } else if (k === 'Q') c.ult(); else if (k === 'P') c.pass(); else if (k === 'C') this.s.view.center(); else if (k === 'E') this.s.menu(); else c.slot(+k - 1);
  }
  up(e) {
    const k = this.key(e); if (!k) return; this.k[k] = 0; const c = this.s.cmd; if (this.s.modal) return;
    if (k === 'L' || k === 'R') c.move(this.k.L ? -1 : this.k.R ? 1 : 0); else if (k === 'U' || k === 'D') c.aim(this.k.U ? 1 : this.k.D ? -1 : 0); else if (k === 'F') { this.spc = 0; c.release(); }
  }
  dispose() { for (const f of this.off) f(); }
}
