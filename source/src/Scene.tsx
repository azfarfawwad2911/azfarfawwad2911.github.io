import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { buildAircraft, buildFan } from './aircraft';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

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

// camera position, target, airflow, wireframe, grid, mesh, brightness
const K = [
  { p: [-7.4, 3, 10.6], t: [-3.3, -.2, 0], f: .55, w: 0, g: .22, m: 0, b: 1 },      // home
  { p: [-.4, .9, 4.4], t: [-.9, -.1, 1.5], f: .9, w: .05, g: .18, m: 0, b: .75 },    // featured: close on wing
  { p: [-3, 6.5, 7.5], t: [0, -.2, 0], f: .15, w: .5, g: .4, m: .05, b: .45 },        // publications
  { p: [3, 7.5, 7], t: [0, -.3, 0], f: .1, w: 1, g: .5, m: .28, b: .5 },             // all work: CAD
  { p: [0, 11, 1.5], t: [0, 0, 0], f: .06, w: .65, g: .55, m: .04, b: .35 },         // about: drawing view
  { p: [-9, 1.6, 9.5], t: [0, .7, 0], f: .45, w: 0, g: .25, m: 0, b: 1.05 },         // contact: wide
];
export const sectionIds = ['home', 'featured', 'publications', 'work', 'about', 'contact'];

