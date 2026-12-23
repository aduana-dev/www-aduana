# www-aduana

The landing page for [aduana](https://github.com/aduana-dev/aduana). A static [Astro](https://astro.build) page with one [three.js](https://threejs.org) scene behind it.

```bash
pnpm install
pnpm dev      # http://localhost:4321
pnpm build    # type-checks, then writes dist/
```

## Where things are

| Path | What |
| --- | --- |
| `src/config.ts` | The docs and GitHub addresses. The docs are HTTP only for now: change `DOCS` when they get a certificate. |
| `src/components/` | One file per section, with its styles. |
| `src/scene/` | The 3D scene. `kit.ts` has the shapes, `props.ts` the machines, `hero.ts` and `journey.ts` the two sets, `stage.ts` the camera, light and loop. |
| `src/scripts/` | The canvas demo and the passport. |
| `src/styles/global.css` | Catppuccin Mocha and Latte, as in aduana's UI. `data-flavour="latte"` makes a section light. |

## How it moves

- Everything outside the two scenes is CSS: 3D transforms, transitions and scroll-driven animations (`animation-timeline`). Browsers without those show the finished state.
- three.js loads after the page does, and draws only while a scene is on screen. It lowers its resolution if frames run long.
- The journey follows the scroll. Each step in `Journey.astro` counts as 1, so 2.42 in `journey.ts` is 42% of the way through the third step.
- With reduced motion, each step is a still picture. Without WebGL, the hero shows `public/scene.avif`.

`public/scene.avif` and `public/og.jpg` are captures of the hero. Take them again if it changes.

The display face is Archivo (OFL), cut down to one width and the Latin characters the page uses.

## Deploy

Every push to `main` is published to GitHub Pages by `.github/workflows/pages.yml`. The workflow reads the address from the repository's Pages settings, so moving to a custom domain needs no change here.
