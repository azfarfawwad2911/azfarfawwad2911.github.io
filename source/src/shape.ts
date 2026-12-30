/* Fuselage shape shared by the outer skin, the cabin and the flight deck. x = nose to tail (nose at -x), y = up, z = span. */
import * as THREE from 'three';
export const R = .34, X0 = -3.5, LEN = 7.4, FLOOR = -.1;
export const NOSE = [.1, 1.02]; // flight-deck shell, distance from the nose tip
// windscreen and side panes: distance from nose (start, end), angle from the crown (start, end)
export const PANES = [[.285, .45, .035, .5], [.34, .5, .58, .98], [.5, .64, .7, 1.04]];
export const AWIN = 1.41, BAY = .135; // cabin window angle and spacing

type P = [number, number][];
const TOP: P = [[0, -.22], [.015, -.09], [.05, .03], [.12, .17], [.2, .28], [.28, .375], [.37, .575], [.46, .755], [.6, .9], [.8, .97], [1.15, 1]];
const BOT: P = [[0, -.22], [.015, -.34], [.05, -.46], [.15, -.63], [.35, -.81], [.65, -.94], [1, -.99], [1.26, -1]];
const WID: P = [[0, 0], [.015, .15], [.05, .28], [.15, .48], [.3, .67], [.5, .83], [.8, .96], [1.2, 1]];
function at(t: P, d: number) {
  if (d >= t[t.length - 1][0]) return t[t.length - 1][1];
  let i = 0; while (d > t[i + 1][0]) i++;
  const s = (k: number) => k <= 0 || k >= t.length - 1 ? (k <= 0 ? (t[1][1] - t[0][1]) / (t[1][0] - t[0][0]) : 0) : (t[k + 1][1] - t[k - 1][1]) / (t[k + 1][0] - t[k - 1][0]);
  const h = t[i + 1][0] - t[i][0], f = (d - t[i][0]) / h, g = f * f, c = g * f;
  return (2 * c - 3 * g + 1) * t[i][1] + (c - 2 * g + f) * h * s(i) + (3 * g - 2 * c) * t[i + 1][1] + (c - g) * h * s(i + 1);
}
/* point on the fuselage at distance d from the nose; angle a = 0 at the crown, positive towards +z */
export function fus(d: number, a: number, grow = 1) {
  const u = d / LEN, k = u > .66 ? ((u - .66) / .34) ** 1.5 : 0, r = R - .3 * k;
  const hi = d < 1.3 ? at(TOP, d) * R : r, lo = d < 1.3 ? at(BOT, d) * R : -r, w = d < 1.3 ? at(WID, d) * R : r;
  return new THREE.Vector3(X0 + d, (hi + lo) / 2 + .2 * k + Math.cos(a) * (hi - lo) / 2 * grow, Math.sin(a) * w * grow);
}
export function surface(nu: number, nv: number, f: (u: number, v: number) => THREE.Vector3, uv = (u: number, v: number) => [u, v]) {
  const p: number[] = [], t: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, j / nv).toArray()); t.push(...uv(i / nu, j / nv)); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
