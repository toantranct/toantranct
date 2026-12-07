// Full-width panels: tech stack, language mix, section headings and the contact card.

import { SANS, esc, num, mono, monoW, measure, lucide, brand, swatch, contours } from './util.mjs';
import { shell } from './render-cards.mjs';

const W = 880;

export function renderStack(t, c) {
  const h = 212, colW = 210, x0 = 28;
  let body = '';
  c.stack.forEach((col, i) => {
    const x = x0 + i * colW;
    body += `${lucide(col.icon, x, 26, 15, t.accent, 1.6)}${mono(col.label, x + 23, 38, 10.5, `fill="${t.text2}"`, 0.1)}<path d="M${x} 52H${
      x + colW - 30
    }" stroke="${t.border}"/>`;
    col.items.forEach((it, k) => {
      const y = 79 + k * 26;
      body += `<g class="rise" style="animation-delay:${num(0.1 + i * 0.07 + k * 0.05, 2)}s">${brand(it.si, x, y - 12, 15, t)}<text x="${
        x + 25
      }" y="${y}" font-family="${SANS}" font-size="13.5" fill="${t.text}">${esc(it.name)}</text></g>`;
    });
  });
  const label = `Tech stack. ${c.stack.map((col) => `${col.label}: ${col.items.map((it) => it.name).join(', ')}`).join('. ')}.`;
  return shell(t, W, h, label, { body, phase: 5 });
}

