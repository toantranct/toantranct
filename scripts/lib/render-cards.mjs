// Project cards. Two wide "flagship" cards carry real numbers on the right;
// the rest are compact cards laid out two per row in the README.

import { SANS, esc, num, mono, monoW, wrap, lucide, brand, compact } from './util.mjs';

/** Shared card chrome: gradient surface, hairline border, and a light that travels the edge. */
export function shell(t, w, h, label, { body, defs = '', css = '', phase = 0 }) {
  const r = 14;
  const P = 2 * (w - 1 + (h - 1) - 4 * r) + 2 * Math.PI * r;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.surfaceTop}"/><stop offset="1" stop-color="${t.surface}"/></linearGradient>${defs}</defs>
<style>
.glint{animation:glint 10s linear infinite}
@keyframes glint{from{stroke-dashoffset:${num(P)}}to{stroke-dashoffset:0}}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2.2s ease-out infinite}
@keyframes pulse{0%{transform:scale(.7);opacity:.85}100%{transform:scale(3);opacity:0}}
.draw{stroke-dasharray:1;animation:draw 2.4s cubic-bezier(.3,.6,.2,1) both}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.fade{animation:fade 1.2s ease-out .9s both}
@keyframes fade{from{opacity:0}to{opacity:1}}
.rise{animation:rise .6s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}
.grow{transform-box:fill-box;transform-origin:left center;animation:grow 1.5s cubic-bezier(.2,.7,.2,1) both}
@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${r}" fill="url(#bg)" stroke="${t.border}"/>
<rect class="glint" style="animation-delay:-${num(phase, 1)}s" x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${r}" fill="none" stroke="${
    t.accent
  }" stroke-width="1.3" stroke-linecap="round" stroke-opacity=".85" stroke-dasharray="${num(P * 0.07)} ${num(P * 0.93)}"/>
${body}
</svg>
`;
}

function iconTile(t, name, x, y, size) {
  const pad = size * 0.25;
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${num(size * 0.26)}" fill="${t.accent}" fill-opacity=".12" stroke="${
    t.accent
  }" stroke-opacity=".32"/>${lucide(name, x + pad, y + pad, size - pad * 2, t.accent, 1.7)}`;
}

/** A row of technology chips. Stops before overflowing `maxWidth`. */
function chips(t, items, x, y, maxWidth) {
  let cx = x, out = '';
  for (const it of items) {
    const tw = monoW(it.label, 11);
    const iw = it.si ? 18 : 0;
    const w = 11 + iw + tw + 11;
    if (cx + w > x + maxWidth) break;
    out += `<rect x="${num(cx)}" y="${y}" width="${num(w)}" height="22" rx="11" fill="${t.raised}" stroke="${t.border}"/>`;
    if (it.si) out += brand(it.si, cx + 10, y + 5, 12, t);
    out += mono(it.label, cx + 11 + iw, y + 15, 11, `fill="${t.text2}"`);
    cx += w + 6;
  }
  return out;
}

function pill(t, label, x, y, color) {
  const w = monoW(label, 9.5, 0.08) + 14;
  return {
    w,
    svg: `<rect x="${num(x)}" y="${y}" width="${num(w)}" height="16" rx="8" fill="${color}" fill-opacity=".1" stroke="${color}" stroke-opacity=".45"/>${mono(
      label,
      x + 7,
      y + 11.4,
      9.5,
      `fill="${color}"`,
      0.08,
    )}`,
  };
}

const paragraph = (t, lines, x, y, size, lh) =>
  lines
    .map(
      (l, i) =>
        `<text x="${x}" y="${num(y + i * lh)}" font-family="${SANS}" font-size="${size}" fill="${t.text2}">${esc(l)}</text>`,
    )
    .join('');

// ------------------------------------------------------------ wide cards

const WW = 880, WH = 232, PAD = 28, RX = 596, REND = 852;

