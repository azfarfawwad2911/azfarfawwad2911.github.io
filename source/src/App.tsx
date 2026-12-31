import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
const cv = './cv.pdf'; // fixed address: a hashed name breaks the link in tabs opened before an update
import { cats, EMAIL, GITHUB, LINKEDIN, majors, ORCID, publications, works, type Fig, type Major, type Work } from './data';
import { Art, Pcm, Widget } from './widgets';
const Scene = lazy(() => import('./Scene'));

const webgl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
class Safe extends Component<{ children: ReactNode }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; } render() { return this.state.bad ? null : this.props.children; } }
const nav = [['home', 'Home'], ['featured', 'Featured Work'], ['publications', 'Publications'], ['work', 'All Work'], ['about', 'About'], ['contact', 'Contact']];
const CV = ({ className = 'btn' }) => <a className={className} href={cv} download="Muhammad_Azfar_Fawwad_CV.pdf">Download CV</a>;

let resume: string | null = null;
const go = (id: string) => {
  if (location.hash.startsWith('#/')) { resume = id; location.hash = ''; }
  else document.getElementById(id)?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
};
function useRoute() {
  const [h, setH] = useState(location.hash);
  useEffect(() => { const f = () => setH(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return h.startsWith('#/project/') ? h.slice(10) : null;
}

function Header({ page }: { page: boolean }) {
  const [active, setActive] = useState('home'), [p, setP] = useState(0), [open, setOpen] = useState(false);
  useEffect(() => {
    const f = () => { setP(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)); let a = 'home'; for (const [id] of nav) { const e = document.getElementById(id); if (e && e.getBoundingClientRect().top < innerHeight * .45) a = id; } setActive(a); };
    f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f);
  }, [page]);
  return <header className={p > .005 || page ? 'solid' : ''}>
    <i className="progress" style={{ transform: `scaleX(${p})` }} />
    <button className="logo" onClick={() => go('home')} aria-label="Home"><svg viewBox="0 0 44 28"><path d="M2 26L13 2l11 24M7 18h12M27 26V2h15M27 14h11" /></svg></button>
    <button className="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
    <nav className={open ? 'open' : ''}>{nav.map(([id, l]) => <button key={id} aria-current={!page && active === id ? 'true' : undefined} onClick={() => { setOpen(false); go(id); }}>{l}</button>)}<CV className="btn small" /></nav>
  </header>;
}

const Reveal = ({ children, className = '' }: { children: ReactNode; className?: string }) =>
  <motion.div className={className} initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .12 }} transition={{ duration: .7, ease: [.2, .7, .1, 1] }}>{children}</motion.div>;

function Figure({ f, zoom }: { f: Fig; zoom: (f: Fig) => void }) {
  return <figure><button className="shot" onClick={() => zoom(f)} aria-label={'Enlarge: ' + f.cap}><img src={f.src} alt={f.cap} loading="lazy" /><span>View full screen</span></button><figcaption>{f.cap}</figcaption></figure>;
}
function Lightbox({ f, close }: { f: Fig; close: () => void }) {
  const [big, setBig] = useState(false);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && close(); addEventListener('keydown', k); document.body.style.overflow = 'hidden'; return () => { removeEventListener('keydown', k); document.body.style.overflow = ''; }; }, []);
  return <motion.div className="lightbox" role="dialog" aria-modal="true" aria-label={f.cap} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <div className="lbar"><p>{f.cap}</p><button onClick={() => setBig(!big)}>{big ? 'Fit' : 'Zoom'}</button><button autoFocus onClick={close}>Close</button></div>
    <div className={'lscroll' + (big ? ' big' : '')} onClick={e => e.target === e.currentTarget && close()}><img src={f.src} alt={f.cap} /></div></motion.div>;
}

function Home() {
  return <section id="home" className="hero"><div className="wrap">
    <motion.div className="intro" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .9, ease: [.2, .7, .1, 1] }}>
      <h1>Muhammad Azfar Fawwad</h1>
      <p className="role">Mechanical Engineering<span>Aerodynamics • Computational Mechanics • Aerospace</span></p>
      <p>I study Mechanical Engineering at NED University in Karachi. I use CFD and finite element analysis on aerodynamic, structural and thermal problems, and have written two single-author preprints.</p>
      <p className="seeking">I am seeking a funded research Master’s in aerospace engineering or a close field, starting in autumn 2027 or in 2028.</p>
      <div className="row"><button className="btn primary" onClick={() => go('featured')}>Explore My Work ↗</button><CV /></div>
    </motion.div>
  </div>
    <div className="anno"><span>Illustrative aircraft model</span><span>Streamlines: potential-flow sketch, not CFD results</span></div>
    <button className="cue" onClick={() => go('featured')} aria-label="Scroll to featured work"><i />Scroll</button>
  </section>;
}