/** Blends code size with how many repos use a language, so one huge bundle cannot dominate. */
export function rankLanguages(c, d) {
  const hide = new Set(c.languages.hide);
  const top = d.languages
    .filter((l) => !hide.has(l.name))
    .map((l) => ({ ...l, score: Math.sqrt(l.size * l.repos) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, c.languages.top);
  const sum = top.reduce((s, l) => s + l.score, 0);
  return top.map((l) => ({ ...l, share: l.score / sum }));
}

export function renderLanguages(t, c, d) {
  const h = 138, x0 = 28, barW = W - 56, barY = 54, barH = 10;
  const langs = rankLanguages(c, d).map((l) => ({ ...l, color: swatch(l.color.toLowerCase(), t) }));

  let x = x0, bar = '';
  langs.forEach((l, i) => {
    const w = l.share * barW;
    bar += `<rect x="${num(x)}" y="${barY}" width="${num(Math.max(0, w - (i < langs.length - 1 ? 2 : 0)))}" height="${barH}" fill="${l.color}"/>`;
    x += w;
  });

  const colW = barW / 4;
  const legend = langs
    .map((l, i) => {
      const lx = x0 + (i % 4) * colW, ly = 94 + Math.floor(i / 4) * 24;
      return `<g class="rise" style="animation-delay:${num(0.3 + i * 0.05, 2)}s"><circle cx="${num(lx + 5)}" cy="${ly - 4.5}" r="4.5" fill="${
        l.color
      }"/><text x="${num(lx + 18)}" y="${ly}" font-family="${SANS}" font-size="13" fill="${t.text}">${esc(l.name)}</text>${mono(
        `${num(l.share * 100, 1)}%`,
        lx + colW - 26,
        ly,
        11,
        `fill="${t.muted}" text-anchor="end"`,
      )}</g>`;
    })
    .join('');

  const note = `${d.repos} REPOSITORIES · PUBLIC + PRIVATE`;
  const body = `<text x="${x0}" y="38" font-family="${SANS}" font-size="15" font-weight="600" fill="${t.text}">Most used languages</text>
${mono(note, W - 28, 37, 9.5, `fill="${t.muted}" text-anchor="end"`, 0.08)}
<g clip-path="url(#bar)"><g class="grow">${bar}</g></g>
${legend}`;
  return shell(t, W, h, `Most used languages: ${langs.map((l) => `${l.name} ${num(l.share * 100, 0)}%`).join(', ')}.`, {
    body,
    defs: `<clipPath id="bar"><rect x="${x0}" y="${barY}" width="${barW}" height="${barH}" rx="5"/></clipPath>`,
    phase: 7,
  });
}

/** Section heading: index number, title, a ruled line, and the Vietnamese title on the right. */
export function renderSection(t, index, title, titleVi) {
  const h = 44;
  const tx = 36, lineStart = tx + measure(title, 19, 700) + 18;
  const viW = measure(titleVi, 12.5) + 6;
  const lineEnd = W - viW - 14;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
${mono(index, 2, 29.5, 12, `fill="${t.accent}" font-weight="600"`)}
<text x="${tx}" y="30" font-family="${SANS}" font-size="19" font-weight="700" letter-spacing="-.2" fill="${t.text}">${esc(title)}</text>
<path d="M${num(lineStart)} 24H${num(lineEnd)}" stroke="${t.border}"/>
<path d="M${num(lineStart)} 24h22" stroke="${t.accent}" stroke-width="2" stroke-linecap="round"/>
<path d="M${num(lineEnd)} 20v8" stroke="${t.border}"/>
<text x="${W - 2}" y="28" text-anchor="end" font-family="${SANS}" font-size="12.5" font-style="italic" fill="${t.muted}">${esc(titleVi)}</text>
</svg>
`;
}

/** Contact card: the closing line and the email, over the same map as the hero. */
export function renderContact(t, c) {
  const h = 136;
  const topo = contours({ w: W, h, cell: 11, levels: 7, seed: 41, bumps: 6 });
  const emailW = monoW(c.email, 16);
  const ex = (W - (emailW + 26)) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(
    `${c.footer.line} Email ${c.email}`,
  )}">
<title>${esc(`${c.footer.line} Email ${c.email}`)}</title>
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.heroA}"/><stop offset="1" stop-color="${t.heroB}"/></linearGradient>
<radialGradient id="veil" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="${t.heroA}" stop-opacity=".9"/><stop offset="1" stop-color="${t.heroA}" stop-opacity="0"/></radialGradient>
<clipPath id="frame"><rect width="${W}" height="${h}" rx="16"/></clipPath>
</defs>
<style>
.breathe{animation:breathe 9s ease-in-out infinite}
@keyframes breathe{0%,100%{opacity:.7}50%{opacity:1}}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2.4s ease-out infinite}
@keyframes pulse{0%{transform:scale(.7);opacity:.8}100%{transform:scale(2.8);opacity:0}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<g clip-path="url(#frame)">
<rect width="${W}" height="${h}" fill="url(#bg)"/>
<g class="breathe" fill="none" stroke="${t.accent}"><path d="${topo.minor}" stroke-opacity="${t.contourMinor}"/><path d="${topo.major}" stroke-opacity="${
    t.contourMajor
  }" stroke-width="1.3"/></g>
<rect width="${W}" height="${h}" fill="url(#veil)"/>
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${h - 1}" rx="15.5" fill="none" stroke="${t.border}"/>
<text x="${W / 2}" y="46" text-anchor="middle" font-family="${SANS}" font-size="16" font-weight="600" fill="${t.text}">${esc(c.footer.line)}</text>
<text x="${W / 2}" y="67" text-anchor="middle" font-family="${SANS}" font-size="12.5" font-style="italic" fill="${t.muted}">${esc(c.footer.lineVi)}</text>
<circle class="pulse" cx="${num(ex + 8)}" cy="98" r="9" fill="none" stroke="${t.accent}" stroke-width="1.2"/>
${lucide('mail', ex, 90, 16, t.accent, 1.6)}
${mono(c.email, ex + 26, 103.5, 16, `fill="${t.accent}" font-weight="600"`)}
<path d="M${num(ex + 26)} 109.5h${num(emailW)}" stroke="${t.accent}" stroke-opacity=".4"/>
</svg>
`;
}

/** Small pill used for the row of links under the hero. */
export function renderLink(t, icon, label) {
  const h = 30, w = Math.ceil(13 + 14 + 8 + monoW(label, 11.5) + 15);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="14.5" fill="${t.raised}" stroke="${t.border}"/>
${lucide(icon, 13, 8, 14, t.accent, 1.6)}
${mono(label, 35, 19, 11.5, `fill="${t.text2}"`)}
</svg>
`;
}
