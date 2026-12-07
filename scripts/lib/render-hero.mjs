// Hero banner: a topographic map with a sweeping minimap radar, echoing the
// map overlay that is the flagship project. Text types itself in pure SMIL.

import { SANS, MONO, esc, num, mono, contours, lucide, compact } from './util.mjs';

const W = 880, H = 300, X0 = 46;
const CX = 722, CY = 150, R = 100;

const polar = (deg, r) => {
  const a = (deg * Math.PI) / 180;
  return [CX + r * Math.sin(a), CY - r * Math.cos(a)];
};

/** Typewriter: each phrase is revealed by a clip rect stepping one glyph at a time. */
function typing(phrases, x, y, size, t) {
  const cw = size * 0.6;
  const TYPE = 0.055, HOLD = 1.9, DEL = 0.024, GAP = 0.45;
  let T = 0;
  const plan = phrases.map((p) => {
    const n = [...p].length, start = T, holdEnd = start + n * TYPE + HOLD;
    T = holdEnd + n * DEL + GAP;
    return { p, n, start, holdEnd };
  });
  const kt = (s) => num(s / T, 5);
  const cur = { v: [num(x)], k: ['0'] };
  let defs = '', texts = '';

  plan.forEach((ph, i) => {
    const v = ['0'], k = ['0'];
    for (let j = 1; j <= ph.n; j++) {
      const at = ph.start + j * TYPE;
      v.push(num(j * cw + 1));
      k.push(kt(at));
      cur.v.push(num(x + j * cw + 2));
      cur.k.push(kt(at));
    }
    for (let j = 1; j <= ph.n; j++) {
      const at = ph.holdEnd + j * DEL;
      v.push(j === ph.n ? '0' : num((ph.n - j) * cw + 1));
      k.push(kt(at));
      cur.v.push(num(x + (ph.n - j) * cw + 2));
      cur.k.push(kt(at));
    }
    // The static width (no animation support) shows the first phrase in full.
    defs += `<clipPath id="ty${i}"><rect x="${num(x - 1)}" y="${num(y - size)}" width="${
      i === 0 ? num(ph.n * cw + 2) : 0
    }" height="${num(size * 1.5)}"><animate attributeName="width" calcMode="discrete" dur="${num(
      T,
      2,
    )}s" repeatCount="indefinite" values="${v.join(';')}" keyTimes="${k.join(';')}"/></rect></clipPath>`;
    texts += `<g clip-path="url(#ty${i})">${mono(ph.p, x, y, size, `fill="${t.accent}" font-weight="600"`)}</g>`;
  });

  const cursor = `<rect class="cur" x="${num(x + plan[0].n * cw + 2)}" y="${num(y - size * 0.86)}" width="2.2" height="${num(
    size * 1.08,
  )}" rx="1" fill="${t.accent}"><animate attributeName="x" calcMode="discrete" dur="${num(
    T,
    2,
  )}s" repeatCount="indefinite" values="${cur.v.join(';')}" keyTimes="${cur.k.join(';')}"/></rect>`;
  return { defs, body: texts + cursor };
}

