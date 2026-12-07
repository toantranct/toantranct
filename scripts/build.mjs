// Renders every SVG used by the profile README, in a dark and a light variant.
//
//   GITHUB_TOKEN=$(gh auth token) node scripts/build.mjs            # refresh data, render
//   node scripts/build.mjs                                          # render from data/snapshot.json
//   node scripts/build.mjs --preview                                # also write .preview/*.html
//
// No dependencies: Node 20+ only.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { THEMES } from './lib/theme.mjs';
import { setIcons } from './lib/util.mjs';
import { loadData } from './lib/github.mjs';
import { renderHero } from './lib/render-hero.mjs';
import { renderOverlayCard, renderDatvietCard, renderProjectCard } from './lib/render-cards.mjs';
import { renderStack, renderLanguages, renderSection, renderContact, renderLink } from './lib/render-panels.mjs';
import { renderSkyline } from './lib/render-skyline.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

const content = read('data/content.json');
setIcons(read('data/icons.json'));

const data = await loadData({
  token: process.env.GITHUB_TOKEN || process.env.GH_TOKEN,
  content,
  snapshotPath: path.join(root, 'data/snapshot.json'),
});

const SECTIONS = [
  ['work', '01', 'Featured work', 'Dự án nổi bật'],
  ['stack', '02', 'Tech stack', 'Công nghệ'],
  ['activity', '03', 'GitHub activity', 'Hoạt động'],
];

const LINKS = [
  ['email', 'mail', content.email],
  ['blog', 'globe', content.blog.replace('https://', '')],
  ['datviet', 'server', content.datviet.site],
  ['overlay', 'download', 'TheIsle Overlay releases'],
];

const out = path.join(root, 'assets');
fs.mkdirSync(out, { recursive: true });
let count = 0;
const write = (name, svg) => {
  fs.writeFileSync(path.join(out, name), svg);
  count++;
};

for (const t of Object.values(THEMES)) {
  const s = t.id;
  write(`hero-${s}.svg`, renderHero(t, content, data));
  for (const [id, index, title, vi] of SECTIONS) write(`section-${id}-${s}.svg`, renderSection(t, index, title, vi));
  write(`card-overlay-${s}.svg`, renderOverlayCard(t, content, data));
  write(`card-datviet-${s}.svg`, renderDatvietCard(t, content, data));
  content.projects.forEach((p, i) => write(`card-${p.id}-${s}.svg`, renderProjectCard(t, p, i)));
  write(`stack-${s}.svg`, renderStack(t, content));
  write(`languages-${s}.svg`, renderLanguages(t, content, data));
  write(`skyline-${s}.svg`, renderSkyline(t, data));
  write(`contact-${s}.svg`, renderContact(t, content));
  for (const [id, icon, label] of LINKS) write(`link-${id}-${s}.svg`, renderLink(t, icon, label));
}
console.log(`Rendered ${count} SVGs into assets/.`);

// Local preview: README.md inside GitHub-like markup styles, one page per theme.
if (process.argv.includes('--preview')) {
  const dir = path.join(root, '.preview');
  fs.mkdirSync(dir, { recursive: true });
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const picture = /<picture>[\s\S]*?<img src="assets\/([a-z0-9-]+)-light\.svg"([^>]*)>[\s\S]*?<\/picture>/g;
  for (const [s, bg, fg] of [['dark', '#0d1117', '#e6edf3'], ['light', '#ffffff', '#1f2328']]) {
    const html = readme.replace(picture, (_, name, attrs) => `<img src="../assets/${name}-${s}.svg"${attrs}>`);
    fs.writeFileSync(
      path.join(dir, `${s}.html`),
      `<!doctype html><meta charset="utf-8"><title>preview ${s}</title>
<style>body{margin:0;background:${bg};color:${fg};font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif}
main{width:846px;margin:0 auto;padding:24px 0}p{margin:0 0 16px}img{max-width:100%;box-sizing:content-box;border-style:none}a{color:#4493f8}</style>
<script>const y=new URLSearchParams(location.search).get('y');if(y)document.documentElement.style.marginTop='-'+y+'px'</script>
<main>${html}</main>`,
    );
  }
  console.log('Wrote .preview/dark.html and .preview/light.html');
}