function wideLeft(t, o, subtitle) {
  const lines = wrap(o.description, 14, 508).slice(0, 3);
  return `${iconTile(t, o.icon, PAD, PAD, 46)}
<text x="88" y="48" font-family="${SANS}" font-size="22" font-weight="700" letter-spacing="-.3" fill="${t.text}">${esc(o.title)}</text>
${subtitle}
${paragraph(t, lines, PAD, 104, 14, 21)}
<text x="${PAD}" y="${104 + lines.length * 21 + 3}" font-family="${SANS}" font-size="12.5" font-style="italic" fill="${t.muted}">${esc(
    o.descriptionVi,
  )}</text>
${chips(t, o.chips, PAD, WH - 24 - 22, 520)}
<path d="M568 ${PAD}V${WH - PAD}" stroke="${t.border}"/>
${lucide('arrow-up-right', REND - 15, PAD - 2, 16, t.muted, 1.6)}`;
}

const bigStat = (t, value, label) =>
  `<text x="${RX}" y="64" font-family="${SANS}" font-size="40" font-weight="700" letter-spacing="-1" fill="${t.text}">${esc(
    value,
  )}</text>${mono(label, RX, 86, 10.5, `fill="${t.muted}"`, 0.08)}`;

/** Secondary figure in the right column of a wide card. */
const smallStat = (t, value, label, x) =>
  `<text x="${x}" y="126" font-family="${SANS}" font-size="21" font-weight="700" letter-spacing="-.3" fill="${t.text}">${esc(
    value,
  )}</text>${mono(label, x, 142, 9.5, `fill="${t.muted}"`, 0.08)}`;

const monthYear = (iso) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }).toUpperCase();

export function renderOverlayCard(t, c, d) {
  const o = c.overlay;
  const rel = d.overlay.releases;
  const total = rel.reduce((s, r) => s + r[2], 0);

  // Cumulative downloads. A release keeps collecting downloads until the next
  // one ships, so its count lands at the next release date.
  const t0 = Date.parse(rel[0][1]), tLast = Date.parse(rel.at(-1)[1]);
  const tEnd = tLast + Math.max(1, tLast - t0) * 0.05;
  const x0 = RX, x1 = REND, yTop = 154, yBot = 196;
  const X = (ts) => x0 + ((ts - t0) / (tEnd - t0)) * (x1 - x0);
  const Y = (v) => yBot - (v / total) * (yBot - yTop);
  let cum = 0;
  const pts = [[X(t0), Y(0)]];
  rel.forEach((r, i) => {
    cum += r[2];
    pts.push([X(i < rel.length - 1 ? Date.parse(rel[i + 1][1]) : tEnd), Y(cum)]);
  });
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${num(p[0])} ${num(p[1])}`).join('');
  const [ex, ey] = pts.at(-1);

  let sx = 88;
  const slug = mono(o.repo, sx, 68, 11, `fill="${t.muted}"`);
  sx += monoW(o.repo, 11) + 10;
  const pub = pill(t, 'PUBLIC', sx, 56.5, t.accent);
  sx += pub.w + 6;
  const stars = d.overlay.stars
    ? `${lucide('star', sx + 1, 58.5, 11, t.warm, 1.5)}${mono(String(d.overlay.stars), sx + 16, 68, 11, `fill="${t.warm}"`)}`
    : '';

  // Fixed figures from the overlay's own analytics (data/content.json).
  const use = o.usage;
  const usage = use
    ? smallStat(t, compact(use.installs, false), 'INSTALLS', RX) +
      smallStat(t, use.peakDailyUsers.toLocaleString('en-US'), 'PEAK DAILY USERS', RX + 104)
    : '';

  const body = `${wideLeft(t, o, slug + pub.svg + stars)}
${bigStat(t, compact(total), `DOWNLOADS · ${rel.length} RELEASES`)}
${usage}
<path class="fade" d="${line}L${num(ex)} ${yBot}L${x0} ${yBot}Z" fill="url(#area)"/>
<path d="M${x0} ${yBot}H${x1}" stroke="${t.border}"/>
<path class="draw" pathLength="1" d="${line}" fill="none" stroke="${t.accent}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
<circle class="pulse" cx="${num(ex)}" cy="${num(ey)}" r="3.5" fill="none" stroke="${t.warm}" stroke-width="1.3"/>
<circle cx="${num(ex)}" cy="${num(ey)}" r="3.5" fill="${t.warm}" stroke="${t.surface}" stroke-width="1.5"/>
${mono(monthYear(rel[0][1]), x0, 212, 9, `fill="${t.muted}"`, 0.08)}
${mono(monthYear(rel.at(-1)[1]), x1, 212, 9, `fill="${t.muted}" text-anchor="end"`, 0.08)}`;

  const usageLabel = use
    ? ` ${use.installs.toLocaleString('en-US')} installs, ${use.peakDailyUsers.toLocaleString('en-US')} daily users at peak.`
    : '';
  return shell(t, WW, WH, `${o.title}: ${o.description} ${compact(total)} downloads across ${rel.length} releases.${usageLabel}`, {
    body,
    defs: `<linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.accent}" stop-opacity=".34"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></linearGradient>`,
  });
}

