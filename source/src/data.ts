import g1 from './assets/g1.webp'; import g3 from './assets/g3.webp'; import g4 from './assets/g4.webp'; import g5 from './assets/g5.webp'; import g6 from './assets/g6.webp'; import g7 from './assets/g7.webp';
import s1 from './assets/s1.webp'; import s2 from './assets/s2.webp'; import s3 from './assets/s3.webp'; import s4 from './assets/s4.webp'; import s5 from './assets/s5.webp';
export const GITHUB = 'https://github.com/azfarfawwad2911';
export const EMAIL = 'azfarfawwad@gmail.com';
export const LINKEDIN = 'https://www.linkedin.com/in/muhammad-azfar-fawwad-75558a231/';
export const ORCID = 'https://orcid.org/0009-0003-3320-2215';
export const publications = [
  { id: 'gurney', title: 'Gurney Flap Lift Increment and Boundary-Layer Scaling: RANS on a NACA 0012 and a Pre-registered Test on a NACA 4412', doi: '10.5281/zenodo.25782467', date: '30 December 2026', iso: '2026-12-30', field: 'Aerodynamics' },
  { id: 'spar', title: 'Minimum-Mass Composite Tubular Spar for a Small UAV Wing: Effect of the Twist Limit, Material Scatter and Minimum Ply Thickness', doi: '10.5281/zenodo.25782309', date: '30 December 2026', iso: '2026-12-30', field: 'Structures' },
];
export type Fig = { src: string; cap: string };
export type Sec = { h: string; p?: string[]; list?: string[]; eq?: string[]; table?: { head: string[]; rows: string[][]; cap: string }; figs?: Fig[]; widget?: string };
export type Major = { id: string; n: string; title: string; field: string; status: string; intro: string; problem: string; method: string; findings: string[]; tools: string[]; fig: Fig; doi?: string; full: string; sections: Sec[] };

