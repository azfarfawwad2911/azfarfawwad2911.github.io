import { lazy, Suspense, useState } from 'react';
const TubeViewer = lazy(() => import('./TubeViewer'));

function Bars({ items, unit, max }: { items: { l: string; v: number; c?: string }[]; unit: string; max: number }) {
  return <div className="bars">{items.map(i => <div key={i.l} className="bar"><span>{i.l}</span><i><b style={{ width: `${(i.v / max) * 100}%`, background: i.c }} /></i><em>{i.v} {unit}</em></div>)}</div>;
}
const rm: Record<string, [number, number] | null> = { '0-small': [.0124, .0081], '0-large': [.0079, .0212], '4-small': null, '4-large': [.0038, .0170], '8-small': [.0058, .0054], '8-large': [.0036, .0170] };
const verdict: Record<string, string> = { '0-small': 'Supported: δ99 scaling better', '0-large': 'Supported: chord scaling better', '4-small': 'Not testable: too few cases', '4-large': 'Supported in the primary test; not testable in the noise-floor variant', '8-small': 'Not supported: no clear difference', '8-large': 'Supported: chord scaling better' };
function Rmse() {
  const [a, setA] = useState(0), [r, setR] = useState('large'), k = `${a}-${r}`, v = rm[k];
  return <div className="widget"><h4>Prediction error by regime (NACA 4412, primary test)</h4>
    <div className="seg">{[0, 4, 8].map(x => <button key={x} aria-pressed={a === x} onClick={() => setA(x)}>α = {x}°</button>)}<span />{['small', 'large'].map(x => <button key={x} aria-pressed={r === x} onClick={() => setR(x)}>{x} flaps</button>)}</div>
    {v ? <Bars unit="" max={.022} items={[{ l: 'h/c', v: v[0], c: '#398bff' }, { l: 'h/δ99', v: v[1], c: '#56d8f5' }]} /> : <p className="empty">This regime had 5 cases, one fewer than the pre-registered minimum.</p>}
    <p className="note">{verdict[k]}. Lower RMSE means better prediction of a left-out Reynolds number.</p></div>;
}
function Twist() {
  const lim = ['0.5°', '0.75°', '1°', '1.5°', '2°', '3°', 'none'], m = [55.3, 51.7, 48.1, 48.1, 44.4, 42.0, 36.5], d = ['[±20]s, 16 mm', '[±20]s, 15 mm', '[±15]s, 14 mm', '[±15]s, 14 mm', '[±10]s, 13 mm', 'UD, 16 mm', 'UD, 14 mm'];
  const [i, setI] = useState(2);
  return <div className="widget"><h4>Move the tip twist limit</h4>
    <input type="range" min={0} max={6} value={i} onChange={e => setI(+e.target.value)} aria-label="Tip twist limit" aria-valuetext={lim[i]} />
    <p className="big">{m[i].toFixed(1)} g <small>twist limit {lim[i]}, {d[i]}</small></p>
    <Bars unit="g" max={80} items={[{ l: 'Carbon', v: m[i], c: '#56d8f5' }, { l: 'Aluminium', v: 78.5, c: '#94a3b8' }]} />
    <p className="note">Elliptic lift. Values from the screening study.</p></div>;
}
function Section() {
  const [x, setX] = useState(55);
  const h = (t: number) => .6 * (.2969 * Math.sqrt(t) - .126 * t - .3516 * t * t + .2843 * t ** 3 - .1036 * t ** 4);
  const d = 'M' + [...Array(60)].map((_, i) => { const t = (1 - i / 59) ** 2; return `${40 + t * 520},${110 - h(t) * 520}`; }).join(' ') + ' ' + [...Array(60)].map((_, i) => { const t = (i / 59) ** 2; return `${40 + t * 520},${110 + h(t) * 520}`; }).join(' ') + 'Z';
  const draw = (flap: boolean) => <svg viewBox="0 0 600 210">
    {[30, 55, 80, 140, 165, 190].map((y, i) => <path key={y} d={flap ? `M10 ${y} C200 ${y - (i < 3 ? 26 : 14)} 420 ${y - (i < 3 ? 8 : 10)} 590 ${y + 24}` : `M10 ${y} C200 ${y - (i < 3 ? 18 : 6)} 420 ${y} 590 ${y + 6}`} fill="none" stroke="#56d8f5" strokeOpacity=".55" />)}
    <path d={d} fill="#1c3352" stroke="#f1f5f9" strokeWidth="1.5" />{flap && <path d="M560 110v24h-5v-24Z" fill="#56d8f5" />}<text x="14" y="18" fill="#f1f5f9" fontSize="13">{flap ? 'With Gurney flap' : 'Clean section'}</text></svg>;
  return <div className="widget"><h4>Clean section against flapped section</h4>
    <div className="compare">{draw(true)}<div className="over" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}>{draw(false)}</div><i style={{ left: x + '%' }} /><input type="range" min={0} max={100} value={x} onChange={e => setX(+e.target.value)} aria-label="Compare clean and flapped section" /></div>
    <p className="note">Schematic illustration of the idea, not a computed flow field. Flap drawn larger than scale.</p></div>;
}
export function Pcm({ melt: m }: { melt: number }) {
  return <svg viewBox="0 0 600 300" role="img" aria-label="Schematic of a phase change material jacket around a hot wall">
    <rect x="60" y="30" width="56" height="240" fill="#e2702e" /><rect x="120" y="30" width="420" height="240" fill="#173452" stroke="#94a3b8" />
    <path d={`M120 30 H${180 + m * 3.5} C${170 + m * 3.3} 110 ${130 + m * 2.6} 190 ${125 + m * 1.7} 270 H120Z`} fill="#56d8f5" opacity=".75" />
    {[80, 150, 220].map(y => <path key={y} d={`M75 ${y}h80m-10 -7l10 7l-10 7`} stroke="#fff" fill="none" />)}
    <g fill="#f1f5f9" fontSize="14"><text x="60" y="292">Hot wall</text><text x="130" y="52" fill="#06131f">Liquid</text><text x="530" y="255" textAnchor="end">Solid PCM</text></g></svg>;
}
function PcmW() {
  const [m, setM] = useState(40);
  return <div className="widget"><h4>How a melt front moves</h4><Pcm melt={m} /><label>Heating time <input type="range" min={0} max={100} value={m} onChange={e => setM(+e.target.value)} /></label><p className="note">Illustration only, not project simulation output.</p></div>;
}
export const Widget = ({ name }: { name: string }) => name === 'rmse' ? <Rmse /> : name === 'twist' ? <Twist /> : name === 'section' ? <Section /> : name === 'tube' ? (document.createElement('canvas').getContext('webgl2') ? <Suspense fallback={null}><TubeViewer /></Suspense> : <p className="note">The 3D tube viewer needs WebGL, which this browser has turned off.</p>) : <PcmW />;

