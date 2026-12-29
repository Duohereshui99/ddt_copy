// 地图：由若干"食物构件"拼成。每个构件都是多边形（模拟用），附带绘制参数（画面用）。
import { dsin, dcos, PI } from '../core/dmath.js';
import { Terrain } from './terrain.js';

// 过控制点的 Catmull-Rom，按 step 采样
function curve(pts, step = 4) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(1, Math.round((c[0] - b[0]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const y = 0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3);
      out.push([b[0] + (c[0] - b[0]) * t, y]);
    }
  }
  out.push(pts[pts.length - 1].slice()); return out;
}

// 千层糕浮岛
export function cake(top, o = {}) {
  const { depth = 300, seed = 1, cap = 46, drop = 34, deep = 0 } = o;
  const t = curve(top), x0 = t[0][0], x1 = t[t.length - 1][0], w = x1 - x0;
  for (const p of t) {
    const s = Math.min(p[0] - x0, x1 - p[0]); if (s < cap) { const q = 1 - s / cap; p[1] += drop * q * q; }
    p[1] += dsin(p[0] * 0.031 + seed * 1.7) * 2.4 + dsin(p[0] * 0.083 + seed) * 1.1;
  }
  const poly = []; for (const p of t) poly.push(p[0], p[1]);
  const ya = t[0][1], yb = t[t.length - 1][1];
  for (let i = t.length - 2; i > 0; i--) {
    const u = (t[i][0] - x0) / w, v = 2 * u - 1, e = 1 - v * v, side = ya + (yb - ya) * u;
    const lump = dsin(u * 9 + seed * 2.3) * 0.07 + dsin(u * 21 + seed) * 0.035;
    const y = side + depth * (Math.sqrt(e) * 0.55 + e * 0.45 + lump * e);
    poly.push(t[i][0], deep ? 4000 : Math.max(t[i][1] + 26, y));
  }
  return { kind: 'cake', poly, topN: t.length, seed, hard: 0 };
}
const rrect = (x, y, w, h, r) => {
  const p = []; const arc = (cx, cy, a) => { for (let i = 0; i <= 6; i++) { const t = a + i / 6 * PI / 2; p.push(cx + dcos(t) * r, cy + dsin(t) * r); } };
  arc(x + w - r, y + r, -PI / 2); arc(x + w - r, y + h - r, 0); arc(x + r, y + h - r, PI / 2); arc(x + r, y + r, PI); return p;
};
// 竹蒸笼：n 层，x 为中心，y 为底
export const steamer = (x, y, w, n = 1) => ({ kind: 'steamer', x, y, w, n, hard: 0, poly: rrect(x - w / 2, y - n * 46 - 8, w, n * 46 + 8, 9) });
// 青花瓷盘（炸不动）
export const plate = (x, y, w) => ({ kind: 'plate', x, y, w, hard: 1, poly: [x - w / 2, y - 5, x - w / 2 + 14, y, x + w / 2 - 14, y, x + w / 2, y - 5, x + w * 0.4, y + 15, x + w * 0.24, y + 24, x - w * 0.24, y + 24, x - w * 0.4, y + 15] });
// 筷子
export const stick = (x0, y0, x1, y1, th = 20) => ({ kind: 'stick', x0, y0, x1, y1, th, hard: 0, poly: [x0, y0 - th / 2, x1, y1 - th * 0.32, x1 + 8, y1, x1, y1 + th * 0.32, x0, y0 + th / 2] });
// 大碗：可以躲在里面
export function bowl(x, y, w, h) {
  const p = [], n = 28, r = w / 2, t = 15;
  for (let i = 0; i <= n; i++) { const a = PI * i / n; p.push(x + dcos(a) * r, y + dsin(a) * h); }
  for (let i = n; i >= 0; i--) { const a = PI * i / n; p.push(x + dcos(a) * (r - t), y + dsin(a) * (h - t - 5)); }
  return { kind: 'bowl', x, y, w, h, hard: 1, poly: p };
}
// 钢板台面 / 冷库层架（炸不动）
export const steel = (x, y, w, h = 30, style = 'steel') => ({ kind: style, x, y, w, h, hard: 1, poly: rrect(x, y, w, h, 7) });