export const majors: Major[] = [
{ id: 'gurney', n: '01', title: 'Aerodynamic analysis of Gurney flaps', field: 'Aerodynamics, CFD', status: 'Preprint on Zenodo, journal review',
 full: 'Gurney flap lift increment and boundary-layer scaling',
 doi: 'https://doi.org/10.5281/zenodo.25782467',
 intro: 'A Gurney flap is a short plate at the trailing edge of an aerofoil. I tested whether the boundary-layer thickness there predicts how much lift the plate adds as Reynolds number changes.',
 problem: 'Flap height is often scaled by chord. An older idea scales it by boundary-layer thickness. Earlier sweeps changed that thickness too little to separate the two.',
 method: 'Steady RANS on NACA 0012 to find a pattern, then a hypothesis written down before any NACA 4412 flap case was run, tested by leaving one Reynolds number out at a time.',
 findings: ['Large flaps (h/δ99 ≥ 0.5): chord scaling predicted better in every testable regime.', 'Small flaps: boundary-layer scaling was better at 0°, with no clear difference at 8°.', 'Against the Li et al. experiment, the lift increment was over-predicted by 0.070 (SA) and 0.053 (SST).'],
 tools: ['Ansys Fluent', 'MATLAB', 'PowerShell / C# mesh script'],
 fig: { src: g3, cap: 'NACA 4412: lift increment against h/c and h/δ99 at 0°, 4° and 8° (Spalart–Allmaras).' },
 sections: [
 { h: 'Abstract', p: ['We tested whether trailing-edge boundary-layer thickness δ99 predicts the Gurney flap lift increment across Reynolds number. NACA 0012 results suggested a two-regime hypothesis, which was pre-registered for a NACA 4412 before its flap results were analysed. Chord scaling was favoured for large flaps. For small flaps the advantage of boundary-layer scaling appeared at 0° only.'] },
 { h: 'Background and problem', p: ['Liebeck reported in 1978 that a flap of 1 to 2 % chord raised the lift of a racing-car wing for a small drag penalty. Giguère et al. (1997) proposed scaling its height by the pressure-side boundary-layer thickness. Thin-aerofoil theory instead gives a lift increment growing with the square root of h/c, with no boundary-layer length.'], list: ['Question: which length scale carries the flap effect across a wide Reynolds number range?', 'Objective: a test that states in advance how the idea could be shown wrong.'] },
 { h: 'Mathematical formulation', eq: ['ΔCl = Cl(h) − Cl(0)', 'ln ΔCl = a + n ln x,   x = h/c or h/δ99', 'RMSE = √(Σ eᵢ² / N),   D = RMSE(h/δ99) − RMSE(h/c)'], p: ['A negative D favours boundary-layer scaling. Intervals on D come from 2000 bootstrap resamples. δ99 is found with the local inviscid velocity method of Griffin et al. (2021) at x = 0.99c.'] },
 { h: 'Geometry and design space', list: ['NACA 0012 with sharp trailing edge and NACA 4412, chord 1 m.', 'Zero-thickness flap normal to the chord on the pressure side.', 'Re of 1, 3, 6 and 12 million; α of 0°, 4° and 8° for the frozen test.', 'NACA 4412 flap heights: 0.25, 0.5, 1 and 2 % chord.'] },
 { h: 'Mesh, boundary conditions and solver', p: ['Structured C-grids from a custom script, far field at 500 chords, first cell height set for wall y+ below about 1. Pressure far-field boundaries at Mach 0.15, 300 K and 101 325 Pa; no-slip walls on the aerofoil and both flap faces. Pressure-based coupled solver with second-order schemes, Spalart–Allmaras for the frozen test.'], table: { head: ['Grid', 'Cells', 'Use'], rows: [['Coarse', '36 864', 'Sensitivity'], ['Medium', '147 456', 'All main results'], ['Medium-fine', '295 392', 'Sensitivity'], ['Fine', '589 824', 'Did not converge']], cap: 'Grid levels' } },
 { h: 'Verification and validation', p: ['Clean NACA 0012 with SA at 10° gave Cl = 1.0895, 0.13 % below the NASA TMR CFL3D value of 1.0909. Against digitised clean NACA 4412 polars, lift RMSE was 0.068 at Re = 3 million and 0.060 at 6 million; the tunnel transition state differs from the fully turbulent CFD.'], table: { head: ['Grid (NACA 4412, 0°)', 'Clean Cl', 'Flap Cl', 'ΔCl'], rows: [['Coarse', '0.446844', '0.663579', '0.216736'], ['Medium', '0.447186', '0.663787', '0.216602'], ['Repaired medium-fine', '0.447235', '0.663512', '0.216276']], cap: 'Grid sensitivity at Re = 6 million' }, figs: [{ src: g1, cap: 'NACA 0012 lift and drag against the Li et al. (2003) experiment.' }, { src: g7, cap: 'Clean NACA 4412 against digitised NACA Report 824 data.' }] },
 { h: 'Results', widget: 'rmse', figs: [{ src: g4, cap: 'NACA 0012 exploratory data: the pattern that led to the hypothesis.' }, { src: g5, cap: 'Change in L/D against the clean aerofoil at equal lift.' }] },
 { h: 'Interpretation', p: ['A flap that is small compared with the boundary layer is sensitive to Reynolds number; a large one much less. At 0° the 0.5 % flap on NACA 0012 gained 19 % in ΔCl across the sweep while δ99 fell 22 %. The result supports a statement about large flaps. It does not show that δ99 is the right scale for small ones.'], widget: 'section' },
 { h: 'Challenges and fixes', list: ['The first medium-fine grid diverged (minimum orthogonal quality 0.00856). Redistributing off-body rows raised it to 0.01514 and both cases converged.', 'Near stall at 12°, the converged state depended on the angle ramp. Those points are shown but left out of fits.', 'Unsteady SST drag stayed sensitive to time step, so no shedding frequency is reported.'] },
 { h: 'Limitations', list: ['Fully turbulent, two-dimensional, zero-thickness flap.', 'Seven cases at Re = 1 million and one at 3 million failed the convergence rule.', 'The threshold 0.5 came from exploratory data; small-flap support depends on it.', 'Validation against flapped experiment exists at one Reynolds number.'] },
 { h: 'Contribution', p: ['Single-author study: method, meshing scripts, simulations, analysis and writing. AI tools (Claude and ChatGPT/Codex) helped with writing, coding and evidence checking, as disclosed in the manuscript.'] },
 { h: 'Conclusions and next steps', p: ['For large flaps, chord predicts the Reynolds number dependence of the lift increment better than boundary-layer thickness. The small-flap question stays open. Useful next steps are a repeat of the frozen test with a second turbulence model and validation at more than one Reynolds number.'] },
 { h: 'Key references', list: ['Liebeck, R. H. (1978). Design of subsonic airfoils for high lift.', 'Giguère, P., Dumas, G., Lemay, J. (1997). AIAA Journal 35(12). doi 10.2514/2.49', 'Li, Y., Wang, J., Zhang, P. (2003). Experimental investigation of lift enhancement on a NACA0012 airfoil using plate/serrated Gurney flaps. Acta Aeronautica et Astronautica Sinica 24(2).', 'Liu, T., Montefort, J. (2007). Thin-airfoil theoretical interpretation for Gurney flap lift enhancement.', 'Griffin, K. P., Fu, L., Moin, P. (2021). Boundary layer thickness in nonequilibrium flows.'] },
 ] },
{ id: 'spar', n: '02', title: 'Composite UAV wing spar structural analysis', field: 'Structures, FEA', status: 'Preprint on Zenodo, journal review',
 full: 'Minimum-mass composite tubular spar for a small UAV wing',
 doi: 'https://doi.org/10.5281/zenodo.25782309',
 intro: 'I searched for the lightest round tube spar for a 2 kg UAV, then asked how far that optimum can be trusted when material properties scatter.',
 problem: 'A spar can be strong enough and still let the wing twist too far. Diameter, wall and layup have to be chosen together.',
 method: 'Classical laminate theory screening in MATLAB under four limits, layered shell finite element checks in Ansys, and Monte Carlo sampling of material properties.',
 findings: ['Lightest carbon tube: 14 mm, [±15]s, 48.1 g, against 78.5 g in aluminium.', 'Twist, not strength, set the design; the 1° limit added 31.5 % mass.', 'The nominal optimum broke the twist limit in 39.42 % of 10,000 samples; a 51.7 g design broke none.'],
 tools: ['MATLAB', 'Ansys Mechanical APDL'],
 fig: { src: s2, cap: 'Mass of the lightest feasible carbon layup by diameter and wall thickness.' },
 sections: [
 { h: 'Abstract', p: ['Lightest round tube spar for a 2 kg UAV (limit load factor 4, 1 m semi-span, 0.2 m chord), limited by 50 mm tip deflection, 1° tip twist, first-ply strength with a safety factor of 1.5 and local buckling. All values are calculated. No spar was built or tested.'] },
 { h: 'Problem and objectives', list: ['What sets the mass of a carbon spar?', 'How far can the deterministic optimum be trusted when material data scatter?', 'How much does the answer depend on the minimum ply thickness?'] },
 { h: 'Materials', table: { head: ['Property', 'CFRP IM7/8552', 'Al 6061-T6'], rows: [['E1 (GPa)', '162.1', '68.9'], ['G12 (GPa)', '4.69', '25.9'], ['Density (kg/m³)', '1575', '2700'], ['Strength used (MPa)', '2323 tension, 1531 compression', '276 yield']], cap: 'NCAMP data for carbon; handbook values for aluminium. A glass/epoxy case with unverified data was kept as a sensitivity only.' } },
 { h: 'Mathematical formulation', eq: ['w(y) = (4W / πL) √(1 − (y/L)²)', 't(y) = w(y)(ξ − 0.25)c + q c² Cm', 'φ(y) = ∫ T(s) / GJ ds      δ = ∫∫ M / EI', 'Strength: Tsai–Wu.  Buckling: knock-down per NASA SP-8007 (2020).'] },
 { h: 'Worked calculation', p: ['For the 14 mm optimum: section area 30.5 mm², so a 1 m tube weighs 48.1 g. Ex = 129.0 GPa and Gxy = 13.9 GPa give EI = 86.9 N·m² and GJ = 18.7 N·m². Root moment is 16.65 N·m and root torque −0.59 N·m. Tip twist is 0.989°, just inside the 1° limit.'], widget: 'tube' },
 { h: 'Finite element model', p: ['SHELL181 layered shell elements, one section layer per ply, 1 mm mapped mesh (44 000 elements for 14 mm, 48 000 for 15 mm), clamped root ring, distributed lift and torque applied as nodal forces. Linear static, eigenvalue buckling, modal and geometrically nonlinear runs.'], list: ['Deflection and twist agreed with the screening within 0.7 %.', 'Strength ratio and buckling factor agreed within about 3 %.', 'Tip twist of the 14 mm tube was 1.0096°, 0.9959° and 0.9915° on 2, 1 and 0.5 mm meshes, so it meets the 1° limit with very little margin.'] },
 { h: 'Results', widget: 'twist', figs: [{ src: s1, cap: 'Mass against torsional stiffness for designs meeting strength and buckling.' }, { src: s3, cap: 'Cost of the tip twist limit.' }, { src: s4, cap: 'Effect of spar position, expressed as dimensionless root torque.' }, { src: s5, cap: 'Minimum-gauge effect and Monte Carlo failure share.' }] },
 { h: 'Robustness', table: { head: ['Design (elliptic lift)', 'Mass', 'Samples over a limit'], rows: [['CFRP 14 mm, nominal', '48.1 g', '39.0 % (N = 2000)'], ['CFRP 15 mm, robust', '51.7 g', '0 % (N = 2000)'], ['Al 19 mm', '78.5 g', '1.4 % (N = 2000)']], cap: 'Assumed scatter: 5 % on stiffness, 10 % on strength.' } },
 { h: 'Interpretation and design improvement', p: ['An optimum sitting on a limit is fragile. Moving from 14 to 15 mm costs 7.5 % in mass and removes the twist failures. Moving the spar aft toward 0.375 chord would also remove the twist penalty, although I did not check that the wing section can hold the tube there.'] },
 { h: 'Limitations', list: ['Bare tube carries all torque; no skin or D-box.', 'No aeroelastic feedback, divergence or flutter analysis.', 'Single pull-up load case at 20 m/s.', '1 mm diameter steps limit mass resolution to about 7.5 %.', 'No physical test.'] },
 { h: 'Contribution', p: ['Single-author study. Claude (Anthropic) helped with writing, brainstorming and coding support, as disclosed in the manuscript. I designed the study, set up and checked all simulations and analyses.'] },
 { h: 'Conclusions and future work', p: ['Carbon was the lightest material at every ply thickness studied, falling from 48.1 g to 23.5 g as plies get thinner. Next steps are bending and torsion tests on real tubes, verified glass data and a nonlinear buckling analysis with imperfections.'] },
 { h: 'Key references', list: ['Megson, T. H. G. Aircraft Structures for Engineering Students, 5th ed.', 'Kaw, A. K. Mechanics of Composite Materials, 2nd ed.', 'NCAMP Hexcel 8552/IM7 qualification data.', 'NASA SP-8007, 2020 revision.', 'Shirk, M. H., Hertz, T. J., Weisshaar, T. A. (1986). Aeroelastic tailoring. J. Aircraft 23(1).'] },
 ] },
{ id: 'pcm', n: '03', title: 'Phase change material thermal energy storage', field: 'Thermal engineering', status: 'Final-year project, in progress',
 full: 'Recovering boiler waste heat with phase change material',
 intro: 'A CFD study, in Ansys Fluent, of a phase change material jacket that stores some of the heat an industrial boiler would otherwise lose.',
 problem: 'Heat leaving a boiler is lost unless something captures it. Melting is uneven, so some solid material can remain after the region nearest the heat source has melted.',
 method: 'Transient thermal simulation of the melting process in Ansys Fluent, compared with published reference data to assess agreement.',
 findings: ['Work is ongoing. Numerical results will be added once they are final and cleared for publication.'],
 tools: ['Ansys Fluent'],
 fig: { src: '', cap: 'Schematic of a PCM jacket (illustration, not simulation output).' },
 sections: [
 { h: 'Overview', p: ['My final-year project takes me from airflow to heat transfer. The jacket surrounds a hot surface and absorbs heat as its material melts.'], widget: 'pcm' },
 { h: 'Objectives', list: ['Follow the melting process over time.', 'Find where solid material remains after the hottest region has melted.', 'Compare the model with published reference data.'] },
 { h: 'Principle', eq: ['Q ≈ m [ cp,s (Tm − T1) + L + cp,l (T2 − Tm) ]'], p: ['Stored heat is the sensible heat below and above the melting point plus the latent heat of fusion L. This is the general relation, not a project result.'] },
 { h: 'Status and limits of this page', p: ['This is a team project in progress. Geometry, mesh, boundary conditions and results are not published here yet.'] },
 ] },
];