function Featured({ zoom }: { zoom: (f: Fig) => void }) {
  return <section id="featured"><div className="wrap">
    <Reveal className="head"><h2><b>02</b>Featured work</h2><p>Two research studies and my final-year project.</p></Reveal>
    {majors.map((m, i) => <Reveal key={m.id} className={'feature f' + i}>
      <div className="visual">{m.fig.src ? <Figure f={m.fig} zoom={zoom} /> : <figure><div className="plate"><Pcm melt={55} /></div><figcaption>{m.fig.cap}</figcaption></figure>}</div>
      <article>
        <p className="meta"><b>{m.n}</b>{m.field}</p>
        <h3>{m.title}</h3>
        <p className="lead">{m.intro}</p>
        <dl><dt>Problem</dt><dd>{m.problem}</dd><dt>Method</dt><dd>{m.method}</dd><dt>Findings</dt><dd><ul>{m.findings.map(f => <li key={f}>{f}</li>)}</ul></dd><dt>Tools</dt><dd>{m.tools.join(', ')}</dd><dt>Status</dt><dd>{m.status}</dd></dl>
        <a className="btn primary" href={'#/project/' + m.id}>View Full Project</a>
      </article></Reveal>)}
  </div></section>;
}

function AllWork() {
  const [cat, setCat] = useState(cats[0]), [q, setQ] = useState('');
  const list = works.filter(w => (cat === cats[0] || w.tags.includes(cat)) && (w.t + w.d + w.tags.join(' ') + (w.sw ?? '')).toLowerCase().includes(q.toLowerCase().trim()));
  return <section id="work"><div className="wrap">
    <Reveal className="head"><h2><b>04</b>All work</h2><p>Research, coursework, lab sessions and plant studies at NED.</p></Reveal>
    <div className="tools"><input type="search" placeholder="Search projects" aria-label="Search projects" value={q} onChange={e => setQ(e.target.value)} />
      <div className="chips">{cats.map(c => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
      <p aria-live="polite">{list.length} of {works.length} projects</p></div>
    <motion.div layout className="grid">
      <AnimatePresence mode="popLayout">{list.map((w, i) => <motion.a layout key={w.id} href={'#/project/' + w.id} className={'card ' + (i % 7 === 0 ? 'wide ' : '') + (i % 7 === 3 ? 'light' : '')} initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .96 }}>
        <div className="thumb"><Art k={w.art} /></div>
        <div><h3>{w.t}</h3><p>{w.d.split('. ')[0].replace(/\.$/, '')}.</p><p className="tags">{w.tags.filter(t => t !== 'Academic Projects').join(' / ') || 'Academic project'}</p>{w.sw && <p className="sw">{w.sw}</p>}<span className="view">View Project</span></div>
      </motion.a>)}</AnimatePresence>
    </motion.div>
    {!list.length && <p className="empty">No project matches. <button className="link" onClick={() => { setQ(''); setCat(cats[0]); }}>Clear search and filters</button></p>}
  </div></section>;
}