function World({ still, narrow, low, dim }: { still: boolean; narrow: boolean; low: boolean; dim: boolean }) {
  const { gl, scene, camera, invalidate } = useThree();
  const air = useMemo(() => buildAircraft(low), [low]);
  const fan = useMemo(() => buildFan(low), [low]);
  const mats = useMemo(() => {
    const std = (color: string, metalness: number, roughness: number, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, side: THREE.DoubleSide, transparent: true, ...extra });
    return {
      skin: std('#c3cedc', .65, .34), dark: std('#0a1424', .4, .18), metal: std('#e6edf5', 1, .18), accent: std('#2f7de8', .55, .3),
      red: new THREE.MeshBasicMaterial({ color: '#ff5a4f', transparent: true }), green: new THREE.MeshBasicMaterial({ color: '#4dffa0', transparent: true }),
      lines: new THREE.LineBasicMaterial({ color: '#23364f', transparent: true }),
    };
  }, []);
  const wire = useMemo(() => new THREE.MeshBasicMaterial({ color: '#56a8f5', wireframe: true, transparent: true, opacity: 0 }), []);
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
  const craft = useRef<THREE.Group>(null), fans = useRef<(THREE.Mesh | null)[]>([]), perf = useRef({ n: 0, t: 0 }), pts = useRef<THREE.Points>(null), geom = useRef<THREE.Group>(null);
  const mouse = useRef([0, 0]), cur = useRef({ p: new THREE.Vector3(-9, 4, 12), t: new THREE.Vector3(), f: 0, w: 0, g: 0, m: 0, b: 0 });

  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl), env = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environment = env; scene.environmentIntensity = .35;
    const mm = (e: PointerEvent) => { mouse.current = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; };
    const sc = () => invalidate();
    invalidate();
    addEventListener('pointermove', mm); addEventListener('scroll', sc, { passive: true }); addEventListener('resize', sc);
    return () => { env.dispose(); pm.dispose(); removeEventListener('pointermove', mm); removeEventListener('scroll', sc); removeEventListener('resize', sc); };
  }, []);

  useFrame(({ clock, setDpr, viewport }, dt) => {
    // if frames keep arriving late, lower the resolution
    if (!still) { const q = perf.current; q.n++; q.t += Math.min(dt, .25); if (q.n === 60) { if (q.t / q.n > (low ? .045 : .024) && viewport.dpr > .75) setDpr(Math.max(.75, viewport.dpr - .25)); q.n = 0; q.t = 0; } }
    // continuous position between sections
    const mid = scrollY + innerHeight * .5; let s = 0;
    const tops = sectionIds.map(id => document.getElementById(id));
    tops.forEach((el, i) => { if (!el) return; const top = el.offsetTop; if (mid >= top) { const next = tops[i + 1]; const end = next ? next.offsetTop : top + el.offsetHeight; const f = Math.min(1, Math.max(0, (mid - (end - innerHeight * .8)) / (innerHeight * .8))); s = i + (next ? f : 0); } });
    if (dim) s = 4;
    const i = Math.min(K.length - 1, Math.floor(s)), j = Math.min(K.length - 1, i + 1), f = THREE.MathUtils.smoothstep(s - i, 0, 1), a = K[i], b = K[j];
    const k = still ? 1 : 1 - Math.exp(-Math.min(dt, .05) * 3.2), L = THREE.MathUtils.lerp, c = cur.current;
    const mix = (x: number[], y: number[]) => new THREE.Vector3(...x).lerp(new THREE.Vector3(...y), f);
    const pos = mix(a.p, b.p), tgt = mix(a.t, b.t);
    // On squarer windows the aircraft would sit behind the hero text, so move it right and back
    const asp = innerWidth / innerHeight; if (!narrow && s < 1 && asp < 1.6) { const d = Math.min(3, (1.6 - asp) * 6) * (1 - s); tgt.x -= d; pos.x -= d; pos.sub(tgt).multiplyScalar(1 + d * .1).add(tgt); }
    if (narrow) { tgt.x = tgt.x * .15; const drop = s < .5 ? 2.3 : 0; tgt.y -= drop; pos.y -= drop; pos.sub(tgt).multiplyScalar(s < .5 ? 2.2 : 1.55).add(tgt); }
    if (!still) { pos.x += mouse.current[0] * .9; pos.y -= mouse.current[1] * .6; }
    c.p.lerp(pos, k); c.t.lerp(tgt, k);
    for (const key of ['f', 'w', 'g', 'm', 'b'] as const) c[key] = L(c[key], L(a[key], b[key], f), k);
    camera.position.copy(c.p); camera.lookAt(c.t);
    const T = still ? 1.3 : clock.elapsedTime;
    lines.m.uniforms.t.value = T; lines.m.uniforms.o.value = c.f * (narrow ? .6 : 1) * (dim ? .5 : 1);
    grid.uniforms.o.value = c.g * (dim ? .4 : 1); wire.opacity = c.w * (dim ? .14 : .42);
    for (const [name, m] of Object.entries(mats)) { m.opacity = 1 - c.w * (name === 'skin' || name === 'accent' ? .93 : .85); m.depthWrite = c.w < .5; }
    if (!still) fans.current.forEach(m => { if (m) m.rotation.x = T * 9; }); meshBg.opacity = c.m * .4;
    gl.toneMappingExposure = c.b * (dim ? .45 : 1);
    if (craft.current) { craft.current.position.y = still ? 0 : Math.sin(T * .5) * .07; craft.current.rotation.x = still ? 0 : Math.sin(T * .33) * .018; }
    if (pts.current && !still) { pts.current.position.x = (T * .12) % 2 - 1; }
    if (geom.current && !still) geom.current.rotation.y = T * .015;
  });

  return (<>
    <hemisphereLight args={['#9cc4ff', '#0b1018', .55]} />
    <directionalLight position={[-4, 7, 5]} intensity={2.1} color="#eaf3ff" />
    <directionalLight position={[6, 1, -6]} intensity={2.4} color="#398bff" />
    <group ref={craft}>
      {(Object.keys(mats) as (keyof typeof mats)[]).map(k => k === 'lines'
        ? <lineSegments key={k} geometry={air.lines} material={mats.lines} />
        : <mesh key={k} geometry={air[k]} material={mats[k]} />)}
      <mesh geometry={air.skin} material={wire} />
      {[1, -1].map((side, i) => <mesh key={side} ref={m => { fans.current[i] = m; }} geometry={fan} material={mats.metal} position={[-.64, -.42, side * 1.55]} />)}
    </group>
    <primitive object={lines.object} />
    <mesh rotation-x={-Math.PI / 2} position-y={-2.1} material={grid}><planeGeometry args={[60, 60]} /></mesh>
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

export default function Scene({ still, dim }: { still: boolean; dim: boolean }) {
  const narrow = innerWidth < 800, low = narrow || weak;
  return (
    <Canvas frameloop="demand" dpr={[1, weak ? 1 : narrow ? 1.25 : 1.75]} camera={{ fov: 38, near: .1, far: 80 }} gl={{ antialias: !weak, powerPreference: 'high-performance' }}>
      {!still && <Driver fps={low ? 30 : 60} />}
      <World still={still} narrow={narrow} low={low} dim={dim} />
    </Canvas>
  );
}
