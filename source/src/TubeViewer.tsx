import { Canvas, useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import * as THREE from 'three';

function Tube({ explode }: { explode: number }) {
  const g = useRef<THREE.Group>(null), drag = useRef<number | null>(null), spin = useRef(.6);
  useFrame((_, dt) => { if (drag.current === null) spin.current += dt * .15; if (g.current) g.current.rotation.y = spin.current; });
  const cols = ['#398bff', '#56d8f5', '#56d8f5', '#398bff'];
  return <group ref={g} rotation={[.25, .6, 0]} onPointerDown={e => { drag.current = e.clientX; }} onPointerUp={() => { drag.current = null; }} onPointerMove={e => { if (drag.current !== null) { spin.current += (e.clientX - drag.current) * .01; drag.current = e.clientX; } }}>
    {cols.map((c, i) => { const r = 1 - i * .07, len = 3.2 + i * explode; return <group key={i} rotation-z={Math.PI / 2}>
      <mesh><cylinderGeometry args={[r, r, len, 64, 1, true]} /><meshStandardMaterial color={c} metalness={.35} roughness={.4} side={THREE.DoubleSide} transparent opacity={.55} /></mesh>
      {[...Array(14)].map((_, k) => <Helix key={k} r={r + .004} len={len} a={(k / 14) * Math.PI * 2} dir={i === 0 || i === 3 ? 1 : -1} />)}</group>; })}
  </group>;
}
function Helix({ r, len, a, dir }: { r: number; len: number; a: number; dir: number }) {
  const geo = new THREE.BufferGeometry().setFromPoints([...Array(30)].map((_, i) => { const y = -len / 2 + len * i / 29, th = a + dir * y * Math.tan(15 * Math.PI / 180) / r; return new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r); }));
  return <primitive object={new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#f1f5f9', transparent: true, opacity: .5 }))} />;
}
export default function TubeViewer() {
  const [e, setE] = useState(.5);
  return <div className="widget"><h4>[±15]s tube, four plies: drag to turn</h4>
    <div className="viewer"><Canvas camera={{ position: [0, 1.2, 6.4], fov: 36 }} dpr={[1, 1.6]}><ambientLight intensity={.9} /><directionalLight position={[3, 5, 4]} intensity={2} /><Tube explode={e} /></Canvas></div>
    <label>Separate plies <input type="range" min={0} max={1.1} step={.05} value={e} onChange={ev => setE(+ev.target.value)} /></label>
    <p className="note">Illustrative model, not to scale. The study design is 14 mm outer diameter with a 0.732 mm wall.</p></div>;
}