const timeline = [
  { y: '2019–2021', t: 'Cambridge O Levels', s: 'Practical Schooling System', d: 'Eight subjects, including Mathematics, Physics, Chemistry, Computer Science and English.' },
  { y: '2021–2023', t: 'Cambridge A Levels', s: 'Whales College and private candidate', d: 'Mathematics, Physics and Chemistry.' },
  { y: '2022–2023', t: 'Private tutor', s: 'Freelance, June to January', d: 'Taught O and A Level Mathematics, Physics and Computer Science with individual lesson plans.' },
  { y: '2023–2027', t: 'BE Mechanical Engineering', s: 'NED University of Engineering and Technology', d: 'CGPA 3.408 / 4.00 (through the 7th semester). Graduation expected October 2027. Coursework includes plant studies at Ghandhara Tyre and Rubber.' },
  { y: '2024', t: 'Sales Associate and AI short course', s: 'E.E.S.S Solutions; NED University', d: 'Handled enquiries from international clients (April to May). Completed an AI short course (August to November).' },
  { y: 'Now', t: 'Research and final-year project', s: 'Preprints on Zenodo', d: 'Gurney flap aerodynamics, composite spar design and PCM thermal storage.' },
];
const skills: [string, string, string, string][] = [
  ['Fl', 'Ansys Fluent', 'Flow and thermal modelling', 'gurney'], ['An', 'Ansys Mechanical', 'Layered shell FEA', 'spar'], ['Ma', 'MATLAB', 'Screening and Monte Carlo', 'spar'], ['SW', 'SolidWorks', '3D parts and drawings', 'mfg'], ['Py', 'Python (basic)', 'Scripting', ''], ['Mt', 'Minitab (basic)', 'Quality statistics', ''], ['Ex', 'Microsoft Excel', 'Data handling', ''], ['AI', 'AI prompt engineering', 'Break a problem into steps and check against my own working', ''], ['Tw', 'Research and technical writing', 'Two single-author preprints', 'gurney'],
];
function Publications() {
  const [done, setDone] = useState('');
  const cite = async (p: typeof publications[number]) => {
    const text = `Fawwad, M. A. (2026). ${p.title} [Preprint]. Zenodo. https://doi.org/${p.doi}`;
    try { await navigator.clipboard.writeText(text); setDone(p.id); } catch { prompt('Copy this citation', text); }
    setTimeout(() => setDone(''), 2500);
  };
  return <section id="publications"><div className="wrap">
    <Reveal className="head"><h2><b>03</b>Research preprints</h2><p>Single-author preprints on Zenodo.</p></Reveal>
    <ul className="pubs">{publications.map(p => <li key={p.id}>
      <div className="when"><time dateTime={p.iso}>{p.date}</time><span>Preprint</span></div>
      <div><h3>{p.title}</h3>
        <p className="by">Muhammad Azfar Fawwad. Zenodo. {p.field}. Preprint.</p>
        <p className="doi">DOI <a href={'https://doi.org/' + p.doi} target="_blank" rel="noreferrer">{p.doi}</a></p>
        <div className="row"><a className="btn small primary" href={'https://doi.org/' + p.doi} target="_blank" rel="noreferrer">Read preprint ↗</a><a className="btn small" href={'#/project/' + p.id}>Project summary</a><button className="btn small" onClick={() => cite(p)}>{done === p.id ? 'Citation copied' : 'Copy citation'}</button></div>
      </div></li>)}</ul>
    <p className="other"><strong>Other research.</strong> Contributing to a review paper on the life cycle assessment of lithium-ion electric vehicle batteries (not published).</p>
  </div></section>;
}

// The portrait appears only if src/assets/photo.(jpg|png|webp) exists.
const photo = Object.values(import.meta.glob<string>('./assets/photo.{jpg,jpeg,png,webp}', { eager: true, import: 'default', query: '?url' }))[0];

function About() {
  const [t, setT] = useState(3);
  return <section id="about" className="paper"><div className="wrap">
    <Reveal className="head"><h2><b>05</b>About me</h2></Reveal>
    <div className="about">
      <Reveal className="bio">
        {photo && <img className="portrait" src={photo} alt="Muhammad Azfar Fawwad" />}
        <p className="lead">I’m a mechanical engineering student in Karachi, drawn to the parts of the subject where aircraft live: the air around a wing and the structure inside it.</p>
      </Reveal>
      <Reveal>
        <p>My two papers look at those two sides. One asks which length scale controls the lift a Gurney flap adds. The other asks how light a UAV spar can be before twist, and material scatter, stop it. My final-year project moves from airflow to heat transfer.</p>
        <p>I am seeking a funded, research-based Master’s in aerospace engineering or a close field, starting in autumn 2027 or in 2028.</p>
      </Reveal>
    </div>
    <Reveal><h3 className="sub">Technical skills and software</h3><div className="skills">{skills.map(([ic, n, d, p]) => { const inner = <><i aria-hidden="true">{ic}</i><div><strong>{n}</strong><span>{d}</span></div></>; return p ? <a key={n} href={'#/project/' + p}>{inner}</a> : <div key={n}>{inner}</div>; })}</div></Reveal>
    <Reveal className="timeline"><h3 className="sub">Education and background</h3><ol>{timeline.map((e, i) => <li key={e.t} className={t === i ? 'on' : ''}><button aria-expanded={t === i} onClick={() => setT(i)}><time>{e.y}</time><strong>{e.t}</strong></button>{t === i && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}><p><em>{e.s}</em>{e.d}</p></motion.div>}</li>)}</ol></Reveal>
    <Reveal><h3 className="sub">Research interests</h3><p>Aerospace engineering, computational fluid dynamics, aerodynamics, computational mechanics, composite structures, finite element analysis, thermal engineering, energy storage and artificial intelligence in engineering.</p>
      <h3 className="sub">Languages</h3><p>English, Urdu, and German (Language I and II completed at NED).</p>
      <h3 className="sub">Academic CV</h3><p>Two pages: education, research, preprints, team projects, skills and experience.</p><CV className="btn primary" /></Reveal>
  </div></section>;
}

