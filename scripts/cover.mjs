// Facebook cover in the same visual language as the profile hero, as a static SVG.
//
//   node scripts/cover.mjs <output-dir>
//
// Facebook shows one upload two ways: desktop crops it to 820x312 (top and
// bottom trimmed), phones crop it to 640x360 (sides trimmed). The canvas is
// therefore 820x360 and everything that matters stays inside the 640x312
// rectangle both crops share. The profile picture also sits over the lower
// left corner, so the text block ends above it.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { THEMES } from './lib/theme.mjs';
import { SANS, MONO, esc, num, mono, measure, contours, lucide, setIcons } from './lib/util.mjs';
import { headlineStats, statGroups } from './lib/stats.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const c = read('data/content.json');
const d = read('data/snapshot.json');
setIcons(read('data/icons.json'));

const W = 820, H = 360;
const SAFE = { x0: 90, x1: 730, y0: 24, y1: 336 }; // shared by the desktop and the phone crop
const X0 = SAFE.x0 + 20;
const CX = 612, CY = 166, R = 96;
const LIMIT = CX - R - 15 - 10 - X0; // width left for text before the compass letters

const COPY = {
  tagline: 'I build desktop game tools, iOS apps & web products.',
  taglineVi: 'Mình làm tool cho game, app iOS và sản phẩm web.',
  links: 'github.com/toantranct  ·  datviet.app',
};

const polar = (deg, r) => {
  const a = (deg * Math.PI) / 180;
  return [CX + r * Math.sin(a), CY - r * Math.cos(a)];
};

function radar(t) {
  let minor = '', major = '';
  for (let a = 0; a < 360; a += 6) {
    const len = a % 90 === 0 ? 10 : a % 30 === 0 ? 6 : 3;
    const [x1, y1] = polar(a, R - len), [x2, y2] = polar(a, R);
    const seg = `M${num(x1)} ${num(y1)}L${num(x2)} ${num(y2)}`;
    if (a % 30 === 0) major += seg;
    else minor += seg;
  }

  // The sweep frozen mid-turn: stacked wedges whose opacity adds up to a fade.
  const STEPS = 30, SPAN = 92, HEADING = 24;
  let sweep = '';
  for (let k = 1; k <= STEPS; k++) {
    const [x2, y2] = polar((-k * SPAN) / STEPS, R);
    sweep += `<path d="M${CX} ${CY}L${CX} ${CY - R}A${R} ${R} 0 0 0 ${num(x2)} ${num(y2)}Z"/>`;
  }
  sweep = `<g transform="rotate(${HEADING} ${CX} ${CY})"><g fill="${t.accent}" fill-opacity=".016" stroke="none">${sweep}</g><line x1="${CX}" y1="${CY}" x2="${CX}" y2="${
    CY - R
  }" stroke="${t.accent}" stroke-width="1.4" stroke-opacity=".9"/></g>`;

  // One waypoint has just been swept and is still glowing; the others have faded.
  const blips = [
    { a: 338, r: 60, lit: 1, ring: true }, { a: 66, r: 70, lit: 0.3 }, { a: 112, r: 78, lit: 0.3 },
    { a: 196, r: 46, lit: 0.35 }, { a: 262, r: 80, lit: 0.5 },
  ]
    .map(({ a, r, lit, ring }) => {
      const [x, y] = polar(a, r);
      return `${
        ring ? `<circle cx="${num(x)}" cy="${num(y)}" r="7.5" fill="none" stroke="${t.accent}" stroke-width="1.2" stroke-opacity=".55"/>` : ''
      }<circle cx="${num(x)}" cy="${num(y)}" r="2.8" fill="${t.accent}" fill-opacity="${lit}"/>`;
    })
    .join('');

  const compass = [['N', 0, t.accent, 700], ['E', 90, t.muted, 500], ['S', 180, t.muted, 500], ['W', 270, t.muted, 500]]
    .map(([ch, a, fill, weight]) => {
      const [x, y] = polar(a, R + 15);
      return `<text x="${num(x)}" y="${num(y + 3.8)}" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="${weight}" fill="${fill}">${ch}</text>`;
    })
    .join('');

  const trail = [[0, 0], [-16, 20], [-36, 30], [-50, 54], [-74, 62]].map(([dx, dy]) => `${CX + dx} ${CY + dy}`).join(' ');

  return `<circle cx="${CX}" cy="${CY}" r="${R}" fill="${t.radar}" fill-opacity="${t.radarOpacity}"/>
<g clip-path="url(#scope)" fill="none" stroke="${t.accent}">
<use href="#tm" stroke-opacity=".5"/><use href="#tj" stroke-opacity=".85" stroke-width="1.3"/>
<circle cx="${CX}" cy="${CY}" r="${num(R * 0.34)}" stroke-opacity=".3" stroke-dasharray="2 4"/>
<circle cx="${CX}" cy="${CY}" r="${num(R * 0.67)}" stroke-opacity=".3" stroke-dasharray="2 4"/>
<path d="M${CX - R} ${CY}H${CX + R}M${CX} ${CY - R}V${CY + R}" stroke-opacity=".18"/>
${sweep}
<polyline points="${trail}" stroke="${t.warm}" stroke-width="1.6" stroke-opacity=".85" stroke-dasharray="3 4" stroke-linecap="round"/>
</g>
<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="${t.accent}" stroke-opacity=".6" stroke-width="1.5"/>
<path d="${minor}" stroke="${t.accent}" stroke-opacity=".35"/><path d="${major}" stroke="${t.accent}" stroke-opacity=".8" stroke-width="1.4"/>
${compass}${blips}
<circle cx="${CX}" cy="${CY}" r="9" fill="none" stroke="${t.warm}" stroke-width="1.2" stroke-opacity=".5"/>
<path d="M0 -8L5.5 6L0 2.8L-5.5 6Z" transform="translate(${CX} ${CY}) rotate(38)" fill="${t.warm}"/>`;
}