function radar(t) {
  // Bezel ticks, grouped by weight.
  let minor = '', major = '';
  for (let a = 0; a < 360; a += 6) {
    const len = a % 90 === 0 ? 10 : a % 30 === 0 ? 6 : 3;
    const [x1, y1] = polar(a, R - len), [x2, y2] = polar(a, R);
    const seg = `M${num(x1)} ${num(y1)}L${num(x2)} ${num(y2)}`;
    if (a % 30 === 0) major += seg;
    else minor += seg;
  }

  // The sweep is a stack of wedges that all start at the leading edge, so their
  // opacity adds up into a smooth angular fade. They sit in a stroked group, so
  // each one has to opt out of the stroke or its outline shows as a spoke.
  const STEPS = 30, SPAN = 92;
  let sweep = '';
  for (let k = 1; k <= STEPS; k++) {
    const [x2, y2] = polar((-k * SPAN) / STEPS, R);
    sweep += `<path d="M${CX} ${CY}L${CX} ${CY - R}A${R} ${R} 0 0 0 ${num(x2)} ${num(y2)}Z"/>`;
  }
  sweep = `<g fill="${t.accent}" fill-opacity=".015" stroke="none">${sweep}</g>`;
  sweep += `<line x1="${CX}" y1="${CY}" x2="${CX}" y2="${CY - R}" stroke="${t.accent}" stroke-width="1.4" stroke-opacity=".9"/>`;

  // Waypoints light up as the sweep passes over them, then decay.
  const PERIOD = 6;
  const blips = [
    { a: 38, r: 62 }, { a: 112, r: 76 }, { a: 196, r: 46 }, { a: 262, r: 80 }, { a: 318, r: 54 },
  ]
    .map(({ a, r }) => {
      const [x, y] = polar(a, r);
      const delay = num((a / 360) * PERIOD - PERIOD, 2);
      return `<circle class="ping" cx="${num(x)}" cy="${num(y)}" r="3" fill="none" stroke="${t.accent}" stroke-width="1.2" style="animation-delay:${delay}s"/><circle class="blip" cx="${num(
        x,
      )}" cy="${num(y)}" r="2.6" fill="${t.accent}" style="animation-delay:${delay}s"/>`;
    })
    .join('');

  const compass = [['N', 0, t.accent, 700], ['E', 90, t.muted, 500], ['S', 180, t.muted, 500], ['W', 270, t.muted, 500]]
    .map(([ch, a, fill, weight]) => {
      const [x, y] = polar(a, R + 15);
      return `<text x="${num(x)}" y="${num(y + 3.8)}" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="${weight}" fill="${fill}">${ch}</text>`;
    })
    .join('');

  const trail = [[0, 0], [-16, 20], [-36, 30], [-50, 54], [-74, 62]]
    .map(([dx, dy]) => `${CX + dx} ${CY + dy}`)
    .join(' ');

  return `<circle cx="${CX}" cy="${CY}" r="${R}" fill="${t.radar}" fill-opacity="${t.radarOpacity}"/>
<g clip-path="url(#scope)" fill="none" stroke="${t.accent}">
<use href="#tm" stroke-opacity=".5"/><use href="#tj" stroke-opacity=".85" stroke-width="1.3"/>
<circle cx="${CX}" cy="${CY}" r="${num(R * 0.34)}" stroke-opacity=".3" stroke-dasharray="2 4"/>
<circle cx="${CX}" cy="${CY}" r="${num(R * 0.67)}" stroke-opacity=".3" stroke-dasharray="2 4"/>
<path d="M${CX - R} ${CY}H${CX + R}M${CX} ${CY - R}V${CY + R}" stroke-opacity=".18"/>
<g><animateTransform attributeName="transform" type="rotate" from="0 ${CX} ${CY}" to="360 ${CX} ${CY}" dur="${PERIOD}s" repeatCount="indefinite"/>${sweep}</g>
<polyline class="trail" points="${trail}" stroke="${t.warm}" stroke-width="1.6" stroke-opacity=".8" stroke-dasharray="3 4" stroke-linecap="round"/>
</g>
<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="${t.accent}" stroke-opacity=".6" stroke-width="1.5"/>
<path d="${minor}" stroke="${t.accent}" stroke-opacity=".35"/><path d="${major}" stroke="${t.accent}" stroke-opacity=".8" stroke-width="1.4"/>
${compass}${blips}
<circle class="me" cx="${CX}" cy="${CY}" r="5" fill="none" stroke="${t.warm}" stroke-width="1.4"/>
<path d="M0 -8L5.5 6L0 2.8L-5.5 6Z" transform="translate(${CX} ${CY}) rotate(38)" fill="${t.warm}"/>`;
}

