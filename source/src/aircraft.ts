/* Procedural, illustrative airliner. x = chordwise (nose at -x), y = up, z = span.
   Parts are merged by material so the whole aircraft costs only a few draw calls. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type G = THREE.BufferGeometry;
type W = { x: number; y: number; z: number; span: number; cr: number; ct: number; sweep: number; dih: number; side: number; vertical?: boolean };
const V = THREE.Vector3;
const naca = (x: number, t: number) => 5 * t * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4);

function surface(nu: number, nv: number, f: (u: number, v: number) => THREE.Vector3) {
  const p: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...f(i / nu, j / nv).toArray());
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/* point on a wing: u = spanwise 0..1, xc = chordwise 0..1, up = +1 upper / -1 lower */
function on(o: W, u: number, xc: number, up: number, lift = 0) {
  const c = o.cr + (o.ct - o.cr) * u, x = o.x + o.sweep * u + xc * c, th = up * (naca(xc, .11) * c + lift), sp = u * o.span;
  return o.vertical ? new V(x, o.y + sp, o.z + th) : new V(x, o.y + th + sp * o.dih, o.z + o.side * sp);
}
const wing = (o: W, nu: number, nv: number) => surface(nu, nv, (u, v) => { const s = v <= .5 ? 1 - v * 2 : v * 2 - 1; return on(o, u, s * s, v <= .5 ? 1 : -1); });

const R = .34, X0 = -3.5, LEN = 7.4;
function fus(u: number, a: number, grow = 1) {
  let r = R; if (u < .17) r = R * Math.sqrt(Math.max(0, 1 - ((.17 - u) / .17) ** 2)); else if (u > .66) r = R - .3 * ((u - .66) / .34) ** 1.5;
  return new V(X0 + u * LEN, Math.cos(a) * r * grow + (u > .66 ? .2 * ((u - .66) / .34) ** 1.5 : 0), Math.sin(a) * r * grow);
}
const patch = (u0: number, u1: number, a0: number, a1: number, n = 6, grow = 1.006) => surface(n, n, (u, v) => fus(u0 + (u1 - u0) * u, a0 + (a1 - a0) * v, grow));
const uOf = (x: number) => (x - X0) / LEN;
function merge(list: G[]) { list.forEach(g => g.deleteAttribute('uv')); const m = mergeGeometries(list)!; list.forEach(g => g.dispose()); return m; }
const lathe = (pts: [number, number][], seg: number, x: number, y: number, z: number) => { const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg); g.rotateZ(-Math.PI / 2); g.translate(x, y, z); return g; };
const torus = (r: number, t: number, seg: number, x: number, y: number, z: number) => { const g = new THREE.TorusGeometry(r, t, 8, seg); g.rotateY(Math.PI / 2); g.translate(x, y, z); return g; };
const disc = (r: number, seg: number, x: number, y: number, z: number) => { const g = new THREE.CircleGeometry(r, seg); g.rotateY(-Math.PI / 2); g.translate(x, y, z); return g; };

