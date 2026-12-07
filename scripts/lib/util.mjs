// Shared helpers: escaping, number formatting, text metrics, colour maths,
// icons, and the marching-squares contour generator behind the map motif.

export const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif";
export const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace";

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Fixed-precision number without trailing zeros, so the SVG stays small and stable. */
export function num(x, d = 1) {
  let s = Number(x).toFixed(d);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return s === '-0' ? '0' : s;
}

/** Deterministic PRNG (mulberry32): the same seed always draws the same map. */
export function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- colour

const toRgb = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

export const mix = (a, b, t) => {
  const A = toRgb(a), B = toRgb(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
};
/** Negative amounts darken, positive amounts lighten. */
export const shade = (hex, amt) => (amt < 0 ? mix(hex, '#000000', -amt) : mix(hex, '#ffffff', amt));

export function luminance(hex) {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// ------------------------------------------------------------------ text

/** Monospace advance: every mono string is pinned with textLength, so this is exact. */
export const monoW = (str, size, track = 0) => [...str].length * size * (0.6 + track);

/** Monospace text whose width is identical on every platform font. */
export function mono(str, x, y, size, attrs = '', track = 0) {
  return `<text x="${num(x)}" y="${num(y)}" font-family="${MONO}" font-size="${size}" textLength="${num(
    monoW(str, size, track),
  )}" lengthAdjust="spacing" ${attrs}>${esc(str)}</text>`;
}

/** Approximate width of proportional text. Only used for wrapping and loose layout. */
export function measure(str, size, weight = 400) {
  let w = 0;
  for (const ch of str) {
    if (ch === ' ') w += 0.28;
    else if ("il.,;:'|!".includes(ch)) w += 0.26;
    else if ('jtfr()[]-·"'.includes(ch)) w += 0.36;
    else if ('mw'.includes(ch)) w += 0.84;
    else if ('MW'.includes(ch)) w += 0.92;
    else if (/[0-9]/.test(ch)) w += 0.56;
    else if (ch !== ch.toLowerCase()) w += 0.67;
    else w += 0.54;
  }
  return w * size * (weight >= 600 ? 1.05 : 1);
}

/** Greedy word wrap against the approximate metrics above. */
export function wrap(str, size, maxWidth, weight = 400) {
  const lines = [];
  let line = '';
  for (const word of str.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next, size, weight) > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** 487284 -> "487K+", 1250000 -> "1.2M+", 408210000 -> "408M+". Pass plus=false for point-in-time figures. */
export function compact(n, plus = true) {
  const p = plus ? '+' : '';
  if (n >= 1e8) return `${Math.floor(n / 1e6)}M${p}`;
  if (n >= 1e6) return `${num(Math.floor(n / 1e5) / 10)}M${p}`;
  if (n >= 1e3) return `${Math.floor(n / 1e3)}K${p}`;
  return String(n);
}

// ----------------------------------------------------------------- icons

let ICONS = { lu: {}, si: {} };
export const setIcons = (icons) => (ICONS = icons);

/** Lucide line icon. `sw` is the stroke width in output pixels. */
export function lucide(name, x, y, size, color, sw = 1.6) {
  const inner = ICONS.lu[name];
  if (!inner) throw new Error(`Missing Lucide icon: ${name}`);
  const s = size / 24;
  return `<g transform="translate(${num(x)} ${num(y)}) scale(${num(s, 3)})" fill="none" stroke="${color}" stroke-width="${num(
    sw / s,
    2,
  )}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
}

/** Brand colour nudged so it stays legible on the current theme. */
export function brandColor(hex, t) {
  const lum = luminance(hex);
  if (t.id === 'dark') {
    if (lum < 0.03) return t.text;
    if (lum < 0.18) return mix(hex, '#ffffff', 0.42);
    return hex;
  }
  if (lum > 0.5) return mix(hex, '#000000', 0.36);
  if (lum < 0.03) return t.text;
  return hex;
}

/** Language swatch colour: keep GitHub's colour, only rescue the ones that vanish into the background. */
export function swatch(hex, t) {
  const lum = luminance(hex);
  if (t.id === 'dark') return lum < 0.06 ? mix(hex, '#ffffff', 0.45) : hex;
  return lum > 0.8 ? mix(hex, '#000000', 0.3) : hex;
}

/** Simple Icons brand mark. Falls back to a neutral dot when the slug is unknown. */
export function brand(slug, x, y, size, t) {
  const ic = slug && ICONS.si[slug];
  if (!ic) {
    return `<circle cx="${num(x + size / 2)}" cy="${num(y + size / 2)}" r="${num(size / 5)}" fill="${t.muted}"/>`;
  }
  return `<path transform="translate(${num(x)} ${num(y)}) scale(${num(size / 24, 3)})" fill="${brandColor(
    ic.hex,
    t,
  )}" d="${ic.d}"/>`;
}

// -------------------------------------------------------------- contours

function stitch(segs) {
  const key = (p) => `${Math.round(p[0] * 20)},${Math.round(p[1] * 20)}`;
  const at = new Map();
  segs.forEach((s, i) => {
    for (const p of s) {
      const k = key(p);
      if (!at.has(k)) at.set(k, []);
      at.get(k).push(i);
    }
  });
  const used = new Uint8Array(segs.length);
  const lines = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const line = [segs[i][0], segs[i][1]];
    for (const forward of [true, false]) {
      for (;;) {
        const tip = forward ? line[line.length - 1] : line[0];
        const j = (at.get(key(tip)) || []).find((c) => !used[c]);
        if (j === undefined) break;
        used[j] = 1;
        const [a, b] = segs[j];
        const next = key(a) === key(tip) ? b : a;
        if (forward) line.push(next);
        else line.unshift(next);
      }
    }
    lines.push(line);
  }
  return lines;
}

