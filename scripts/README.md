# How this profile is built

Every graphic on the profile page is an SVG in `assets/`, rendered by `build.mjs` in a dark and a light variant. Nothing is loaded from a third-party card service, so the page cannot break when one goes down.

## Changing what the page says

Edit `data/content.json` (name, tagline, typed phrases, projects, tech stack, contact), then rebuild:

```bash
GITHUB_TOKEN=$(gh auth token) node scripts/build.mjs --preview
```

`--preview` also writes `.preview/dark.html` and `.preview/light.html`, which show `README.md` the way GitHub lays it out. Node 20 or newer is the only requirement.

## Where the numbers come from

| Figure | Source | Refreshed |
| --- | --- | --- |
| Overlay downloads, releases, stars | GitHub API, public | Daily, by the workflow |
| Overlay installs and peak daily users | The overlay's own analytics database, fixed in `data/content.json` | By hand |
| Game server peak (550 of 550 players) | Fixed figure in `data/content.json` | By hand |
| Contribution skyline, language mix, repository count | GitHub API, includes private work | Only when the build runs with your own token |
| Visitors, requests, data served | Cloudflare dashboard for the `datviet.app` zone | By hand, in `data/content.json` |

The workflow in `.github/workflows/refresh.yml` runs with the default Actions token, which sees only public data. Figures that include private work are therefore kept from `data/snapshot.json` rather than overwritten with a smaller public-only number. Two ways to keep them fresh:

- run the build locally with your own token, as above, and commit; or
- add a read-only personal access token as the `PROFILE_TOKEN` repository secret.

Turning on **Private contributions** in the profile's contribution settings also makes the public calendar match the skyline.

## Files

- `build.mjs`: entry point, writes `assets/*.svg`
- `lib/github.mjs`: data collection and the snapshot rules described above
- `lib/render-*.mjs`: one module per kind of graphic
- `lib/util.mjs`: text metrics, colour helpers, and the contour-line generator behind the map motif
- `vendor-icons.mjs`: re-downloads the icons into `data/icons.json`
- `lib/stats.mjs`: the headline figures, grouped by product so one product's number is not read as another's
- `cover.mjs`: the same artwork as a static Facebook cover (`node scripts/cover.mjs <output-dir>`), laid out for both the desktop and the phone crop

## Credits

Brand marks are from [Simple Icons](https://simpleicons.org) (CC0). Interface icons are from [Lucide](https://lucide.dev) (ISC).
