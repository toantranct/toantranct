// Collects the numbers behind the artwork and caches them in data/snapshot.json.
//
// Two kinds of token can run this:
//   * the account owner's token (local run, or a PROFILE_TOKEN secret): sees
//     private repositories and private contributions, so everything refreshes;
//   * the default Actions token: sees only what the public sees. Public figures
//     refresh, and anything that would silently lose the private part is kept
//     from the snapshot instead.

import fs from 'node:fs';

const API = 'https://api.github.com';
const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

const headers = (token) => ({
  authorization: `bearer ${token}`,
  'user-agent': 'profile-readme-build',
  accept: 'application/vnd.github+json',
});

async function gql(token, query, variables = {}) {
  const res = await fetch(`${API}/graphql`, {
    method: 'POST',
    headers: { ...headers(token), 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GraphQL ${res.status}: ${JSON.stringify(json.errors ?? json).slice(0, 300)}`);
  return json.data;
}

async function rest(token, path) {
  const res = await fetch(`${API}${path}`, { headers: headers(token) });
  if (!res.ok) throw new Error(`REST ${res.status} ${path}`);
  return res.json();
}

async function fetchCalendar(token, login) {
  const data = await gql(
    token,
    `query($login:String!){user(login:$login){
       repositories(ownerAffiliations:OWNER,isFork:false){totalCount}
       contributionsCollection{contributionCalendar{totalContributions
         weeks{contributionDays{date contributionCount contributionLevel weekday}}}}}}`,
    { login },
  );
  const cal = data.user.contributionsCollection.contributionCalendar;
  return {
    repos: data.user.repositories.totalCount,
    calendar: {
      total: cal.totalContributions,
      // week -> [date, count, level 0-4, weekday 0-6]
      weeks: cal.weeks.map((w) =>
        w.contributionDays.map((d) => [d.date, d.contributionCount, LEVEL[d.contributionLevel] ?? 0, d.weekday]),
      ),
    },
  };
}

async function fetchLanguages(token, login) {
  const data = await gql(
    token,
    `query($login:String!){user(login:$login){
       repositories(first:100,ownerAffiliations:OWNER,isFork:false){
         nodes{languages(first:12,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}}}}`,
    { login },
  );
  const by = new Map();
  for (const repo of data.user.repositories.nodes) {
    for (const e of repo.languages.edges) {
      const cur = by.get(e.node.name) ?? { name: e.node.name, color: e.node.color ?? '#8b949e', size: 0, repos: 0 };
      cur.size += e.size;
      cur.repos += 1;
      by.set(e.node.name, cur);
    }
  }
  return [...by.values()].sort((a, b) => b.size - a.size);
}

async function fetchReleases(token, repo) {
  const out = [];
  for (let page = 1; page < 20; page++) {
    const batch = await rest(token, `/repos/${repo}/releases?per_page=100&page=${page}`);
    for (const r of batch) {
      if (r.draft) continue;
      out.push([r.tag_name, r.published_at, r.assets.reduce((s, a) => s + a.download_count, 0)]);
    }
    if (batch.length < 100) break;
  }
  return out.sort((a, b) => a[1].localeCompare(b[1]));
}

/** Players online right now, from the community site's own public status endpoint. */
async function fetchPlayers(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'profile-readme-build' } });
  if (!res.ok) throw new Error(`status ${res.status}`);
  const live = (await res.json()).servers.filter((s) => s.state === 'online');
  if (!live.length) throw new Error('no server online');
  return {
    online: live.reduce((s, x) => s + (x.playersOnline ?? 0), 0),
    slots: live.reduce((s, x) => s + (x.maxPlayers ?? 0), 0),
  };
}

const serialize = (snap) =>
  `{\n${Object.entries(snap)
    .map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
    .join(',\n')}\n}\n`;

export async function loadData({ token, content, snapshotPath, log = console.log }) {
  const prev = fs.existsSync(snapshotPath) ? JSON.parse(fs.readFileSync(snapshotPath, 'utf8')) : null;
  if (!token) {
    if (!prev) throw new Error('No GITHUB_TOKEN and no data/snapshot.json to fall back on.');
    log('No token: rendering from the cached snapshot.');
    return prev;
  }

  const login = content.login;
  let owner = false;
  try {
    owner = (await gql(token, '{viewer{login}}')).viewer.login === login;
  } catch {
    owner = false;
  }
  log(owner ? 'Token belongs to the profile owner: full refresh.' : 'Public token: refreshing public figures only.');

  const fresh = await fetchCalendar(token, login);
  const snap = { ...prev };

  // Private repositories and private contributions are invisible to a public
  // token. Keep the cached figures rather than quietly shrinking them.
  const publicSeesAll = !prev?.calendar || fresh.calendar.total >= prev.calendar.total * 0.8;
  if (owner || publicSeesAll) snap.calendar = fresh.calendar;
  else log(`Kept the cached calendar: public view shows ${fresh.calendar.total} of ~${prev.calendar.total} contributions.`);
  snap.repos = owner || !prev?.repos ? fresh.repos : Math.max(prev.repos, fresh.repos);
  if (owner || !prev?.languages) snap.languages = await fetchLanguages(token, login);

  const repo = content.overlay.repo;
  snap.overlay = {
    stars: (await rest(token, `/repos/${repo}`)).stargazers_count,
    releases: await fetchReleases(token, repo),
  };

  try {
    snap.players = await fetchPlayers(content.datviet.statusApi);
  } catch (err) {
    log(`Player count not refreshed (${err.message}).`);
    snap.players = prev?.players ?? null;
  }

  fs.writeFileSync(snapshotPath, serialize(snap));
  return snap;
}