function render(t) {
  const topo = contours({ w: W, h: H, cell: 11, levels: 9, seed: 23, bumps: 7 });
  const role = c.typing[0];
  const size = 17, cw = size * 0.6, tx = X0 + 2 * cw;

  // Two labelled groups, so the game server's 550 slots are not read as the overlay's users.
  const row = statGroups(t, headlineStats(c, d, { short: true }), X0, 188, { value: 21, label: 9.5, track: 0.05, gap: 16, groupGap: 26 });
  if (row.end > X0 + LIMIT) throw new Error(`Stats end at ${Math.round(row.end)}px, past the ${X0 + LIMIT}px text column.`);
  const stats = row.svg;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.heroA}"/><stop offset="1" stop-color="${t.heroB}"/></linearGradient>
<linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.heroA}" stop-opacity=".94"/><stop offset=".5" stop-color="${t.heroA}" stop-opacity=".62"/><stop offset=".72" stop-color="${t.heroA}" stop-opacity="0"/></linearGradient>
<clipPath id="scope"><circle cx="${CX}" cy="${CY}" r="${R}"/></clipPath>
<path id="tm" d="${topo.minor}"/><path id="tj" d="${topo.major}"/>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<g fill="none" stroke="${t.accent}"><use href="#tm" stroke-opacity="${t.contourMinor}"/><use href="#tj" stroke-opacity="${t.contourMajor}" stroke-width="1.3"/></g>
<rect width="${W}" height="${H}" fill="url(#fade)"/>
${radar(t)}
${lucide('map-pin', X0 - 1, 41, 13, t.accent, 1.5)}${mono(c.location, X0 + 18, 52, 11, `fill="${t.accent}"`, 0.1)}
<text x="${X0 - 2}" y="105" font-family="${SANS}" font-size="55" font-weight="700" letter-spacing="-1.2" fill="${t.text}">${esc(c.name)}<tspan fill="${t.accent}">.</tspan></text>
${mono('>', X0, 134, size, `fill="${t.muted}"`)}${mono(role, tx, 134, size, `fill="${t.accent}" font-weight="600"`)}
<rect x="${num(tx + [...role].length * cw + 3)}" y="${num(134 - size * 0.86)}" width="2.2" height="${num(size * 1.08)}" rx="1" fill="${t.accent}"/>
<text x="${X0}" y="158" font-family="${SANS}" font-size="15" fill="${t.text2}">${esc(COPY.tagline)}</text>
<text x="${X0}" y="176" font-family="${SANS}" font-size="12.5" font-style="italic" fill="${t.muted}">${esc(COPY.taglineVi)}</text>
${stats}
${mono(COPY.links, SAFE.x1 - 6, 317, 12, `fill="${t.text2}" text-anchor="end"`, 0.02)}
</svg>
`;
}

// Layout guard: the text column must stop short of the radar's compass.
for (const [name, width] of [
  ['tagline', measure(COPY.tagline, 15)],
  ['role line', (2 + [...c.typing[0]].length) * 17 * 0.6 + 6],
]) {
  if (width > LIMIT) throw new Error(`${name} is ${Math.round(width)}px wide, over the ${LIMIT}px text column.`);
}

const out = path.resolve(process.argv[2] ?? path.join(root, '.cover'));
fs.mkdirSync(out, { recursive: true });
for (const t of Object.values(THEMES)) fs.writeFileSync(path.join(out, `cover-${t.id}.svg`), render(t));
console.log(`Wrote cover-dark.svg and cover-light.svg to ${out} (canvas ${W}x${H}, safe area ${SAFE.x1 - SAFE.x0}x${SAFE.y1 - SAFE.y0}).`);
