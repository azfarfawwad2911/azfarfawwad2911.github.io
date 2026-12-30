import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { buildAircraft, buildFan, buildSpinner, ENGINE } from './aircraft';
import { buildInterior } from './interior';
import * as tx from './textures';

/* Weaker phones and laptops get a lighter scene and a 30 fps cap. */
const weak = ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4;

/* Potential flow about a lifting cylinder, mapped to a thin section (Joukowski). */
function streamline(y0: number, z: number) {
  const mu = new THREE.Vector2(-.09, .07), R = Math.hypot(1 - mu.x, mu.y), al = .07, beta = Math.asin(mu.y / R), G = 4 * Math.PI * R * Math.sin(al + beta);
  const vel = (x: number, y: number) => {
    const dx = x - mu.x, dy = y - mu.y, r2 = Math.max(dx * dx + dy * dy, R * R * 1.001), c = Math.cos(al), s = Math.sin(al);
    const X = dx * c + dy * s, Y = -dx * s + dy * c, k = R * R / (r2 * r2);
    let u = 1 - k * (X * X - Y * Y) + (G / (2 * Math.PI)) * Y / r2, v = -k * 2 * X * Y - (G / (2 * Math.PI)) * X / r2;
    return [u * c - v * s, u * s + v * c];
  };
  let x = -4.5, y = y0; const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 900 && x < 5; i++) {
    const [u, v] = vel(x, y), h = .045 / Math.max(Math.hypot(u, v), .3); const [um, vm] = vel(x + u * h / 2, y + v * h / 2); x += um * h; y += vm * h;
    const d = x * x + y * y, X = x + x / d, Y = y - y / d; pts.push(new THREE.Vector3(X * .72 - .1, Y * .72 - .12, z));
  }
  return pts;
}
const flowMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { t: { value: 0 }, o: { value: .5 } },
  vertexShader: 'attribute float d; attribute float s; varying float vd; varying float vs; void main(){vd=d;vs=s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform float t,o; varying float vd; varying float vs; void main(){float p=fract(vd*.55-t*.45+vs);float a=smoothstep(0.,.75,p)*(1.-smoothstep(.75,.8,p));float e=smoothstep(0.,.08,vd*.1)*(1.-smoothstep(.85,1.,vd*.1));vec3 c=mix(vec3(.22,.545,1.),vec3(.34,.85,.96),fract(vs*3.7));gl_FragColor=vec4(c,(.07+a)*o*e);}',
});

const gridMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { o: { value: .25 } },
  vertexShader: 'varying vec3 w; void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: 'uniform float o; varying vec3 w; float g(float s){vec2 q=abs(fract(w.xz/s-.5)-.5)/fwidth(w.xz/s);return 1.-min(min(q.x,q.y),1.);} void main(){float f=1.-smoothstep(5.,22.,length(w.xz));gl_FragColor=vec4(.45,.62,.85,(g(.5)*.35+g(2.5))*f*o);}',
});

export const sectionIds = ['home', 'tour-wing', 'featured', 'tour-cabin', 'publications', 'tour-cockpit', 'work', 'about', 'contact'];

/* Dusk sky over a cloud deck. Seen through the cabin windows, and used (with studio strips) for the reflections. */
const skyMat = (studio: boolean) => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 }, b: { value: 1 } }, defines: studio ? { STUDIO: 1 } : {},
  vertexShader: 'varying vec3 d; void main(){d=(modelMatrix*vec4(position,0.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float t,b; varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1)*.25+n(p*4.3)*.14+n(p*8.7)*.07;}
