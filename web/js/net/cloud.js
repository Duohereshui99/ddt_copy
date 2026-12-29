// 云存档：只在提供 user / db 的页面环境里启用；读到可信的结果之前绝不写，写不进去就安静地只用本机存档。
import { store } from '../core/store.js';
const wait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
export async function connectCloud(app) {
  const use = window.claude?.use; if (!use) return; import('../ui/online.js').then((m) => m.warm()).catch(() => {});
  const [user, db] = await Promise.all([use('user').catch(() => null), use('db').catch(() => null)]); if (!user || !db) return; let id; try { id = await wait(user.id(), 15000); } catch { return; } if (!id) return;
  const doc = db.doc(`data/users/${id}/save`); let snap; try { snap = await wait(doc.get(), 15000); } catch { return; } if (!snap || snap.metadata?.fromCache) return;
  if (snap.exists) { const ch = store.absorb(snap.data()); if (ch) { try { localStorage.setItem('kailong.save.v1', JSON.stringify(store.s)); } catch { } app.applySettings(); if (!app.ses && !app.modal && app.page === 'home') app.go('home'); } }
  let T = 0, busy = false, again = false, bad = 0; const push = async () => { if (busy) { again = true; return; } busy = true; try { await wait(doc.set(JSON.parse(JSON.stringify(store.s))), 15000); bad = 0; } catch { if (++bad >= 3) store.remote = null; } busy = false; if (again) { again = false; later(); } }, later = () => { clearTimeout(T); T = setTimeout(push, 1800); };
  store.remote = later; if (!snap.exists ? store.s.t : JSON.stringify(snap.data()) !== JSON.stringify(store.s)) later(); document.addEventListener('visibilitychange', () => { if (document.hidden && T) { clearTimeout(T); T = 0; push(); } });
}
