/* All surface detail is drawn on canvases at load, so the scene needs no image downloads. */
import * as THREE from 'three';
import { LEN, PANES, X0, NOSE } from './shape';

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
function tex(w: number, h: number, draw: (c: C, w: number, h: number) => void, color = false, repeat = false) {
  const el = document.createElement('canvas'); el.width = w; el.height = h; draw(el.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(el); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const fill = (c: C, s: string) => { c.fillStyle = s; c.fillRect(0, 0, c.canvas.width, c.canvas.height); };
function speckle(c: C, n: number, rgb: string, a: number, w: number, h = w) {
  for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${rgb},${a * rnd()})`; c.fillRect(rnd() * c.canvas.width, rnd() * c.canvas.height, w * rnd() + 1, h * rnd() + 1); }
}

/* Fuselage: canvas x = nose to tail, canvas y = angle with the seam under the belly. */
export function fuselage(low: boolean) {
  const W = low ? 2048 : 4096, H = W / 4, k = W / 4096;
  const X = (x: number) => (x - X0) / LEN * W, Y = (a: number) => (1 - (a + Math.PI) / TAU) * H;
  const doors = (c: C, style: string, lw: number) => { c.strokeStyle = style; c.lineWidth = lw * k; for (const s of [1, -1]) for (const x of [-2.55, -.36, 1.72]) { const y0 = Y(s * .95), y1 = Y(s * 1.9); c.beginPath(); c.roundRect(X(x), Math.min(y0, y1), 82 * k, Math.abs(y1 - y0), 14 * k); c.stroke(); } };
  const panels = (c: C, line: string, dot: string) => {
    c.strokeStyle = line; c.fillStyle = dot; c.lineWidth = 1.6 * k;
    for (let x = -3.05; x < 3.7; x += .27) { c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), H); c.stroke(); for (let y = 0; y < H; y += 7 * k) { c.fillRect(X(x) - 5 * k, y, 1.6 * k, 1.6 * k); c.fillRect(X(x) + 4 * k, y, 1.6 * k, 1.6 * k); } }
    for (const a of [0, .62, 1.12, 1.78, 2.2, 2.7]) for (const s of [1, -1]) { c.beginPath(); c.moveTo(X(-3), Y(s * a)); c.lineTo(X(3.7), Y(s * a)); c.stroke(); for (let x = X(-3); x < W; x += 8 * k) c.fillRect(x, Y(s * a) + 4 * k, 1.6 * k, 1.6 * k); }
  };
  return {
    map: tex(W, H, c => {
      fill(c, '#eef2f6');
      for (const s of [1, -1]) {
        const at = (a: number) => Y(s * a);
        const g = c.createLinearGradient(0, at(2.02), 0, at(2.3)); g.addColorStop(0, '#c3ccd700'); g.addColorStop(1, '#c3ccd7'); c.fillStyle = g; c.fillRect(0, Math.min(at(2.02), at(3.15)), W, Math.abs(at(3.15) - at(2.02)));
        // tail sweep in the site's blue, with a thin cyan edge
        for (const [dx, col] of [[-.09, '#56d8f5'], [0, '#1d5fc4'], [.5, '#143f86']] as [number, string][]) {
          c.fillStyle = col; c.beginPath(); c.moveTo(X(1.62 + dx), at(0)); c.bezierCurveTo(X(1.95 + dx), at(1), X(2.35 + dx), at(1.6), X(3.05 + dx), at(3.15)); c.lineTo(W, at(3.15)); c.lineTo(W, at(0)); c.fill();
        }
      }
      doors(c, '#8d99a8', 2.5); panels(c, 'rgba(70,84,102,.2)', 'rgba(70,84,102,.16)');
      speckle(c, 1400, '60,70,84', .035, 90 * k, 3 * k);
    }, true),
    bump: tex(W, H, c => { fill(c, '#808080'); panels(c, 'rgba(0,0,0,.55)', 'rgba(255,255,255,.35)'); doors(c, '#202020', 4); }),
    rough: tex(W / 4, H / 4, c => { fill(c, '#969696'); speckle(c, 900, '255,255,255', .18, 60, 5); speckle(c, 500, '0,0,0', .14, 40, 6); }),
  };
}

/* Wing: canvas x = root to tip, canvas y = lower trailing edge, leading edge (middle), upper trailing edge. */
export function wing(low: boolean) {
  const W = low ? 512 : 1024, H = W, v = (xc: number, up: number) => (up > 0 ? .5 - Math.sqrt(xc) / 2 : .5 + Math.sqrt(xc) / 2);
  const Y = (xc: number, up: number) => (1 - v(xc, up)) * H;
  const lines = (c: C, s: string, lw: number) => {
    c.strokeStyle = s; c.lineWidth = lw * W / 1024;
    const L = (u0: number, x0: number, u1: number, x1: number, up: number) => { c.beginPath(); c.moveTo(u0 * W, Y(x0, up)); c.lineTo(u1 * W, Y(x1, up)); c.stroke(); };
    for (const up of [1, -1]) {
      L(0, .13, 1, .13, up); L(.02, .74, .93, .74, up); for (const u of [.02, .35, .62, .93]) L(u, .74, u, 1, up);
      L(0, .4, 1, .4, up); for (let u = .08; u < 1; u += .09) L(u, .13, u, .74, up);
    }
    for (const u of [.1, .2, .3, .4, .5, .6]) { L(u, .6, u + .09, .6, 1); L(u, .6, u, .73, 1); L(u + .09, .6, u + .09, .73, 1); }
  };
  const lead = (c: C, s: string) => { c.fillStyle = s; c.fillRect(0, Y(.035, -1) < Y(.035, 1) ? Y(.035, -1) : Y(.035, 1), W, Math.abs(Y(.035, 1) - Y(.035, -1))); };
  return {
    map: tex(W, H, c => { fill(c, '#ccd4de'); c.fillStyle = '#b9c3cf'; c.fillRect(0, Y(.74, 1), W * .93, H - Y(.74, 1)); lead(c, '#e9eef4'); lines(c, 'rgba(50,62,78,.5)', 1.6); speckle(c, 700, '50,60,72', .05, 5, 60); }, true),
    bump: tex(W, H, c => { fill(c, '#808080'); lines(c, '#1c1c1c', 3); }),
    // green = roughness, blue = metalness: polished leading edge, painted elsewhere
    orm: tex(W, H, c => { fill(c, 'rgb(255,110,40)'); speckle(c, 700, '255,150,40', .5, 6, 50); lead(c, 'rgb(255,44,255)'); }),
  };
}

export const fin = () => tex(512, 512, c => {
  const g = c.createLinearGradient(0, 512, 512, 0); g.addColorStop(0, '#143f86'); g.addColorStop(1, '#2f7de8'); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  speckle(c, 200, '255,255,255', .04, 4, 60);
}, true);

export const spinner = () => tex(256, 256, c => { fill(c, '#15181d'); c.strokeStyle = '#f2f5f8'; c.lineWidth = 16; c.beginPath(); for (let i = 0; i <= 60; i++) c.lineTo(i / 60 * 256, 256 - i / 60 * 150); c.stroke(); }, true);

/* One window bay of cabin wall. Transparent where the window is, so the real wing shows through. */
export function bay(aWin: number, a0: number, a1: number, bayLen: number, r: number) {
  const W = 256, H = 1024, y = (a: number) => (a - a0) / (a1 - a0) * H, px = W / bayLen, py = H / ((a1 - a0) * r);
  const hole = (c: C, g: number) => { const w = .05 * px * g, h = .068 * py * g; c.beginPath(); c.roundRect(W / 2 - w / 2, y(aWin) - h / 2, w, h, [w * .45]); };
  return {
    map: tex(W, H, c => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f1f0ec'); g.addColorStop(.6, '#e2e1dc'); g.addColorStop(.82, '#a9adb4'); g.addColorStop(1, '#6d737d'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(80,84,92,.4)'; c.fillRect(0, 0, 2, H);
      hole(c, 1.42); c.fillStyle = '#f7f6f3'; c.shadowColor = 'rgba(40,46,56,.55)'; c.shadowBlur = 18; c.fill(); c.shadowBlur = 0;
      hole(c, 1.16); c.fillStyle = '#b9bcc2'; c.fill();
      c.globalCompositeOperation = 'destination-out'; hole(c, 1); c.fill();
    }, true, true),
    bump: tex(W, H, c => { fill(c, '#808080'); c.fillStyle = '#202020'; c.fillRect(0, 0, 3, H); hole(c, 1.42); c.fillStyle = '#c0c0c0'; c.fill(); hole(c, 1.16); c.fillStyle = '#404040'; c.fill(); }, false, true),
  };
}
const weave = (a: string, b: string, n = 64) => (c: C, w: number) => { fill(c, a); const s = w / n; c.fillStyle = b; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) { c.globalAlpha = .35 + .5 * rnd(); c.fillRect(i * s, j * s, s, s); } c.globalAlpha = 1; };
export const fabric = () => ({ map: tex(256, 256, weave('#24406b', '#1a3157'), true, true), bump: tex(256, 256, weave('#808080', '#404040'), false, true) });
export const carpet = () => tex(256, 256, c => { weave('#28303d', '#1d242f', 128)(c, 256); speckle(c, 300, '86,216,245', .18, 3); }, true, true);
export const bins = () => tex(256, 256, c => { fill(c, '#f0efeb'); c.fillStyle = '#8f949c'; c.fillRect(0, 0, 3, 256); c.fillStyle = '#c9ccd1'; c.beginPath(); c.roundRect(108, 150, 40, 14, 6); c.fill(); speckle(c, 80, '90,95,105', .04, 40, 2); }, true, true);

/* Flight-deck shell: panes cut out, frame posts and rivets drawn round them. */
export function deck() {
  const W = 1024, H = 2048, X = (d: number) => (d - NOSE[0]) / (NOSE[1] - NOSE[0]) * W, Y = (a: number) => (1 - (a + Math.PI) / TAU) * H;
  return tex(W, H, c => {
    fill(c, '#7c8796'); speckle(c, 1500, '20,26,34', .12, 30, 8); c.strokeStyle = 'rgba(20,26,34,.5)'; c.lineWidth = 3;
    for (let i = 1; i < 9; i++) { c.beginPath(); c.moveTo(i * W / 9, 0); c.lineTo(i * W / 9, H); c.stroke(); }
    const pane = (p: number[], s: number, m: number) => { const y0 = Y(s * (p[2] - m)), y1 = Y(s * (p[3] + m)), dx = m * 90; c.beginPath(); c.roundRect(X(p[0]) - dx, Math.min(y0, y1), X(p[1]) - X(p[0]) + 2 * dx, Math.abs(y1 - y0), 16); };
    for (const s of [1, -1]) for (const p of PANES) { pane(p, s, .035); c.fillStyle = '#20262f'; c.fill(); }
    c.globalCompositeOperation = 'destination-out'; for (const s of [1, -1]) for (const p of PANES) { pane(p, s, 0); c.fill(); }
  }, true);
}

export const switches = () => tex(512, 640, c => {
  fill(c, '#2b323d'); c.strokeStyle = '#4b5564'; c.lineWidth = 3;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
    const x = 10 + i * 124, y = 10 + j * 126; c.strokeRect(x, y, 114, 116);
    for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { const on = rnd() > .72; c.fillStyle = on ? (rnd() > .5 ? '#7fe3a1' : '#ffd27a') : '#10151c'; c.fillRect(x + 9 + a * 26, y + 12 + b * 34, 17, 12); c.fillStyle = '#8b97a8'; c.fillRect(x + 9 + a * 26, y + 28 + b * 34, 14, 2); }
  }
}, true);

/* Six illustrative displays. Redrawn while the cockpit is on screen so the horizon follows the view. */
export function displays() {
  const el = document.createElement('canvas'); el.width = 1536; el.height = 512; const c = el.getContext('2d')!;
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const S = 226, box = (i: number) => [14 + i * 254, 34, S, 300] as const;
  const mono = (n: number) => { c.font = `600 ${n}px "IBM Plex Mono", monospace`; };
  const pfd = (i: number, roll: number, T: number) => {
    const [x, y, w, h] = box(i), cx = x + w / 2, cy = y + h * .45; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#05080c'; c.fillRect(x, y, w, h);
    c.save(); c.beginPath(); c.roundRect(x + 48, y + 28, w - 96, h * .66, 14); c.clip(); c.translate(cx, cy + Math.sin(T * .5) * 5); c.rotate(roll); c.fillStyle = '#2f8fe0'; c.fillRect(-300, -400, 600, 400); c.fillStyle = '#7a4a22'; c.fillRect(-300, 0, 600, 400);
    c.fillStyle = '#fff'; c.fillRect(-300, -1.5, 600, 3); for (let p = 1; p < 5; p++) for (const s of [1, -1]) { const L = p % 2 ? 14 : 28; c.fillRect(-L, s * p * 20 - 1, L * 2, 2); } c.restore();
    c.fillStyle = '#ffd84a'; c.fillRect(cx - 44, cy - 3, 26, 6); c.fillRect(cx + 18, cy - 3, 26, 6); c.fillRect(cx - 3, cy - 3, 6, 6);
    for (const [tx, base, st] of [[x + 4, 250, 10], [x + w - 42, 350, 5]]) { c.fillStyle = '#1b2430'; c.fillRect(tx, y + 28, 38, h * .66); c.fillStyle = '#dfe7ef'; mono(13); const o = (T * 3) % 26; for (let k = -1; k < 8; k++) c.fillText(String(base + (4 - k) * st), tx + 5, y + 44 + k * 26 + o); }
    c.fillStyle = '#7fe3a1'; mono(15); c.fillText('SPD  NAV  ALT', x + 40, y + 19); c.fillStyle = '#1b2430'; c.fillRect(x + 48, y + h - 44, w - 96, 26); c.fillStyle = '#dfe7ef'; c.fillText('27   28   29', x + 60, y + h - 25); c.restore();
  };
  const nd = (i: number, roll: number, T: number) => {
    const [x, y, w, h] = box(i), cx = x + w / 2, cy = y + h * .8; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#05080c'; c.fillRect(x, y, w, h); c.translate(cx, cy); c.strokeStyle = '#dfe7ef'; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, 190, -2.5, -.64); c.stroke(); c.setLineDash([6, 8]); c.beginPath(); c.arc(0, 0, 95, -2.6, -.5); c.stroke(); c.setLineDash([]);
    c.save(); c.rotate(roll * .6); for (let k = -10; k < 11; k++) { c.save(); c.rotate(k * .1745); c.fillStyle = '#dfe7ef'; c.fillRect(-1, -190, 2, k % 3 ? 8 : 15); c.restore(); }
    c.strokeStyle = '#6cf0a0'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(8, -80); c.lineTo(-34, -150); c.lineTo(-20, -250); c.stroke(); c.restore();
    const sw = Math.sin(T * 1.1) * .8 - Math.PI / 2; const g = c.createRadialGradient(0, 0, 10, 0, 0, 185); g.addColorStop(0, '#56d8f500'); g.addColorStop(1, '#56d8f544'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 185, sw - .16, sw + .16); c.fill();
    c.fillStyle = '#ffd84a'; c.fillRect(-2, -14, 4, 28); c.fillRect(-13, -3, 26, 4); c.restore();
  };
  const eng = (i: number, T: number, sys: boolean) => {
    const [x, y, w, h] = box(i); c.fillStyle = '#05080c'; c.fillRect(x, y, w, h);
    if (sys) { c.strokeStyle = '#6cf0a0'; c.lineWidth = 3; mono(14); c.fillStyle = '#dfe7ef'; c.fillText('FUEL', x + 14, y + 26); for (let k = 0; k < 3; k++) { c.strokeRect(x + 14 + k * 70, y + 50, 56, 70); c.beginPath(); c.moveTo(x + 42 + k * 70, y + 120); c.lineTo(x + 42 + k * 70, y + 180); c.stroke(); } c.beginPath(); c.moveTo(x + 42, y + 180); c.lineTo(x + 182, y + 180); c.stroke(); c.fillStyle = '#56d8f5'; for (let k = 0; k < 4; k++) c.fillRect(x + 14, y + 212 + k * 20, 90 + 20 * k, 6); return; }
    for (let e = 0; e < 2; e++) for (let r = 0; r < 2; r++) { const cx = x + 60 + e * 106, cy = y + 76 + r * 104, v = .72 + .015 * Math.sin(T * 2 + e + r); c.lineWidth = 5; c.strokeStyle = '#3a4656'; c.beginPath(); c.arc(cx, cy, 38, Math.PI * .9, TAU); c.stroke(); c.strokeStyle = '#6cf0a0'; c.beginPath(); c.arc(cx, cy, 38, Math.PI * .9, Math.PI * (.9 + 1.1 * v)); c.stroke(); c.fillStyle = '#6cf0a0'; mono(17); c.fillText((v * 118).toFixed(1), cx - 22, cy + 6); }
    c.fillStyle = '#7fe3a1'; mono(13); c.fillText('CRUISE  ILLUSTRATION', x + 14, y + 278);
  };
  const draw = (roll: number, T: number) => {
    c.fillStyle = '#2a313b'; c.fillRect(0, 0, 1536, 512); for (let i = 0; i < 6; i++) { const [x, y, w, h] = box(i); c.fillStyle = '#0f1318'; c.fillRect(x - 7, y - 7, w + 14, h + 14); }
    pfd(0, roll, T); nd(1, roll, T); eng(2, T, false); eng(3, T, true); nd(4, roll, T); pfd(5, roll, T);
    for (let i = 0; i < 30; i++) { c.fillStyle = i % 7 ? '#11161d' : '#7fe3a1'; c.beginPath(); c.roundRect(20 + i * 50.5, 380, 32, 20, 4); c.fill(); c.fillStyle = '#7d899a'; c.beginPath(); c.arc(36 + i * 50.5, 444, i % 3 ? 7 : 13, 0, TAU); c.fill(); }
    t.needsUpdate = true;
  };
  draw(0, 0); return { t, draw };
}
