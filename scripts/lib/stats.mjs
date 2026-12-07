// Headline figures, grouped by product so nobody reads one product's number as
// another's (the game server's 550 slots are not the overlay's user count).

import { SANS, esc, num, mono, monoW, measure, compact } from './util.mjs';

export function headlineStats(c, d, { short = false } = {}) {
  const downloads = d.overlay.releases.reduce((s, r) => s + r[2], 0);
  const use = c.overlay.usage, dv = c.datviet;
  return [
    {
      title: 'THEISLE OVERLAY',
      stats: [
        [compact(downloads), 'DOWNLOADS'],
        [use.peakDailyUsers.toLocaleString('en-US'), 'PEAK DAILY USERS'],
      ],
    },
    {
      title: 'ĐẤT VIỆT · GAME SERVER',
      stats: [
        [compact(dv.traffic.visitors, false), short ? 'VISITORS/MO' : 'VISITORS / 30 DAYS'],
        [`${dv.peakPlayers.online}/${dv.peakPlayers.slots}`, short ? 'SERVER FULL' : 'SERVER FULL AT PEAK'],
      ],
    },
  ];
}

/**
 * Lays the groups out left to right from (x, y), y being the top of the row.
 * Returns the markup and the x where the row ends, so callers can check the fit.
 */
export function statGroups(t, groups, x, y, { value = 20, label = 9.5, track = 0.08, gap = 22, groupGap = 34 } = {}) {
  let out = '', cx = x, end = x;
  groups.forEach((g, gi) => {
    if (gi) out += `<path d="M${num(cx - groupGap / 2)} ${y}V${y + 48}" stroke="${t.border}"/>`;
    out += mono(g.title, cx, y + 8, label, `fill="${t.accent}"`, track);
    let sx = cx;
    for (const [v, l] of g.stats) {
      out += `<text x="${num(sx)}" y="${y + 31}" font-family="${SANS}" font-size="${value}" font-weight="700" fill="${t.text}">${esc(v)}</text>${mono(
        l,
        sx,
        y + 46,
        label,
        `fill="${t.muted}"`,
        track,
      )}`;
      sx += Math.max(measure(v, value, 700), monoW(l, label, track)) + gap;
    }
    end = Math.max(sx - gap, cx + monoW(g.title, label, track));
    cx = end + groupGap;
  });
  return { svg: out, end };
}
