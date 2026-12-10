# Giuliano Testa — Portfolio

Personal portfolio of a full stack developer and UI designer. Static site built with Astro, in English (`/`) and Italian (`/it/`).

Dark industrial/editorial direction: obsidian and ember palette, Archivo + JetBrains Mono, oversized and stencil type, rounded panels with a notch, a 3D "GT" monogram that assembles itself on the first visit.

## Stack

- [Astro](https://astro.build) 7, static output, TypeScript (strict)
- [three.js](https://threejs.org), lazy-loaded, only for the hero monogram
- React, only for the technology carousel island
- Motion: Web Animations API + `requestAnimationFrame`, no animation library
- Plain CSS with a unit scale (`--u`), no CSS framework

## Getting started

Requires Node.js 22+.

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve the build locally
```

## Project structure

```
src/
  i18n.ts                    all copy, both languages, plus contact links
  styles/global.css          palette, unit scale, breakpoints, pills, intro states
  layouts/Base.astro         <head>, fonts, page shell
  components/
    Nav.astro                top navigation + phone menu
    sections/                Hero, Work, Stack (About), Experience, Contact
    pages/                   Home and CaseStudy page templates
    react/                   PerspectiveGallery (technology carousel)
    ui/                      Letters, Icon
  scripts/
    core.ts                  shared motion helpers, unit() / breakpoint helpers
    home.ts                  home page timelines (intro, reveals, marquee)
    monogram.ts              3D exploded-assembly monogram
    arclist.ts               project arc list (used from 2 projects up)
  pages/                     routes (EN at root, IT under /it)
public/
  work/                      project screenshots
  stack/                     technology logos
  fonts/                     self-hosted fonts
  cv/                        CV PDF (see below)
scripts/gen-stack-cards.mjs  regenerates technology logos and card hues
```

## Editing content

- **Text (both languages):** `src/i18n.ts`.
- **Projects:** `work.projects` in `src/i18n.ts`. One project uses the featured layout; two or more switch to the arc list automatically. Screenshots go in `public/work/`.
- **Experience:** `exp.rows` in `src/i18n.ts`. `edu: true` lists an entry under Education; an empty `detail` makes the row non-expandable.
- **CV:** put the PDF at `public/cv/giuliano-testa-cv.pdf` and rebuild. The download buttons appear only when the file exists.

## Responsive layout

Three design frames, mirrored in CSS (`--u`) and in `unit()` in `src/scripts/core.ts`:

| Range | Frame | Composition |
|---|---|---|
| ≥ 1024px | 1440 × 956 | desktop |
| 600–1023px | 768 | tablet (stacked) |
| < 600px | 390 | phone (stacked, menu) |

## Accessibility

- `prefers-reduced-motion`: no intro, no drifting or autoplay; content shown at once.
- `prefers-reduced-transparency`: glass surfaces become opaque.
- Keyboard: visible focus, expandable rows are buttons with `aria-expanded`, the phone menu is a modal dialog (Esc closes, focus is kept inside).
- Touch targets of at least 44px on phone.

## Deploy (GitHub Pages)

1. Push to a GitHub repository on branch `main`.
2. Settings → Pages → Source: **GitHub Actions**.
3. `.github/workflows/deploy.yml` builds and publishes on every push.
   - Repository named `<username>.github.io`: site served from the root.
   - Any other name: site served from `/<repo-name>/` (handled automatically).
   - Custom domain: remove `BASE_PATH` from the workflow and set `SITE_URL` to the domain.

## License

Code: you may read it and learn from it. Text, images, project screenshots and the GT mark are © Giuliano Testa and may not be reused without permission.