function Contact() {
  const [copied, setC] = useState(''), [f, setF] = useState({ name: '', subject: '', msg: '' });
  const copy = async () => { try { await navigator.clipboard.writeText(EMAIL); setC('Email copied'); } catch { setC(EMAIL); } setTimeout(() => setC(''), 2500); };
  const send = (e: React.FormEvent) => { e.preventDefault(); location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(f.subject || 'Hello Azfar')}&body=${encodeURIComponent(f.msg + '\n\n' + f.name)}`; };
  const links: [string, string, string][] = [['✉', 'Email', 'mailto:' + EMAIL], ['in', 'LinkedIn', LINKEDIN], ['GH', 'GitHub', GITHUB], ['iD', 'ORCID', ORCID], ['A', 'Aerodynamics preprint', majors[0].doi!], ['S', 'Structures preprint', majors[1].doi!]];
  return <section id="contact"><div className="wrap contact">
    <Reveal><h2><b>06</b>Let’s Connect.</h2><p className="lead">If you work on aerodynamics, structures or thermal systems, I’d be glad to hear from you about research positions, internships or collaboration.</p>
      <div className="row"><button className="btn primary" onClick={copy}>{copied || 'Copy email'}</button><CV /></div>
      <ul className="social">{links.map(([i, l, h]) => <li key={l}><a href={h} target={h.startsWith('mailto') ? undefined : '_blank'} rel="noreferrer"><i aria-hidden="true">{i}</i>{l}</a></li>)}</ul></Reveal>
    <Reveal><form className="glass" onSubmit={send}>
      <label>Your name<input required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
      <label>Subject<input value={f.subject} onChange={e => setF({ ...f, subject: e.target.value })} /></label>
      <label>Message<textarea required rows={5} value={f.msg} onChange={e => setF({ ...f, msg: e.target.value })} /></label>
      <button className="btn primary">Open in your email app</button></form></Reveal>
  </div>
    <footer><div className="wrap"><b>Muhammad Azfar Fawwad</b><nav>{nav.map(([id, l]) => <button key={id} onClick={() => go(id)}>{l}</button>)}</nav><button className="btn small" onClick={() => go('home')}>Back to top</button></div></footer>
  </section>;
}

function Project({ id, zoom }: { id: string; zoom: (f: Fig) => void }) {
  const major: Major | undefined = majors.find(m => m.id === id), work: Work | undefined = works.find(w => w.id === id);
  const idx = works.findIndex(w => w.id === id), prev = works[(idx - 1 + works.length) % works.length], next = works[(idx + 1) % works.length];
  const [p, setP] = useState(0), [cur, setCur] = useState(0);
  useEffect(() => {
    scrollTo(0, 0);
    const f = () => { setP(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)); let c = 0; document.querySelectorAll<HTMLElement>('.case section').forEach((s, i) => { if (s.getBoundingClientRect().top < 140) c = i; }); setCur(c); };
    addEventListener('scroll', f, { passive: true }); f(); return () => removeEventListener('scroll', f);
  }, [id]);
  if (!work) return <main className="case wrap"><h1>Project not found</h1><button className="btn" onClick={() => go('work')}>Back to all work</button></main>;
  const secs = major?.sections ?? [{ h: 'Overview', p: [work.d] }, ...(work.data ? [{ h: 'Recorded values', p: [work.data] }] : [])];
  return <main className="case wrap">
    <i className="reading" style={{ transform: `scaleX(${p})` }} />
    <button className="link" onClick={() => go(major ? 'featured' : 'work')}>← Back to portfolio</button>
    <h1>{major?.full ?? work.t}</h1>
    <p className="meta">{major ? `${major.field}. ${major.status}.` : `${work.tags.join(', ')}.`} {major?.tools.join(', ') ?? work.sw}</p>
    {major?.doi && <a className="btn primary" href={major.doi} target="_blank" rel="noreferrer">Read the preprint ↗</a>}
    {!major && <div className="plate art"><Art k={work.art} /><small>Illustration</small></div>}
    <div className="cols">
      <aside><ol>{secs.map((s, i) => <li key={s.h}><button aria-current={cur === i} onClick={() => document.getElementById('s' + i)?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })}>{s.h}</button></li>)}</ol></aside>
      <div>{secs.map((s: Major['sections'][number], i) => <section key={s.h} id={'s' + i}><h2>{s.h}</h2>
        {s.p?.map(t => <p key={t}>{t}</p>)}
        {s.eq && <pre>{s.eq.join('\n')}</pre>}
        {s.list && <ul>{s.list.map(t => <li key={t}>{t}</li>)}</ul>}
        {s.table && <div className="scroll"><table><caption>{s.table.cap}</caption><thead><tr>{s.table.head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{s.table.rows.map(r => <tr key={r[0]}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>}
        {s.widget && <Widget name={s.widget} />}
        {s.figs && <div className="figs">{s.figs.map(f => <Figure key={f.src} f={f} zoom={zoom} />)}</div>}
      </section>)}</div>
    </div>
    <div className="pn"><a href={'#/project/' + prev.id}><span>Previous project</span>{prev.t}</a><a href={'#/project/' + next.id}><span>Next project</span>{next.t}</a></div>
  </main>;
}

/* Open stretches of page between sections, where the aircraft behind takes over the screen. */
const stops = {
  wing: ['Outside', 'Engine and wing', 'The bright strip at the trailing edge marks where a Gurney flap would sit. My first preprint asks what sets the lift it adds. Strip not to scale.', 'Drag to orbit'],
  cabin: ['Through the window', 'Inside the cabin', 'Keep scrolling to walk forward between the seats. The wing outside the windows is the same model you just passed.', 'Drag to look around'],
  cockpit: ['Past the front door', 'The flight deck', 'The horizon on the displays follows your view. The displays are drawn for illustration and copy no real aircraft.', 'Drag to look around'],
} as const;
type Lamp = { on: boolean; flip: () => void };
function Tour({ at, next, lamp }: { at: keyof typeof stops; next: string; lamp: Lamp }) {
  if (!webgl || still) return null;
  const [k, t, d, hint] = stops[at];
  return <section id={'tour-' + at} className="tour" aria-label={t}><div className="cap"><p className="meta">{k}</p><h2>{t}</h2><p>{d}</p>
    <div className="row">{at !== 'wing' && <button className="btn small" aria-pressed={!lamp.on} onClick={lamp.flip}>{lamp.on ? 'Dim the lights' : 'Lights on'}</button>}<button className="btn small" onClick={() => go(next)}>Skip</button><span className="hint">{hint}</span></div></div></section>;
}

export default function App() {
  const route = useRoute(), [zoomed, setZ] = useState<Fig | null>(null), [on, setOn] = useState(true);
  const lamp = { on, flip: () => setOn(!on) };
  useEffect(() => { document.title = route ? `${works.find(w => w.id === route)?.t ?? 'Project'} | Azfar Fawwad` : 'Muhammad Azfar Fawwad | Mechanical Engineering'; if (!route && resume) { const id = resume; resume = null; setTimeout(() => document.getElementById(id)?.scrollIntoView(), 60); } }, [route]);
  return <MotionConfig reducedMotion="user">
    <a className="skip" href="#content" onClick={e => { e.preventDefault(); document.getElementById('content')?.focus(); }}>Skip to content</a>
    <div className="bg" aria-hidden="true">{webgl ? <Safe><Suspense fallback={null}><Scene still={still} dim={!!route} lights={on} /></Suspense></Safe> : <div className="fallback"><Art k="foil" /></div>}</div>
    <Header page={!!route} />
    <div id="content" tabIndex={-1}>
      <motion.div key={route ?? 'home'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .45 }}>
        {route ? <Project id={route} zoom={setZ} /> : <><Home /><Tour at="wing" next="featured" lamp={lamp} /><Featured zoom={setZ} /><Tour at="cabin" next="publications" lamp={lamp} /><Publications /><Tour at="cockpit" next="work" lamp={lamp} /><AllWork /><About /><Contact /></>}
      </motion.div>
    </div>
    <AnimatePresence>{zoomed && <Lightbox f={zoomed} close={() => setZ(null)} />}</AnimatePresence>
  </MotionConfig>;
}
