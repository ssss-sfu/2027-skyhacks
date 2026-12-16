# SkyHacks 2027

Website for SkyHacks 2027 (SystemsHacks) run by the Software Systems Student Society (SSSS).

Date: Jan 30–31, 2027

Location: SFU Surrey

Built with [Astro](https://astro.build). Live at [systemshacks.com](https://systemshacks.com): every push to `main` runs the Playwright tests, and once they pass it deploys to GitHub Pages (`.github/workflows/astro.yml`). Past years live at `20XX.systemshacks.com`, one repo each.

## Run locally

Requires Node 22.23.4 or newer

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # production build in dist/
```

## Codebase Details

```text
src/
  pages/index.astro   the page: sections in order
  components/         Cloud, Section, and one file per section
  layouts/            <head>, fonts, favicons
  styles/tokens.css   colours, fonts, spacing; change the look here
  data/*.json         content: event details, CTA, socials, FAQ, sponsors, team info
  assets/             images (Astro converts them to WebP at build)
public/               favicons, copied as-is
```

To change content (CTA, FAQ, sponsors, team), edit `src/data/`. Every image in `src/assets/team/` and `src/assets/sponsors/` ships with the site, so keep only files in use there.
