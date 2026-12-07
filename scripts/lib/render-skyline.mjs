// Contribution skyline: the year of contributions as a row of 3D towers in an
// oblique projection. Weeks run left to right, weekdays run front to back.

import { SANS, esc, num, mono, monoW, shade } from './util.mjs';
import { shell } from './render-cards.mjs';

const W = 880, H = 306;
const SX = 4.4, SY = 5.2; // screen offset of one weekday step (back rows sit up and to the right)
const DEPTH = 0.74; // how much of that step a tower occupies
const MAX_H = 92;

const fmt = (iso, opts) => new Date(`${iso}T00:00:00Z`).toLocaleString('en-US', { timeZone: 'UTC', ...opts });

export function skylineStats(calendar) {
  const days = calendar.weeks.flat();
  let active = 0, best = days[0], run = 0, longest = 0;
  for (const d of days) {
    if (d[1] > 0) {
      active++;
      run++;
      longest = Math.max(longest, run);
    } else run = 0;
    if (d[1] > best[1]) best = d;
  }
  return { days: days.length, active, longest, best, from: days[0][0], to: days.at(-1)[0] };
}

export function renderSkyline(t, d) {
  const cal = d.calendar;
  const st = skylineStats(cal);
  const nW = cal.weeks.length;
  const xL = 34, yFront = 266;
  const cw = (W - 2 * xL - 6 * SX) / nW; // week pitch
  const bw = cw - 3.6; // tower width
  const ox = SX * DEPTH, oy = -SY * DEPTH;
  const max = Math.max(1, st.best[1]);

  // Painter's order: back row first, and left to right within a row.
  let towers = '', peak = null;
  for (let wd = 0; wd < 7; wd++) {
    cal.weeks.forEach((week, w) => {
      const day = week.find((x) => x[3] === wd);
      if (!day) return;
      const [date, count, level] = day;
      const X = xL + w * cw + (6 - wd) * SX, Y = yFront - (6 - wd) * SY;
      const top = (h) =>
        `M${num(X)} ${num(Y - h)}h${num(bw)}l${num(ox)} ${num(oy)}h${num(-bw)}z`;
      if (!count) {
        towers += `<path class="b w${w} z" d="${top(0)}"/>`;
        return;
      }
      const h = 5 + (MAX_H - 5) * (count / max) ** 0.6;
      towers += `<g class="b w${w}"><path class="r${level}" d="M${num(X + bw)} ${num(Y)}v${num(-h)}l${num(ox)} ${num(oy)}v${num(h)}z"/><path class="f${level}" d="M${num(
        X,
      )} ${num(Y)}h${num(bw)}v${num(-h)}h${num(-bw)}z"/><path class="t${level}" d="${top(h)}"/></g>`;
      if (date === st.best[0]) peak = { x: X + bw / 2 + ox / 2, y: Y - h + oy / 2, w };
    });
  }

  // Month labels where a new month starts.
  let months = '', last = -1, lastX = -99;
  cal.weeks.forEach((week, w) => {
    const m = Number(week[0][0].slice(5, 7));
    const x = xL + w * cw;
    if (m !== last && x - lastX > 34 && w < nW - 1) {
      months += mono(fmt(week[0][0], { month: 'short' }).toUpperCase(), x, yFront + 20, 9.5, `fill="${t.muted}"`, 0.08);
      lastX = x;
    }
    last = m;
  });

  const metric = (label, value, right) =>
    `${mono(label, right, 37, 9.5, `fill="${t.muted}" text-anchor="end"`, 0.08)}<text x="${right}" y="61" text-anchor="end" font-family="${SANS}" font-size="18" font-weight="700" fill="${
      t.text
    }">${esc(value)}</text>`;

  const sq0 = W - 28 - monoW('MORE', 9, 0.08) - 6 - 62;
  const legend =
    mono('LESS', sq0 - 6, 85, 9, `fill="${t.muted}" text-anchor="end"`, 0.08) +
    [t.empty, ...t.greens]
      .map((c, i) => `<rect x="${num(sq0 + i * 13)}" y="76.5" width="10" height="10" rx="2.5" fill="${c}"/>`)
      .join('') +
    mono('MORE', W - 28, 85, 9, `fill="${t.muted}" text-anchor="end"`, 0.08);

  const range = `${fmt(st.from, { month: 'short', year: 'numeric' })} – ${fmt(st.to, { month: 'short', year: 'numeric' })}`;
  const peakLabel = peak
    ? `<g class="fade"><path d="M${num(peak.x)} ${num(peak.y - 3)}v-13" stroke="${t.warm}" stroke-width="1.2"/><circle cx="${num(peak.x)}" cy="${num(
        peak.y - 3,
      )}" r="2" fill="${t.warm}"/>${mono(
        `PEAK ${st.best[1]}`,
        peak.x + (peak.w > nW - 8 ? -5 : 5),
        peak.y - 13,
        9.5,
        `fill="${t.warm}" font-weight="600"${peak.w > nW - 8 ? ' text-anchor="end"' : ''}`,
        0.08,
      )}</g>`
    : '';

  const faces = t.greens
    .map((g, i) => `.t${i + 1}{fill:${g}}.f${i + 1}{fill:${shade(g, -0.2)}}.r${i + 1}{fill:${shade(g, -0.38)}}`)
    .join('');
  const delays = Array.from({ length: nW }, (_, w) => `.w${w}{animation-delay:${num(0.15 + w * 0.016, 3)}s}`).join('');

  const body = `<text x="28" y="56" font-family="${SANS}" font-size="32" font-weight="700" letter-spacing="-.8" fill="${t.text}">${cal.total.toLocaleString(
    'en-US',
  )}</text>
<text x="28" y="78" font-family="${SANS}" font-size="13" fill="${t.text2}">contributions · ${esc(range)}</text>
${metric('BEST DAY', String(st.best[1]), W - 28)}${metric('LONGEST STREAK', `${st.longest} days`, W - 28 - 112)}${metric(
    'ACTIVE DAYS',
    String(st.active),
    W - 28 - 112 - 150,
  )}
${legend}
${towers}
${peakLabel}
${months}`;

  return shell(
    t,
    W,
    H,
    `${cal.total} contributions from ${range}. Active on ${st.active} of ${st.days} days, longest streak ${st.longest} days, best day ${st.best[1]}.`,
    {
      body,
      css: `.b{animation:rise .7s cubic-bezier(.2,.8,.2,1) both}.z{fill:${t.empty}}${faces}${delays}`,
      phase: 8.5,
    },
  );
}
