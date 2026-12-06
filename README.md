# SkyHacks 2027

WIP Website for SkyHacks 2027 (SystemsHacks) run by the Software Systems Student Society (SSSS).

Date: Jan 30–31, 2027

Location: SFU Surrey

Built with [Astro](https://astro.build). Deploys to GitHub Pages at [systemshacks.com](https://systemshacks.com).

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

content TODO: button label, links, FAQ, sponsors, team, edit `src/data/`.