export function renderDatvietCard(t, c, d) {
  const o = c.datviet, tr = o.traffic;

  let sx = 88;
  const site = mono(o.site, sx, 68, 11, `fill="${t.accent}"`);
  sx += monoW(o.site, 11) + 10;
  const live = pill(t, 'LIVE', sx, 56.5, t.accent);

  // A fixed record figure from data/content.json, not a live reading. It is the
  // game server's capacity, so the wording says "server" outright.
  const pk = o.peakPlayers;
  const players = pk
    ? `<circle class="pulse" cx="${RX + 5}" cy="175.5" r="4" fill="none" stroke="${t.warm}" stroke-width="1.2"/><circle cx="${
        RX + 5
      }" cy="175.5" r="4" fill="${t.warm}"/><text x="${RX + 19}" y="180" font-family="${SANS}" font-size="13.5" fill="${t.text2}"><tspan font-weight="700" fill="${
        t.text
      }">${pk.online} / ${pk.slots}</tspan> players · game server full</text>`
    : '';

  const body = `${wideLeft(t, o, site + live.svg)}
${bigStat(t, compact(tr.visitors, false), 'UNIQUE VISITORS · 30 DAYS')}
${smallStat(t, compact(tr.requests, false), 'REQUESTS', RX)}${smallStat(t, tr.served, 'DATA SERVED', RX + 128)}
<path d="M${RX} 157H${REND}" stroke="${t.border}"/>
${players}
${mono(`CLOUDFLARE · ${tr.period}`, RX, 208, 9, `fill="${t.muted}"`, 0.06)}`;

  return shell(
    t,
    WW,
    WH,
    `${o.title} (${o.site}): ${o.description} ${compact(tr.visitors, false)} unique visitors and ${compact(
      tr.requests,
      false,
    )} requests in 30 days.${pk ? ` Game server full at peak, ${pk.online} of ${pk.slots} players.` : ''}`,
    { body, phase: 3.3 },
  );
}

// ---------------------------------------------------------- compact card

export function renderProjectCard(t, p, index) {
  const w = 432, h = 196, pad = 24;
  const lines = wrap(p.description, 13.5, w - pad * 2 - 6).slice(0, 3);
  const body = `${iconTile(t, p.icon, pad, pad, 40)}
<text x="${pad + 54}" y="${pad + 17}" font-family="${SANS}" font-size="17" font-weight="700" letter-spacing="-.2" fill="${t.text}">${esc(p.title)}</text>
${lucide('lock', pad + 54, pad + 25.5, 10.5, t.muted, 1.4)}${mono('CLOSED SOURCE', pad + 69, pad + 34.5, 9.5, `fill="${t.muted}"`, 0.08)}
${paragraph(t, lines, pad, 94, 13.5, 20)}
${chips(t, p.chips, pad, h - pad - 22, w - pad * 2)}`;
  return shell(t, w, h, `${p.title}: ${p.description}`, { body, phase: 1.7 + index * 2.3 });
}