export const MAPS = {
  pier: { name: '晨雾码头', theme: 'dawn', w: 2100, h: 1240,
    prims: () => [cake([[110, 850], [260, 806], [470, 792], [700, 762], [880, 690], [1050, 654], [1220, 690], [1400, 762], [1630, 792], [1840, 806], [1990, 850]], { depth: 330, seed: 3 }), steamer(1050, 662, 124, 1), plate(560, 560, 190), plate(1540, 560, 190)],
    A: [380, 250, 620, 780], B: [1720, 1850, 1480, 1320],
    deco: [['post', 170], ['post', 1930], ['steam3', 480], ['crate', 860], ['crate', 1262], ['steam3', 1650], ['flag', 1050]] },
  bridge: { name: '筷子桥', theme: 'dawn', w: 2200, h: 1240,
    prims: () => [cake([[90, 830], [240, 770], [430, 742], [620, 760], [780, 726], [890, 742]], { depth: 380, seed: 5 }), cake([[1310, 742], [1420, 726], [1580, 760], [1770, 742], [1960, 770], [2110, 830]], { depth: 380, seed: 8 }), stick(850, 736, 1380, 736, 24), stick(1350, 764, 822, 764, 20), plate(1100, 520, 230), steamer(250, 782, 120, 2), steamer(1950, 782, 120, 2)],
    A: [560, 400, 760, 1050], B: [1640, 1800, 1440, 1150],
    deco: [['post', 660], ['post', 1530], ['tree', 380], ['tree', 1830], ['crate', 520], ['crate', 1690]] },
  terrace: { name: '茶山梯田', theme: 'tea', w: 2260, h: 1320,
    prims: () => [cake([[90, 1000], [180, 960], [420, 952], [470, 900], [500, 866], [780, 856], [820, 800], [850, 766], [1130, 756], [1170, 700], [1200, 664], [1500, 654], [1545, 600], [1575, 566], [1900, 556], [2060, 580], [2170, 640]], { depth: 330, seed: 11 }), plate(360, 690, 200), plate(1010, 520, 200)],
    A: [260, 380, 640, 560], B: [1840, 1980, 1690, 1360],
    deco: [['bush', 320], ['bush', 590], ['bush', 720], ['bush', 960], ['hut', 1290], ['bush', 1070], ['bush', 1430], ['tree', 2060], ['bush', 1760], ['post', 170]] },
  cloudtea: { name: '云中茶园', theme: 'tea', w: 2460, h: 1360,
    prims: () => [cake([[70, 980], [210, 930], [370, 918], [540, 960]], { depth: 210, seed: 2 }), cake([[620, 800], [760, 752], [900, 750], [1010, 800]], { depth: 190, seed: 4 }), cake([[1070, 640], [1190, 596], [1300, 596], [1410, 640]], { depth: 190, seed: 6 }), cake([[1470, 800], [1590, 750], [1720, 752], [1850, 800]], { depth: 190, seed: 7 }), cake([[1930, 960], [2100, 918], [2260, 930], [2400, 980]], { depth: 210, seed: 9 }), bowl(1230, 960, 250, 104), plate(400, 640, 160), plate(2070, 640, 160)],
    A: [300, 820, 430, 180], B: [2160, 1650, 2030, 2290],
    deco: [['tree', 160], ['bush', 460], ['bush', 700], ['hut', 1240], ['bush', 1780], ['bush', 2000], ['tree', 2320]] },
  stove: { name: '炒茶灶', theme: 'tea', w: 2100, h: 1300, boss: 1,
    prims: () => [cake([[80, 930], [230, 890], [450, 880], [640, 830], [860, 822], [1080, 870], [1240, 880]], { depth: 320, seed: 13 }), cake([[1220, 890], [1420, 862], [1700, 850], [1960, 880], [2040, 920]], { depth: 300, seed: 17 }), steel(1480, 836, 440, 40, 'stove'), plate(560, 620, 210), plate(1120, 560, 180)],
    A: [380, 250, 760, 900], B: [1700],
    deco: [['bush', 330], ['steam3', 690], ['bush', 960], ['tree', 150], ['crate', 1360]] },
  peaks: { name: '糖霜双峰', theme: 'snow', w: 2260, h: 1320,
    prims: () => [cake([[80, 940], [230, 860], [400, 690], [520, 610], [640, 640], [800, 790], [980, 900], [1130, 930], [1280, 900], [1460, 790], [1620, 640], [1740, 610], [1860, 690], [2030, 860], [2180, 940]], { depth: 330, seed: 19 }), plate(1130, 640, 240)],
    A: [540, 280, 860, 1130], B: [1720, 1980, 1400, 1180],
    deco: [['pine', 180], ['pine', 330], ['pine', 740], ['snowman', 930], ['pine', 1010], ['pine', 1250], ['snowman', 1350], ['pine', 1530], ['pine', 1940], ['pine', 2080]] },
  taro: { name: '芋泥峡谷', theme: 'snow', w: 2200, h: 1340,
    prims: () => [cake([[70, 720], [200, 676], [420, 668], [620, 690], [720, 760]], { depth: 430, seed: 23 }), cake([[1480, 760], [1580, 690], [1780, 668], [2000, 676], [2130, 720]], { depth: 430, seed: 29 }), cake([[800, 1040], [930, 1000], [1100, 990], [1270, 1000], [1400, 1040]], { depth: 170, seed: 31 }), bowl(1100, 700, 300, 120), stick(690, 742, 936, 706, 18), stick(1510, 742, 1264, 706, 18)],
    A: [430, 260, 570, 960], B: [1770, 1940, 1630, 1240],
    deco: [['pine', 160], ['snowman', 330], ['pine', 520], ['pine', 1680], ['snowman', 1870], ['pine', 2050], ['pine', 1000], ['pine', 1210]] },
  volcano: { name: '红油火山', theme: 'chili', w: 2260, h: 1320,
    prims: () => [cake([[80, 960], [260, 920], [480, 900], [680, 850], [850, 720], [980, 580], [1050, 556], [1130, 640], [1210, 556], [1280, 580], [1410, 720], [1580, 850], [1780, 900], [2000, 920], [2180, 960]], { depth: 330, seed: 37 }), plate(500, 640, 200), plate(1760, 640, 200)],
    A: [420, 260, 640, 780], B: [1840, 2000, 1620, 1480],
    deco: [['chili', 340], ['chili', 560], ['rock', 720], ['rock', 1540], ['chili', 1700], ['chili', 1930], ['post', 170], ['post', 2090]] },
  kiln: { name: '炭烤悬崖', theme: 'chili', w: 2340, h: 1360,
    prims: () => [cake([[70, 900], [170, 868], [330, 868], [430, 900]], { depth: 300, seed: 41, drop: 20 }), cake([[560, 730], [650, 700], [790, 700], [880, 730]], { depth: 440, seed: 43, drop: 20 }), cake([[1010, 860], [1100, 834], [1240, 834], [1330, 860]], { depth: 320, seed: 47, drop: 20 }), cake([[1460, 730], [1550, 700], [1690, 700], [1780, 730]], { depth: 440, seed: 53, drop: 20 }), cake([[1910, 900], [2010, 868], [2170, 868], [2270, 900]], { depth: 300, seed: 59, drop: 20 }), stick(850, 724, 1050, 850, 18), stick(1490, 724, 1290, 850, 18), plate(1170, 560, 220)],
    A: [250, 720, 340, 640], B: [2090, 1620, 2180, 1700],
    deco: [['chili', 150], ['rock', 600], ['chili', 1130], ['chili', 1210], ['rock', 1740], ['chili', 2200]] },
  counter: { name: '宵夜档口', theme: 'night', w: 2200, h: 1300, boss: 1,
    prims: () => [cake([[80, 900], [240, 870], [470, 862], [700, 880], [900, 850], [1090, 862], [1230, 880]], { depth: 300, seed: 61 }), cake([[1210, 890], [1400, 866], [1700, 852], [1980, 860], [2120, 900]], { depth: 300, seed: 67 }), steel(1480, 838, 480, 40, 'steel'), plate(400, 610, 200), steamer(860, 862, 130, 1), plate(1150, 580, 190)],
    A: [380, 230, 700, 560], B: [1720],
    deco: [['stall', 560], ['lamp', 160], ['lamp', 980], ['crate', 1360], ['lamp', 2050]] },
  market: { name: '灯笼夜市', theme: 'night', w: 2300, h: 1320,
    prims: () => [cake([[70, 930], [220, 896], [500, 886], [800, 900], [1150, 884], [1500, 900], [1800, 886], [2080, 896], [2230, 930]], { depth: 320, seed: 71 }), steamer(620, 900, 170, 3), steamer(1680, 900, 170, 3), stick(700, 752, 1010, 700, 18), stick(1600, 752, 1290, 700, 18), plate(1150, 690, 320), plate(330, 640, 190), plate(1970, 640, 190)],
    A: [420, 260, 760, 330], B: [1880, 2040, 1540, 1970],
    deco: [['stall', 470], ['lamp', 160], ['lamp', 860], ['stall', 1150], ['lamp', 1440], ['stall', 1830], ['lamp', 2140]] },
  fridge: { name: '冷冻库', theme: 'ice', w: 2300, h: 1340, boss: 1,
    prims: () => [cake([[70, 960], [230, 920], [480, 912], [760, 930], [980, 900], [1160, 920], [1270, 950]], { depth: 300, seed: 73 }), cake([[1250, 960], [1450, 926], [1750, 916], [2080, 926], [2230, 960]], { depth: 300, seed: 79 }), steel(1530, 900, 500, 44, 'frozen'), steel(300, 700, 260, 24, 'frozen'), steel(760, 560, 240, 24, 'frozen'), steel(1130, 700, 200, 24, 'frozen')],
    A: [420, 240, 640, 860], B: [1790, 1440, 2130],
    deco: [['ice', 170], ['ice', 560], ['ice', 1090], ['ice', 1400], ['ice', 2150]] },
};

export function buildMap(id) {
  const M = MAPS[id], prims = M.prims(), t = new Terrain(M.w, M.h);
  for (const p of prims) if (!p.hard) t.fillPoly(p.poly, 1);
  for (const p of prims) if (p.hard) t.fillPoly(p.poly, 2);
  return { id, def: M, prims, terrain: t, w: M.w, h: M.h, sea: M.h - 46 };
}
