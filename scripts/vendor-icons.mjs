// One-off helper: downloads the icons used by the build and stores them in
// data/icons.json, so the build itself never touches the network for artwork.
//
//   node scripts/vendor-icons.mjs
//
// Brand marks: Simple Icons (CC0). UI icons: Lucide (ISC).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const SIMPLE = [
  'rust', 'tauri', 'svelte', 'vite', 'swift', 'react', 'preact', 'capacitor', 'typescript', 'javascript',
  'nodedotjs', 'cloudflare', 'cloudflareworkers', 'threedotjs', 'tailwindcss', 'supabase', 'cplusplus',
  'lua', 'unrealengine', 'wireguard', 'python', 'dotnet',
];
const LUCIDE = [
  'map', 'map-pin', 'server', 'sticker', 'sofa', 'heart', 'mountain', 'terminal', 'download', 'star', 'lock',
  'arrow-up-right', 'smartphone', 'monitor', 'globe', 'gamepad-2', 'package', 'calendar-days', 'book-marked',
  'mail',
];

const get = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
};

const si = {};
for (const slug of SIMPLE) {
  const svg = await get(`https://cdn.simpleicons.org/${slug}`);
  si[slug] = { hex: svg.match(/fill="(#[0-9a-fA-F]{6})"/)[1].toLowerCase(), d: svg.match(/<path d="([^"]+)"/)[1] };
}

const lu = {};
for (const name of LUCIDE) {
  const svg = await get(`https://unpkg.com/lucide-static@latest/icons/${name}.svg`);
  lu[name] = svg
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<svg[\s\S]*?>/, '')
    .replace('</svg>', '')
    .replace(/\s*\n\s*/g, '')
    .replace(/\s+\/>/g, '/>')
    .trim();
}

fs.writeFileSync(path.join(root, 'data/icons.json'), JSON.stringify({ si, lu }, null, 1) + '\n');
console.log(`Vendored ${Object.keys(si).length} brand icons and ${Object.keys(lu).length} UI icons.`);