export function buildAircraft(low: boolean) {
  const q = low ? .55 : 1, n = (k: number) => Math.max(4, Math.round(k * q));
  const skin: G[] = [surface(n(96), n(48), (u, v) => fus(u, v * Math.PI * 2))];
  const dark: G[] = [], metal: G[] = [], accent: G[] = [], red: G[] = [], green: G[] = [], seg: number[] = [];
  const line = (pts: THREE.Vector3[]) => pts.slice(1).forEach((p, i) => seg.push(...pts[i].toArray(), ...p.toArray()));
  const span = (o: W, u0: number, u1: number, xc: number, up: number) => line([...Array(13)].map((_, i) => on(o, u0 + (u1 - u0) * i / 12, xc, up, .004)));
  const chord = (o: W, u: number, x0: number, up: number) => line([...Array(7)].map((_, i) => on(o, u, x0 + (1 - x0) * i / 6, up, .004)));

  for (const side of [1, -1]) {
    const main: W = { x: -.75, y: -.12, z: side * .25, span: 4.6, cr: 1.45, ct: .42, sweep: 1.75, dih: .09, side };
    const tail: W = { x: 2.55, y: .12, z: side * .12, span: 1.7, cr: .75, ct: .28, sweep: .85, dih: .08, side };
    skin.push(wing(main, n(30), n(56)), wing(tail, n(14), n(32)));
    // flaps, aileron, spoilers, slats and elevator as panel lines
    for (const up of [1, -1]) {
      span(main, .02, .92, .74, up); [.02, .34, .62, .92].forEach(u => chord(main, u, .74, up));
      span(tail, .06, .92, .68, up); [.06, .92].forEach(u => chord(tail, u, .68, up));
    }
    span(main, .08, .96, .13, 1); span(main, .12, .6, .6, 1);
    // blended winglet
    const tip = { x: main.x + main.sweep, y: main.y + main.span * main.dih, z: main.z + side * main.span };
    accent.push(surface(n(10), n(24), (u, v) => {
      const s = v <= .5 ? 1 - v * 2 : v * 2 - 1, xc = s * s, c = main.ct * (1 - .65 * u), b = u * u;
      return new V(tip.x + .34 * u + xc * c, tip.y + .52 * b + (v <= .5 ? 1 : -1) * naca(xc, .08) * c, tip.z + side * .2 * u * (2 - u));
    }));
    (side > 0 ? green : red).push(new THREE.SphereGeometry(.028, 8, 6).translate(tip.x + .03, tip.y + .01, tip.z + side * .012));
    // flap track fairings under the wing
    for (const u of [.18, .46, .68]) {
      const p = on(main, u, .72, -1); const f = new THREE.SphereGeometry(1, n(16), n(10)); f.scale(.3, .045, .04); f.translate(p.x + .08, p.y - .03, p.z); skin.push(f);
    }
    // engine: nacelle, polished intake lip, dark duct, exhaust cone and pylon
    const ex = -.25, ey = -.42, ez = side * 1.55, sg = n(48);
    skin.push(lathe([[.19, -.47], [.228, -.38], [.238, -.12], [.2, .2], [.155, .36]], sg, ex, ey, ez));
    metal.push(torus(.2, .026, sg, ex - .475, ey, ez), lathe([[.105, .3], [.085, .44], [.01, .62]], n(24), ex, ey, ez));
    dark.push(lathe([[.175, -.475], [.165, -.3]], sg, ex, ey, ez), disc(.175, sg, ex - .31, ey, ez), disc(.155, sg, ex + .34, ey, ez));
    accent.push(torus(.234, .007, sg, ex - .3, ey, ez));
    skin.push(wing({ x: -.36, y: -.21, z: ez, span: .2, cr: .62, ct: .66, sweep: .1, dih: 0, side: 1, vertical: true }, 4, n(20)));
    // cabin windows, doors and cheatline
    for (let x = -2.35; x < 1.75; x += .135) { const u = uOf(x); dark.push(patch(u, u + .0085, side * 1.33, side * 1.49, 2)); }
    for (const x of [-2.62, -.35, 1.95]) {
      const u0 = uOf(x), u1 = uOf(x + .17), a0 = side * 1.2, a1 = side * 1.93;
      line([...[...Array(9)].map((_, i) => fus(u0, a0 + (a1 - a0) * i / 8, 1.008)), ...[...Array(9)].map((_, i) => fus(u1, a1 + (a0 - a1) * i / 8, 1.008)), fus(u0, a0, 1.008)]);
    }
    accent.push(patch(uOf(-2.75), uOf(1.9), side * 1.62, side * 1.7, n(40)));
    // windscreen: two panes each side
    dark.push(patch(.047, .083, side * .05, side * .46), patch(.053, .093, side * .5, side * .92));
  }
  const fin: W = { x: 2.35, y: .25, z: 0, span: 1.3, cr: 1.05, ct: .42, sweep: 1, dih: 0, side: 1, vertical: true };
  accent.push(wing(fin, n(18), n(32)));
  for (const up of [1, -1]) { span(fin, .08, .95, .66, up); [.08, .95].forEach(u => chord(fin, u, .66, up)); }
  const beacon = new THREE.SphereGeometry(.025, 8, 6); beacon.translate(.3, R + .015, 0); red.push(beacon);

  const lines = new THREE.BufferGeometry(); lines.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  return { skin: merge(skin), dark: merge(dark), metal: merge(metal), accent: merge(accent), red: merge(red), green: merge(green), lines };
}

/* one fan: blades and spinner in a single geometry, centred on the origin so it can spin about x */
export function buildFan(low: boolean) {
  const n = low ? 12 : 20, parts: G[] = [];
  for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(.012, .125, .03); b.rotateY(.6); b.translate(0, .108, 0); b.rotateX(i / n * Math.PI * 2); parts.push(b); }
  parts.push(lathe([[.001, -.09], [.035, -.05], [.055, .02]], 16, 0, 0, 0));
  return merge(parts);
}