export function Art({ k }: { k: string }) {
  const p: Record<string, React.ReactNode> = {
    foil: <><path d="M20 62C45 34 120 34 210 60 120 70 55 80 20 62Z" /><path d="M208 60v13" strokeWidth="4" />{[20, 34, 88, 102].map(y => <path key={y} d={`M5 ${y}C80 ${y - 10} 170 ${y} 235 ${y + 8}`} opacity=".45" />)}</>,
    tube: <>{[...Array(14)].map((_, i) => <ellipse key={i} cx={55 + i * 11} cy={74 - i * 2} rx="15" ry="30" />)}<ellipse cx="55" cy="74" rx="9" ry="20" /></>,
    jacket: <><rect x="55" y="20" width="130" height="80" /><rect x="75" y="36" width="90" height="48" />{[42, 54, 66, 78].map(y => <path key={y} d={`M20 ${y}h200`} opacity=".4" strokeDasharray="6 6" />)}</>,
    curve: <><path d="M30 15v88h185" /><path d="M32 40C100 42 160 58 205 98" /><path d="M32 90C100 86 160 62 205 22" /><circle cx="134" cy="66" r="5" /></>,
    beam: <><path d="M30 45h180M30 57h180" /><path d="M45 57l-12 22h24zM195 57l-12 22h24z" /><path d="M120 10v32m-7-10l7 10 7-10" /><path d="M30 92Q120 116 210 92" opacity=".5" /></>,
    mode: <><path d="M20 60h200" opacity=".35" /><path d="M20 60C55 5 85 5 120 60s65 55 100 0" /><path d="M20 60C55 115 85 115 120 60s65-55 100 0" opacity=".45" /></>,
    bars: <>{[30, 52, 44, 68, 58, 80].map((h, i) => <rect key={i} x={35 + i * 30} y={100 - h} width="18" height={h} />)}<path d="M20 34h205" strokeDasharray="5 5" /></>,
    signal: <><path d="M15 70h30l10-35 14 60 13-45 10 20h28l10-35 14 60 13-45 10 20h48" /><path d="M15 104h210" opacity=".35" /></>,
    gear: <><circle cx="120" cy="60" r="34" strokeWidth="9" strokeDasharray="10 7.8" /><circle cx="120" cy="60" r="26" /><circle cx="120" cy="60" r="8" /><path d="M60 60h120M120 8v104" opacity=".35" strokeDasharray="8 4 2 4" /></>,
  };
  return <svg viewBox="0 0 240 120" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{p[k]}</svg>;
}
