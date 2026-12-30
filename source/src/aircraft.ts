/* Procedural, illustrative airliner. Parts are merged by material so the whole aircraft costs only a few draw calls. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AWIN, BAY, fus, LEN, PANES, R, surface, X0 } from './shape';

type G = THREE.BufferGeometry;
type W = { x: number; y: number; z: number; span: number; cr: number; ck?: number; ct: number; sweep: number; dih: number; side: number; vertical?: boolean };
const V = THREE.Vector3, PI = Math.PI;
const naca = (x: number, t: number) => 5 * t * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4);

/* point on a wing: u = spanwise 0..1, xc = chordwise 0..1, up = +1 upper / -1 lower. ck = chord at the trailing-edge kink */
function on(o: W, u: number, xc: number, up: number, lift = 0) {
  const c = o.ck ? (u < .36 ? o.cr + (o.ck - o.cr) * u / .36 : o.ck + (o.ct - o.ck) * (u - .36) / .64) : o.cr + (o.ct - o.cr) * u;
  const x = o.x + o.sweep * u + xc * c, th = up * (naca(xc, .11) * c + lift), sp = u * o.span;
  return o.vertical ? new V(x, o.y + sp, o.z + th) : new V(x, o.y + th + sp * o.dih, o.z + o.side * sp);
}
const wing = (o: W, nu: number, nv: number) => surface(nu, nv, (u, v) => { const s = v <= .5 ? 1 - v * 2 : v * 2 - 1; return on(o, u, s * s, v <= .5 ? 1 : -1); }, (u, v) => [u, 1 - v]);
export function merge(list: G[]) { const m = mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g))!; list.forEach(g => g.dispose()); return m; }
const lathe = (pts: [number, number][], seg: number, x: number, y: number, z: number) => { const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg); g.rotateZ(-PI / 2); g.translate(x, y, z); return g; };
const torus = (r: number, t: number, seg: number, x: number, y: number, z: number) => { const g = new THREE.TorusGeometry(r, t, 12, seg); g.rotateY(PI / 2); g.translate(x, y, z); return g; };
const disc = (r: number, seg: number, x: number, y: number, z: number) => { const g = new THREE.CircleGeometry(r, seg); g.rotateY(-PI / 2); g.translate(x, y, z); return g; };
const ball = (n: number, s: number[], p: number[]) => new THREE.SphereGeometry(1, n, Math.round(n * .6)).scale(s[0], s[1], s[2]).translate(p[0], p[1], p[2]);
/* rounded cabin window lying on the skin */
const pane = (x: number, side: number, w: number, h: number, grow: number) => surface(1, 20, (u, v) => {
  const t = v * 2 * PI, p = (q: number) => Math.sign(q) * Math.abs(q) ** .55; return fus(x - X0 + p(Math.cos(t)) * w * u, side * (AWIN + p(Math.sin(t)) * h * u), grow);
});