export function renderHero(t, c, d) {
  const topo = contours({ w: W, h: H, cell: 11, levels: 9, seed: 23, bumps: 7 });
  const ty = typing(c.typing, X0 + 2 * 17 * 0.6, 154, 17, t);

  const downloads = d.overlay.releases.reduce((s, r) => s + r[2], 0);
  const stats = [
    [compact(downloads), 'OVERLAY DOWNLOADS'],
    [compact(c.datviet.traffic.visitors, false), 'VISITORS / 30 DAYS'],
    [compact(c.datviet.traffic.requests, false), 'REQUESTS / 30 DAYS'],
    [String(c.datviet.peakPlayers.online), 'PEAK PLAYERS ONLINE'],
  ]
    .map(([value, label], i) => {
      const x = X0 + i * 140;
      return `${i ? `<path d="M${x - 16} 233V269" stroke="${t.border}"/>` : ''}<text x="${x}" y="251" font-family="${SANS}" font-size="20" font-weight="700" fill="${
        t.text
      }">${esc(value)}</text>${mono(label, x, 267, 9.5, `fill="${t.muted}"`, 0.08)}`;
    })
    .join('');

  const corner = (x, y, sx, sy) => `M${x} ${y + 9 * sy}V${y}H${x + 9 * sx}`;
  const corners = corner(13, 13, 1, 1) + corner(W - 13, 13, -1, 1) + corner(13, H - 13, 1, -1) + corner(W - 13, H - 13, -1, -1);

  const label = `${c.name}: full-stack and indie developer from Vietnam. ${c.tagline}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.heroA}"/><stop offset="1" stop-color="${t.heroB}"/></linearGradient>
<linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.heroA}" stop-opacity=".94"/><stop offset=".5" stop-color="${t.heroA}" stop-opacity=".62"/><stop offset=".74" stop-color="${t.heroA}" stop-opacity="0"/></linearGradient>
<clipPath id="frame"><rect width="${W}" height="${H}" rx="16"/></clipPath>
<clipPath id="scope"><circle cx="${CX}" cy="${CY}" r="${R}"/></clipPath>
<path id="tm" d="${topo.minor}"/><path id="tj" d="${topo.major}"/>
${ty.defs}
</defs>
<style>
.cur{animation:blink 1.05s steps(1) infinite}
@keyframes blink{0%{opacity:1}50%{opacity:0}100%{opacity:1}}
.breathe{animation:breathe 9s ease-in-out infinite}
@keyframes breathe{0%,100%{opacity:.72}50%{opacity:1}}
.blip{animation:blip 6s linear infinite}
@keyframes blip{0%,10%{opacity:1}62%,100%{opacity:.22}}
.ping{transform-box:fill-box;transform-origin:center;animation:ping 6s linear infinite}
@keyframes ping{0%{transform:scale(1);opacity:.75}20%,100%{transform:scale(4.4);opacity:0}}
.me{transform-box:fill-box;transform-origin:center;animation:me 2.4s ease-out infinite}
@keyframes me{0%{transform:scale(.7);opacity:.85}100%{transform:scale(2.7);opacity:0}}
.trail{animation:trail 1.3s linear infinite}
@keyframes trail{to{stroke-dashoffset:-14}}
.in{animation:in .8s cubic-bezier(.2,.7,.2,1) both}
@keyframes in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<g clip-path="url(#frame)">
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<g class="breathe" fill="none" stroke="${t.accent}"><use href="#tm" stroke-opacity="${t.contourMinor}"/><use href="#tj" stroke-opacity="${t.contourMajor}" stroke-width="1.3"/></g>
<rect width="${W}" height="${H}" fill="url(#fade)"/>
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="15.5" fill="none" stroke="${t.border}"/>
<path d="${corners}" fill="none" stroke="${t.muted}" stroke-opacity=".55"/>
${radar(t)}
<g class="in">${lucide('map-pin', X0 - 1, 43, 13, t.accent, 1.5)}${mono(c.coords, X0 + 18, 54, 11, `fill="${t.accent}"`, 0.1)}</g>
<text class="in" style="animation-delay:.08s" x="${X0 - 2}" y="114" font-family="${SANS}" font-size="56" font-weight="700" letter-spacing="-1.2" fill="${t.text}">${esc(
    c.name,
  )}<tspan fill="${t.accent}">.</tspan></text>
<g class="in" style="animation-delay:.16s">${mono('>', X0, 154, 17, `fill="${t.muted}"`)}${ty.body}</g>
<text class="in" style="animation-delay:.24s" x="${X0}" y="188" font-family="${SANS}" font-size="15" fill="${t.text2}">${esc(c.tagline)}</text>
<text class="in" style="animation-delay:.3s" x="${X0}" y="209" font-family="${SANS}" font-size="12.5" font-style="italic" fill="${t.muted}">${esc(c.taglineVi)}</text>
<g class="in" style="animation-delay:.38s">${stats}</g>
</svg>
`;
}
