/* Cabin and flight deck, built to the same scale as the outer skin (1 unit is about 5.8 m). Illustrative, not a real type. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { merge } from './aircraft';
import { AWIN, BAY, FLOOR, fus, NOSE, surface, X0 } from './shape';
import * as tx from './textures';

const V = THREE.Vector3, PI = Math.PI, CR = .305, A0 = .72, A1 = 1.92, X1 = -2.5, X2 = 1.55;
const box = (w: number, h: number, d: number, x: number, y: number, z: number, r = .004, rz = 0) => { const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
const plane = (w: number, h: number, x: number, y: number, z: number, tilt: number) => new THREE.PlaneGeometry(w, h).rotateX(tilt).rotateY(PI / 2).translate(x, y, z);

export function buildInterior(low: boolean) {
  const root = new THREE.Group(), std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .7, ...o });
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); root.add(o); return o; };
  const bayTex = tx.bay(AWIN, A0, A1, BAY, CR), fab = tx.fabric(), rug = tx.carpet(), bin = tx.bins();
  const plastic = std({ color: '#e4e4e0', roughness: .55 }), shell = std({ color: '#39424f', roughness: .45 }), back = std({ color: '#7a8594', roughness: .5 }), matte = std({ color: '#14181e', roughness: .9 });
  const chrome = std({ color: '#c8d0da', roughness: .25, metalness: 1 });

  // --- cabin: one bay per window, so bay centres line up with the outer windows
  const x0 = -2.2 - BAY * 1.5, bays = Math.round((X2 - x0) / BAY), tile = (u: number, v: number) => [u * bays, v];
  const wall = std({ map: bayTex.map, bumpMap: bayTex.bump, bumpScale: 1.5, alphaTest: .5, alphaToCoverage: true, roughness: .6 });
  for (const s of [1, -1]) add(surface(1, 24, (u, v) => { const a = s * (A0 + (A1 - A0) * v); return new V(x0 + u * bays * BAY, Math.cos(a) * CR, Math.sin(a) * CR); }, (u, v) => [u * bays, 1 - v]), wall);
  const prof: [number, number][] = [[.225, .262], [.142, .272], [.13, .255], [.132, .175], [.142, .15], [.165, .128], [.2, .116], [.234, .112]];
  const lockers = std({ map: bin, roughness: .38 });
  for (const s of [1, -1]) add(surface(1, (prof.length - 1) * 4, (u, v) => {
    const f = v * (prof.length - 1), i = Math.min(prof.length - 2, Math.floor(f)), t = f - i; return new V(x0 + u * bays * BAY, prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t, s * (prof[i][1] + (prof[i + 1][1] - prof[i][1]) * t));
  }, (u, v) => [u * bays / 3, v]), lockers);
  add(surface(1, 10, (u, v) => { const z = (v - .5) * .2; return new V(x0 + u * bays * BAY, .25 - z * z * 1.1, z); }), plastic);
  rug.repeat.set(30, 4); add(new THREE.PlaneGeometry(X2 - X1 + .8, .6).rotateX(-PI / 2).translate((X2 + X1 - .8) / 2, FLOOR, 0), std({ map: rug, roughness: .95 }));
  const strip = new THREE.MeshBasicMaterial({ color: '#fff' }), cove = new THREE.MeshBasicMaterial({ color: '#7fc4ff' }), L = bays * BAY, cx = x0 + L / 2, strips: THREE.BufferGeometry[] = [], coves: THREE.BufferGeometry[] = [];
  for (const s of [1, -1]) {
    strips.push(new THREE.BoxGeometry(L, .004, .014).translate(cx, .238, s * .105)); coves.push(new THREE.BoxGeometry(L, .003, .006).translate(cx, .1285, s * .262), new THREE.BoxGeometry(L, .0015, .003).translate(cx, FLOOR + .001, s * .046));
  }
  add(merge(strips), strip); add(merge(coves), cove);

  // seats: 3 + 3
  const cushion = merge([box(.082, .026, .074, 0, .066, 0, .01), box(.02, .125, .072, .048, .138, 0, .009, -.14)]);
  const head = box(.012, .036, .066, .0445, .188, 0, .005, -.14);
  const hard = merge([box(.008, .13, .076, .062, .135, 0, .004, -.14), box(.075, .008, .008, .004, .108, .039, .003), box(.012, .06, .008, .03, .03, .028), box(.012, .06, .008, -.02, .03, .028), box(.004, .045, .062, .07, .115, 0, .002, -.14)]);
  const spots: THREE.Matrix4[] = []; for (let x = -2.08; x < 1.35; x += BAY) for (const s of [1, -1]) for (const z of [.082, .16, .238]) spots.push(new THREE.Matrix4().makeTranslation(x, FLOOR, s * z));
  const pilots = [1, -1].map(s => new THREE.Matrix4().makeScale(1.12, 1.1, 1.15).setPosition(-2.93, FLOOR, s * .115));
  const inst = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.InstancedMesh(g, m, spots.length + 2); [...spots, ...pilots].forEach((p, i) => o.setMatrixAt(i, p)); o.frustumCulled = false; root.add(o); };
  inst(cushion, std({ map: fab.map, bumpMap: fab.bump, bumpScale: 1, roughness: .92 })); inst(head, std({ color: '#c9d6e6', roughness: .85 })); inst(hard, back);

  // bulkheads: a wall with a doorway to the flight deck, and the rear wall
  const wallShape = new THREE.Shape(); wallShape.absarc(0, 0, CR + .01, 0, PI * 2); const door = new THREE.Path(); door.moveTo(-.062, FLOOR); door.lineTo(-.062, .215); door.lineTo(.062, .215); door.lineTo(.062, FLOOR); door.closePath(); wallShape.holes.push(door);
  add(new THREE.ShapeGeometry(wallShape, 40).rotateY(PI / 2).translate(X1 + .02, 0, 0), plastic);
  add(new THREE.CircleGeometry(CR + .01, 40).rotateY(-PI / 2).translate(X2 - .02, 0, 0), plastic);
  add(merge([box(.02, .33, .006, X1 + .02, .065, .064), box(.02, .33, .006, X1 + .02, .065, -.064), box(.02, .006, .134, X1 + .02, .22, 0)]), chrome);
  // galley and wardrobe either side of the front aisle
  add(merge([box(.17, .33, .16, -2.38, .06, .155, .006), box(.17, .33, .16, -2.38, .06, -.155, .006)]), plastic);
  add(merge([.02, .09, .16].flatMap(y => [box(.15, .055, .004, -2.38, y, .073, .002), box(.15, .055, .004, -2.38, y, -.073, .002)])), chrome);

  // --- flight deck
  add(surface(low ? 40 : 70, low ? 60 : 110, (u, v) => fus(NOSE[0] + (NOSE[1] - NOSE[0]) * u, (v - .5) * 2 * PI, .92)), std({ map: tx.deck(), alphaTest: .5, alphaToCoverage: true, roughness: .8 }));
  const knobs = tx.switches(), panel = tx.displays();
  add(plane(.37, .1233, -3.105, .036, 0, -.16), new THREE.MeshBasicMaterial({ map: panel.t, toneMapped: false }));
  add(plane(.37, .08, -3.085, -.062, 0, -.2), shell);
  add(box(.15, .012, .4, -3.155, .108, 0, .005), matte);
  add(plane(.2, .018, -3.076, .117, 0, 0), new THREE.MeshStandardMaterial({ map: knobs, emissiveMap: knobs, emissive: '#fff', emissiveIntensity: .5 }));
  const lit = new THREE.MeshStandardMaterial({ map: knobs, emissiveMap: knobs, emissive: '#fff', emissiveIntensity: .7, roughness: .6, side: THREE.DoubleSide });
  add(new THREE.PlaneGeometry(.17, .2).rotateZ(PI / 2).rotateX(PI / 2).rotateZ(-.16).translate(-2.9, .238, 0), lit);
  add(box(.24, .1, .078, -2.96, -.055, 0, .006), shell);
  add(new THREE.PlaneGeometry(.074, .23).rotateX(-PI / 2).rotateY(PI / 2).translate(-2.96, -.0035, 0), lit);
  add(merge([-.012, .012].flatMap(z => [box(.006, .045, .005, -3.0, .015, z, .002, .35), box(.012, .01, .014, -3.008, .038, z, .004)])), chrome);
  add(merge([1, -1].flatMap(s => [box(.05, .05, .04, -3.0, -.02, s * .205, .006), box(.012, .05, .012, -3.0, .025, s * .205, .005, .15)])), matte);
  const sun = new THREE.PointLight('#fff1de', 0), glow = new THREE.PointLight('#8fc6ff', 0); // kept outside root: hiding a light makes every material recompile
  return { root, panel, strip, cove, sun, glow };
}
