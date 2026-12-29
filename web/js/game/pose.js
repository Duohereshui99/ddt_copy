import { dsin } from '../core/dmath.js';
// 武器握点随仰角外移，避免被大脑袋挡住（模拟与绘制共用同一公式）
export const pivotAt = (aim) => { const s = Math.max(0, dsin(aim)); return [9 + 15 * s, -16 - 5 * s]; };