/** Douglas-Peucker: drops points that do not change the shape. */
function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    let worst = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * (pts[i][0] - ax) - dx * (pts[i][1] - ay)) / len;
      if (d > worst) (worst = d), (idx = i);
    }
    if (worst > eps) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Polyline -> smooth quadratic path through the segment midpoints. */
function smooth(pts) {
  const P = (p) => `${num(p[0])} ${num(p[1])}`;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const closed = pts.length > 3 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 0.1;
  if (closed) {
    const q = pts.slice(0, -1);
    let d = `M${P(mid(q.at(-1), q[0]))}`;
    q.forEach((p, i) => (d += `Q${P(p)} ${P(mid(p, q[(i + 1) % q.length]))}`));
    return `${d}Z`;
  }
  if (pts.length < 3) return `M${P(pts[0])}L${P(pts.at(-1))}`;
  let d = `M${P(pts[0])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    d += `Q${P(pts[i])} ${P(i === pts.length - 2 ? pts[i + 1] : mid(pts[i], pts[i + 1]))}`;
  }
  return d;
}

/**
 * Topographic contour lines: a seeded height field (a few gaussian hills) traced
 * with marching squares, so lines never cross, exactly like a real map.
 * Every third level is returned separately as an "index" contour.
 */
export function contours({ w, h, cell = 10, levels = 8, seed = 1, bumps = 6, margin = 40 }) {
  const rnd = prng(seed);
  const hills = Array.from({ length: bumps }, () => ({
    x: -margin + rnd() * (w + 2 * margin),
    y: -margin + rnd() * (h + 2 * margin),
    s: (0.1 + rnd() * 0.16) * w,
    a: 0.55 + rnd() * 0.9,
  }));
  const field = (x, y) => {
    let v = 0.06 * Math.sin(x / 70 + 1.3) + 0.05 * Math.cos(y / 48);
    for (const b of hills) {
      const dx = x - b.x, dy = (y - b.y) * 1.25;
      v += b.a * Math.exp(-(dx * dx + dy * dy) / (2 * b.s * b.s));
    }
    return v;
  };

  const nx = Math.ceil(w / cell) + 1, ny = Math.ceil(h / cell) + 1;
  const g = [];
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j < ny; j++) {
    g.push([]);
    for (let i = 0; i < nx; i++) {
      const v = field(i * cell, j * cell);
      g[j].push(v);
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }

  const out = { minor: '', major: '' };
  for (let k = 1; k <= levels; k++) {
    const L = lo + ((hi - lo) * k) / (levels + 1);
    const cut = (x1, y1, v1, x2, y2, v2) => {
      const t = (L - v1) / (v2 - v1);
      return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
    };
    const segs = [];
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const x0 = i * cell, y0 = j * cell, x1 = x0 + cell, y1 = y0 + cell;
        const tl = g[j][i], tr = g[j][i + 1], br = g[j + 1][i + 1], bl = g[j + 1][i];
        const idx = (tl > L ? 8 : 0) | (tr > L ? 4 : 0) | (br > L ? 2 : 0) | (bl > L ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        const T = () => cut(x0, y0, tl, x1, y0, tr);
        const R = () => cut(x1, y0, tr, x1, y1, br);
        const B = () => cut(x0, y1, bl, x1, y1, br);
        const Lf = () => cut(x0, y0, tl, x0, y1, bl);
        if (idx === 1 || idx === 14) segs.push([Lf(), B()]);
        else if (idx === 2 || idx === 13) segs.push([B(), R()]);
        else if (idx === 3 || idx === 12) segs.push([Lf(), R()]);
        else if (idx === 4 || idx === 11) segs.push([T(), R()]);
        else if (idx === 6 || idx === 9) segs.push([T(), B()]);
        else if (idx === 7 || idx === 8) segs.push([Lf(), T()]);
        else if (idx === 5) segs.push([Lf(), T()], [B(), R()]);
        else if (idx === 10) segs.push([Lf(), B()], [T(), R()]);
      }
    }
    const d = stitch(segs).map((l) => smooth(simplify(l, 0.45))).join('');
    if (k % 3 === 0) out.major += d;
    else out.minor += d;
  }
  return out;
}