export const cats = ['All Projects','Research','Aerospace','CFD','FEA','CAD & Mechanical Design','Thermal Engineering','Manufacturing','Programming & AI','Academic Projects','Industrial Experience'];
export type Work = { id: string; t: string; d: string; tags: string[]; sw?: string; art: string; data?: string };
const A = 'Academic Projects', I = 'Industrial Experience', C = 'CAD & Mechanical Design', T = 'Thermal Engineering', M = 'Manufacturing', P = 'Programming & AI';
export const works: Work[] = [
 { id: 'gurney', t: 'Gurney flap scaling study', d: 'RANS study of what sets the lift added by a trailing-edge flap.', tags: ['Research','Aerospace','CFD'], sw: 'Ansys Fluent, MATLAB', art: 'foil' },
 { id: 'spar', t: 'Composite UAV spar', d: 'Minimum-mass tube under twist, deflection, strength and buckling limits.', tags: ['Research','Aerospace','FEA'], sw: 'MATLAB, Ansys APDL', art: 'tube' },
 { id: 'pcm', t: 'PCM waste heat jacket', d: 'Transient melting study for boiler heat recovery.', tags: ['CFD',T,A], sw: 'Ansys Fluent', art: 'jacket' },
 { id: 'pump', t: 'Boiler feed-water pump at GTR', d: 'I coordinated the team study and collected operating data on the plant visit. With the piping diagram and KSB pump data I calculated head losses, the system curve and net positive suction head, leaving about 3.8 m of margin at 70 °C.', tags: [T,A,I], art: 'curve', data: 'Available NPSH about 8.8 m, required 5 m' },
 { id: 'ibeam', t: 'I-beam design checks', d: 'I drew shear-force and bending-moment diagrams, checked stress and deflection and compared candidate sections. A teammate handled the 3D model and simulation.', tags: [C,A], art: 'beam' },
 { id: 'lathe', t: 'PECO CL200 lathe vibration', d: 'Our team modelled carriage translation and tool bending. The first natural frequency agreed closely across hand and ANSYS models; the second differed by 3.61 % on the finest mesh, which points to how each model represents the tool support.', tags: ['FEA',A,I], sw: 'Ansys', art: 'mode', data: 'Hand / ANSYS: 278.771 / 278.765 Hz and 1665.17 / 1607.14 Hz' },
 { id: 'waste', t: 'Forecasting waste collection', d: 'We split historical readings from 484 containers by time. On 141,853 test cases, gradient boosting slightly improved next-day fill estimates over carrying the last reading forward, raised 1,908 fewer false alarms and missed 66 more full bins. No truck journeys or fuel savings were measured.', tags: [P,A], art: 'bars', data: 'Mean absolute error: persistence 8.29, boosting 8.15 percentage points' },
 { id: 'bin', t: 'Three-bin monitoring concept', d: 'An ESP32 and ThingSpeak workflow with ultrasonic sensing, median filtering and alerts for missing echoes. The dashboard demonstration used simulated data.', tags: [P,A], sw: 'ESP32, ThingSpeak', art: 'signal' },
 { id: 'tower', t: 'Cooling tower experiment', d: 'We crumpled recycled aluminium foil into packing for a lab cooling tower and measured it with six temperature sensors.', tags: [T,A], art: 'jacket', data: 'Average tower effectiveness 86 % for the tested conditions' },
 { id: 'rod', t: 'Cyclic loading of a steel rod', d: 'Stress, strain and fatigue in a simply supported circular rod under repeated loading at midspan.', tags: [C,A], art: 'beam' },
 { id: 'control', t: 'Feedback controller design', d: 'We modelled a physical system in state space and used root locus to see how controller gain affects stability.', tags: [P,A], art: 'signal' },
 { id: 'hx', t: 'Boiler heat recovery', d: 'We compared an existing economiser with a proposed shell-and-tube exchanger, checking tube velocity, Reynolds number and the effect of fouling.', tags: [T,A,I], art: 'jacket' },
 { id: 'cast', t: 'Casting a motorcycle sprocket', d: 'A 3D-printed pattern used to make a sand casting, connecting digital design with mould preparation.', tags: [M,C,A], art: 'gear' },
 { id: 'cool', t: 'Warehouse cooling at GTR', d: 'After inspecting ductwork and airflow we estimated cooling loads and proposed duct and insulation changes, with assumptions where site data was unavailable.', tags: [T,A,I], art: 'curve' },
 { id: 'fan', t: 'Fan rotor balancing', d: 'No-phase balancing of a three-blade fan using an instructor-approved synthetic dataset.', tags: [C,A], art: 'mode' },
 { id: 'trans', t: 'Mechanical transmission and braking', d: 'Two team design studies: gearbox selection for a centre lathe and a front disc brake for a Honda CG125 Deluxe.', tags: [C,A], art: 'gear' },
 { id: 'tyre', t: 'Tyre production and quality', d: 'Coursework following tyre manufacture at GTR and examining curing-related nonconformities, with a related study of boiler operation and water treatment.', tags: [M,A,I], art: 'bars' },
 { id: 'mfg', t: 'Manufacturing processes', d: 'Injection moulding for food containers, machining decisions and component modelling.', tags: [M,C,A], art: 'gear' },
 { id: 'engine', t: 'Engine performance', d: 'Laboratory study of diesel engine performance parameters, alongside coursework on internal combustion engines.', tags: [T,A], art: 'curve' },
];