export const ENGINE = { x: -.25, y: -.42, z: 1.55 };
export function buildAircraft(low: boolean) {
  const q = low ? .55 : 1, n = (k: number) => Math.max(4, Math.round(k * q));
  // finer rings at the nose, seam under the belly
  const body = surface(n(150), n(72), (u, v) => fus(u ** 1.7 * LEN, (v - .5) * 2 * PI), (u, v) => [u ** 1.7, v]);
  const paint: G[] = [ball(n(48), [1.25, .125, .33], [.05, -.245, 0])], wings: G[] = [], glass: G[] = [], frame: G[] = [], metal: G[] = [], dark: G[] = [], blue: G[] = [], red: G[] = [], green: G[] = [], flap: G[] = [];
  for (const side of [1, -1]) {
    const main: W = { x: -.75, y: -.12, z: side * .3, span: 4.55, cr: 1.45, ck: .92, ct: .38, sweep: 1.85, dih: .09, side };
    const tail: W = { x: 2.55, y: .12, z: side * .1, span: 1.7, cr: .75, ct: .28, sweep: .85, dih: .08, side };
    wings.push(wing(main, n(50), n(64)), wing(tail, n(14), n(36)));
    // blended winglet
    const tip = { x: main.x + main.sweep, y: main.y + main.span * main.dih, z: main.z + side * main.span };
    blue.push(surface(n(14), n(28), (u, v) => {
      const s = v <= .5 ? 1 - v * 2 : v * 2 - 1, xc = s * s, c = main.ct * (1 - .65 * u), b = u * u;
      return new V(tip.x + .34 * u + xc * c, tip.y + .52 * b + (v <= .5 ? 1 : -1) * naca(xc, .1) * c, tip.z + side * .2 * u * (2 - u));
    }));
    // port is +z because the nose points to -x: red to port, green to starboard
    (side > 0 ? red : green).push(ball(10, [.03, .012, .012], [tip.x + .02, tip.y + .004, tip.z + side * .012]));
    for (const u of [.2, .46, .68]) { const p = on(main, u, .74, -1); paint.push(ball(n(20), [.28, .042, .036], [p.x + .07, p.y - .025, p.z])); }
    // where a Gurney flap would sit: a strip normal to the lower surface at the trailing edge
    flap.push(surface(n(30), 1, (u, v) => { const s = .05 + u * .56, p = on(main, s, 1, -1); p.y -= v * .018; return p; }));
    // engine
    const { x: ex, y: ey } = ENGINE, ez = side * ENGINE.z, sg = n(64);
    paint.push(lathe([[.196, -.46], [.216, -.43], [.232, -.34], [.238, -.16], [.226, .05], [.2, .2], [.172, .3]], sg, ex, ey, ez));
    metal.push(torus(.186, .018, sg, ex - .462, ey, ez), lathe([[.13, .28], [.122, .36], [.1, .46]], n(40), ex, ey, ez), lathe([[.08, .4], [.062, .52], [.001, .66]], n(32), ex, ey, ez));
    dark.push(lathe([[.172, -.47], [.166, -.4], [.168, -.28]], sg, ex, ey, ez), disc(.17, sg, ex - .2, ey, ez), disc(.17, sg, ex + .29, ey, ez));
    paint.push(wing({ x: -.4, y: -.215, z: ez, span: .19, cr: .72, ct: .8, sweep: .12, dih: 0, side: 1, vertical: true }, 4, n(24)));
    for (let k = 0, x = -2.2; x < 1.5; x = -2.2 + BAY * ++k) { frame.push(pane(x, side, .03, .12, 1.002)); glass.push(pane(x, side, .023, .096, 1.005)); }
    for (const [d0, d1, a0, a1] of PANES) {
      const f = (m: number, g: number) => surface(10, 10, (u, v) => fus(d0 - m + (d1 - d0 + 2 * m) * u, side * (a0 - m * 3 + (a1 - a0 + m * 6) * v), g));
      frame.push(f(.008, 1.004)); glass.push(f(0, 1.009));
    }
  }
  const beacon = [ball(10, [.02, .011, .011], [.3, R + .004, 0]), ball(10, [.02, .011, .011], [.1, -.371, 0])]; red.push(...beacon);
  const fin = wing({ x: 2.3, y: .22, z: 0, span: 1.36, cr: 1.15, ct: .42, sweep: 1.05, dih: 0, side: 1, vertical: true }, n(18), n(36));
  return { body, wings: merge(wings), paint: merge(paint), glass: merge(glass), frame: merge(frame), metal: merge(metal), dark: merge(dark), blue: merge(blue), fin, red: merge(red), green: merge(green), flap: merge(flap) };
}

/* one fan with twisted blades, centred on the origin so it can spin about x */
export function buildFan(low: boolean) {
  const n = low ? 14 : 22, parts: G[] = [];
  for (let i = 0; i < n; i++) {
    const b = surface(low ? 4 : 8, 6, (u, v) => { const r = .045 + u * .12, tw = .35 + u * .75, c = (.05 + .02 * Math.sin(u * PI)) * (v - .5); return new V(Math.cos(tw) * c, r, Math.sin(tw) * c + .012 * u * u); });
    b.rotateX(i / n * PI * 2); parts.push(b);
  }
  return merge(parts);
}
export const buildSpinner = () => lathe([[.001, -.1], [.022, -.085], [.04, -.05], [.052, 0], [.054, .03]], 32, 0, 0, 0);