void main(){vec3 v=normalize(d);float sun=max(dot(v,normalize(vec3(-.55,.1,.6))),0.);
vec3 c=mix(vec3(.98,.68,.42),vec3(.36,.56,.82),smoothstep(0.,.16,v.y));c=mix(c,vec3(.07,.17,.37),smoothstep(.1,.75,v.y));
if(v.y<0.){vec2 q=v.xz/(-v.y+.03);float k=fb(q*1.3+vec2(t*.12,0.));vec3 e=mix(vec3(.2,.31,.47),vec3(.9,.86,.86),smoothstep(.3,.68,k));c=mix(c,e,smoothstep(0.,-.09,v.y));}
c+=vec3(1.,.72,.42)*(pow(sun,90.)*1.4+pow(sun,8.)*.28);
#ifdef STUDIO
c*=mix(.16,.75,smoothstep(-.3,.35,v.y));c+=vec3(1.,.8,.55)*pow(sun,160.)*30.;
c+=vec3(.8,.92,1.)*6.*smoothstep(.09,.05,abs(v.y-.62))*smoothstep(.85,.6,abs(v.x));
c+=vec3(.3,.6,1.)*3.*smoothstep(.05,.02,abs(v.y-.3))*step(v.z,0.);
#endif
gl_FragColor=vec4(c*b,1.);}`,
});

/* One stop per page section. p/t: camera position and target on arrival; q/u: where they drift to while the section scrolls; s: a glance halfway.
   f airflow, w wireframe, g grid, m mesh, b brightness, v lens angle, inside: cabin or flight deck */
type Stop = { p: number[]; t: number[]; q?: number[]; u?: number[]; s?: number[]; f: number; w: number; g: number; m: number; b: number; v?: number; inside?: boolean };
const OUT = { f: .5, w: 0, g: .22, m: 0, b: 1 }, IN = { f: .25, w: 0, g: 0, m: 0, v: 60, inside: true };
const K: Record<string, Stop> = {
  home: { ...OUT, f: .4, p: [-8, 2.6, 10.4], t: [-3.7, -.1, 0] },
  'tour-wing': { ...OUT, f: .35, p: [-3.1, -.25, 3.5], t: [-.5, -.35, 1.5], q: [2.5, .62, 3.5], u: [.6, -.02, 1.75] },
  featured: { ...OUT, b: .6, p: [1.8, 1, 4], t: [0, 0, 1], q: [-.6, .16, 1.15], u: [-.62, .06, 0] },
  'tour-cabin': { ...IN, b: 1, p: [1.3, .135, 0], t: [-.6, .06, 0], q: [-1.75, .14, 0], u: [-2.6, .1, 0], s: [-.12, .035, .3] },
  publications: { ...IN, b: .7, p: [-.72, .1, -.02], t: [-.56, .035, .3], q: [-.5, .1, -.02], u: [-.3, .035, .3] },
  'tour-cockpit': { ...IN, b: 1, p: [-2.12, .13, 0], t: [-3.2, .1, 0], q: [-2.79, .152, 0], u: [-3.3, .1, 0] },
  work: { f: .1, w: 1, g: .5, m: .28, b: .55, p: [3, 7.5, 7], t: [0, -.3, 0] },
  about: { f: .06, w: .65, g: .55, m: .04, b: .35, p: [0, 11, 1.5], t: [0, 0, 0] },
  contact: { ...OUT, b: 1.05, p: [-9, 1.6, 9.5], t: [0, .7, 0] },
};
const clamp = THREE.MathUtils.clamp, UP = new THREE.Vector3(0, 1, 0);

function World({ still, narrow, low, dim, lights }: { still: boolean; narrow: boolean; low: boolean; dim: boolean; lights: boolean }) {
  const { gl, scene, camera, invalidate } = useThree();
  const air = useMemo(() => buildAircraft(low), [low]), fan = useMemo(() => buildFan(low), [low]), spin = useMemo(buildSpinner, []);
  const cabin = useMemo(() => buildInterior(low), [low]);
  const mats = useMemo(() => {
    const paint = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, transparent: true, metalness: 0, roughness: .4, clearcoat: 1, clearcoatRoughness: .06, ...o });
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, transparent: true, ...o });
    const f = tx.fuselage(low), w = tx.wing(low), glow = (color: string) => new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false });
    return {
      body: paint({ map: f.map, bumpMap: f.bump, bumpScale: 1.2, roughnessMap: f.rough, roughness: .75, color: '#d2d9e2' }), paint: paint({ color: '#c9d1db' }),
      wings: std({ map: w.map, bumpMap: w.bump, bumpScale: 1, roughnessMap: w.orm, metalnessMap: w.orm, roughness: 1, metalness: 1 }),
      fin: paint({ map: tx.fin() }), blue: paint({ color: '#2468d0' }),
      metal: std({ color: '#dfe6ee', metalness: 1, roughness: .16 }), frame: std({ color: '#a9b4c1', metalness: .9, roughness: .35 }),
      glass: paint({ color: '#0a1220', roughness: .08, clearcoatRoughness: .02 }), dark: std({ color: '#0b0e13', metalness: .2, roughness: .6 }),
      red: glow('#ff4a3d'), green: glow('#4dffa0'), flap: glow('#56d8f5'),
    };
  }, [low]);
  const blade = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8b96a5', metalness: 1, roughness: .3, side: THREE.DoubleSide }), []);
  const cone = useMemo(() => new THREE.MeshStandardMaterial({ map: tx.spinner(), roughness: .35 }), []);
  const wire = useMemo(() => new THREE.MeshBasicMaterial({ color: '#56a8f5', wireframe: true, transparent: true, opacity: 0 }), []);
  const sky = useMemo(() => skyMat(false), []);
  // all streamlines live in one buffer: one draw call
  const lines = useMemo(() => {
    const m = flowMat(), pos: number[] = [], d: number[] = [], seed: number[] = [], step = low ? 4 : 2;
    const zs = low ? [1.2, 2.6, -1.7] : [.75, 1.45, 2.2, 3, 3.8, -1.2, -2.4];
    const ys = low ? [-.8, -.14, .34, 1.1] : [-1.5, -.8, -.4, -.14, .1, .34, .7, 1.4];
    zs.forEach((z, k) => ys.forEach((y, i) => {
      const off = new THREE.Vector3(-.75 + (Math.abs(z) - .25) * .38 + .7, Math.abs(z) * .09, z);
      const pts = streamline(y, 0).filter((_, j) => j % step === 0).map(p => p.add(off));
      let len = 0; const at = pts.map((p, j) => (len += j ? p.distanceTo(pts[j - 1]) : 0)), ph = (k * .137 + i * .291) % 1;
      for (let j = 1; j < pts.length; j++) { pos.push(...pts[j - 1].toArray(), ...pts[j].toArray()); d.push(at[j - 1], at[j]); seed.push(ph, ph); }
    }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('d', new THREE.Float32BufferAttribute(d, 1)); g.setAttribute('s', new THREE.Float32BufferAttribute(seed, 1));
    return { m, object: new THREE.LineSegments(g, m) };
  }, [low]);
  const grid = useMemo(gridMat, []);
  const dust = useMemo(() => {
    const n = low ? 90 : 340, p = new Float32Array(n * 3); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) p.set([(r() - .5) * 18, (r() - .4) * 8, (r() - .5) * 14], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return g;
  }, [low]);
  const meshBg = useMemo(() => new THREE.MeshBasicMaterial({ color: '#398bff', wireframe: true, transparent: true, opacity: 0 }), []);
  const craft = useRef<THREE.Group>(null), hull = useRef<THREE.Group>(null), dome = useRef<THREE.Mesh>(null), wires = useRef<THREE.Mesh>(null), fans = useRef<(THREE.Group | null)[]>([]), perf = useRef({ n: 0, t: 0 }), pts = useRef<THREE.Points>(null), geom = useRef<THREE.Group>(null), sunL = useRef<THREE.DirectionalLight>(null), rimL = useRef<THREE.DirectionalLight>(null), hemi = useRef<THREE.HemisphereLight>(null), floor = useRef<THREE.Mesh>(null);
  const mouse = useRef([0, 0]), drag = useRef({ on: false, x: 0, y: 0, yaw: 0, pitch: 0, sy: 0, sp: 0 });
  const cur = useRef({ p: new THREE.Vector3(-9, 4, 12), t: new THREE.Vector3(), f: 0, w: 0, g: 0, m: 0, b: 0, v: 38, inside: false, lamp: 1, drawn: 0, warm: 0 });

  useEffect(() => {
    // the sky, plus two studio strips, baked once into a reflection map
    const pm = new THREE.PMREMGenerator(gl), room = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), skyMat(true)); room.add(ball);
    const env = pm.fromScene(room, .01).texture; scene.environment = env; ball.geometry.dispose(); (ball.material as THREE.Material).dispose();
    const mm = (e: PointerEvent) => {
      mouse.current = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; const d = drag.current;
      if (d.on) { d.yaw += (e.clientX - d.x) * .005; d.pitch = clamp(d.pitch + (e.clientY - d.y) * .003, -.6, .6); d.x = e.clientX; d.y = e.clientY; }
    };
    const down = (e: PointerEvent) => { const el = e.target as HTMLElement; if (!still && el.closest?.('.tour') && !el.closest('button')) Object.assign(drag.current, { on: true, x: e.clientX, y: e.clientY }); };
    const up = () => { drag.current.on = false; }, sc = () => invalidate();
    invalidate();
    addEventListener('pointermove', mm); addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('scroll', sc, { passive: true }); addEventListener('resize', sc);
    return () => { env.dispose(); pm.dispose(); removeEventListener('pointermove', mm); removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('scroll', sc); removeEventListener('resize', sc); };
  }, []);

  useFrame(({ clock, setDpr, viewport }, dt) => {
    // if frames keep arriving late, lower the resolution
    if (!still) { const q = perf.current; q.n++; q.t += Math.min(dt, .25); if (q.n === 60) { if (q.t / q.n > (low ? .045 : .024) && viewport.dpr > .75) setDpr(Math.max(.75, viewport.dpr - .25)); q.n = 0; q.t = 0; } }
    // which section is at the middle of the screen, how far through it we are (g), and the change to the next (f)
    const mid = scrollY + innerHeight * .5, vh = innerHeight * .8;
    const secs = dim ? [] : sectionIds.map(id => document.getElementById(id)).filter(e => !!e);
    let i = 0; secs.forEach((el, n) => { if (mid >= el.offsetTop) i = n; });
    let a = K.about, b = a, f = 0, g = 0;
    if (secs.length) {
      const el = secs[i], next = secs[i + 1], end = el.offsetTop + el.offsetHeight; a = K[el.id]; b = next ? K[next.id] : a;
      if (next) f = clamp((mid - (end - vh)) / vh, 0, 1); g = clamp((mid - el.offsetTop) / Math.max(1, el.offsetHeight - vh), 0, 1);
    }
    const home = a === K.home ? 1 - f : 0, S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp, c = cur.current, d = drag.current;
    const vec = (x: number[], y = x, k = 0) => new THREE.Vector3(...x).lerp(new THREE.Vector3(...y), k);
    const pos = vec(a.p, a.q, S(g, 0, 1)), tgt = vec(a.t, a.u, S(g, 0, 1)), crossing = !!a.inside !== !!b.inside;
    if (a.s) tgt.lerp(vec(a.s), S(Math.sin(g * Math.PI), .55, 1) * .95);
    let e = S(f, 0, 1), veil = 1, inside = !!a.inside;
    if (crossing) {
      // move up to the wall, fade, and continue on the other side of it
      veil = S(Math.abs(2 * f - 1), .04, .5); if (f >= .5) { pos.set(...(b.p as [number, number, number])); tgt.set(...(b.t as [number, number, number])); inside = !!b.inside; } else pos.lerp(tgt, S(f, 0, .5) * (a.inside ? .1 : .45));
      e = f >= .5 ? 1 : 0;
    } else { pos.lerp(vec(b.p), e); tgt.lerp(vec(b.t), e); }
    if (!inside) {
      // On squarer windows the aircraft would sit behind the hero text, so move it right and back
      const asp = innerWidth / innerHeight; if (!narrow && home && asp < 1.6) { const x = Math.min(3, (1.6 - asp) * 6) * home; tgt.x -= x; pos.x -= x; pos.sub(tgt).multiplyScalar(1 + x * .1).add(tgt); }
      if (narrow) { const drop = 2.75 * home; tgt.x *= L(1, .15, home); tgt.y -= drop; pos.y -= drop; pos.sub(tgt).multiplyScalar(L(1.55, 2.2, home)).add(tgt); }
      if (!still) { const near = clamp(pos.distanceTo(tgt) / 9, .08, 1); pos.x += mouse.current[0] * .9 * near; pos.y -= mouse.current[1] * .6 * near; }
    }
    // dragging looks around inside and orbits outside; it eases back once another section arrives
    const tour = secs[f > .5 ? i + 1 : i]?.id.startsWith('tour'); if (!tour) { d.yaw *= .92; d.pitch *= .92; }
    d.sy += (d.yaw - d.sy) * .14; d.sp += (d.pitch - d.sp) * .14;
    const yaw = inside ? d.sy - (still ? 0 : mouse.current[0] * .35) : -d.sy, pitch = inside ? d.sp - (still ? 0 : mouse.current[1] * .2) : d.sp;
    const arm = (inside ? tgt.clone().sub(pos) : pos.clone().sub(tgt)).applyAxisAngle(UP, yaw); const side = new THREE.Vector3().crossVectors(arm, UP).normalize(); arm.applyAxisAngle(side, inside ? pitch : -pitch);
    if (inside) tgt.copy(pos).add(arm); else pos.copy(tgt).add(arm);

    const jump = inside !== c.inside, k = still || jump ? 1 : 1 - Math.exp(-Math.min(dt, .05) * (inside ? 6 : 3.6)); c.inside = inside;
    c.p.lerp(pos, k); c.t.lerp(tgt, k);
    for (const key of ['f', 'w', 'g', 'm', 'b'] as const) c[key] = L(c[key], L(a[key], b[key], e), k);
    c.v = L(c.v, L(a.v ?? 38, b.v ?? 38, e) + (narrow && inside ? 14 : 0), k); c.lamp = L(c.lamp, lights ? 1 : .08, still ? 1 : .08);
    const cam = camera as THREE.PerspectiveCamera; cam.near = inside ? .012 : .1; cam.fov = c.v; cam.updateProjectionMatrix();
    cam.position.copy(c.p); cam.lookAt(c.t);

    const T = still ? 1.3 : clock.elapsedTime, bright = c.b * veil * (dim ? .45 : 1), xray = c.w > .03;
    lines.m.uniforms.t.value = T; lines.m.uniforms.o.value = c.f * veil * (narrow ? .6 : 1) * (dim ? .5 : 1);
    grid.uniforms.o.value = c.g * (dim ? .4 : 1); wire.opacity = c.w * (dim ? .1 : .3);
    for (const [name, m] of Object.entries(mats)) { m.opacity = 1 - c.w * (name === 'metal' || name === 'dark' ? .7 : .95); m.depthWrite = c.w < .5; }
    mats.flap.opacity = (a === K['tour-wing'] ? 1 - e : b === K['tour-wing'] ? e : 0) * (.65 + .35 * Math.sin(T * 3));
    mats.red.color.set('#ff4a3d').multiplyScalar(T % 1.4 < .12 ? 3 : 1); mats.green.color.set('#4dffa0').multiplyScalar(T % 1.4 < .12 ? 3 : 1);
    gl.toneMappingExposure = bright; sky.uniforms.b.value = bright; sky.uniforms.t.value = T;
    // the outer skin is hidden from inside, so the windows show the real wing against the sky
    if (hull.current) hull.current.visible = !inside; if (dome.current) { dome.current.visible = inside; dome.current.position.copy(c.p); }
    if (wires.current) wires.current.visible = xray && !inside; if (floor.current) floor.current.visible = !inside; if (pts.current) pts.current.visible = !inside; if (geom.current) geom.current.visible = !inside && c.m > .01;
    cabin.root.visible = inside || xray;
    // draw the cabin once behind the skin while the page opens, so it does not stutter when first reached
    if (c.warm < 3) { c.warm++; cabin.root.visible = true; sky.uniforms.b.value = 0; if (dome.current) dome.current.visible = c.warm === 1; }
    if (sunL.current && rimL.current && hemi.current) { sunL.current.intensity = inside ? .5 : 1.75; rimL.current.intensity = inside ? 0 : 2.6; hemi.current.intensity = inside ? .16 + .75 * c.lamp : .22; }
    scene.environmentIntensity = inside ? .06 + .3 * c.lamp : .95; scene.environmentRotation.y = still ? 0 : scrollY / innerHeight * .35 + T * .02;
    const fwd = S(-c.p.x, 1.5, 2.4); cabin.sun.position.set(L(c.p.x - .35, -2.72, fwd), .2, 0); cabin.sun.intensity = inside ? .028 * c.lamp : 0;
    cabin.glow.position.set(L(c.p.x - .7, -3.0, fwd), L(.1, .07, fwd), 0); cabin.glow.intensity = inside ? .006 + .01 * (1 - c.lamp) : 0;
    cabin.strip.color.set('#fff6e8').multiplyScalar(.05 + 1.15 * c.lamp); cabin.cove.color.set('#7fc4ff').multiplyScalar(.7 + .5 * (1 - c.lamp));
    if (inside && c.p.x < -1.6 && T - c.drawn > (low ? .25 : .09)) { c.drawn = T; cabin.panel.draw(-d.sy * .5 + Math.sin(T * .4) * .05 - mouse.current[0] * .3, T); }
    if (!still) fans.current.forEach(m => { if (m) m.rotation.x = T * 11; }); meshBg.opacity = c.m * .4;
    if (craft.current) { craft.current.position.y = still || inside ? 0 : Math.sin(T * .5) * .05 * Math.min(1, c.p.length() / 8); craft.current.rotation.x = still || inside ? 0 : Math.sin(T * .33) * .012; }
    if (pts.current && !still) { pts.current.position.x = (T * .12) % 2 - 1; }
    if (geom.current && !still) geom.current.rotation.y = T * .015;
  });

  const cast = !low;
  return (<>
    <hemisphereLight ref={hemi} args={['#9cc4ff', '#0b1018', .5]} />
    <directionalLight ref={sunL} position={[-5, 6, 6]} intensity={2.6} color="#ffeeda" castShadow={cast} shadow-mapSize={[2048, 2048]} shadow-bias={-.0004} shadow-normalBias={.012}><orthographicCamera attach="shadow-camera" args={[-5.5, 5.5, 5.5, -5.5, .5, 20]} /></directionalLight>
    <directionalLight ref={rimL} position={[6, 1, -6]} intensity={2.2} color="#398bff" />
    <group ref={craft}>
      <group ref={hull}>{(['body', 'paint', 'glass', 'frame', 'fin'] as const).map(n => <mesh key={n} geometry={air[n]} material={mats[n]} castShadow={cast} receiveShadow={cast} />)}</group>
      {(['wings', 'metal', 'dark', 'blue', 'red', 'green', 'flap'] as const).map(n => <mesh key={n} geometry={air[n]} material={mats[n]} castShadow={cast} receiveShadow={cast} />)}
      <mesh ref={wires} geometry={air.body} material={wire} />
      {[1, -1].map((s, n) => <group key={s} ref={m => { fans.current[n] = m; }} position={[ENGINE.x - .33, ENGINE.y, s * ENGINE.z]}><mesh geometry={fan} material={blade} /><mesh geometry={spin} material={cone} /></group>)}
      <primitive object={cabin.root} /><primitive object={cabin.sun} /><primitive object={cabin.glow} />
    </group>
    <mesh ref={dome} material={sky} renderOrder={-1} visible={false}><sphereGeometry args={[60, 32, 20]} /></mesh>
    <primitive object={lines.object} />
    <mesh ref={floor} rotation-x={-Math.PI / 2} position-y={-2.1} material={grid}><planeGeometry args={[60, 60]} /></mesh>
    <group ref={geom} position={[0, -1.2, -7]}>
      {!low && <mesh material={meshBg}><torusKnotGeometry args={[3, .7, 140, 14]} /></mesh>}
    </group>
    <points ref={pts} geometry={dust}><pointsMaterial size={.022} color="#7fa6d6" transparent opacity={.55} depthWrite={false} /></points>
  </>);
}

/* Draws at a fixed rate and pauses while an opaque section covers the whole screen. */
function Driver({ fps }: { fps: number }) {
  const invalidate = useThree(s => s.invalidate);
  useEffect(() => {
    let id = 0, last = 0; const gap = 1000 / fps - 2;
    const tick = (now: number) => {
      id = requestAnimationFrame(tick); if (now - last < gap) return;
      const r = document.getElementById('about')?.getBoundingClientRect();
      if (r && r.top <= 0 && r.bottom >= innerHeight) return;
      last = now; invalidate();
    };
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
  }, [fps]);
  return null;
}

export default function Scene({ still, dim, lights }: { still: boolean; dim: boolean; lights: boolean }) {
  const narrow = innerWidth < 800, low = narrow || weak;
  return (
    <Canvas frameloop="demand" dpr={[1, weak ? 1 : narrow ? 1.25 : 1.75]} shadows={low ? false : "percentage"} camera={{ fov: 38, near: .1, far: 80 }} gl={{ antialias: !weak, powerPreference: 'high-performance' }}>
      {!still && <Driver fps={low ? 30 : 60} />}
      <World still={still} narrow={narrow} low={low} dim={dim} lights={lights} />
    </Canvas>
  );
}
